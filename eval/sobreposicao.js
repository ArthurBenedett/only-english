// Verificação automática: nenhuma frase de TESTE (eval/frases.csv) pode ser igual, ou quase igual, a um EXEMPLO do prompt.
// Se fosse, a nota do prompt especializado ficaria inflada ("ensinar a prova").
//
// O que conta como "exemplo do prompt" (tudo que o coach/ mostra à IA):
//   - as frases dos alunos nos exemplos (few-shot) de cada nível;
//   - os trechos "original" e "corrigido" dessas correções;
//   - os itens da lista de erros típicos (errado e certo).
//
// O que conta como sobreposição (a frase de teste é barrada se...):
//   A. dividir 5 palavras SEGUIDAS com uma FRASE de exemplo (a fala de um aluno nos exemplos), ou ter 60% ou mais das
//      palavras (diferentes) em comum com ela ("quase igual"); ou
//   B. conter, INTEIRO, um trecho de exemplo de 4 palavras ou mais (um "original" ou "corrigido" dos exemplos, ou um item
//      da lista de erros, como "I have a doubt").
// O que PODE coincidir: o tipo do erro. Um padrão curto (1 a 3 palavras, como "depend of", "people is" ou "am agree") pode
// aparecer nas frases de teste, porque o que queremos medir é justamente se a IA reconhece o tipo de erro em frases NOVAS.
// Aberturas comuns que só têm 4 palavras em comum ("i would like to...") também não são cópia.
//
//   node eval/sobreposicao.js    roda a verificação sozinha (sai com erro se houver sobreposição)
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { ERROS_BRASILEIROS } from '../coach/erros-brasileiros.js';
import { PERFIS } from '../coach/index.js';
import { lerCsv, normalizar } from './pontuar.js';

export const MIN_SEGUIDAS_FRASE = 5; // regra A: 5 palavras seguidas iguais a uma frase de exemplo
export const LIMITE_PARECIDA = 0.6; // regra A: 60% das palavras em comum com uma frase de exemplo = quase igual
export const MIN_TRECHO = 4; // regra B: um trecho de exemplo com 4+ palavras não pode estar inteiro numa frase de teste

const palavras = (texto) => normalizar(texto).split(' ').filter(Boolean);

// Tudo que o prompt mostra como exemplo, com o lugar de onde vem (para a mensagem de erro dizer onde mexer).
export function exemplosDoPrompt() {
  const lista = [];
  for (const perfil of Object.values(PERFIS)) {
    perfil.exemplos.forEach((ex, i) => {
      const onde = `coach/${perfil.nome.toLowerCase()} (exemplo ${i + 1})`;
      lista.push({ onde, tipo: 'frase', texto: ex.aluno });
      for (const c of ex.saida.correcoes) {
        lista.push({ onde, tipo: 'trecho', texto: c.original });
        lista.push({ onde, tipo: 'trecho', texto: c.corrigido });
      }
    });
  }
  for (const erro of ERROS_BRASILEIROS) {
    for (const campo of ['errado', 'certo']) {
      for (const parte of erro[campo].split(' / ')) lista.push({ onde: 'coach/erros-brasileiros', tipo: 'trecho', texto: parte });
    }
  }
  return lista.filter((e) => palavras(e.texto).length > 0);
}

const sequencias = (lista, n) => {
  const conjunto = new Set();
  for (let i = 0; i + n <= lista.length; i++) conjunto.add(lista.slice(i, i + n).join(' '));
  return conjunto;
};

export function verificarSobreposicao(frases, exemplos = exemplosDoPrompt()) {
  const conflitos = [];
  for (const frase of frases) {
    const f = palavras(frase.frase);
    const fTexto = ` ${f.join(' ')} `;
    const fSeq = sequencias(f, MIN_SEGUIDAS_FRASE);
    const fSet = new Set(f);
    for (const ex of exemplos) {
      const e = palavras(ex.texto);
      const base = { id: frase.id, frase: frase.frase, exemplo: ex.texto, onde: ex.onde };
      if (ex.tipo === 'frase') {
        const comum = [...sequencias(e, MIN_SEGUIDAS_FRASE)].find((s) => fSeq.has(s));
        if (comum) { conflitos.push({ ...base, motivo: `${MIN_SEGUIDAS_FRASE} palavras seguidas iguais: "${comum}"` }); continue; }
        const eSet = new Set(e);
        const iguais = [...eSet].filter((w) => fSet.has(w)).length;
        const parecido = iguais / new Set([...eSet, ...fSet]).size;
        if (parecido >= LIMITE_PARECIDA) conflitos.push({ ...base, motivo: `frases quase iguais (${Math.round(parecido * 100)}% das palavras em comum)` });
      } else if (e.length >= MIN_TRECHO && fTexto.includes(` ${e.join(' ')} `)) {
        conflitos.push({ ...base, motivo: `o trecho de exemplo (${e.length} palavras) está inteiro dentro da frase de teste` });
      }
    }
  }
  return conflitos;
}

// Texto pronto para mostrar no terminal e no resultados.md
export function resumoDaVerificacao(frases, exemplos = exemplosDoPrompt()) {
  const conflitos = verificarSobreposicao(frases, exemplos);
  const nFrases = exemplos.filter((e) => e.tipo === 'frase').length;
  const base = `${exemplos.length} exemplos do prompt (${nFrases} frases de alunos e ${exemplos.length - nFrases} trechos corrigidos ou da lista de erros) comparados com ${frases.length} frases de teste`;
  return { ok: conflitos.length === 0, conflitos, texto: conflitos.length ? `FALHOU: ${base}: ${conflitos.length} sobreposição(ões)` : `OK: ${base}: nenhuma sobreposição` };
}

// ---------- rodando sozinho ----------
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) rodar();
function rodar() {
  const aqui = dirname(fileURLToPath(import.meta.url));
  const frases = lerCsv(readFileSync(join(aqui, 'frases.csv'), 'utf8'));
  const r = resumoDaVerificacao(frases);
  console.log(`Verificação de sobreposição: ${r.texto}`);
  for (const c of r.conflitos) console.log(`  - ${c.id} "${c.frase}"\n    × ${c.onde}: "${c.exemplo}"\n    motivo: ${c.motivo}`);
  process.exit(r.ok ? 0 : 1);
}
