// Testa as páginas do site (sem navegador): rodapé, aviso de voz e a página "Como o coach funciona".
// Rode com "npm run test:site". (O visual no celular e no computador é conferido olhando a tela.)
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { lerCsv, resumir } from '../eval/pontuar.js';
import { tabelaParaReadme } from '../eval/relatorio.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = join(ROOT, 'public');
const read = (p) => readFileSync(join(PUBLIC, p), 'utf8');
const results = [];
const check = (ok, text, detail = '') => results.push({ ok, text, detail });

const PAGES = ['index.html', 'sala.html', 'professor.html', 'como-funciona.html'];
const GITHUB = 'https://github.com/ArthurBenedett';
const LINKEDIN = 'https://linkedin.com/in/arthurbenedetti';

// ---------- rodapé em todas as telas ----------
for (const page of PAGES) {
  const html = read(page);
  const footer = html.match(/<footer class="site-foot">[\s\S]*?<\/footer>/)?.[0] ?? '';
  check(footer.includes('Feito por <b>Arthur Benedetti</b>'), `${page}: rodapé "Feito por Arthur Benedetti"`);
  check(footer.includes(`href="${GITHUB}"`) && footer.includes(`href="${LINKEDIN}"`), `${page}: rodapé com os links do GitHub e do LinkedIn`);
  const externos = [...footer.matchAll(/<a [^>]*href="https:[^>]*>/g)].map((m) => m[0]);
  check(externos.length === 2 && externos.every((a) => /target="_blank"/.test(a) && /rel="noopener noreferrer"/.test(a)), `${page}: links externos abrem em outra aba com noopener`);
  check(footer.includes('href="/como-funciona.html"'), `${page}: rodapé leva para "Como o coach funciona"`);
  check((html.match(/<footer class="site-foot">/g) ?? []).length === 1, `${page}: um rodapé só`);
}

// ---------- aviso de navegador sem voz ----------
const NEEDS = { 'index.html': 'recognition', 'sala.html': 'recognition', 'como-funciona.html': 'recognition', 'professor.html': 'synthesis' };
for (const [page, needs] of Object.entries(NEEDS)) {
  const html = read(page);
  const tag = html.match(/<div id="support-banner"[^>]*>/)?.[0] ?? '';
  check(tag.includes(`data-needs="${needs}"`) && /\bhidden\b/.test(tag) && tag.includes('role="alert"'), `${page}: aviso de voz existe, começa escondido e é anunciado a leitores de tela (${needs})`);
  check(/<script src="\/js\/support\.js"><\/script>/.test(html), `${page}: carrega o support.js`);
  const aviso = html.match(/<div id="support-banner"[\s\S]*?<\/div>/)?.[0] ?? '';
  check(aviso.includes('Google Chrome'), `${page}: o aviso recomenda o Google Chrome`);
}

// o support.js de verdade, rodando com um "navegador" falso
function rodarSupport({ recognition, webkit, synthesis, needs }) {
  const banner = { hidden: true, dataset: { needs } };
  const janela = {};
  if (recognition) janela.SpeechRecognition = function () {};
  if (webkit) janela.webkitSpeechRecognition = function () {};
  if (synthesis) janela.speechSynthesis = {};
  const contexto = { window: janela, document: { getElementById: (id) => (id === 'support-banner' ? banner : null) } };
  vm.runInNewContext(`${readFileSync(join(PUBLIC, 'js/support.js'), 'utf8')}`, { ...contexto, ...janela, window: janela }, {});
  return banner.hidden;
}
// "'speechSynthesis' in window" precisa olhar o objeto window falso
const supportSrc = read('js/support.js');
check(supportSrc.includes("'speechSynthesis' in window") && supportSrc.includes('webkitSpeechRecognition'), 'support.js olha SpeechRecognition, webkitSpeechRecognition e speechSynthesis');
check(rodarSupport({ needs: 'recognition' }) === false, 'Sem voz (Firefox, por exemplo): o aviso APARECE');
check(rodarSupport({ webkit: true, needs: 'recognition' }) === true, 'Com webkitSpeechRecognition (Chrome): o aviso fica escondido');
check(rodarSupport({ recognition: true, needs: 'recognition' }) === true, 'Com SpeechRecognition: o aviso fica escondido');
check(rodarSupport({ synthesis: true, needs: 'synthesis' }) === true, 'Professor com síntese de voz: o aviso fica escondido');
check(rodarSupport({ webkit: true, needs: 'synthesis' }) === false, 'Professor sem síntese de voz: o aviso APARECE');

// ---------- a página "Como o coach funciona" ----------
const about = read('como-funciona.html');
check(!/<script(?![^>]*\ssrc=)[^>]*>/i.test(about), 'Como o coach funciona: nenhum script dentro do HTML (a CSP só aceita arquivos do próprio site)');
check(!/\sstyle="/i.test(about) && !/<style/i.test(about) && !/\son[a-z]+="/i.test(about), 'Como o coach funciona: sem estilo nem evento escritos dentro do HTML');
for (const trecho of ['O caminho de uma frase', 'As regras do coach', 'Medi se funciona', 'Limites e privacidade', 'Você fala', 'O navegador transcreve', 'O coach especializado responde', 'Você recebe a correção']) {
  check(about.includes(trecho), `Como o coach funciona: tem "${trecho}"`);
}
check(!/treinad[oa]\b(?! não)/i.test(about.replace('Especializado, não treinado', '')), 'Como o coach funciona: não chama o coach de "treinado" (é especializado/configurado)');
// tudo que a página pede existe em public/
const pedidos = [...about.matchAll(/(?:href|src)="(\/[^"#?]*)"/g)].map((m) => m[1]).filter((p) => p !== '/');
check(pedidos.length > 0 && pedidos.every((p) => existsSync(join(PUBLIC, p))), 'Como o coach funciona: todo arquivo que a página usa existe', pedidos.filter((p) => !existsSync(join(PUBLIC, p))).join(', '));

// ---------- a tabela da página vem do script de avaliação ----------
const dados = JSON.parse(read('data/avaliacao.json'));
check(dados.rodada === '3' && dados.temperatura === 0 && dados.nivel === 'intermediário', 'avaliacao.json: é a Rodada 3 (nível intermediário, temperatura 0)');
check(dados.configs.length === 4 && new Set(dados.configs.map((c) => `${c.prompt}|${c.modelo}`)).size === 4, 'avaliacao.json: 4 configurações (especializado/genérico × 2 modelos)');
check(dados.configs.every((c) => ['detectou', 'correcaoCerta', 'falsosAlarmes', 'descartadas'].every((k) => Number.isInteger(c[k].ok) && c[k].ok >= 0 && c[k].ok <= c[k].n)), 'avaliacao.json: todo número é inteiro e "ok" nunca passa do total');
// recalcula a partir das respostas guardadas: os números da página são exatamente os do script
const frases = lerCsv(readFileSync(join(ROOT, 'eval', 'frases.csv'), 'utf8'));
check(dados.frases.total === frases.length && dados.frases.comErro === frases.filter((f) => f.tem_erro === 'sim').length, 'avaliacao.json: o número de frases bate com eval/frases.csv');
let batem = 0;
let conferidas = 0;
for (const c of dados.configs) {
  const arquivo = join(ROOT, 'eval', 'saidas', 'rodada3', `${c.prompt}__openai-${c.modelo}.jsonl`);
  if (!existsSync(arquivo)) continue;
  const saidas = {};
  for (const linha of readFileSync(arquivo, 'utf8').split('\n')) if (linha.trim()) { const item = JSON.parse(linha); saidas[item.id] = item; }
  const r = resumir(frases, saidas);
  conferidas++;
  if (r.deteccao.ok === c.detectou.ok && r.correcaoCerta.ok === c.correcaoCerta.ok && r.falsosAlarmes.ok === c.falsosAlarmes.ok && r.descartadas.ok === c.descartadas.ok) batem++;
}
check(conferidas === 4 && batem === 4, 'avaliacao.json: os números batem com o que se recalcula das respostas guardadas em eval/saidas/rodada3', `${batem}/${conferidas} configurações conferidas`);

// ---------- a tabela do README é a mesma ----------
const readme = readFileSync(join(ROOT, 'README.md'), 'utf8').replaceAll('\r\n', '\n');
const entre = readme.match(/<!-- AVALIACAO:INICIO -->\n([\s\S]*?)\n<!-- AVALIACAO:FIM -->/)?.[1] ?? '';
check(entre === tabelaParaReadme(dados), 'README: a tabela de avaliação é exatamente a do avaliacao.json (reescrita pelo script, não digitada)');
check(['O problema', 'Como funciona', 'Arquitetura', 'Decisões técnicas', 'Como medi se funciona', 'Como rodar no seu computador', 'Limites', 'Privacidade'].every((t) => readme.includes(`## ${t}`) || readme.includes(`### ${t}`)), 'README: tem problema, como funciona, arquitetura, decisões, avaliação, como rodar, limites e privacidade');
check(readme.includes('```mermaid') && readme.includes('.env.example') && !/treinad[oa](?! )/.test(readme.replace(/Não é um modelo treinado/, '')), 'README: tem o diagrama (Mermaid), cita o .env.example e não chama o coach de "treinado"');

// ---------- tudo certo? ----------
let falhas = 0;
for (const r of results) {
  if (!r.ok) falhas++;
  console.log(`${r.ok ? '✓' : '✗'} ${r.text}${r.ok || !r.detail ? '' : `\n    ${r.detail}`}`);
}
console.log(falhas ? `\n${falhas} teste(s) falharam.` : `\nTudo certo: ${results.length} verificações do site passaram.`);
process.exit(falhas ? 1 : 0);
