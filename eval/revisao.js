// Gera eval/revisao-frases.md: as 80 frases da avaliação em tabelas fáceis de ler, para você REVISAR antes de rodar de novo.
//   node eval/revisao.js
// Se você mudar algo no eval/frases.csv, rode de novo para atualizar esta página.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { lerCsv } from './pontuar.js';

const AQUI = dirname(fileURLToPath(import.meta.url));
const frases = lerCsv(readFileSync(join(AQUI, 'frases.csv'), 'utf8'));
const erros = frases.filter((f) => f.tem_erro === 'sim');
const corretas = frases.filter((f) => f.tem_erro === 'nao');
const lista = (f) => (f.na_lista === 'sim' ? 'sim' : 'não');

// o trecho errado fica em **negrito** dentro da frase
const comDestaque = (frase, trecho) => {
  const i = frase.indexOf(trecho);
  return i === -1 ? frase : `${frase.slice(0, i)}**${trecho}**${frase.slice(i + trecho.length)}`;
};

const tabelaErros = [
  '| id | nível | frase (o erro em **negrito**) | como fica certo (alternativas separadas por " \\| ") | tipo | padrão está na lista do prompt? |',
  '| --- | --- | --- | --- | --- | --- |',
  ...erros.map((f) => `| ${f.id} | ${f.nivel} | ${comDestaque(f.frase, f.trecho_errado)} | ${f.esperado.replace(/\|/g, '\\|')} | ${f.tipo} | ${lista(f)} |`),
].join('\n');

const tabelaCorretas = [
  '| id | nível | frase (já está correta) | usa, certo, um padrão da lista? |',
  '| --- | --- | --- | --- |',
  ...corretas.map((f) => `| ${f.id} | ${f.nivel} | ${f.frase} | ${lista(f)} |`),
].join('\n');

writeFileSync(join(AQUI, 'revisao-frases.md'), `# Revisão das 80 frases da avaliação

**Este arquivo é para você conferir.** As frases e as correções esperadas foram escritas por uma IA (Claude), e a nota do coach depende de elas estarem certas.

Para cada linha, pergunte:
1. A frase tem **mesmo** esse erro, e é um erro que brasileiros cometem?
2. A coluna "como fica certo" está correta? Falta alguma **outra correção boa** que deveria ser aceita? (Se faltar, a IA é marcada como errada sem merecer.)
3. As frases corretas estão mesmo corretas e naturais?

Se achar algo, me diga o id (por exemplo "f46: aceitar também X"). Eu ajusto o \`eval/frases.csv\` e refaço a conta.

## 60 frases com um erro

${tabelaErros}

## 20 frases corretas (servem para medir falso alarme)

${tabelaCorretas}
`);
console.log(`Gerado eval/revisao-frases.md (${erros.length} com erro, ${corretas.length} corretas).`);
