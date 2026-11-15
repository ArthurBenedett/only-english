// Conta de pontos da avaliação. Só funções puras (sem internet): o avaliar.js chama a Groq e guarda as respostas,
// e este arquivo transforma "frase + resposta da IA" em números. O teste offline (npm run test:eval) confere esta conta.
import { applyFixes, readCorrections, tokensOf } from '../lib/coach.js';

// ---------- CSV (aceita aspas, para o caso de alguma frase um dia ter vírgula) ----------
export function lerCsv(texto) {
  const linhas = [];
  let campo = '';
  let linha = [];
  let aspas = false;
  const fechaCampo = () => { linha.push(campo); campo = ''; };
  const fechaLinha = () => { fechaCampo(); if (linha.some((c) => c !== '')) linhas.push(linha); linha = []; };
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === ',') fechaCampo();
    else if (c === '\n') fechaLinha();
    else if (c !== '\r') campo += c;
  }
  if (campo !== '' || linha.length) fechaLinha();
  const [cabecalho, ...dados] = linhas;
  return dados.map((valores) => Object.fromEntries(cabecalho.map((nome, i) => [nome, valores[i] ?? ''])));
}

// Sem maiúscula, sem pontuação, sem espaço sobrando: "It's" e "its" ficam iguais de propósito
// (a fala vem do microfone, sem pontuação).
export const normalizar = (texto) => texto.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();

// ---------- ler a resposta da IA com as MESMAS regras do servidor ----------
export function lerResposta(bruto, frase) {
  const ini = bruto.indexOf('{');
  const fim = bruto.lastIndexOf('}');
  let dados = null;
  if (ini !== -1 && fim > ini) {
    try { dados = JSON.parse(bruto.slice(ini, fim + 1)); } catch { /* resposta torta: conta como JSON inválido */ }
  }
  const jsonOk = Boolean(dados && typeof dados.resposta === 'string' && dados.resposta.trim());
  // como no servidor: se o JSON não vale, o aluno vê só o texto e nenhuma correção
  const brutas = jsonOk && Array.isArray(dados.correcoes) ? dados.correcoes.length : 0;
  const aceitas = jsonOk ? readCorrections(dados.correcoes, frase) : [];
  return { jsonOk, brutas, aceitas, descartadas: Math.max(0, brutas - aceitas.length) };
}

// Onde está o "trecho errado" anotado, em posições entre as palavras da frase.
export function achar(frase, trecho) {
  const f = tokensOf(frase).map((t) => t.norm);
  const alvo = tokensOf(trecho).map((t) => t.norm);
  if (!alvo.length) return null;
  for (let i = 0; i + alvo.length <= f.length; i++) {
    if (alvo.every((w, k) => f[i + k] === w)) return { start: i, end: i + alvo.length };
  }
  return null;
}

const cruza = (c, span) => c.start < span.end && c.end > span.start;

// ---------- nota de UMA frase ----------
//   frases com erro:   detectado (alguma correção CAI em cima do trecho errado), certa (aplicar essa correção dá a frase esperada),
//                      extras (correções em outros lugares da frase)
//   frases corretas:   falsoAlarme (a IA propôs alguma correção)
export function pontuarFrase(linha, bruto) {
  const resposta = lerResposta(bruto, linha.frase);
  const nota = {
    id: linha.id, jsonOk: resposta.jsonOk, descartadas: resposta.descartadas, propostas: resposta.aceitas.length,
    // o que a IA propôs, para a lista de erros no resultados.md
    propostas_texto: resposta.aceitas.map((c) => `${c.said} → ${c.better}`),
    propostas_detalhe: resposta.aceitas.map((c) => ({ said: c.said, better: c.better, type: c.type, explanation: c.explanation })),
  };
  if (linha.tem_erro === 'nao') return { ...nota, falsoAlarme: resposta.aceitas.length > 0 };

  const span = achar(linha.frase, linha.trecho_errado);
  // todas as correções que caem dentro do trecho errado valem juntas (a IA pode consertar o trecho em 2 pedaços)
  const alvos = resposta.aceitas.filter((c) => span && cruza(c, span));
  const esperadas = linha.esperado.split('|').map(normalizar).filter(Boolean);
  const aplicada = alvos.length ? normalizar(applyFixes(linha.frase, alvos)) : null;
  return {
    ...nota,
    detectado: alvos.length > 0,
    certa: alvos.length > 0 && esperadas.includes(aplicada),
    extras: resposta.aceitas.length - alvos.length,
    aplicada,
  };
}

// ---------- números de UMA rodada ----------
// Intervalo de confiança de 95% (Wilson) para uma proporção: com poucas frases, diferença pequena pode ser sorte.
export function wilson(acertos, total) {
  if (!total) return null;
  const z = 1.96;
  const p = acertos / total;
  const centro = (p + (z * z) / (2 * total)) / (1 + (z * z) / total);
  const folga = (z * Math.sqrt((p * (1 - p)) / total + (z * z) / (4 * total * total))) / (1 + (z * z) / total);
  return [Math.max(0, centro - folga), Math.min(1, centro + folga)];
}

export function mediana(valores) {
  if (!valores.length) return null;
  const v = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(v.length / 2);
  return v.length % 2 ? v[meio] : (v[meio - 1] + v[meio]) / 2;
}

// p95 pelo método do "posto mais próximo": o valor abaixo do qual ficam 95% das chamadas
export function percentil(valores, p) {
  if (!valores.length) return null;
  const v = [...valores].sort((a, b) => a - b);
  return v[Math.min(v.length - 1, Math.ceil((p / 100) * v.length) - 1)];
}

const media = (valores) => (valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : null);
const conta = (lista, pred) => lista.filter(pred).length;

// frases: linhas do CSV; saidas: { id → { raw, ms, usage } } (só as que a IA respondeu)
export function resumir(frases, saidas) {
  const notas = [];
  for (const linha of frases) {
    const saida = saidas[linha.id];
    if (saida) notas.push({ linha, saida, nota: pontuarFrase(linha, saida.raw) });
  }
  const erros = notas.filter((n) => n.linha.tem_erro === 'sim');
  const corretas = notas.filter((n) => n.linha.tem_erro === 'nao');
  const detectados = erros.filter((n) => n.nota.detectado);
  const grupo = (lista) => ({ n: lista.length, ok: conta(lista, (n) => n.nota.detectado) });

  const porTipo = {};
  for (const n of erros) (porTipo[n.linha.tipo] ??= []).push(n);
  const porNivel = {};
  for (const n of notas) (porNivel[n.linha.nivel] ??= []).push(n);

  const latencias = notas.map((n) => n.saida.ms);
  return {
    respondidas: notas.length,
    jsonValido: { n: notas.length, ok: conta(notas, (n) => n.nota.jsonOk) },
    deteccao: { n: erros.length, ok: detectados.length },
    correcaoCerta: { n: detectados.length, ok: conta(detectados, (n) => n.nota.certa) },
    falsosAlarmes: { n: corretas.length, ok: conta(corretas, (n) => n.nota.falsoAlarme) },
    extras: { n: erros.length, ok: conta(erros, (n) => n.nota.extras > 0) },
    descartadas: { n: notas.length, ok: conta(notas, (n) => n.nota.descartadas > 0) },
    lista: { sim: grupo(erros.filter((n) => n.linha.na_lista === 'sim')), nao: grupo(erros.filter((n) => n.linha.na_lista === 'nao')) },
    alarmesPorLista: {
      sim: { n: conta(corretas, (n) => n.linha.na_lista === 'sim'), ok: conta(corretas, (n) => n.linha.na_lista === 'sim' && n.nota.falsoAlarme) },
      nao: { n: conta(corretas, (n) => n.linha.na_lista === 'nao'), ok: conta(corretas, (n) => n.linha.na_lista === 'nao' && n.nota.falsoAlarme) },
    },
    porTipo: Object.fromEntries(Object.entries(porTipo).map(([tipo, lista]) => [tipo, grupo(lista)])),
    porNivel: Object.fromEntries(Object.entries(porNivel).map(([nivel, lista]) => {
      const e = lista.filter((n) => n.linha.tem_erro === 'sim');
      const c = lista.filter((n) => n.linha.tem_erro === 'nao');
      return [nivel, { erros: grupo(e), corretas: { n: c.length, alarmes: conta(c, (n) => n.nota.falsoAlarme) } }];
    })),
    latencia: { mediana: mediana(latencias), p95: percentil(latencias, 95), media: media(latencias) },
    tokens: {
      prompt: media(notas.map((n) => n.saida.usage?.prompt).filter(Number.isFinite)),
      resposta: media(notas.map((n) => n.saida.usage?.completion).filter(Number.isFinite)),
    },
    acertos: detectados.filter((n) => n.nota.certa),
    falhas: {
      naoDetectados: erros.filter((n) => !n.nota.detectado),
      correcaoErrada: detectados.filter((n) => !n.nota.certa),
      alarmes: corretas.filter((n) => n.nota.falsoAlarme),
    },
  };
}
