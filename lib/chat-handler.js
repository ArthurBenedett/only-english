// A rota /api/chat: recebe a conversa, confere tudo e devolve a resposta do coach.
// Usa Request/Response padrão da web, então roda igual na Vercel e no servidor local.
//
// Dois jeitos de usar:
//   - "full": com o código de acesso certo (você e as aulas): sem limite de demonstração;
//   - "demo": sem código, SE o modo demonstração estiver ligado (DEMO_MODE=on): mensagens curtas e cotas (lib/demo.js).
import { buildSystemPrompt, parseCoachReply } from './coach.js';
import { ask } from './providers.js';
import { errorResponse } from './errors.js';
import { demoConfig, consumeDemo, demoStatus } from './demo.js';
import {
  HttpError, LIMITS, json, checkSameOrigin, clientIp, enforceRateLimit,
  accessLevel, enforceProductionSafety, readLimitedText, validateChatBody,
} from './security.js';

export async function handleChat(request) {
  try {
    // GET /api/chat?status: a tela pergunta se é demonstração e quantas mensagens restam (não gasta nada, não chama a IA)
    if (request.method === 'GET' && new URL(request.url).searchParams.has('status')) {
      enforceProductionSafety();
      checkSameOrigin(request);
      const ip = clientIp(request);
      enforceRateLimit(ip, 'chat');
      return json(200, { demo: await demoStatus(ip) });
    }

    if (request.method !== 'POST') throw new HttpError(405, 'method_not_allowed', 'Método não permitido.');
    enforceProductionSafety();
    checkSameOrigin(request);

    const ip = clientIp(request);
    enforceRateLimit(ip, 'chat');
    const cfg = demoConfig();
    const demo = accessLevel(request, ip, { demoAllowed: cfg.enabled }) === 'demo';

    const type = (request.headers.get('content-type') ?? '').toLowerCase();
    if (!type.startsWith('application/json')) throw new HttpError(415, 'unsupported_media_type', 'Formato não aceito.');

    const raw = await readLimitedText(request, LIMITS.maxBodyBytes);
    let data;
    try { data = JSON.parse(raw); } catch { throw new HttpError(400, 'bad_request', 'Pedido inválido.'); }

    const { level, messages, voice, unsure } = validateChatBody(data, demo ? { maxChars: cfg.maxMessageChars, keep: cfg.keepMessages } : undefined);

    // só gasta a cota do demo DEPOIS de validar (um pedido quebrado não custa mensagem)
    const quota = demo ? await consumeDemo(ip) : null;

    const text = await ask({
      system: buildSystemPrompt(level, { voice, unsure }),
      messages,
      ...(demo && { maxTokens: cfg.maxTokens }),
    });
    const reply = parseCoachReply(text, { original: messages.at(-1).content, voice });
    return json(200, demo ? { ...reply, demo: quota } : reply);
  } catch (err) {
    return errorResponse(err, 'chat');
  }
}
