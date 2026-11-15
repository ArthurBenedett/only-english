// A rota /api/check: confere, enquanto você ainda fala, o que já está errado.
// É bem mais leve que o chat (resposta curta, sem conversa), e tem limite de pedidos próprio.
import { buildCheckPrompt, parseCheckReply } from './coach.js';
import { ask } from './providers.js';
import { errorResponse } from './errors.js';
import { demoConfig } from './demo.js';
import {
  HttpError, json, checkSameOrigin, clientIp, enforceRateLimit,
  accessLevel, enforceProductionSafety, readLimitedText, validateCheckBody,
} from './security.js';

const MAX_BODY_BYTES = 4_000;
const MAX_OUTPUT_TOKENS = 300;

export async function handleCheck(request) {
  try {
    if (request.method !== 'POST') throw new HttpError(405, 'method_not_allowed', 'Método não permitido.');
    enforceProductionSafety();
    checkSameOrigin(request);

    const ip = clientIp(request);
    enforceRateLimit(ip, 'check');
    // no modo demonstração a correção ao vivo fica desligada (ela dobraria as chamadas à IA): resposta vazia, sem gastar nada
    if (accessLevel(request, ip, { demoAllowed: demoConfig().enabled }) === 'demo') return json(200, { wrong: [], changes: [], demo: true });

    const type = (request.headers.get('content-type') ?? '').toLowerCase();
    if (!type.startsWith('application/json')) throw new HttpError(415, 'unsupported_media_type', 'Formato não aceito.');

    const raw = await readLimitedText(request, MAX_BODY_BYTES);
    let data;
    try { data = JSON.parse(raw); } catch { throw new HttpError(400, 'bad_request', 'Pedido inválido.'); }

    const { text } = validateCheckBody(data);
    const reply = await ask({
      system: buildCheckPrompt(),
      messages: [{ role: 'user', content: text }],
      maxTokens: MAX_OUTPUT_TOKENS,
    });
    return json(200, parseCheckReply(reply, text));
  } catch (err) {
    return errorResponse(err, 'check');
  }
}
