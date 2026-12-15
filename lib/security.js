// Proteções da rota que fala com a IA: limites, validação e controle de acesso.
import { createHash, timingSafeEqual } from 'node:crypto';
import { MAX_CORRECOES, TIPOS } from '../coach/base.js';

export const LIMITS = Object.freeze({
  maxBodyBytes: 64_000,          // tamanho máximo do pedido
  maxMessagesAccepted: 40,       // mensagens aceitas num pedido
  messagesKept: 20,              // as mais recentes que a IA realmente lê
  maxMessageChars: 1500,         // tamanho máximo de cada mensagem
  requestsPerMinute: Number(process.env.RATE_LIMIT_PER_MIN) || 60,
  failedCodesPer10Min: 10,       // tentativas erradas do código de acesso
  checksPerMinute: Number(process.env.RATE_LIMIT_CHECK_PER_MIN) || 40, // conferências ao vivo (limite separado do chat)
  maxCheckChars: 600,            // tamanho máximo do trecho conferido ao vivo
  minAccessCodeChars: 10,        // na internet, o código de acesso precisa ser longo (não dá para limitar tentativas entre servidores)
  // parties: uma sala inteira costuma usar o MESMO wifi (mesmo IP), por isso os limites de consulta são altos
  partyPollsPerMinute: Number(process.env.RATE_LIMIT_PARTY_POLL_PER_MIN) || 1800,
  partyActionsPerMinute: 120,    // entrar, passar a vez, pausar...
  partyAiPerMinute: 60,          // ações que chamam a IA (falar, pular, começar)
  partyCreatesPerHour: 10,       // salas criadas por pessoa
  partyJoinMissesPer10Min: 40,   // códigos de sala errados (uma turma inteira na mesma rede erra digitação; 33 milhões de combinações)
  maxPartyBodyBytes: 4_000,
  // agente "Meu desempenho" (/api/agent): o histórico vem do navegador, então tudo tem teto
  maxHistoryAccepted: 200,       // frases aceitas num pedido
  historyKept: 50,               // as mais recentes que entram na conta
  maxHistorySentence: 200,       // letras guardadas de cada frase (os exemplos vão para a IA: curtos gastam menos)
  maxHistoryPiece: 100,          // letras de cada trecho errado ou corrigido
});

export class HttpError extends Error {
  // extra: campos a mais que vão na resposta (ex.: quanto tempo esperar)
  constructor(status, code, message, extra = {}) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export function json(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...headers,
    },
  });
}

// ---------- origem do pedido ----------
// Navegadores avisam de onde o pedido veio. Se não veio da nossa própria página, recusamos.
export function checkSameOrigin(request) {
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') throw new HttpError(403, 'forbidden', 'Pedido de origem não permitida.');

  const origin = request.headers.get('origin');
  if (origin) {
    const host = request.headers.get('host') ?? new URL(request.url).host;
    let originHost;
    try { originHost = new URL(origin).host; } catch { originHost = null; }
    if (originHost !== host) throw new HttpError(403, 'forbidden', 'Pedido de origem não permitida.');
  }
}

// Na Vercel, x-vercel-forwarded-for é preenchido pela própria Vercel (o visitante não consegue trocá-lo).
// No servidor local, quem preenche x-real-ip é o dev/server.js, que descarta os outros dois cabeçalhos.
export function clientIp(request) {
  return (
    request.headers.get('x-vercel-forwarded-for') ||
    request.headers.get('x-real-ip') ||
    (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() ||
    'desconhecido'
  );
}

// ---------- limites por pessoa (em memória; por instância no servidor da Vercel) ----------
function makeCounter(windowMs, limit) {
  const hits = new Map();
  return {
    // conta uma ocorrência e diz se passou do limite
    hit(key, now = Date.now()) {
      if (hits.size > 5000) for (const [k, v] of hits) if (v.resetAt < now) hits.delete(k);
      const entry = hits.get(key);
      if (!entry || entry.resetAt < now) {
        hits.set(key, { count: 1, resetAt: now + windowMs });
        return 1 > limit;
      }
      entry.count += 1;
      return entry.count > limit;
    },
    // só consulta, sem contar
    exceeded(key, now = Date.now()) {
      const entry = hits.get(key);
      return Boolean(entry && entry.resetAt >= now && entry.count > limit);
    },
  };
}

const failures = makeCounter(10 * 60_000, LIMITS.failedCodesPer10Min);
const joinMisses = makeCounter(10 * 60_000, LIMITS.partyJoinMissesPer10Min);
const counters = {
  chat: makeCounter(60_000, LIMITS.requestsPerMinute),
  check: makeCounter(60_000, LIMITS.checksPerMinute),
  'party-poll': makeCounter(60_000, LIMITS.partyPollsPerMinute),
  'party-action': makeCounter(60_000, LIMITS.partyActionsPerMinute),
  'party-ai': makeCounter(60_000, LIMITS.partyAiPerMinute),
  'party-create': makeCounter(60 * 60_000, LIMITS.partyCreatesPerHour),
};

// Cada tipo de pedido tem o seu limite: a conferência ao vivo nunca esgota o da conversa,
// e as consultas da sala (muito frequentes) nunca esgotam o limite de chamar a IA.
export function enforceRateLimit(ip, bucket = 'chat') {
  const counter = counters[bucket] ?? counters.chat;
  if (failures.exceeded(ip) || counter.hit(ip)) {
    throw new HttpError(429, 'rate_limited', 'Muitos pedidos em pouco tempo. Espere um instante e tente de novo.');
  }
}

// quem erra muitos códigos de sala é travado por um tempo (impede adivinhar salas)
export const joinMissLocked = (ip) => joinMisses.exceeded(ip);
export const noteJoinMiss = (ip) => joinMisses.hit(ip);

// ---------- trava de segurança para a internet ----------
// Na Vercel a IA NUNCA fica aberta: sem um código de acesso longo, todas as rotas recusam tudo.
// (Se você esquecer de configurar, o site fica fechado, e não aberto para qualquer pessoa.)
let warned = false;
export function enforceProductionSafety() {
  if (!process.env.VERCEL) return; // no seu computador, o código de acesso é opcional
  if ((process.env.ACCESS_CODE ?? '').length >= LIMITS.minAccessCodeChars) return;
  if (!warned) {
    warned = true;
    console.error(`[seguranca] ACCESS_CODE ausente ou com menos de ${LIMITS.minAccessCodeChars} caracteres: rotas da IA fechadas.`);
  }
  throw new HttpError(503, 'not_configured', 'O servidor ainda não foi configurado.');
}

// ---------- código de acesso (opcional no seu computador, obrigatório na internet) ----------
// Se ACCESS_CODE estiver definido, só quem souber o código usa a IA.
export function enforceAccessCode(request, ip) {
  const expected = process.env.ACCESS_CODE;
  if (!expected) return;
  const given = request.headers.get('x-access-code') ?? '';
  const digest = (s) => createHash('sha256').update(s).digest();
  if (!timingSafeEqual(digest(given), digest(expected))) {
    failures.hit(ip);
    throw new HttpError(401, 'access_required', 'Código de acesso necessário.');
  }
}

// Decide o que a pessoa pode fazer: "full" (código de acesso certo, ou servidor sem código) ou "demo"
// (modo demonstração ligado e NENHUM código enviado). Um código errado nunca vira demo: continua 401.
export function accessLevel(request, ip, { demoAllowed = false } = {}) {
  const expected = process.env.ACCESS_CODE;
  if (!expected) return 'full';
  const given = request.headers.get('x-access-code') ?? '';
  const digest = (s) => createHash('sha256').update(s).digest();
  if (timingSafeEqual(digest(given), digest(expected))) return 'full';
  if (demoAllowed && given === '') return 'demo';
  failures.hit(ip);
  throw new HttpError(401, 'access_required', 'Código de acesso necessário.');
}

// ---------- corpo do pedido ----------
export async function readLimitedText(request, maxBytes) {
  const declared = Number(request.headers.get('content-length'));
  if (declared > maxBytes) throw new HttpError(413, 'too_large', 'Pedido grande demais.');
  if (!request.body) return '';

  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new HttpError(413, 'too_large', 'Pedido grande demais.');
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

const bad = () => new HttpError(400, 'bad_request', 'Pedido inválido.');

// demo: no modo demonstração as mensagens são mais curtas e a IA lê menos mensagens (custa menos)
export function validateChatBody(data, { maxChars = LIMITS.maxMessageChars, keep = LIMITS.messagesKept } = {}) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw bad();

  const level = ['beginner', 'intermediate', 'advanced'].includes(data.level) ? data.level : 'intermediate';

  if (!Array.isArray(data.messages) || data.messages.length === 0 || data.messages.length > LIMITS.maxMessagesAccepted) throw bad();
  let messages = data.messages.map((m) => {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') throw bad();
    const content = m.content.trim();
    if (content.length > LIMITS.maxMessageChars) throw bad();
    if (content.length > maxChars) throw new HttpError(400, 'demo_too_long', `Na demonstração, cada mensagem pode ter até ${maxChars} letras. Escreva algo mais curto, ou use um código de acesso.`);
    if (!content) throw bad();
    return { role: m.role, content };
  });

  messages = messages.slice(-keep);
  while (messages.length && messages[0].role !== 'user') messages.shift();
  if (!messages.length || messages.at(-1).role !== 'user') throw bad();

  const voice = data.voice === true;
  return { level, messages, voice, unsure: voice && data.unsure === true };
}

// Pergunta ao agente: { pergunta, historico: [{ frase, correcoes: [{ said, better, type }] }] }.
// O histórico vem do navegador, então NÃO confiamos nele: conferimos o formato, cortamos o tamanho,
// jogamos fora campos a mais e só aceitamos tipos de erro da nossa lista (um "type" inventado vira "outro").
export function validateAgentBody(data, { maxChars = LIMITS.maxMessageChars } = {}) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw bad();

  if (typeof data.pergunta !== 'string') throw bad();
  const pergunta = data.pergunta.trim();
  if (!pergunta || pergunta.length > LIMITS.maxMessageChars) throw bad();
  if (pergunta.length > maxChars) throw new HttpError(400, 'demo_too_long', `Na demonstração, cada pergunta pode ter até ${maxChars} letras.`);

  if (!Array.isArray(data.historico) || data.historico.length > LIMITS.maxHistoryAccepted) throw bad();
  const piece = (value) => {
    if (typeof value !== 'string') throw bad();
    return value.slice(0, LIMITS.maxHistoryPiece);
  };
  const historico = data.historico.slice(-LIMITS.historyKept).map((item) => {
    if (!item || typeof item.frase !== 'string' || !Array.isArray(item.correcoes)) throw bad();
    return {
      frase: item.frase.slice(0, LIMITS.maxHistorySentence),
      correcoes: item.correcoes.slice(0, MAX_CORRECOES).map((c) => {
        if (!c || typeof c !== 'object') throw bad();
        return { said: piece(c.said), better: piece(c.better), type: TIPOS.includes(c.type) ? c.type : 'outro' };
      }),
    };
  });

  return { pergunta, historico };
}

export function validateCheckBody(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.text !== 'string') throw bad();
  const text = data.text.replace(/\s+/g, ' ').trim();
  if (!text || text.length > LIMITS.maxCheckChars || !/[a-z]/i.test(text)) throw bad();
  return { text };
}
