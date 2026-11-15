// Testes da avaliação (sem internet): rode com "npm run test:eval".
// Conferem (1) que o eval/frases.csv está certo e (2) que a CONTA de pontos e o relatório fazem o que dizem.
// Sem isso, um corretor torto geraria números tortos.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { TIPOS } from '../coach/base.js';
import { PERFIS } from '../coach/index.js';
import { achar, lerCsv, lerResposta, mediana, normalizar, percentil, pontuarFrase, resumir, wilson } from '../eval/pontuar.js';
import { gerarMarkdown, proporcao } from '../eval/relatorio.js';
import { exemplosDoPrompt, resumoDaVerificacao, verificarSobreposicao } from '../eval/sobreposicao.js';
import { PROMPT_GENERICO } from '../eval/prompt-generico.js';

let failed = 0;
const t = (name, ok, extra = '') => {
  console.log(`${ok ? '✓' : '✗'} ${name}${ok ? '' : ` ${extra}`}`);
  if (!ok) failed++;
};
const perto = (a, b, folga = 0.002) => Math.abs(a - b) <= folga;

// ---------- 1. o CSV ----------
const frases = lerCsv(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'eval', 'frases.csv'), 'utf8'));
const erros = frases.filter((f) => f.tem_erro === 'sim');
const corretas = frases.filter((f) => f.tem_erro === 'nao');
t('80 frases: 60 com erro e 20 corretas', frases.length === 80 && erros.length === 60 && corretas.length === 20, `${frases.length}/${erros.length}/${corretas.length}`);
t('ids únicos (f01 a f80)', new Set(frases.map((f) => f.id)).size === 80 && frases.every((f, i) => f.id === `f${String(i + 1).padStart(2, '0')}`));
t('nenhuma frase repetida', new Set(frases.map((f) => normalizar(f.frase))).size === 80);
t('níveis válidos e os três presentes', frases.every((f) => ['iniciante', 'intermediário', 'avançado'].includes(f.nivel)) && new Set(frases.map((f) => f.nivel)).size === 3);
t('"na_lista" só tem sim ou nao', frases.every((f) => ['sim', 'nao'].includes(f.na_lista)));
t('as frases estão em estilo de fala: minúsculas e sem pontuação (só apóstrofo)', frases.every((f) => f.frase === f.frase.toLowerCase() && !/[.,;:!?"]/.test(f.frase)));

t('todo erro tem tipo válido', erros.every((f) => TIPOS.includes(f.tipo) && f.tipo !== 'outro'), erros.filter((f) => !TIPOS.includes(f.tipo)).map((f) => f.id).join(' '));
const porTipo = {};
for (const f of erros) porTipo[f.tipo] = (porTipo[f.tipo] ?? 0) + 1;
t('cada tipo de erro aparece pelo menos 4 vezes', TIPOS.filter((tipo) => tipo !== 'outro').every((tipo) => (porTipo[tipo] ?? 0) >= 4), JSON.stringify(porTipo));
const nLista = erros.filter((f) => f.na_lista === 'sim').length;
t('há erros da lista e de fora da lista (pelo menos 20 de cada)', nLista >= 20 && 60 - nLista >= 20, `${nLista} da lista`);
t('há frases corretas que usam padrões da lista e outras que não', corretas.filter((f) => f.na_lista === 'sim').length >= 5 && corretas.filter((f) => f.na_lista === 'nao').length >= 5);

t('o trecho errado de cada erro aparece na frase', erros.every((f) => achar(f.frase, f.trecho_errado)), erros.filter((f) => !achar(f.frase, f.trecho_errado)).map((f) => f.id).join(' '));
t('cada erro tem pelo menos uma correção esperada', erros.every((f) => f.esperado.split('|').map(normalizar).filter(Boolean).length >= 1));
t('a correção esperada é diferente da frase com erro', erros.every((f) => f.esperado.split('|').every((e) => normalizar(e) !== normalizar(f.frase))));
// a correção esperada só mexe no trecho errado: o começo e o fim da frase continuam iguais
const fora = erros.filter((f) => {
  const palavras = normalizar(f.frase).split(' ');
  const lugar = achar(f.frase, f.trecho_errado);
  const antes = palavras.slice(0, lugar.start).join(' ');
  const depois = palavras.slice(lugar.end).join(' ');
  return !f.esperado.split('|').map(normalizar).every((e) => e.startsWith(antes) && e.endsWith(depois));
});
t('a correção esperada só muda o trecho errado (o resto da frase fica igual)', fora.length === 0, fora.map((f) => f.id).join(' '));
t('as frases corretas não têm trecho nem correção esperada', corretas.every((f) => !f.trecho_errado && !f.esperado));

// nenhuma frase do eval pode ser igual (ou quase) a um exemplo do prompt: a MESMA verificação que o avaliar.js roda antes de chamar a Groq
const verif = resumoDaVerificacao(frases);
t('verificação de sobreposição: nenhum exemplo do prompt aparece nas 80 frases de teste', verif.ok, verif.conflitos.map((c) => `${c.id} × "${c.exemplo}" (${c.motivo})`).join(' | '));
t('a verificação olha todos os exemplos (frases dos alunos, trechos corrigidos e lista de erros)', exemplosDoPrompt().length >= 80 && exemplosDoPrompt().some((e) => e.tipo === 'frase') && exemplosDoPrompt().some((e) => e.onde.includes('erros-brasileiros')));

// ... e ela de fato PEGA sobreposição (testes com exemplos e frases inventados)
const ex = [
  { onde: 'teste', tipo: 'frase', texto: 'my brother has ten years and he plays soccer' },
  { onde: 'teste', tipo: 'trecho', texto: 'I have a doubt' },
  { onde: 'teste', tipo: 'trecho', texto: 'depend of' },
];
const f1 = (frase) => ({ id: 'z', frase });
t('pega: frase de teste com 5 palavras seguidas iguais a uma frase de exemplo', verificarSobreposicao([f1('well my brother has ten years old')], ex).length === 1);
t('pega: frase de teste quase igual (60% das palavras) a uma frase de exemplo', verificarSobreposicao([f1('ten years my brother has and soccer he plays')], ex).some((c) => c.motivo.includes('quase iguais')));
t('pega: trecho de exemplo de 4 palavras inteiro dentro da frase de teste', verificarSobreposicao([f1('sorry i have a doubt about this word')], ex).some((c) => c.motivo.includes('inteiro')));
t('ignora maiúscula e pontuação ao comparar', verificarSobreposicao([f1('Sorry, I HAVE A DOUBT!')], ex).length === 1);
t('NÃO barra: só o tipo do erro coincide (padrão de 1 a 3 palavras como "depend of")', verificarSobreposicao([f1('it depends of the weather tomorrow'), f1('i depend of my parents')], ex).length === 0);
t('NÃO barra: abertura comum com 4 palavras em comum não é cópia', verificarSobreposicao([f1('my brother has a new bike')], ex).length === 0);
t('NÃO barra: frases sem nada em comum', verificarSobreposicao([f1('the weather is nice today')], ex).length === 0);

t('o prompt genérico não tem regras, exemplos nem lista de erros', !/example|at most|typical|Brazilian speakers|beginner|advanced/i.test(PROMPT_GENERICO.replace('Brazilian Portuguese', '')));

// ---------- 2. a conta de pontos ----------
const caso = (frase, trecho, esperado, extra = {}) => ({ id: 'x', nivel: 'iniciante', frase, tem_erro: 'sim', trecho_errado: trecho, esperado, tipo: 'tempo verbal', na_lista: 'sim', ...extra });
const certa = (frase) => ({ id: 'y', nivel: 'iniciante', frase, tem_erro: 'nao', trecho_errado: '', esperado: '', tipo: 'correta', na_lista: 'nao' });
const resp = (correcoes) => JSON.stringify({ resposta: 'Nice!', correcoes, traducao: 'Legal!' });
const c = (original, corrigido) => ({ original, corrigido, tipo: 'tempo verbal', explicacao: 'x' });

const yest = caso('yesterday i go to the park with my dog', 'go', 'yesterday i went to the park with my dog');
let n = pontuarFrase(yest, resp([c('i go', 'i went')]));
t('acertou: detectou e a correção dá a frase esperada', n.detectado && n.certa && n.extras === 0 && n.jsonOk);
n = pontuarFrase(yest, resp([c('go', 'goes')]));
t('detectou o lugar certo mas corrigiu errado: detectado sim, correção certa não', n.detectado && !n.certa, n.aplicada);
n = pontuarFrase(yest, resp([c('my dog', 'our dog')]));
t('corrigiu em OUTRO lugar: não conta como detectado e vira "extra"', !n.detectado && !n.certa && n.extras === 1);
n = pontuarFrase(yest, resp([c('go', 'went'), c('my dog', 'our dog')]));
t('acerta o erro e mexe em outra parte: detectado sim, 1 extra', n.detectado && n.certa && n.extras === 1);
n = pontuarFrase(yest, resp([]));
t('não corrigiu nada: não detectou', !n.detectado && !n.certa && n.propostas === 0);
n = pontuarFrase(yest, resp([c('i goes', 'i went')]));
t('citou palavras que o aluno não disse: o servidor descarta e não conta', !n.detectado && n.descartadas === 1);
n = pontuarFrase(yest, 'isto não é json');
t('resposta que não é JSON: sem correção e marcada como JSON inválido', !n.detectado && !n.jsonOk);
n = pontuarFrase(yest, '{"resposta": "Nice!", "correcoes": [{"original": "go"');
t('JSON cortado no meio: inválido, sem correção', !n.detectado && !n.jsonOk);
n = pontuarFrase(yest, JSON.stringify({ reply: 'Nice!', correcoes: [c('go', 'went')] }));
t('formato antigo (sem "resposta") vale como inválido, como no servidor', !n.jsonOk && !n.detectado);
n = pontuarFrase(yest, `Aqui está: ${resp([c('go', 'went')])} Espero que ajude!`);
t('JSON com texto em volta continua sendo lido (como no servidor)', n.jsonOk && n.detectado && n.certa);

// duas correções DENTRO do mesmo trecho errado valem juntas (antes o script só aplicava a primeira)
const bola = caso('i like the football more than the basketball', 'the football more than the basketball', 'i like football more than basketball', { tipo: 'artigo' });
n = pontuarFrase(bola, resp([c('the football', 'football'), c('the basketball', 'basketball')]));
t('duas correções dentro do mesmo trecho errado: aplicadas juntas, certa e sem "extra"', n.detectado && n.certa && n.extras === 0, n.aplicada);
n = pontuarFrase(bola, resp([c('the football', 'football')]));
t('só uma das duas correções: detectou, mas a frase ainda não bate', n.detectado && !n.certa && n.aplicada === 'i like football more than the basketball', n.aplicada);

const itis = caso('is very cold today in my city', 'is very cold today', "it is very cold today in my city | it's very cold today in my city", { tipo: 'tradução literal' });
t('alternativas esperadas: "it\'s" vale', pontuarFrase(itis, resp([c('is very cold today', "it's very cold today")])).certa === true);
t('alternativas esperadas: "it is" vale', pontuarFrase(itis, resp([c('is very cold', 'it is very cold')])).certa === true);
t('uma correção diferente das alternativas não vale', pontuarFrase(itis, resp([c('is very cold today', 'was very cold today')])).certa === false);

const ok = certa('i am twenty years old and i live in recife');
t('frase correta, IA não corrigiu nada: sem falso alarme', pontuarFrase(ok, resp([])).falsoAlarme === false);
t('frase correta, IA "corrigiu": FALSO ALARME', pontuarFrase(ok, resp([c('live in recife', 'live in Recife City')])).falsoAlarme === true);
n = pontuarFrase(ok, resp([c('i am twenty', 'I am twenty.')]));
t('frase correta, "correção" que só muda maiúscula e pontuação: o servidor descarta, não é alarme', n.falsoAlarme === false && n.descartadas === 1);
t('frase correta, resposta quebrada: sem alarme', pontuarFrase(ok, 'lixo').falsoAlarme === false);

t('lerResposta separa propostas, aceitas e descartadas', (() => { const r = lerResposta(resp([c('go', 'went'), c('banana', 'maçã'), c('dog', 'dogs')]), yest.frase); return r.brutas === 3 && r.aceitas.length === 2 && r.descartadas === 1; })());
t('limite de 2 correções por resposta vale também na avaliação', lerResposta(resp([c('go', 'went'), c('park', 'parks'), c('dog', 'dogs')]), yest.frase).aceitas.length === 2);

// ---------- estatística ----------
const [wb, wa] = wilson(50, 100);
t('Wilson 95% de 50/100 ≈ 40,4% a 59,6%', perto(wb, 0.4038) && perto(wa, 0.5962), `${wb} ${wa}`);
const [w0b, w0a] = wilson(0, 20);
t('Wilson 0/20: começa em 0 e vai até ~16%', w0b === 0 && perto(w0a, 0.161, 0.005), `${w0b} ${w0a}`);
const [w1b, w1a] = wilson(20, 20);
t('Wilson 20/20: vai até 100%', w1a === 1 && perto(w1b, 0.839, 0.005), `${w1b} ${w1a}`);
t('Wilson sem frases devolve null', wilson(0, 0) === null);
t('mediana (ímpar e par) e lista vazia', mediana([5, 1, 3]) === 3 && mediana([4, 1, 3, 2]) === 2.5 && mediana([]) === null);
t('p95 de 1..100 é 95; de 1..20 é 19; de 1 número é ele mesmo', percentil(Array.from({ length: 100 }, (_, i) => i + 1), 95) === 95 && percentil(Array.from({ length: 20 }, (_, i) => i + 1), 95) === 19 && percentil([7], 95) === 7);

// ---------- resumo de uma rodada inteira (dados inventados só para o teste) ----------
const mini = [
  { ...yest, id: 'a1' },
  { ...yest, id: 'a2', na_lista: 'nao', nivel: 'avançado' },
  { ...itis, id: 'a3', na_lista: 'nao' },
  { ...certa('i agree with you'), id: 'b1' },
  { ...certa('my cat is white'), id: 'b2' },
];
const saidas = {
  a1: { raw: resp([c('go', 'went')]), ms: 800, usage: { prompt: 1500, completion: 150 } },
  a2: { raw: resp([]), ms: 1200, usage: { prompt: 1500, completion: 100 } },
  a3: { raw: resp([c('is very cold today', "it's very cold today")]), ms: 1000, usage: { prompt: 1500, completion: 130 } },
  b1: { raw: resp([c('agree', 'agrees')]), ms: 900, usage: { prompt: 1500, completion: 120 } },
  b2: { raw: resp([]), ms: 700, usage: { prompt: 1500, completion: 90 } },
};
const r = resumir(mini, saidas);
t('resumo: detecção 2/3, correção certa 2/2, falsos alarmes 1/2', r.deteccao.ok === 2 && r.deteccao.n === 3 && r.correcaoCerta.ok === 2 && r.correcaoCerta.n === 2 && r.falsosAlarmes.ok === 1 && r.falsosAlarmes.n === 2, JSON.stringify([r.deteccao, r.correcaoCerta, r.falsosAlarmes]));
t('resumo: da lista 1/1, fora da lista 1/2', r.lista.sim.ok === 1 && r.lista.sim.n === 1 && r.lista.nao.ok === 1 && r.lista.nao.n === 2, JSON.stringify(r.lista));
t('resumo: latência mediana 900 ms e média de tokens', r.latencia.mediana === 900 && r.tokens.prompt === 1500 && perto(r.tokens.resposta, 118, 0.01));
t('resumo: lista quem errou', r.falhas.naoDetectados.length === 1 && r.falhas.naoDetectados[0].linha.id === 'a2' && r.falhas.alarmes[0].linha.id === 'b1');
t('resumo: frases sem resposta ficam de fora das contas', resumir(mini, { a1: saidas.a1 }).respondidas === 1);

// ---------- relatório ----------
t('porcentagem com vírgula e intervalo', proporcao({ ok: 52, n: 60 }) .startsWith('52/60 = 86,7% (IC 95%:'));
t('sem dados: traço', proporcao({ ok: 0, n: 0 }) === '—');
const grupo = (id, titulo, temperatura, parcial) => ({ id, titulo, descricao: 'descrição da rodada', temperatura, rodadas: [{ prompt: 'especializado', modelo: 'openai/gpt-oss-120b', resumo: r, parcial }, { prompt: 'generico', modelo: 'openai/gpt-oss-20b', resumo: r, parcial: false }] });
const md = gerarMarkdown({
  grupos: [grupo('1', 'Rodada 1: antes das mudanças (temperatura 0,7)', 0.7, false), grupo('1b', 'Rodada 1b: antes (temperatura 0)', 0, false), grupo('2', 'Rodada 2: depois das mudanças (temperatura 0)', 0, true)],
  total: 80, data: '2026-01-01 00:00 (UTC)', hashes: { 1: { 'especializado iniciante': 'aaa11111' }, '1b': {}, 2: { 'especializado iniciante': 'bbb22222' } },
  sobreposicao: { ok: true, texto: 'OK: teste' },
});
t('relatório: traz as tabelas das rodadas com os títulos "Rodada 1" e "Rodada 2"', md.includes('### Rodada 1: antes') && md.includes('### Rodada 2: depois') && md.includes('### Rodada 1b'));
t('relatório: a Rodada 2 (a mais nova) vem antes da Rodada 1', md.indexOf('### Rodada 2') < md.indexOf('### Rodada 1:'));
t('relatório: tem o resumo "antes e depois" com uma coluna por rodada', md.includes('Resumo: antes e depois') && md.includes('detectou 2/3'));
t('relatório: avisa que as rodadas diferem em nível e temperatura (e aponta 3b × 3 como comparação limpa)', md.includes('Duas coisas diferem entre elas') && md.includes('Rodada 3b (antes) contra a Rodada 3 (depois)'));
t('relatório: rodada parcial é marcada e avisa no topo', md.includes('parcial: 5/80') && md.includes('rodadas parciais'));
t('relatório: mostra o resultado da verificação de sobreposição', md.includes('Verificação automática') && md.includes('OK: teste'));
t('relatório: explica os limites (uma execução, só texto, frases escritas por IA, padrões novos não medidos)', md.includes('Uma execução por configuração') && md.includes('Só texto') && md.includes('escritas por uma IA') && md.includes('subestimada') && md.includes('não mede se a IA os acerta'));
t('relatório: lista quem errou e mostra as assinaturas dos prompts', md.includes('`a2`') && md.includes('aaa11111') && md.includes('bbb22222'));
t('relatório: mostra 3 acertos e 3 erros do especializado', md.includes('**Acertos**') && md.includes('**Erros**'));

console.log(failed ? `\n${failed} teste(s) falharam.` : '\nTudo certo: os testes da avaliação passaram.');
process.exit(failed ? 1 : 0);
