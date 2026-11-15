// Avaliação do coach: roda as frases de eval/frases.csv nas combinações (prompt × modelo), guarda a resposta crua de cada
// chamada em eval/saidas/ e gera eval/resultados.md.
//
//   node --env-file=.env eval/avaliar.js                       roda a Rodada 2 inteira (4 configurações) e gera o resultados.md
//   node --env-file=.env eval/avaliar.js --limite 5            só as 5 primeiras frases (teste de ritmo)
//   node --env-file=.env eval/avaliar.js --prompt especializado --modelo openai/gpt-oss-120b
//   node eval/avaliar.js --so-pontuar                          não chama a Groq: só refaz as contas e o resultados.md
//
// RODADAS: a 1 e a 1b usam o prompt ANTIGO (o texto exato está guardado em eval/prompts/rodada1.json, então elas podem continuar
// de onde pararam mesmo depois de o prompt ter mudado). A 2 usa o prompt de hoje.
// Pode ser interrompido e rodado de novo: o que já foi respondido fica em eval/saidas/rodadaN/*.jsonl e não é repetido.
// A chamada à Groq usa o MESMO corpo de pedido da produção (lib/providers.js), só que lendo também os tokens e o tempo.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildSystemPrompt } from '../lib/coach.js';
import { PROMPT_GENERICO } from './prompt-generico.js';
import { lerCsv, resumir } from './pontuar.js';
import { gerarMarkdown, nomeDaRodada, tabelaParaReadme } from './relatorio.js';
import { resumoDaVerificacao } from './sobreposicao.js';

const AQUI = dirname(fileURLToPath(import.meta.url));
const SAIDAS = join(AQUI, 'saidas');
const PROMPTS = join(AQUI, 'prompts');
const URL_GROQ = 'https://api.groq.com/openai/v1/chat/completions';
const MODELOS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
const NIVEIS = { iniciante: 'beginner', 'intermediário': 'intermediate', 'avançado': 'advanced' };
const MAX_TOKENS = 500; // igual à produção (lib/providers.js)

const RODADAS = [
  { id: '1', dir: 'rodada1', temperatura: 0.7, promptFixo: true, promptsArquivo: 'rodada1.json',
    titulo: 'Rodada 1: antes das mudanças (temperatura 0,7)',
    descricao: 'Prompt **antigo** (intermediário com explicação em português, sem os 4 exemplos novos), temperatura 0,7 (a da conversa do site).' },
  { id: '2', dir: 'rodada2', temperatura: 0, promptFixo: false, promptsArquivo: 'rodada2.json',
    titulo: 'Rodada 2: depois das mudanças (temperatura 0)',
    descricao: 'Prompt **novo**: intermediário com explicação em inglês simples + tradução curta em português, e exemplos novos de "make a question", "went in the party", "differents" e "push". Cada frase recebe o prompt do **seu próprio nível**.' },
  // Rodadas 3 e 3b: como o briefing pede, as 80 frases TODAS no nível intermediário e com temperatura 0.
  // O prompt genérico não depende de nível (nem de prompt antigo/novo): as respostas dele foram copiadas da Rodada 2 (mesmo pedido, mesma temperatura).
  { id: '3b', dir: 'rodada3b', temperatura: 0, promptFixo: true, promptsArquivo: 'rodada1.json', nivel: 'intermediário',
    titulo: 'Rodada 3b: prompt antigo, todas no nível intermediário (temperatura 0)',
    descricao: 'Prompt **antigo** (explicação em português no intermediário, sem os 4 exemplos novos), **todas as 80 frases com o prompt do nível intermediário**, temperatura 0. É o "antes" comparável com a Rodada 3. O prompt genérico não depende de nível: as respostas dele são as mesmas da Rodada 2 (mesmo pedido).' },
  { id: '3', dir: 'rodada3', temperatura: 0, promptFixo: false, promptsArquivo: 'rodada3.json', nivel: 'intermediário',
    titulo: 'Rodada 3: prompt novo, todas no nível intermediário (temperatura 0)',
    descricao: 'Prompt **novo**, **todas as 80 frases com o prompt do nível intermediário** e temperatura 0, como o briefing pede ("4 configurações, no nível intermediário"). O prompt genérico não depende de nível: as respostas dele são as mesmas da Rodada 2 (mesmo pedido).' },
];

// ---------- opções ----------
const args = process.argv.slice(2);
const opcao = (nome, padrao) => { const i = args.indexOf(`--${nome}`); return i === -1 ? padrao : args[i + 1]; };
const soPontuar = args.includes('--so-pontuar');
const limite = Number(opcao('limite', 0)) || 0;
const orcamentoTpm = Number(opcao('tpm', 6000)); // a Groq grátis aceita 8.000 por minuto; usamos ~75% para sobrar para o site
const filtroPrompt = opcao('prompt', 'todos');
const filtroModelo = opcao('modelo', 'todos');
const idRodada = opcao('rodada', '2');

// ---------- prompts de HOJE ----------
const nivelDe = (rodada, linha) => rodada.nivel ?? linha.nivel; // rodadas 3 e 3b: sempre o intermediário
const sistemaDeHoje = (rodada, prompt, linha) => (prompt === 'generico' ? PROMPT_GENERICO : buildSystemPrompt(NIVEIS[nivelDe(rodada, linha)], { voice: true }));
const hash = (texto) => createHash('sha256').update(texto).digest('hex').slice(0, 8);
function promptsDeHoje() {
  const textos = {
    'especializado iniciante': buildSystemPrompt('beginner', { voice: true }),
    'especializado intermediário': buildSystemPrompt('intermediate', { voice: true }),
    'especializado avançado': buildSystemPrompt('advanced', { voice: true }),
    genérico: PROMPT_GENERICO,
  };
  return Object.fromEntries(Object.entries(textos).map(([nome, texto]) => [nome, { hash: hash(texto), texto }]));
}
// o texto de cada prompt fica guardado em eval/prompts/ (dá para conferir exatamente o que foi enviado)
function guardarPromptsDeHoje(rodada) {
  mkdirSync(PROMPTS, { recursive: true });
  writeFileSync(join(PROMPTS, rodada.promptsArquivo), JSON.stringify({ nota: `Prompts usados na ${rodada.titulo.split(':')[0]}.`, prompts: promptsDeHoje() }, null, 1));
}
// o prompt que a rodada usa: o de HOJE, ou (rodadas 1 e 1b) o texto guardado em eval/prompts/
let guardados = null;
function sistemaDaRodada(rodada, prompt, linha) {
  if (!rodada.promptFixo) return sistemaDeHoje(rodada, prompt, linha);
  guardados ??= JSON.parse(readFileSync(join(PROMPTS, rodada.promptsArquivo), 'utf8')).prompts;
  return (prompt === 'generico' ? guardados['genérico'] : guardados[`especializado ${nivelDe(rodada, linha)}`]).texto;
}
function assinaturasDaRodada(rodada) {
  const arquivo = join(PROMPTS, rodada.promptsArquivo);
  if (!existsSync(arquivo)) return {};
  const { prompts } = JSON.parse(readFileSync(arquivo, 'utf8'));
  return Object.fromEntries(Object.entries(prompts).map(([nome, p]) => [nome, p.hash]));
}

// ---------- guardar / ler as respostas ----------
const arquivoDaConfig = (rodada, config) => join(SAIDAS, rodada.dir, `${config.prompt}__${config.modelo.replace('/', '-')}.jsonl`);
function lerSaidas(rodada, config, frases) {
  const mapa = {};
  const arquivo = arquivoDaConfig(rodada, config);
  if (!existsSync(arquivo)) return mapa;
  for (const linha of readFileSync(arquivo, 'utf8').split('\n')) {
    if (!linha.trim()) continue;
    let item;
    try { item = JSON.parse(linha); } catch { continue; }
    const frase = frases.find((f) => f.id === item.id);
    if (!frase || (item.fh && item.fh !== hash(frase.frase))) continue; // a frase mudou: a resposta antiga não vale
    // só vale se foi gerada com o prompt DA RODADA (o de hoje, ou o antigo guardado em eval/prompts/)
    if (item.ph === hash(sistemaDaRodada(rodada, config.prompt, frase))) mapa[item.id] = item;
  }
  return mapa;
}

// ---------- ritmo: respeita o limite de tokens por minuto ----------
const janela = []; // { t, tokens } do último minuto (tokens de verdade, informados pela Groq)
const dorme = (segundos) => new Promise((ok) => setTimeout(ok, segundos * 1000));
const usadoNoUltimoMinuto = () => {
  const corte = Date.now() - 60_000;
  while (janela.length && janela[0].t < corte) janela.shift();
  return janela.reduce((soma, x) => soma + x.tokens, 0);
};
async function esperarVaga(pedido) {
  for (;;) {
    const usado = usadoNoUltimoMinuto();
    if (usado + pedido <= orcamentoTpm || !janela.length) return;
    const espera = Math.max(1, (janela[0].t + 60_000 - Date.now()) / 1000 + 0.5);
    await dorme(Math.min(espera, 30));
  }
}

class CotaDoDia extends Error {}

async function chamarGroq(chave, modelo, temperatura, system, frase) {
  const corpo = {
    model: modelo,
    max_completion_tokens: MAX_TOKENS,
    temperature: temperatura,
    response_format: { type: 'json_object' },
    ...(modelo.includes('gpt-oss') && { reasoning_effort: 'low' }),
    messages: [{ role: 'system', content: system }, { role: 'user', content: frase }],
  };
  const estimativa = Math.ceil((system.length + frase.length) / 4) + MAX_TOKENS;
  for (let tentativa = 1; tentativa <= 8; tentativa++) {
    await esperarVaga(estimativa);
    const t0 = performance.now();
    let res;
    try {
      res = await fetch(URL_GROQ, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${chave}` }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(40_000) });
    } catch {
      await dorme(3 * tentativa);
      continue;
    }
    const ms = performance.now() - t0;
    const dados = await res.json().catch(() => ({}));
    if (res.ok) {
      const uso = dados.usage ?? {};
      janela.push({ t: Date.now(), tokens: uso.total_tokens ?? estimativa });
      return { raw: dados.choices?.[0]?.message?.content ?? '', ms, usage: { prompt: uso.prompt_tokens, completion: uso.completion_tokens, total: uso.total_tokens }, tentativas: tentativa };
    }
    const mensagem = String(dados?.error?.message ?? '');
    if (res.status === 429) {
      if (/per day|\(RPD\)|\(TPD\)/i.test(mensagem)) throw new CotaDoDia(mensagem.replace(/org_\w+/g, 'org_X').slice(0, 200));
      const espera = Number(res.headers.get('retry-after')) || 10;
      console.log(`    limite por minuto da Groq: esperando ${Math.ceil(espera + 1)} s (tentativa ${tentativa})`);
      await dorme(espera + 1);
      continue;
    }
    if (res.status >= 500) { await dorme(3 * tentativa); continue; }
    // 400 e outros: não adianta repetir. Fica registrado como "sem resposta".
    return { erro: `HTTP ${res.status}: ${mensagem.replace(/org_\w+/g, 'org_X').slice(0, 160)}`, ms, tentativas: tentativa };
  }
  return { erro: 'sem resposta depois de várias tentativas', tentativas: 8 };
}

// ---------- principal ----------
const frases = lerCsv(readFileSync(join(AQUI, 'frases.csv'), 'utf8'));

// 1) verificação automática: nenhum exemplo do prompt pode aparecer nas frases de teste (se aparecer, PARA aqui)
const sobreposicao = resumoDaVerificacao(frases);
console.log(`Verificação de sobreposição entre os exemplos do prompt e as frases de teste: ${sobreposicao.texto}`);
if (!sobreposicao.ok) {
  for (const c of sobreposicao.conflitos) console.error(`  - ${c.id} "${c.frase}" × ${c.onde}: "${c.exemplo}" (${c.motivo})`);
  console.error('\nParei: tire a sobreposição (mude o exemplo do prompt ou a frase de teste) e rode de novo. Nenhuma chamada à Groq foi feita.');
  process.exit(1);
}

const configs = [];
for (const modelo of MODELOS) for (const prompt of ['especializado', 'generico']) configs.push({ prompt, modelo });

// 2) chamar a Groq (só a rodada atual, e só se não for --so-pontuar)
const rodadaAtual = RODADAS.find((r) => r.id === idRodada);
if (!rodadaAtual) { console.error(`Rodada "${idRodada}" não existe. Use: ${RODADAS.map((r) => r.id).join(', ')}.`); process.exit(1); }
if (!rodadaAtual.promptFixo) guardarPromptsDeHoje(rodadaAtual);

if (!soPontuar) {
  const chave = process.env.GROQ_API_KEY;
  if (!chave || chave === 'cole_sua_chave_aqui') { console.error('Falta GROQ_API_KEY (rode com: node --env-file=.env eval/avaliar.js).'); process.exit(1); }
  mkdirSync(join(SAIDAS, rodadaAtual.dir), { recursive: true });
  const alvo = limite ? frases.slice(0, limite) : frases;
  const escolhidas = configs.filter((c) => (filtroPrompt === 'todos' || c.prompt === filtroPrompt) && (filtroModelo === 'todos' || c.modelo === filtroModelo));
  try {
    for (const config of escolhidas) {
      const feitas = lerSaidas(rodadaAtual, config, frases);
      const faltam = alvo.filter((f) => !feitas[f.id]);
      console.log(`\n== ${rodadaAtual.titulo.split(':')[0]} · ${nomeDaRodada(config)}: ${alvo.length - faltam.length}/${alvo.length} já feitas, ${faltam.length} a fazer`);
      let n = 0;
      for (const linha of faltam) {
        n++;
        const system = sistemaDaRodada(rodadaAtual, config.prompt, linha);
        const r = await chamarGroq(chave, config.modelo, rodadaAtual.temperatura, system, linha.frase);
        if (r.erro) { console.log(`  ${linha.id} SEM RESPOSTA: ${r.erro}`); continue; }
        appendFileSync(arquivoDaConfig(rodadaAtual, config), JSON.stringify({ id: linha.id, ph: hash(system), fh: hash(linha.frase), raw: r.raw, ms: Math.round(r.ms), usage: r.usage, tentativas: r.tentativas, ts: new Date().toISOString() }) + '\n');
        console.log(`  ${linha.id} (${n}/${faltam.length}) ${Math.round(r.ms)} ms, ${r.usage.total} tokens, janela ${usadoNoUltimoMinuto()}/${orcamentoTpm}`);
      }
    }
  } catch (err) {
    if (!(err instanceof CotaDoDia)) throw err;
    console.error(`\nA cota DIÁRIA da Groq acabou (${err.message}). O que foi feito está salvo: rode de novo amanhã para continuar de onde parou.`);
  }
}

// 3) contas e relatório (sempre, com o que existe nas pastas)
const grupos = [];
const hashes = {};
for (const rodada of RODADAS) {
  const rodadas = [];
  for (const config of configs) {
    const saidas = lerSaidas(rodada, config, frases);
    if (!Object.keys(saidas).length) continue;
    rodadas.push({ ...config, resumo: resumir(frases, saidas), parcial: Object.keys(saidas).length < frases.length });
  }
  if (!rodadas.length) continue;
  grupos.push({ id: rodada.id, titulo: rodada.titulo, descricao: rodada.descricao, temperatura: rodada.temperatura, rodadas });
  hashes[rodada.id] = assinaturasDaRodada(rodada);
}
if (!grupos.length) { console.log('Nenhuma resposta guardada ainda: nada para calcular.'); process.exit(0); }
const md = gerarMarkdown({ grupos, total: frases.length, data: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' (UTC)', hashes, sobreposicao });
writeFileSync(join(AQUI, 'resultados.md'), md);
console.log(`\nGerado eval/resultados.md com ${grupos.length} rodada(s): ${grupos.map((g) => g.id).join(', ')}.`);

// 4) a página "Como o coach funciona" mostra a tabela resumida da Rodada 3 (a do briefing: 4 configurações, nível intermediário,
//    temperatura 0). Os números vêm daqui, do mesmo cálculo do resultados.md: nada digitado à mão na página.
const principal = grupos.find((g) => g.id === '3');
if (principal && principal.rodadas.every((r) => !r.parcial)) {
  const comErro = frases.filter((f) => f.tem_erro === 'sim').length;
  const dados = {
    gerado: new Date().toISOString(),
    rodada: principal.id,
    titulo: principal.titulo,
    temperatura: principal.temperatura,
    nivel: 'intermediário',
    frases: { total: frases.length, comErro, corretas: frases.length - comErro },
    configs: principal.rodadas.map((r) => ({
      prompt: r.prompt,
      modelo: r.modelo.replace('openai/', ''),
      producao: r.modelo === MODELOS[0],
      detectou: { ok: r.resumo.deteccao.ok, n: r.resumo.deteccao.n },
      correcaoCerta: { ok: r.resumo.correcaoCerta.ok, n: r.resumo.correcaoCerta.n },
      falsosAlarmes: { ok: r.resumo.falsosAlarmes.ok, n: r.resumo.falsosAlarmes.n },
      descartadas: { ok: r.resumo.descartadas.ok, n: r.resumo.descartadas.n },
      latenciaMedianaMs: Math.round(r.resumo.latencia.mediana),
    })),
  };
  const pastaDados = join(AQUI, '..', 'public', 'data');
  mkdirSync(pastaDados, { recursive: true });
  writeFileSync(join(pastaDados, 'avaliacao.json'), JSON.stringify(dados, null, 1));
  console.log('Gerado public/data/avaliacao.json (tabela da página "Como o coach funciona").');

  // a tabela do README.md fica entre dois marcadores e é reescrita com os mesmos números
  const arquivoReadme = join(AQUI, '..', 'README.md');
  const marcadores = /<!-- AVALIACAO:INICIO -->[\s\S]*?<!-- AVALIACAO:FIM -->/;
  if (existsSync(arquivoReadme)) {
    const texto = readFileSync(arquivoReadme, 'utf8');
    if (marcadores.test(texto)) {
      writeFileSync(arquivoReadme, texto.replace(marcadores, () => `<!-- AVALIACAO:INICIO -->
${tabelaParaReadme(dados)}
<!-- AVALIACAO:FIM -->`));
      console.log('Atualizada a tabela de avaliação do README.md.');
    }
  }
}
