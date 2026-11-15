// Modo demonstração: quem abre o site SEM código de acesso pode testar a IA, mas com limites.
// Camadas de proteção (defesa em camadas):
//   1. limite por visitante, por hora e por dia;
//   2. teto diário do site inteiro (protege a cota gratuita da Groq);
//   3. mensagens e respostas menores, e sem "correção ao vivo" (que dobraria as chamadas);
//   4. chave de desligar: DEMO_MODE (só liga com "on"), sem mexer no código;
//   5. se o banco de dados cair, o demo FECHA (nunca fica aberto sem contador).
// Os contadores ficam no Redis, então valem para todos os servidores da Vercel (o limite em memória não vale).
// O IP do visitante nunca é guardado: só uma "impressão" dele (HMAC), que some em até 26 horas.
import { createHmac } from 'node:crypto';
import { getStore, StoreError } from './store.js';
import { HttpError } from './security.js';

const SP = 'America/Sao_Paulo';
const ON = ['on', 'true', '1'];
const number = (value, fallback) => (Number.isFinite(Number(value)) && Number(value) > 0 ? Math.floor(Number(value)) : fallback);

// Valores iniciais (ajuste na Vercel depois de medir o uso real, sem mexer no código):
//   DEMO_IP_HOURLY, DEMO_IP_DAILY, DEMO_DAILY_LIMIT
export function demoConfig(env = process.env) {
  return {
    enabled: ON.includes(String(env.DEMO_MODE ?? '').trim().toLowerCase()),
    ipHourly: number(env.DEMO_IP_HOURLY, 8),     // mensagens por visitante, por hora
    ipDaily: number(env.DEMO_IP_DAILY, 15),      // mensagens por visitante, por dia
    siteDaily: number(env.DEMO_DAILY_LIMIT, 80), // mensagens de TODOS os visitantes juntos, por dia (a Groq grátis dá 200 mil tokens/dia no gpt-oss-120b; cada mensagem custa ~2.200)
    maxMessageChars: 400,                        // cada mensagem (o normal é 1500)
    keepMessages: 8,                             // quantas mensagens a IA lê (o normal é 20)
    maxTokens: 450,                              // tamanho máximo da resposta (o normal é 500: 2 correções + tradução precisam de espaço)
  };
}

// hora de Brasília: o "dia" do limite vira à meia-noite daqui, para "volte amanhã" fazer sentido
export function spClock(now = Date.now()) {
  const [date, time] = new Date(now).toLocaleString('sv-SE', { timeZone: SP, hourCycle: 'h23' }).split(' ');
  const [h, m, s] = time.split(':').map(Number);
  return {
    day: date,
    hour: `${date}T${String(h).padStart(2, '0')}`,
    secondsToHour: 3600 - (m * 60 + s),
    secondsToDay: 86400 - (h * 3600 + m * 60 + s),
  };
}

const fingerprint = (ip) => createHmac('sha256', process.env.ACCESS_CODE || 'only-english-demo').update(String(ip)).digest('hex').slice(0, 16);

export function demoKeys(ip, now = Date.now()) {
  const clock = spClock(now);
  const who = fingerprint(ip);
  return { clock, site: `demo:site:${clock.day}`, day: `demo:ip:${who}:d:${clock.day}`, hour: `demo:ip:${who}:h:${clock.hour}` };
}

const limitError = (scope, message, retryAfter) => new HttpError(429, 'demo_limit', message, { scope, retryAfter });
const unavailable = () => new HttpError(503, 'demo_unavailable', 'A demonstração está indisponível agora. Tente mais tarde, ou use um código de acesso.');

// quanto ainda resta para este visitante (nunca mostra o contador do site inteiro)
function publicQuota(cfg, hourCount, dayCount) {
  const hourLeft = Math.max(0, cfg.ipHourly - hourCount);
  const dayLeft = Math.max(0, cfg.ipDaily - dayCount);
  return { remaining: Math.min(hourLeft, dayLeft), hourLeft, dayLeft, limits: { hour: cfg.ipHourly, day: cfg.ipDaily } };
}

// Gasta UMA mensagem do demo. Cada camada só é contada se a anterior deixou passar,
// assim quem já estourou o próprio limite não consegue gastar o teto do site.
export async function consumeDemo(ip, now = Date.now()) {
  const cfg = demoConfig();
  const k = demoKeys(ip, now);
  let store;
  try {
    store = getStore();
    const [hourCount] = await store.run([['INCR', k.hour], ['EXPIRE', k.hour, '7200']]);
    if (hourCount > cfg.ipHourly) {
      throw limitError('visitor_hour', `Você usou as ${cfg.ipHourly} mensagens por hora da demonstração. Volte em ${Math.ceil(k.clock.secondsToHour / 60)} min, ou use um código de acesso para conversar sem esse limite.`, k.clock.secondsToHour);
    }
    const [dayCount] = await store.run([['INCR', k.day], ['EXPIRE', k.day, '93600']]);
    if (dayCount > cfg.ipDaily) {
      throw limitError('visitor_day', `Você usou as ${cfg.ipDaily} mensagens de hoje da demonstração. Volte amanhã, ou use um código de acesso.`, k.clock.secondsToDay);
    }
    const [siteCount] = await store.run([['INCR', k.site], ['EXPIRE', k.site, '93600']]);
    if (siteCount > cfg.siteDaily) {
      throw limitError('site_day', 'A demonstração de hoje já esgotou para todo mundo (o limite protege a cota gratuita da IA). Volte amanhã, ou use um código de acesso.', k.clock.secondsToDay);
    }
    return publicQuota(cfg, hourCount, dayCount);
  } catch (err) {
    if (err instanceof StoreError) {
      console.error(`[demo] banco de dados indisponível (${err.code}): demonstração fechada`);
      throw unavailable();
    }
    throw err;
  }
}

// Só consulta (não gasta nada): a tela usa para mostrar "restam X mensagens".
export async function demoStatus(ip, now = Date.now()) {
  const cfg = demoConfig();
  if (!cfg.enabled) return { enabled: false };
  const k = demoKeys(ip, now);
  try {
    const [hourCount, dayCount, siteCount] = (await getStore().run([['GET', k.hour], ['GET', k.day], ['GET', k.site]])).map((v) => Number(v ?? 0));
    return { enabled: true, siteOpen: siteCount < cfg.siteDaily, maxChars: cfg.maxMessageChars, liveCheck: false, ...publicQuota(cfg, hourCount, dayCount) };
  } catch (err) {
    if (!(err instanceof StoreError)) throw err;
    return { enabled: false, unavailable: true }; // sem banco, o demo fica fechado
  }
}
