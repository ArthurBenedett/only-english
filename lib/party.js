// As regras da party (sala): criar, entrar, passar a vez, corrigir cada aluno.
// Nada aqui guarda áudio: só apelidos e o texto de cada fala, com prazo de validade.
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { HttpError } from './security.js';
import { getStore, pairs } from './store.js';
import { openingPrompt, reactAndAsk, skipPrompt, fallbackPrompt } from './party-ai.js';
import { SCENE_IDS } from './party-scenes.js';

const TTL = 6 * 60 * 60;        // a sala some sozinha em 6 horas
const ENDED_TTL = 60 * 60;      // depois de encerrada, some em 1 hora
const MAX_STUDENTS = 40;
const MAX_LOG = 200;
const MAX_PUBLIC = 80;          // falas da roda que a turma enxerga
const MAX_HISTORY = 40;         // correções que cada aluno guarda de si
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem I, O, 0 e 1, que se confundem
const LEVELS = ['beginner', 'intermediate', 'advanced'];
const TURN_SECONDS = [30, 45, 60, 90];
const ON_TIMEOUT = ['wait', 'send', 'skip']; // esperar o professor | enviar o que o aluno já falou e passar | só passar a vez
const EXPIRE_GRACE_MS = 1500;               // folga para o relógio do aparelho e o do servidor não brigarem
const MAX_ASKED = 8;                        // perguntas anteriores que a IA lembra, para não repetir

const keyOf = (code) => `p:${code}`;
const logKey = (code) => `p:${code}:log`;
const fbKey = (code) => `p:${code}:fb`;
const seenKey = (code) => `p:${code}:seen`;
const pubKey = (code) => `p:${code}:pub`;

const forbidden = () => new HttpError(403, 'forbidden', 'Sem permissão.');
const bad = (message = 'Pedido inválido.') => new HttpError(400, 'bad_request', message);
const conflict = (code, message) => new HttpError(409, code, message);

// ---------- identidade ----------
// A chave que o professor/aluno guarda nunca fica no servidor: só uma "impressão" dela.
export const hashKey = (secret) => createHash('sha256').update(String(secret ?? '')).digest('hex').slice(0, 32);
const sameHash = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export const normalizeCode = (raw) => String(raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

// nomes e temas entram em instruções da IA: só letras, números e pontuação simples
export function cleanName(raw) {
  const name = String(raw ?? '').replace(/\s+/g, ' ').trim();
  return /^[\p{L}\p{N} .'-]{1,20}$/u.test(name) ? name : null;
}
function cleanTopic(raw) {
  const topic = String(raw ?? '').replace(/\s+/g, ' ').trim();
  return /^[\p{L}\p{N} .,'!?()&-]{2,80}$/u.test(topic) ? topic : null;
}
function shuffle(list) {
  const items = [...list];
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

// ---------- ler e gravar ----------
async function load(store, code) {
  const [raw] = await store.run([['GET', keyOf(code)]]);
  if (!raw) throw new HttpError(404, 'party_not_found', 'Essa sala não existe ou já terminou.');
  return { raw, core: JSON.parse(raw) };
}

// Lê, muda e grava. Se alguém mexeu na sala no meio do caminho, tenta de novo.
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

async function update(store, code, change, { ttl = TTL, tries = 14 } = {}) {
  for (let i = 0; i < tries; i++) {
    const { raw, core } = await load(store, code);
    const result = change(core);
    core.rev += 1;
    // sala encerrada nunca ganha prazo novo: some no tempo curto mesmo que mexam nela depois
    const lifetime = core.status === 'ended' ? ENDED_TTL : ttl;
    const [ok] = await store.run([['CAS', keyOf(code), raw, JSON.stringify(core), String(lifetime)]]);
    if (ok) return { core, result };
    await pause(10 + randomInt(60)); // vários alunos entrando juntos: cada um espera um pouco diferente
  }
  throw conflict('conflict', 'A sala está movimentada. Tente de novo.');
}

function teacherOk(core, key) {
  if (!sameHash(hashKey(key), core.teacherHash)) throw forbidden();
}
function studentOf(core, id, key) {
  const student = core.students.find((s) => s.id === id);
  if (!student || !sameHash(hashKey(key), student.keyHash)) throw forbidden();
  return student;
}

const activeOrder = (core) => core.order.filter((id) => core.students.some((s) => s.id === id));
function nextAfter(core, id) {
  const order = activeOrder(core);
  if (!order.length) return null;
  const nextId = order[(order.indexOf(id) + 1) % order.length];
  return core.students.find((s) => s.id === nextId) ?? null;
}

// Quem passa a vez para o próximo PRESENTE: se o celular de alguém apagou a tela, a roda não trava esperando.
// (o professor pode desligar isso nas configurações: aí a vez segue a ordem, com todos)
const PRESENT_MS = 60_000;
async function presentIds(store, code, core) {
  if (core.config.skipAbsent === false) return new Set(core.students.map((s) => s.id));
  const [flat] = await store.run([['HGETALL', seenKey(code)]]);
  const seen = pairs(flat);
  const now = Date.now();
  return new Set(core.students.filter((s) => now - Number(seen[s.id] ?? s.joinedAt) < PRESENT_MS).map((s) => s.id));
}
function nextPresent(core, id, present) {
  const order = activeOrder(core);
  const start = order.indexOf(id);
  for (let step = 1; step <= order.length; step++) {
    const candidate = order[(start + step) % order.length];
    if (present.has(candidate)) return core.students.find((s) => s.id === candidate) ?? null;
  }
  return nextAfter(core, id); // ninguém presente: segue a ordem normal
}

// Define a vez e guarda a pergunta (e o jeito de perguntar) para a IA não repetir nas próximas vezes.
function setTurn(core, studentId, prompt, n) {
  core.turn = { studentId, prompt, startedAt: Date.now(), n };
  const memory = core.memory ?? { asked: [], angles: [] };
  memory.asked = [...memory.asked, String(prompt.text ?? '').slice(0, 160)].slice(-MAX_ASKED);
  memory.angles = [...memory.angles, prompt.angle].filter(Boolean).slice(-6);
  core.memory = memory;
}

// o que os alunos podem ver: sem chaves e sem o texto das falas dos colegas
function publicView(core) {
  const speaker = core.turn && core.students.find((s) => s.id === core.turn.studentId);
  return {
    code: core.code,
    status: core.status,
    config: core.config,
    students: core.students.map(({ id, name, c }) => ({ id, name, c })),
    order: core.status === 'lobby' ? [] : activeOrder(core),
    turn: core.turn && { studentId: core.turn.studentId, name: speaker?.name ?? '', prompt: core.turn.prompt, startedAt: core.turn.startedAt, n: core.turn.n },
  };
}

// A conversa da roda, como a turma vê: quem falou, o que falou e o que a IA respondeu.
// Os ERROS e as correções NÃO entram aqui: ficam só com o aluno e o professor.
const publicPush = (code, entry) => [
  ['LPUSH', pubKey(code), JSON.stringify({ ...entry, ts: Date.now() })],
  ['LTRIM', pubKey(code), '0', String(MAX_PUBLIC - 1)],
  ['EXPIRE', pubKey(code), String(TTL)],
];

// ---------- ações ----------
export async function createParty(input) {
  const store = getStore();
  const topic = input.topic ? cleanTopic(input.topic) : 'daily life';
  if (!topic) throw bad('Tema inválido. Use letras e números, com até 80 caracteres.');
  if (input.mode && input.mode !== 'circle') throw bad('Esse modo ainda não está disponível.');
  const config = {
    topic,
    level: LEVELS.includes(input.level) ? input.level : 'intermediate',
    mode: 'circle',
    turnSeconds: TURN_SECONDS.includes(Number(input.turnSeconds)) ? Number(input.turnSeconds) : 45,
    shuffle: input.shuffle !== false,
    shareTranscript: input.shareTranscript !== false, // a turma vê o texto falado por todos (as correções continuam privadas)
    sceneView: input.sceneView !== false,                          // com cenário: mostra a mesa visual (alunos sentados, balões de fala)
    scene: SCENE_IDS.includes(input.scene) ? input.scene : null,   // cenário da aula (restaurante, aeroporto...); sem cenário, é só conversa
    onTimeout: ON_TIMEOUT.includes(input.onTimeout) ? input.onTimeout : 'send', // o que fazer quando o tempo da vez acaba
    studentVoice: input.studentVoice !== false,       // os celulares dos alunos leem as perguntas em voz alta
    skipAbsent: input.skipAbsent !== false,           // pular quem está sem sinal
  };
  const teacherKey = randomBytes(16).toString('hex');

  for (let i = 0; i < 8; i++) {
    const code = Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
    const core = { rev: 1, code, createdAt: Date.now(), teacherHash: hashKey(teacherKey), config, status: 'lobby', students: [], order: [], turn: null };
    const [ok] = await store.run([['SET', keyOf(code), JSON.stringify(core), 'NX', 'EX', String(TTL)]]);
    if (ok) return { code, teacherKey, config };
  }
  throw new HttpError(503, 'busy', 'Não consegui criar a sala agora. Tente de novo.');
}

export async function joinParty({ code, name }) {
  const store = getStore();
  const clean = cleanName(name);
  if (!clean) throw bad('Use um apelido com até 20 letras ou números.');
  const studentKey = randomBytes(16).toString('hex');
  const id = randomBytes(4).toString('hex');

  await update(store, code, (core) => {
    if (core.status === 'ended') throw conflict('ended', 'Essa sala já terminou.');
    if (core.students.length >= MAX_STUDENTS) throw conflict('full', 'Essa sala está cheia.');
    if (core.students.some((s) => s.name.toLowerCase() === clean.toLowerCase())) throw conflict('name_taken', 'Já tem alguém com esse apelido. Escolha outro.');
    const c = (core.colorSeq ?? 0) % 6; // cada aluno ganha a próxima cor da fila: ninguém repete cor enquanto houver cor livre
    core.colorSeq = (core.colorSeq ?? 0) + 1;
    core.students.push({ id, name: clean, c, keyHash: hashKey(studentKey), joinedAt: Date.now() });
    if (core.status !== 'lobby') core.order.push(id); // quem entra com a aula andando vai para o fim da fila
  });
  return { studentId: id, studentKey, name: clean };
}

// O aluno só lê a sala (1 comando; a cada poucas consultas avisa que está presente).
// O professor lê a sala, quem está presente e o histórico, tudo de uma vez.
export async function getState({ code, role, id, key, rev, beat }) {
  const store = getStore();
  const reads = [['GET', keyOf(code)]];
  if (role === 'teacher') reads.push(['HGETALL', seenKey(code)], ['LRANGE', logKey(code), '0', '99']);
  const [raw, seenFlat, entries] = await store.run(reads);
  if (!raw) throw new HttpError(404, 'party_not_found', 'Essa sala não existe ou já terminou.');
  const core = JSON.parse(raw);

  let student = null;
  if (role === 'teacher') teacherOk(core, key);
  else if (role === 'student') student = studentOf(core, id, key);
  else throw bad();

  // só quem provou ter a chave marca presença (senão qualquer um poderia sujar a lista)
  if (student && beat === true) {
    await store.run([['HSET', seenKey(code), student.id, String(Date.now())], ['EXPIRE', seenKey(code), String(TTL)]]);
  }

  const out = { rev: core.rev, now: Date.now() };
  if (role === 'teacher') {
    out.seen = pairs(seenFlat);
    out.log = (entries ?? []).map((entry) => JSON.parse(entry));
  }
  out.unchanged = role !== 'teacher' && Number(rev) === core.rev;
  if (!out.unchanged) {
    out.view = publicView(core);
    // a conversa da roda só é buscada quando algo mudou (1 comando a mais por vez de aluno, e não por consulta)
    if (role === 'student' && core.config.shareTranscript && core.status !== 'lobby') {
      const [list] = await store.run([['LRANGE', pubKey(code), '0', String(MAX_PUBLIC - 1)]]);
      out.transcript = (list ?? []).map((entry) => JSON.parse(entry)).reverse();
    }
  }
  return out;
}

export async function myFeedback({ code, studentId, key }) {
  const store = getStore();
  const { core } = await load(store, code);
  studentOf(core, studentId, key);
  const [raw] = await store.run([['HGET', fbKey(code), studentId]]);
  const history = raw ? JSON.parse(raw) : []; // do mais novo para o mais antigo
  return { feedback: history[0] ?? null, history };
}

export async function startParty({ code, key }) {
  const store = getStore();
  const { core } = await load(store, code);
  teacherOk(core, key);
  if (core.status !== 'lobby') throw conflict('bad_state', 'A aula já começou.');
  if (!core.students.length) throw conflict('empty', 'Espere pelo menos um aluno entrar.');

  const ids = core.students.map((s) => s.id);
  const order = core.config.shuffle ? shuffle(ids) : ids;
  const first = core.students.find((s) => s.id === order[0]);
  const prompt = await openingPrompt({ config: core.config, students: core.students, first: first.name, n: 1, memory: core.memory ?? {} });

  await update(store, code, (c) => {
    if (c.status !== 'lobby') throw conflict('bad_state', 'A aula já começou.');
    const late = c.students.map((s) => s.id).filter((id) => !order.includes(id)); // entrou enquanto a IA pensava
    c.order = [...order, ...late];
    c.status = 'running';
    setTurn(c, order[0], prompt, 1);
  });
  await store.run(publicPush(code, { n: 0, ai: prompt }));
  return { ok: true };
}

const cleanText = (raw) => {
  const text = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (!text || text.length > 600 || !/[a-z]/i.test(text)) throw bad('Texto inválido.');
  return text;
};

export async function submitTurn({ code, studentId, key, text, voice, unsure }) {
  const store = getStore();
  const said = cleanText(text);
  const { core } = await load(store, code);
  const me = studentOf(core, studentId, key);

  if (core.status === 'paused') throw conflict('paused', 'A aula está em pausa.');
  if (core.status !== 'running') throw conflict('bad_state', 'A aula não está em andamento.');
  if (core.turn?.studentId !== me.id) throw conflict('not_your_turn', 'Ainda não é a sua vez.');

  const next = nextPresent(core, me.id, await presentIds(store, code, core));
  const turnN = core.turn.n;
  const ai = await reactAndAsk({ config: core.config, students: core.students, speaker: me.name, next: next.name, text: said, voice: voice === true, unsure: unsure === true, n: turnN + 1, memory: core.memory ?? {} });
  const analysis = ai.analysis;

  await update(store, code, (c) => {
    if (c.status !== 'running' || c.turn?.studentId !== me.id || c.turn.n !== turnN || !c.students.some((s) => s.id === next.id)) {
      throw conflict('turn_changed', 'A vez mudou antes de você enviar. Aguarde a sua próxima vez.');
    }
    setTurn(c, next.id, ai.prompt, turnN + 1);
  });

  // a correção é privada: vai só para o aluno e para o professor
  const feedback = {
    n: turnN,
    text: analysis?.heard || said,
    wrong: analysis?.wrong ?? [],
    changes: analysis?.changes ?? [],
    fixed: analysis?.fixed ?? null,
    correction: analysis?.correction ?? null,
    unavailable: !ai.ok,
  };
  const entry = { ...feedback, studentId: me.id, name: me.name, c: me.c, reaction: ai.prompt.text, ts: Date.now() };
  const [oldHistory] = await store.run([['HGET', fbKey(code), me.id]]);
  const history = [feedback, ...(oldHistory ? JSON.parse(oldHistory) : [])].slice(0, MAX_HISTORY);
  await store.run([
    ['LPUSH', logKey(code), JSON.stringify(entry)],
    ['LTRIM', logKey(code), '0', String(MAX_LOG - 1)],
    ['EXPIRE', logKey(code), String(TTL)],
    ['HSET', fbKey(code), me.id, JSON.stringify(history)],
    ['EXPIRE', fbKey(code), String(TTL)],
    ...publicPush(code, { n: turnN, studentId: me.id, name: me.name, c: me.c, text: feedback.text, ai: ai.prompt }),
  ]);
  return { feedback, history };
}

// Passa a vez para o próximo (usado pelo professor, "pular a vez", e pelo fim do tempo).
async function advanceTurn(store, code, core, { timeout = false } = {}) {
  const current = core.students.find((s) => s.id === core.turn.studentId);
  const next = nextPresent(core, core.turn.studentId, await presentIds(store, code, core));
  const turnN = core.turn.n;
  const prompt = await skipPrompt({ config: core.config, students: core.students, skipped: current?.name, next: next.name, n: turnN + 1, memory: core.memory ?? {} });

  await update(store, code, (c) => {
    if (c.turn?.n !== turnN) throw conflict('turn_changed', 'A vez já mudou.');
    setTurn(c, next.id, prompt, turnN + 1);
    if (c.status === 'paused') c.status = 'running';
  });
  if (current) {
    const skipped = { n: turnN, studentId: current.id, name: current.name, c: current.c, skipped: true, timeout, ts: Date.now() };
    await store.run([['LPUSH', logKey(code), JSON.stringify(skipped)], ['LTRIM', logKey(code), '0', String(MAX_LOG - 1)], ['EXPIRE', logKey(code), String(TTL)]]);
  }
  await store.run(publicPush(code, { n: turnN, studentId: current?.id, name: current?.name, c: current?.c, skipped: true, timeout, ai: prompt }));
  return { ok: true };
}

export async function skipTurn({ code, key }) {
  const store = getStore();
  const { core } = await load(store, code);
  teacherOk(core, key);
  if (!['running', 'paused'].includes(core.status) || !core.turn) throw conflict('bad_state', 'A aula não está em andamento.');
  return advanceTurn(store, code, core);
}

// O tempo da vez acabou: quem chama é o aluno da vez (ou, se o celular dele sumiu, a tela do professor).
// Como não existe relógio no servidor, ele CONFERE aqui que o tempo acabou de verdade antes de passar a vez.
export async function expireTurn({ code, studentId, key, n }) {
  const store = getStore();
  const { core } = await load(store, code);
  if (studentId) {
    const me = studentOf(core, studentId, key);
    if (core.turn?.studentId !== me.id) throw conflict('not_your_turn', 'Ainda não é a sua vez.');
  } else {
    teacherOk(core, key);
  }
  if (core.status !== 'running' || !core.turn) throw conflict('bad_state', 'A aula não está em andamento.');
  if (core.turn.n !== n) throw conflict('turn_changed', 'A vez já mudou.');
  if ((core.config.onTimeout ?? 'wait') === 'wait') throw conflict('wait_mode', 'Nesta aula, quem passa a vez é o professor.');
  if (Date.now() < core.turn.startedAt + core.config.turnSeconds * 1000 + EXPIRE_GRACE_MS) throw conflict('too_early', 'O tempo ainda não acabou.');
  return advanceTurn(store, code, core, { timeout: true });
}

// O professor muda as configurações com a aula andando. Só valem os campos conhecidos e válidos.
export async function updateSettings({ code, key, settings }) {
  const store = getStore();
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) throw bad();
  const changes = {};
  if (ON_TIMEOUT.includes(settings.onTimeout)) changes.onTimeout = settings.onTimeout;
  if (TURN_SECONDS.includes(Number(settings.turnSeconds))) changes.turnSeconds = Number(settings.turnSeconds);
  if (settings.scene === 'none' || SCENE_IDS.includes(settings.scene)) changes.scene = settings.scene === 'none' ? null : settings.scene;
  for (const flag of ['shareTranscript', 'studentVoice', 'skipAbsent', 'sceneView']) if (typeof settings[flag] === 'boolean') changes[flag] = settings[flag];
  if (!Object.keys(changes).length) throw bad('Nenhuma configuração válida.');
  const { core } = await update(store, code, (c) => {
    teacherOk(c, key);
    if (c.status === 'ended') throw conflict('ended', 'Essa sala já terminou.');
    Object.assign(c.config, changes);
  });
  return { ok: true, config: core.config };
}

export async function setPaused({ code, key, paused }) {
  const store = getStore();
  await update(store, code, (core) => {
    teacherOk(core, key);
    if (paused && core.status !== 'running') throw conflict('bad_state', 'A aula não está em andamento.');
    if (!paused && core.status !== 'paused') throw conflict('bad_state', 'A aula não está em pausa.');
    core.status = paused ? 'paused' : 'running';
    if (!paused && core.turn) core.turn.startedAt = Date.now(); // o relógio da vez recomeça
  });
  return { ok: true };
}

export async function removeStudent({ code, key, studentId }) {
  const store = getStore();
  const { result } = await update(store, code, (core) => {
    teacherOk(core, key);
    const index = core.students.findIndex((s) => s.id === studentId);
    // (a correção guardada de quem sai é apagada logo abaixo; o histórico do professor fica até o fim da sala)
    if (index < 0) throw new HttpError(404, 'student_not_found', 'Esse aluno não está na sala.');
    const removedName = core.students[index].name;
    const removedColor = core.students[index].c;
    const wasSpeaking = core.turn?.studentId === studentId;
    const next = wasSpeaking ? nextAfter(core, studentId) : null;
    core.students.splice(index, 1);
    core.order = core.order.filter((id) => id !== studentId);
    if (!core.students.length) {
      core.status = core.status === 'ended' ? 'ended' : 'lobby';
      core.order = [];
      core.turn = null;
    } else if (wasSpeaking && next && next.id !== studentId) {
      setTurn(core, next.id, fallbackPrompt(core.config, next.name, core.turn.n + 1, core.memory ?? {}), core.turn.n + 1);
    }
    // o que a turma deve ler: quem saiu e, se era a vez dele, a pergunta nova
    const live = core.status === 'running' || core.status === 'paused';
    const turned = wasSpeaking && core.turn;
    return { name: removedName, c: removedColor, live, prompt: turned ? core.turn.prompt : null, n: turned ? core.turn.n - 1 : (core.turn?.n ?? 0) };
  });
  await store.run([['HDEL', fbKey(code), studentId], ['HDEL', seenKey(code), studentId]]);
  if (result?.live) await store.run(publicPush(code, { n: result.n ?? 0, studentId, name: result.name, c: result.c, left: true, ai: result.prompt ?? undefined }));
  return { ok: true };
}

export async function endParty({ code, key }) {
  const store = getStore();
  await update(store, code, (core) => {
    teacherOk(core, key);
    core.status = 'ended';
    core.turn = null;
  }, { ttl: ENDED_TTL });
  await store.run([['EXPIRE', logKey(code), String(ENDED_TTL)], ['EXPIRE', fbKey(code), String(ENDED_TTL)], ['EXPIRE', seenKey(code), String(ENDED_TTL)], ['EXPIRE', pubKey(code), String(ENDED_TTL)]]);
  return { ok: true };
}

// apaga tudo desta sala agora, sem esperar o prazo
export async function wipeParty({ code, key }) {
  const store = getStore();
  const { core } = await load(store, code);
  teacherOk(core, key);
  await store.run([['DEL', keyOf(code), logKey(code), fbKey(code), seenKey(code), pubKey(code)]]);
  return { ok: true };
}
