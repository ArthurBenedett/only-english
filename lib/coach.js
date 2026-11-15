// Regras do coach (o prompt vive na pasta coach/, um arquivo por nível) e como lemos a resposta da IA.
// A IA responde em JSON: { resposta, correcoes: [{ original, corrigido, tipo, explicacao }], traducao, pontuado }.
// Aqui o servidor DESCONFIA dela: cada correção só vale se o "original" estiver mesmo na fala do aluno.
import { MAX_CORRECOES, TIPOS } from '../coach/base.js';
import { montarPrompt } from '../coach/index.js';

export const buildSystemPrompt = montarPrompt;

// Compara só as palavras (sem maiúsculas nem pontuação).
const wordsOf = (s) => s.toLowerCase().replace(/[^a-z0-9'’\s]/g, '').split(/\s+/).filter(Boolean);

// Só aceita a versão pontuada se as palavras forem EXATAMENTE as do aluno.
// Assim a IA nunca corrige um erro "por baixo dos panos": as correções ficam só em "correcoes".
function validHeard(heard, original) {
  if (typeof heard !== 'string' || typeof original !== 'string') return null;
  const clean = heard.trim();
  if (!clean || clean.length > 1600) return null;
  const a = wordsOf(clean);
  const b = wordsOf(original);
  return a.length === b.length && a.every((word, i) => word === b[i]) ? fixCapitals(clean) : null;
}

// Garante o básico mesmo que a IA esqueça: "I" sempre maiúsculo e maiúscula no começo de cada frase.
// Só troca maiúscula por minúscula: as palavras continuam as mesmas.
function fixCapitals(text) {
  return text
    .replace(/\bi(['’](?:m|ve|ll|d))?(?![\w'’])/gi, (_match, contraction = '') => `I${contraction}`)
    .replace(/(^|[.!?]\s+)([a-z])/g, (_match, before, letter) => before + letter.toUpperCase());
}

// ---------- comparação palavra por palavra ----------
// Palavras de um texto, cada uma com a forma de mostrar e a forma de comparar (sem maiúsculas nem pontuação).
export function tokensOf(text) {
  return text
    .split(/\s+/)
    .filter((t) => /[a-z0-9]/i.test(t))
    .map((raw) => ({
      display: raw.replace(/^[^\w']+|[^\w']+$/g, ''),
      norm: raw.toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9']/g, ''),
    }));
}

// Compara o que o aluno disse com a versão correta e devolve:
//   wrong:   posições (entre as palavras do aluno) que estão erradas
//   changes: o que ele disse e como seria certo, em pedaços
// Devolve null se não der para comparar, e { wrong: [], changes: [] } se não há nenhuma diferença.
function analyze(original, fixed, { ignoreTrailing = false } = {}) {
  const a = tokensOf(original);
  const b = tokensOf(fixed);
  const n = a.length;
  const m = b.length;
  if (!n || !m || n > 320 || m > 320) return null;

  // maior sequência de palavras em comum
  const table = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      table[i][j] = a[i].norm === b[j].norm ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }

  const wrong = [];
  const changes = [];
  let said = [];
  let better = [];
  const flush = () => {
    if (said.length || better.length) changes.push({ said: said.join(' '), better: better.join(' ') });
    said = [];
    better = [];
  };

  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i].norm === b[j].norm) {
      flush();
      i++;
      j++;
    } else if (j < m && (i === n || table[i][j + 1] >= table[i + 1][j])) {
      better.push(b[j].display); // faltou ou mudou: aparece na versão certa
      j++;
    } else {
      wrong.push(i); // está na fala do aluno, mas não na versão certa
      said.push(a[i].display);
      i++;
    }
  }
  // Na conferência ao vivo a frase pode estar cortada no meio: palavras acrescentadas só no fim não contam
  if (ignoreTrailing && said.length === 0) better = [];
  flush();
  return { wrong, changes: changes.slice(0, 8) };
}

// ---------- correções da IA: só valem se baterem com o que o aluno disse ----------
const clip = (value, max) => (typeof value === 'string' && value.trim() && value.trim().length <= max ? value.trim() : null);

// Procura, entre as palavras do aluno, a sequência que a IA citou em "original".
// Devolve onde ela está (posições entre as palavras) ou null se o aluno não disse isso.
function locate(student, piece, taken) {
  const target = tokensOf(piece).map((token) => token.norm);
  if (!target.length || target.length > 12) return null;
  for (let i = 0; i + target.length <= student.length; i++) {
    const overlaps = taken.some(([start, end]) => i < end && i + target.length > start);
    if (!overlaps && target.every((word, k) => student[i + k].norm === word)) return { start: i, end: i + target.length };
  }
  return null;
}

// Confere cada correção da IA. Fica de fora (em silêncio) a que:
//   - cita palavras que o aluno não disse (a fala real nunca é trocada);
//   - só muda maiúscula ou pontuação (isso não é erro);
//   - passa do máximo (MAX_CORRECOES, em coach/base.js; o limite vale aqui no servidor, mesmo que a IA mande mais).
export function readCorrections(list, original) {
  if (!Array.isArray(list) || typeof original !== 'string') return [];
  const student = tokensOf(original);
  const taken = [];
  const found = [];
  for (const item of list) {
    if (found.length >= MAX_CORRECOES) break;
    if (!item || typeof item !== 'object') continue;
    const said = clip(item.original, 200);
    const better = clip(item.corrigido, 200);
    if (!said || !better) continue;
    const place = locate(student, said, taken);
    if (!place) continue;
    const span = student.slice(place.start, place.end).map((token) => token.display).join(' ');
    const diff = analyze(span, better);
    if (!diff || !diff.changes.length) continue;
    taken.push([place.start, place.end]);
    const tipo = typeof item.tipo === 'string' ? item.tipo.trim().toLowerCase() : '';
    found.push({
      start: place.start,
      end: place.end,
      said: span, // as palavras do próprio aluno, nunca a cópia da IA
      better,
      type: TIPOS.includes(tipo) ? tipo : 'outro',
      explanation: clip(item.explicacao, 300) ?? '',
      wrong: diff.wrong.map((i) => i + place.start),
    });
  }
  return found.sort((x, y) => x.start - y.start);
}

// A frase certa completa: a fala do aluno com cada trecho trocado pela correção.
export function applyFixes(original, found) {
  const words = original.split(/\s+/).filter((token) => /[a-z0-9]/i.test(token));
  const out = [];
  let from = 0;
  for (const c of found) {
    out.push(...words.slice(from, c.start));
    const punctuation = words[c.end - 1].match(/[^\w']+$/)?.[0] ?? ''; // pontuação colada na última palavra
    out.push(c.better.replace(/[^\w']+$/, '') + punctuation);
    from = c.end;
  }
  out.push(...words.slice(from));
  return out.join(' ');
}

export function parseCoachReply(text, { original = null, voice = false } = {}) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start !== -1 && end > start) {
    try {
      const data = JSON.parse(text.slice(start, end + 1));
      if (typeof data.resposta === 'string' && data.resposta.trim()) {
        const found = readCorrections(data.correcoes, original);
        const corrections = found.map(({ said, better, type, explanation }) => ({ said, better, type, explanation }));
        return {
          reply: data.resposta.trim(),
          // uma frase só, para quem mostra um resumo (por exemplo a sala): as explicações juntas
          correction: found.length ? found.map((c) => c.explanation).filter(Boolean).join(' ') || null : null,
          translation: typeof data.traducao === 'string' ? data.traducao.trim() : '',
          // a fala do aluno nunca é trocada: aqui só chegam o texto pontuado, os erros marcados e a versão certa
          heard: voice ? validHeard(data.pontuado, original) : null,
          wrong: [...new Set(found.flatMap((c) => c.wrong))].sort((x, y) => x - y),
          changes: corrections,
          fixed: found.length ? applyFixes(original, found) : null,
        };
      }
    } catch {
      // cai no fallback abaixo
    }
  }
  return { reply: text.trim(), correction: null, translation: '', heard: null, wrong: [], changes: [], fixed: null };
}

// ---------- conferência ao vivo (enquanto o aluno ainda fala) ----------
export function buildCheckPrompt() {
  return `You are an English teacher checking what a learner is saying right now. The text comes from a speech recognizer, so it has no punctuation or capitalization, and it may stop in the middle of a sentence because the learner is still speaking.

Respond with ONLY a JSON object (no markdown, no code fences) with exactly one key:
{
  "fixed": "the same text rewritten as correct, natural English with the same meaning"
}

Rules:
- Fix grammar, verb tense, subject-verb agreement, articles, plurals, prepositions and word choice.
- Do NOT add or change punctuation or capitalization.
- Do NOT complete an unfinished sentence and never add words at the end.
- Do not rephrase what is already correct. If everything is already correct, repeat the text unchanged.
- Never translate and never add comments.`;
}

const EMPTY_CHECK = { wrong: [], changes: [] };

export function parseCheckReply(text, original) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) return EMPTY_CHECK;
  try {
    const data = JSON.parse(text.slice(start, end + 1));
    const fixed = typeof data.fixed === 'string' && data.fixed.trim() && data.fixed.length <= 1600 ? data.fixed.trim() : null;
    const analysis = fixed ? analyze(original, fixed, { ignoreTrailing: true }) : null;
    return analysis && analysis.changes.length ? { wrong: analysis.wrong, changes: analysis.changes } : EMPTY_CHECK;
  } catch {
    return EMPTY_CHECK;
  }
}
