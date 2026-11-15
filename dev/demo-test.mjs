// Testa o modo demonstração sem internet e sem gastar a IA: rode com "npm run test:demo".
// A IA é SIMULADA (conta quantas vezes foi chamada), então dá para provar que as cotas realmente barram antes de gastar.
process.env.PROVIDER = 'groq';
process.env.GROQ_API_KEY = 'chave_falsa_para_teste';
process.env.ACCESS_CODE = 'codigo-de-teste-123';
process.env.VERCEL = '';
delete process.env.DEMO_MODE;
for (const name of ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_URL', 'KV_REST_API_TOKEN']) delete process.env[name];

const { handleChat } = await import('../lib/chat-handler.js');
const { handleCheck } = await import('../lib/check-handler.js');
const { consumeDemo, demoKeys, demoStatus, spClock, demoConfig } = await import('../lib/demo.js');
const { resetStoreForTests } = await import('../lib/store.js');

const results = [];
const check = (ok, text, detail = '') => results.push({ ok, text, detail });

// ---------- IA simulada ----------
let aiCalls = 0;
let lastBody = null;
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (!String(url).includes('api.groq.com')) return realFetch(url, init);
  aiCalls++;
  lastBody = JSON.parse(init.body);
  const text = lastBody.messages.at(-1).content;
  const reply = { resposta: 'Nice! What about you?', correcoes: [], traducao: 'Legal!', pontuado: text };
  return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(reply) } }] }), { status: 200 });
};

const CODE = process.env.ACCESS_CODE;
const send = (path, body, { ip = '10.9.0.1', code, headers = {}, method = 'POST' } = {}) => {
  const h = { 'content-type': 'application/json', host: 'localhost', 'x-real-ip': ip, ...(code ? { 'x-access-code': code } : {}), ...headers };
  const handler = path.startsWith('/api/check') ? handleCheck : handleChat;
  return handler(new Request(`http://localhost${path}`, { method, headers: h, body: method === 'POST' ? JSON.stringify(body) : undefined }));
};
const chat = (text, opts) => send('/api/chat', { messages: [{ role: 'user', content: text }], level: 'beginner' }, opts);
const status = async (ip, extra = {}) => { const r = await send('/api/chat?status=1', undefined, { ip, method: 'GET', ...extra }); return { status: r.status, data: await r.json() }; };
const read = async (res) => ({ status: res.status, data: await res.json(), retry: res.headers.get('retry-after') });
const fresh = (env = {}) => {
  resetStoreForTests(); // zera os contadores
  for (const key of ['DEMO_MODE', 'DEMO_IP_HOURLY', 'DEMO_IP_DAILY', 'DEMO_DAILY_LIMIT']) delete process.env[key];
  Object.assign(process.env, env);
};

try {
  // ---------- A. demo desligado: tudo como antes ----------
  fresh();
  let r = await read(await chat('hello', { ip: '10.9.1.1' }));
  check(r.status === 401 && r.data.code === 'access_required', 'Demo desligado: sem código de acesso continua bloqueado (401)');
  r = await status('10.9.1.1');
  check(r.status === 200 && r.data.demo.enabled === false, 'Demo desligado: a consulta de status responde "desligado" sem pedir código');
  const before = aiCalls;
  r = await read(await chat('hello', { ip: '10.9.1.1', code: CODE }));
  check(r.status === 200 && aiCalls === before + 1 && !('demo' in r.data), 'Demo desligado: com o código certo funciona e a resposta não tem o campo "demo"');
  for (const value of ['off', '', '0', 'false', 'talvez']) {
    fresh({ DEMO_MODE: value });
    check(demoConfig().enabled === false, `DEMO_MODE="${value}" não liga o demo (só "on" liga)`);
  }
  fresh({ DEMO_MODE: 'ON' });
  check(demoConfig().enabled === true, 'DEMO_MODE="ON" liga o demo (sem diferenciar maiúsculas)');

  // ---------- B. limite por visitante, por hora ----------
  fresh({ DEMO_MODE: 'on', DEMO_IP_HOURLY: '3', DEMO_IP_DAILY: '5', DEMO_DAILY_LIMIT: '100' });
  let calls = aiCalls;
  r = await read(await chat('hello', { ip: '10.9.2.1' }));
  check(r.status === 200 && aiCalls === calls + 1, 'Demo ligado: quem não tem código consegue conversar');
  check(r.data.demo?.remaining === 2 && r.data.demo.hourLeft === 2 && r.data.demo.dayLeft === 4, 'A resposta diz quantas mensagens restam (2 na hora, 4 no dia)', JSON.stringify(r.data.demo));
  const s1 = await status('10.9.2.1');
  const s2 = await status('10.9.2.1');
  check(s1.data.demo.enabled && s1.data.demo.remaining === 2 && s2.data.demo.remaining === 2, 'Consultar o status não gasta mensagem (duas consultas, mesmo valor)');
  check(s1.data.demo.liveCheck === false && s1.data.demo.maxChars === 400, 'O status avisa: sem correção ao vivo e mensagens de até 400 letras');
  await chat('two', { ip: '10.9.2.1' });
  r = await read(await chat('three', { ip: '10.9.2.1' }));
  check(r.status === 200 && r.data.demo.remaining === 0, 'A terceira mensagem passa e zera o saldo da hora');
  calls = aiCalls;
  r = await read(await chat('four', { ip: '10.9.2.1' }));
  check(r.status === 429 && r.data.code === 'demo_limit' && r.data.scope === 'visitor_hour', 'A quarta mensagem é barrada (429, limite por hora)');
  check(aiCalls === calls, 'Quando barra, a IA NÃO é chamada (não gasta a sua cota)');
  check(Number(r.retry) > 0 && Number(r.retry) <= 3600 && /min/.test(r.data.error), 'Diz em quanto tempo volta (Retry-After e texto com minutos)', `${r.retry} | ${r.data.error}`);
  const other = await read(await chat('hello', { ip: '10.9.2.2' }));
  check(other.status === 200, 'Outro visitante não é afetado pelo limite do primeiro');
  const nextHour = await consumeDemo('10.9.2.1', Date.now() + 3600_000);
  check(nextHour.hourLeft === 2, 'Na hora seguinte o limite por hora volta a zero');

  // ---------- C. limite por visitante, por dia ----------
  fresh({ DEMO_MODE: 'on', DEMO_IP_HOURLY: '100', DEMO_IP_DAILY: '2', DEMO_DAILY_LIMIT: '100' });
  await chat('a', { ip: '10.9.3.1' });
  await chat('b', { ip: '10.9.3.1' });
  calls = aiCalls;
  r = await read(await chat('c', { ip: '10.9.3.1' }));
  check(r.status === 429 && r.data.scope === 'visitor_day' && /amanhã/.test(r.data.error) && aiCalls === calls, 'Passou do limite do dia: 429, "volte amanhã" e a IA não é chamada');
  check(Number(r.retry) > 0 && Number(r.retry) <= 86400, 'O Retry-After do limite diário é de até 24 horas', r.retry);
  const tomorrow = await consumeDemo('10.9.3.1', Date.now() + 86400_000 + 3600_000);
  check(tomorrow.dayLeft === 1, 'No dia seguinte o limite diário volta a zero');

  // ---------- D. teto do site inteiro ----------
  fresh({ DEMO_MODE: 'on', DEMO_IP_HOURLY: '100', DEMO_IP_DAILY: '100', DEMO_DAILY_LIMIT: '3' });
  for (const n of [1, 2, 3]) check((await chat('hi', { ip: `10.9.4.${n}` })).status === 200, `Teto do site: visitante ${n} de 3 passa`);
  calls = aiCalls;
  r = await read(await chat('hi', { ip: '10.9.4.4' }));
  check(r.status === 429 && r.data.scope === 'site_day' && /todo mundo/.test(r.data.error) && aiCalls === calls, 'Teto do site esgotado: o 4º visitante é barrado e a IA não é chamada');
  const closed = await status('10.9.4.9');
  check(closed.data.demo.enabled === true && closed.data.demo.siteOpen === false, 'O status avisa que o site esgotou (siteOpen = false)');
  const keep = await read(await chat('hi', { ip: '10.9.4.1', code: CODE }));
  check(keep.status === 200, 'Mesmo com o demo esgotado, quem tem o código continua usando');

  // ---------- E. quem já estourou o próprio limite não gasta o teto do site ----------
  fresh({ DEMO_MODE: 'on', DEMO_IP_HOURLY: '2', DEMO_IP_DAILY: '100', DEMO_DAILY_LIMIT: '3' });
  await chat('1', { ip: '10.9.5.1' });
  await chat('2', { ip: '10.9.5.1' });
  let rejected = 0;
  for (let i = 0; i < 12; i++) if ((await chat('spam', { ip: '10.9.5.1' })).status === 429) rejected++;
  check(rejected === 12, 'Um visitante insistindo depois do limite é barrado todas as vezes (12 de 12)');
  const b = await read(await chat('hi', { ip: '10.9.5.2' }));
  const c = await read(await chat('hi', { ip: '10.9.5.3' }));
  check(b.status === 200 && c.status === 429 && c.data.scope === 'site_day', 'As tentativas barradas NÃO gastaram o teto: sobrava exatamente 1 vaga (2 já usadas pelo primeiro visitante)', `${b.status} ${c.status} ${c.data.scope}`);

  // ---------- F. código errado, código certo e mensagem longa ----------
  fresh({ DEMO_MODE: 'on', DEMO_IP_HOURLY: '5', DEMO_IP_DAILY: '5', DEMO_DAILY_LIMIT: '50' });
  const baseline = (await status('10.9.6.1')).data.demo.remaining;
  calls = aiCalls;
  r = await read(await chat('hello', { ip: '10.9.6.1', code: 'codigo-errado-123' }));
  check(r.status === 401 && r.data.code === 'access_required' && aiCalls === calls, 'Código ERRADO no demo continua 401 (não vira demo) e não chama a IA');
  r = await read(await chat('hello', { ip: '10.9.6.1', code: CODE }));
  check(r.status === 200 && !('demo' in r.data), 'Código CERTO: acesso completo, sem campo "demo"');
  check((await status('10.9.6.1')).data.demo.remaining === baseline, 'Código errado e código certo não gastam o saldo do demo');
  const longText = 'x'.repeat(401);
  calls = aiCalls;
  r = await read(await chat(longText, { ip: '10.9.6.1' }));
  check(r.status === 400 && r.data.code === 'demo_too_long' && aiCalls === calls, 'Demo: mensagem com 401 letras é recusada (400) sem chamar a IA');
  check((await status('10.9.6.1')).data.demo.remaining === baseline, 'Mensagem recusada por ser longa não gasta o saldo');
  r = await read(await chat('y'.repeat(400), { ip: '10.9.6.1' }));
  check(r.status === 200, 'Demo: mensagem com exatamente 400 letras passa');
  r = await read(await chat(longText, { ip: '10.9.6.2', code: CODE }));
  check(r.status === 200, 'Com o código, a mesma mensagem longa passa (o limite normal é 1500)');
  r = await read(await send('/api/chat', { messages: [{ role: 'user', content: 'a'.repeat(1600) }] }, { ip: '10.9.6.3', code: CODE }));
  check(r.status === 400, 'O limite normal de 1500 letras continua valendo com o código');
  r = await read(await send('/api/chat', { messages: [{ role: 'nada', content: 'oi' }] }, { ip: '10.9.6.4' }));
  const afterBad = (await status('10.9.6.4')).data.demo.remaining;
  check(r.status === 400 && afterBad === baseline, 'Pedido quebrado é recusado antes de contar (não custa mensagem)');

  // ---------- G. o demo é mais barato: menos mensagens, resposta menor ----------
  fresh({ DEMO_MODE: 'on', DEMO_IP_HOURLY: '9', DEMO_IP_DAILY: '9', DEMO_DAILY_LIMIT: '50' });
  const conversation = Array.from({ length: 13 }, (_, i) => ({ role: i % 2 === 0 ? 'user' : 'assistant', content: `mensagem ${i}` }));
  await send('/api/chat', { messages: conversation, level: 'beginner' }, { ip: '10.9.7.1' });
  check(lastBody.max_completion_tokens === 450, 'Demo: a resposta da IA é limitada a 450 tokens', String(lastBody.max_completion_tokens));
  check(lastBody.messages.length - 1 <= 8, 'Demo: a IA lê no máximo 8 mensagens da conversa', String(lastBody.messages.length - 1));
  await send('/api/chat', { messages: conversation, level: 'beginner' }, { ip: '10.9.7.2', code: CODE });
  check(lastBody.max_completion_tokens === 500 && lastBody.messages.length - 1 > 8, 'Com o código: resposta de até 500 tokens e conversa mais longa (comportamento normal)', `${lastBody.max_completion_tokens} / ${lastBody.messages.length - 1}`);

  // ---------- H. correção ao vivo ----------
  calls = aiCalls;
  r = await read(await send('/api/check', { text: 'I am agree with you' }, { ip: '10.9.8.1' }));
  check(r.status === 200 && r.data.demo === true && r.data.wrong.length === 0 && aiCalls === calls, 'Demo: a correção ao vivo responde vazio e NÃO chama a IA');
  r = await read(await send('/api/check', { text: 'I am agree with you' }, { ip: '10.9.8.2', code: CODE }));
  check(r.status === 200 && aiCalls === calls + 1, 'Com o código, a correção ao vivo funciona normalmente');
  fresh();
  r = await read(await send('/api/check', { text: 'I am agree' }, { ip: '10.9.8.3' }));
  check(r.status === 401, 'Demo desligado: a correção ao vivo sem código continua 401');

  // ---------- I. a consulta de status ----------
  fresh({ DEMO_MODE: 'on' });
  r = await read(await send('/api/chat?status=1', undefined, { ip: '10.9.9.1', method: 'GET', headers: { 'sec-fetch-site': 'cross-site' } }));
  check(r.status === 403, 'A consulta de status recusa pedido vindo de outro site');
  r = await read(await send('/api/chat', undefined, { ip: '10.9.9.1', method: 'GET' }));
  check(r.status === 405, 'GET na rota da IA SEM ?status continua recusado (405)');
  r = await read(await send('/api/chat?status=1', undefined, { ip: '10.9.9.1', method: 'POST' }));
  check(r.status === 400 || r.status === 429 || r.status === 200, 'POST com ?status não é tratado como consulta (segue o fluxo normal)');

  // ---------- J. privacidade e relógio ----------
  const k = demoKeys('203.0.113.77', Date.UTC(2026, 10, 6, 15, 30, 10));
  check(![k.site, k.day, k.hour].some((key) => key.includes('203.0.113.77')), 'O IP do visitante nunca aparece nas chaves do banco (só uma impressão)');
  check(k.day.includes('2026-11-06') && k.hour.endsWith('T12'), 'As chaves usam a hora de Brasília (15:30 UTC = 12:30 em Brasília)', `${k.day} ${k.hour}`);
  const mid = spClock(Date.UTC(2026, 10, 7, 2, 59, 59));
  const after = spClock(Date.UTC(2026, 10, 7, 3, 0, 0));
  check(mid.day === '2026-11-06' && mid.secondsToDay === 1 && after.day === '2026-11-07', 'O dia vira exatamente à meia-noite de Brasília');
  const noon = spClock(Date.UTC(2026, 10, 6, 15, 30, 10));
  check(noon.secondsToHour === 1790 && noon.secondsToDay === 41390, 'Os segundos que faltam para a próxima hora e para o próximo dia estão certos', `${noon.secondsToHour} ${noon.secondsToDay}`);

  // ---------- K. falha fechada: sem banco de dados na internet, o demo fecha ----------
  fresh({ DEMO_MODE: 'on', DEMO_IP_HOURLY: '9', DEMO_IP_DAILY: '9', DEMO_DAILY_LIMIT: '50' });
  process.env.VERCEL = '1'; // na internet não existe banco em memória: sem Redis configurado, não há como contar
  calls = aiCalls;
  r = await read(await chat('hello', { ip: '10.9.10.1' }));
  check(r.status === 503 && r.data.code === 'demo_unavailable' && aiCalls === calls, 'Sem banco de dados na internet: o demo FECHA (503) e a IA não é chamada');
  const st = await status('10.9.10.1');
  check(st.status === 200 && st.data.demo.enabled === false && st.data.demo.unavailable === true, 'O status avisa que o demo está indisponível');
  r = await read(await chat('hello', { ip: '10.9.10.2', code: CODE }));
  check(r.status === 200, 'Com o código de acesso, o site continua funcionando mesmo sem o banco');
  const direct = await demoStatus('10.9.10.1');
  check(direct.enabled === false, 'demoStatus também degrada sem erro quando o banco não existe');
  process.env.VERCEL = '';
  fresh();
} catch (err) {
  check(false, 'O teste terminou sem erro inesperado', err?.stack ?? String(err));
} finally {
  globalThis.fetch = realFetch;
}

let failed = 0;
for (const r of results) {
  console.log(`${r.ok ? '✓' : '✗'} ${r.text}${!r.ok && r.detail ? `\n    -> ${r.detail}` : ''}`);
  if (!r.ok) failed++;
}
console.log(failed ? `\n${failed} de ${results.length} testes falharam.` : `\nTudo certo: ${results.length} testes do modo demonstração passaram.`);
process.exit(failed ? 1 : 0);
