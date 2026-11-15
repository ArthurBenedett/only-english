// Testa o caminho do banco de dados da internet (Upstash) sem usar a internet: rode com "npm run test:store".
// Um servidor falso imita a API REST da Upstash (token, expiração, troca segura, erros), e uma aula inteira roda por ele.
import { createServer } from 'node:http';

process.env.PROVIDER = 'groq';
process.env.GROQ_API_KEY = 'chave_falsa_para_teste';
process.env.ACCESS_CODE = 'codigo-de-teste-123';
process.env.VERCEL = '';

const TOKEN = 'token-de-teste-do-banco';
const results = [];
const check = (ok, text, detail = '') => results.push({ ok, text, detail });

// ---------- Upstash de mentira ----------
const data = new Map(); // chave -> { value, expires }
let mode = 'ok';        // 'ok' | 'error500' | 'badtoken'
const seenCommands = [];
let requests = 0;

const live = (key) => {
  const entry = data.get(key);
  if (entry?.expires && entry.expires < Date.now()) { data.delete(key); return null; }
  return entry ?? null;
};
const ttl = (entry, seconds) => { if (seconds) entry.expires = Date.now() + Number(seconds) * 1000; };

function exec([name, ...args]) {
  seenCommands.push(name);
  switch (name) {
    case 'GET': return live(args[0])?.value ?? null;
    case 'SET': {
      const [key, value, ...opts] = args;
      if (opts.includes('NX') && live(key)) return null;
      const entry = { value: String(value), expires: 0 };
      const ex = opts.indexOf('EX');
      if (ex >= 0) ttl(entry, opts[ex + 1]);
      data.set(key, entry);
      return 'OK';
    }
    case 'EVAL': { // a "troca segura": só grava se o valor ainda for o que foi lido
      const [, numKeys, key, oldValue, newValue, seconds] = args;
      if (numKeys !== '1') throw new Error('numkeys inesperado');
      const entry = live(key);
      if (!entry || entry.value !== oldValue) return 0;
      entry.value = newValue;
      ttl(entry, seconds);
      return 1;
    }
    case 'DEL': return args.reduce((n, key) => n + (data.delete(key) ? 1 : 0), 0);
    case 'HSET': { const [key, field, value] = args; const e = live(key) ?? (data.set(key, { value: new Map(), expires: 0 }), data.get(key)); e.value.set(field, String(value)); return 1; }
    case 'HGET': return live(args[0])?.value.get(args[1]) ?? null;
    case 'HDEL': return args.slice(1).reduce((n, f) => n + (live(args[0])?.value.delete(f) ? 1 : 0), 0);
    case 'HGETALL': return [...(live(args[0])?.value ?? new Map())].flat();
    case 'LPUSH': { const [key, value] = args; const e = live(key) ?? (data.set(key, { value: [], expires: 0 }), data.get(key)); e.value.unshift(String(value)); return e.value.length; }
    case 'LTRIM': { const e = live(args[0]); if (e) e.value = e.value.slice(Number(args[1]), Number(args[2]) + 1); return 'OK'; }
    case 'LRANGE': return (live(args[0])?.value ?? []).slice(Number(args[1]), Number(args[2]) + 1);
    case 'EXPIRE': { const e = live(args[0]); if (!e) return 0; ttl(e, args[1]); return 1; }
    case 'INCR': { const e = live(args[0]) ?? (data.set(args[0], { value: '0', expires: 0 }), data.get(args[0])); e.value = String(Number(e.value) + 1); return Number(e.value); }
    default: throw new Error(`ERR unknown command '${name}'`);
  }
}

const upstash = createServer((req, res) => {
  let body = '';
  req.on('data', (chunk) => (body += chunk));
  req.on('end', () => {
    requests++;
    const send = (status, payload) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(payload)); };
    if (req.url !== '/pipeline' || req.method !== 'POST') return send(404, { error: 'not found' });
    if (mode === 'error500') return send(500, { error: 'ERR internal' });
    if (mode === 'badtoken' || req.headers.authorization !== `Bearer ${TOKEN}`) return send(401, { error: 'WRONGPASS invalid or missing auth token' });
    let commands;
    try { commands = JSON.parse(body); } catch { return send(400, { error: 'ERR invalid JSON' }); }
    if (!Array.isArray(commands) || !commands.every((c) => Array.isArray(c) && c.every((a) => typeof a === 'string' || typeof a === 'number'))) return send(400, { error: 'ERR invalid command format' });
    send(200, commands.map((command) => { try { return { result: exec(command) }; } catch (err) { return { error: err.message }; } }));
  });
});
await new Promise((ok) => upstash.listen(0, '127.0.0.1', ok));
process.env.UPSTASH_REDIS_REST_URL = `http://127.0.0.1:${upstash.address().port}`;
process.env.UPSTASH_REDIS_REST_TOKEN = TOKEN;

// ---------- IA simulada (o resto passa direto) ----------
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (!String(url).includes('api.groq.com')) return realFetch(url, init);
  const text = JSON.parse(init.body).messages.at(-1).content;
  const reply = { resposta: 'Nice! What about you?', correcoes: [], traducao: 'Legal!', pontuado: text };
  return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(reply) } }] }), { status: 200 });
};

const { handleParty } = await import('../lib/party-handler.js');
const { getStore } = await import('../lib/store.js');

async function call(body, { ip = '10.1.0.1', access = false } = {}) {
  const res = await handleParty(new Request('http://localhost/api/party', {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'localhost', 'x-real-ip': ip, ...(access ? { 'x-access-code': process.env.ACCESS_CODE } : {}) },
    body: JSON.stringify(body),
  }));
  const text = await res.text();
  let parsed = null;
  try { parsed = JSON.parse(text); } catch { /* sem JSON */ }
  return { status: res.status, data: parsed, text };
}

try {
  check(getStore().kind === 'upstash', 'Com as variáveis da Upstash, o app usa o banco da internet (e não a memória)');

  // uma aula completa, passando por tudo
  const made = await call({ action: 'create', topic: 'travel', level: 'beginner' }, { access: true });
  check(made.status === 200, 'Criar sala grava no banco', made.text);
  const { code, teacherKey } = made.data;
  check(data.has(`p:${code}`) && live(`p:${code}`).expires > Date.now() + 5 * 3600_000, 'A sala é gravada com prazo de validade de ~6 horas');
  check(!data.get(`p:${code}`).value.includes(teacherKey), 'A chave do professor NÃO é gravada no banco (só uma impressão dela)');

  const ana = (await call({ action: 'join', code, name: 'Ana' })).data;
  const bia = (await call({ action: 'join', code, name: 'Bia' })).data;
  check(Boolean(ana?.studentKey && bia?.studentKey), 'Alunos entram pelo banco');
  check(!data.get(`p:${code}`).value.includes(ana.studentKey), 'A chave do aluno NÃO é gravada no banco');

  const sState = { action: 'state', code, role: 'student', id: ana.studentId, key: ana.studentKey };
  const before = seenCommands.length;
  const poll = await call({ ...sState, rev: 0 });
  check(poll.status === 200 && seenCommands.length - before === 1, 'Uma consulta de aluno gasta 1 comando do banco', `${seenCommands.length - before} comandos`);
  await call({ ...sState, beat: true });
  const tBefore = seenCommands.length;
  const teacher = await call({ action: 'state', code, role: 'teacher', key: teacherKey });
  check(teacher.status === 200 && Object.keys(teacher.data.seen).includes(ana.studentId), 'Presença (HSET/HGETALL) funciona pelo banco');
  check(seenCommands.length - tBefore === 3, 'Uma consulta do professor gasta 3 comandos (sala, presença e histórico)', `${seenCommands.length - tBefore}`);

  check((await call({ action: 'start', code, key: teacherKey })).status === 200, 'Começar a aula grava a troca com segurança (CAS)');
  const view = (await call(sState)).data.view;
  const speaker = view.turn.studentId === ana.studentId ? ana : bia;
  const said = await call({ action: 'submit', code, id: speaker.studentId, key: speaker.studentKey, text: 'I like pizza', voice: false });
  check(said.status === 200 && said.data.feedback.text === 'I like pizza', 'Falar grava histórico e correção (LPUSH, HSET) e passa a vez');
  const after = await call({ action: 'state', code, role: 'teacher', key: teacherKey });
  check(after.data.log.length === 1 && after.data.view.turn.n === 2, 'O professor lê o histórico de volta (LRANGE)');
  const colleague = (await call({ ...sState, id: bia.studentId, key: bia.studentKey })).data;
  check(colleague.transcript?.some((e) => e.text === 'I like pizza') && !/fixed|correction|wrong|changes/.test(JSON.stringify(colleague)), 'A turma vê o texto falado (conversa da roda), mas nenhuma correção, também com o banco real');

  // remover aluno apaga a correção guardada dele
  const other = speaker === ana ? bia : ana;
  await call({ action: 'remove', code, key: teacherKey, studentId: speaker.studentId });
  check(!live(`p:${code}:fb`)?.value.has(speaker.studentId), 'Remover um aluno apaga a correção guardada dele (HDEL)');

  // encerrar encurta o prazo; mexer depois não devolve as 6 horas
  await call({ action: 'end', code, key: teacherKey });
  check(live(`p:${code}`).expires < Date.now() + 3700_000, 'Encerrar encurta o prazo da sala para ~1 hora');
  await call({ action: 'remove', code, key: teacherKey, studentId: other.studentId });
  check(live(`p:${code}`).expires < Date.now() + 3700_000, 'Mexer numa sala encerrada não devolve o prazo de 6 horas');

  check((await call({ action: 'wipe', code, key: teacherKey })).status === 200 && ![...data.keys()].some((k) => k.startsWith(`p:${code}`)), 'Apagar remove TODAS as chaves da sala do banco');

  // 24 entrando ao mesmo tempo, agora com a troca segura do banco de verdade
  const crowd = (await call({ action: 'create', topic: 'music' }, { access: true, ip: '10.1.0.2' })).data;
  const joins = await Promise.all(Array.from({ length: 24 }, (_, i) => call({ action: 'join', code: crowd.code, name: `Aluno${i + 1}` }, { ip: '10.1.0.3' })));
  const list = (await call({ action: 'state', code: crowd.code, role: 'teacher', key: crowd.teacherKey }, { ip: '10.1.0.4' })).data.view.students;
  check(joins.every((j) => j.status === 200) && list.length === 24, '24 alunos entrando juntos pelo banco: nenhum se perde', `${joins.filter((j) => j.status === 200).length} entraram, ${list.length} na lista`);

  // modo demonstração pelo banco da internet: os contadores ficam no Redis (valem para todos os servidores)
  Object.assign(process.env, { DEMO_MODE: 'on', DEMO_IP_HOURLY: '2', DEMO_IP_DAILY: '5', DEMO_DAILY_LIMIT: '3' });
  const { consumeDemo, demoStatus } = await import('../lib/demo.js');
  const demoFrom = seenCommands.length;
  const q1 = await consumeDemo('10.2.0.1');
  check(q1.hourLeft === 1 && q1.dayLeft === 4 && seenCommands.slice(demoFrom).includes('INCR'), 'Demo pelo Redis: a mensagem é contada com INCR e o saldo está certo');
  const demoKeysSaved = [...data.keys()].filter((k) => k.startsWith('demo:'));
  check(demoKeysSaved.length === 3 && !demoKeysSaved.some((k) => k.includes('10.2.0.1')), 'Demo pelo Redis: 3 contadores (hora, dia, site) e o IP não aparece em nenhuma chave', demoKeysSaved.join(' | '));
  const hourKey = demoKeysSaved.find((k) => k.includes(':h:'));
  const dayKey = demoKeysSaved.find((k) => k.includes(':d:'));
  check(live(hourKey).expires > Date.now() + 7000_000 && live(hourKey).expires < Date.now() + 7300_000, 'O contador da hora some sozinho em ~2 horas (EXPIRE)');
  check(live(dayKey).expires > Date.now() + 25 * 3600_000 && live(dayKey).expires < Date.now() + 27 * 3600_000, 'O contador do dia some sozinho em ~26 horas (EXPIRE)');
  const peek = await demoStatus('10.2.0.1');
  check(peek.remaining === 1 && (await demoStatus('10.2.0.1')).remaining === 1, 'Consultar o status pelo Redis (GET) não gasta mensagem');
  await consumeDemo('10.2.0.1');
  let blocked = null;
  try { await consumeDemo('10.2.0.1'); } catch (err) { blocked = err; }
  check(blocked?.status === 429 && blocked.extra.scope === 'visitor_hour', 'Demo pelo Redis: passou do limite da hora, 429');
  await consumeDemo('10.2.0.2');
  let siteBlocked = null;
  try { await consumeDemo('10.2.0.3'); } catch (err) { siteBlocked = err; }
  check(siteBlocked?.status === 429 && siteBlocked.extra.scope === 'site_day', 'Demo pelo Redis: teto do site (3) esgotado, 429 para o próximo visitante');
  mode = 'error500';
  let closed = null;
  try { await consumeDemo('10.2.0.9'); } catch (err) { closed = err; }
  check(closed?.status === 503 && closed.code === 'demo_unavailable', 'Redis com defeito: o demo FECHA (503 demo_unavailable), nunca fica aberto sem contador');
  check((await demoStatus('10.2.0.9')).unavailable === true, 'Redis com defeito: o status avisa que o demo está indisponível');
  mode = 'ok';
  for (const name of ['DEMO_MODE', 'DEMO_IP_HOURLY', 'DEMO_IP_DAILY', 'DEMO_DAILY_LIMIT']) delete process.env[name];

  // falhas do banco viram erros claros e genéricos
  mode = 'error500';
  const down = await call({ action: 'join', code: crowd.code, name: 'Novo' }, { ip: '10.1.0.5' });
  check(down.status === 503 && down.data.code === 'store_down' && !/upstash|127\.0\.0\.1|token/i.test(down.text), 'Banco com defeito (500): o aluno recebe 503 genérico, sem detalhes internos', down.text);
  mode = 'badtoken';
  const badToken = await call({ action: 'join', code: crowd.code, name: 'Novo' }, { ip: '10.1.0.5' });
  check(badToken.status === 503 && !text(badToken).includes(TOKEN), 'Token recusado pelo banco: 503 sem mostrar o token', badToken.text);
  mode = 'ok';
  check((await call({ action: 'join', code: crowd.code, name: 'Novo' }, { ip: '10.1.0.5' })).status === 200, 'Quando o banco volta, tudo volta ao normal sozinho');

  await new Promise((ok) => upstash.close(ok));
  upstash.closeAllConnections?.();
  const gone = await call({ action: 'join', code: crowd.code, name: 'Outro' }, { ip: '10.1.0.6' });
  check(gone.status === 503 && gone.data.code === 'store_down', 'Banco fora do ar (sem conexão): 503 claro, o servidor não cai', gone.text);
} catch (err) {
  check(false, 'O teste terminou sem erro inesperado', err?.stack ?? String(err));
} finally {
  globalThis.fetch = realFetch;
  upstash.closeAllConnections?.();
  upstash.close();
}

function text(response) { return response.text ?? ''; }

let failed = 0;
for (const r of results) {
  console.log(`${r.ok ? '✓' : '✗'} ${r.text}${!r.ok && r.detail ? `\n    -> ${r.detail}` : ''}`);
  if (!r.ok) failed++;
}
console.log(failed ? `\n${failed} de ${results.length} testes falharam.` : `\nTudo certo: ${results.length} testes do banco passaram.`);
process.exit(failed ? 1 : 0);
