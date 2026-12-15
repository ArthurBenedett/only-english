// A rota /api/agent: recebe a pergunta e o histórico do aluno, aplica as mesmas proteções do chat
// e só então chama o agente (lib/agent.js). A ordem importa: nada gasta cota antes de passar pelas conferências.
import { rodarAgente } from './agent.js';
import { askWithTools } from './providers.js';
import { errorResponse } from './errors.js';
import { demoConfig, consumeDemo } from './demo.js';
import {
  HttpError, LIMITS, json, checkSameOrigin, clientIp, enforceRateLimit,
  accessLevel, enforceProductionSafety, readLimitedText, validateAgentBody,
} from './security.js';

// Uma pergunta ao agente faz 2 chamadas à IA (pedir a tool e responder): no demo conta como 2 mensagens.
const CUSTO_NO_DEMO = 2;

export async function handleAgent(request) {
  try {
    if (request.method !== 'POST') throw new HttpError(405, 'method_not_allowed', 'Método não permitido.');
    enforceProductionSafety();        // na internet sem código de acesso configurado, fica fechado
    checkSameOrigin(request);         // só a nossa própria página chama

    const ip = clientIp(request);
    enforceRateLimit(ip, 'chat');     // pedidos por minuto
    const cfg = demoConfig();
    const demo = accessLevel(request, ip, { demoAllowed: cfg.enabled }) === 'demo';

    const type = (request.headers.get('content-type') ?? '').toLowerCase();
    if (!type.startsWith('application/json')) throw new HttpError(415, 'unsupported_media_type', 'Formato não aceito.');

    const raw = await readLimitedText(request, LIMITS.maxBodyBytes);
    let data;
    try { data = JSON.parse(raw); } catch { throw new HttpError(400, 'bad_request', 'Pedido inválido.'); }

    const { pergunta, historico } = validateAgentBody(data, demo ? { maxChars: cfg.maxMessageChars } : undefined);

    let quota = null;
    if (demo) for (let i = 0; i < CUSTO_NO_DEMO; i++) quota = await consumeDemo(ip);

    const { resposta, ferramentasUsadas } = await rodarAgente({
      pergunta,
      historico,
      ...(demo && { chamarModelo: (entrada) => askWithTools({ ...entrada, maxTokens: cfg.maxTokens }) }),
    });
    return json(200, { resposta, usouTool: ferramentasUsadas.length > 0, ...(demo && { demo: quota }) });
  } catch (err) {
    return errorResponse(err, 'agent');
  }
}
