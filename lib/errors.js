// Transforma qualquer erro numa resposta segura. Usado por todas as rotas (/api/chat e /api/check).
import { ProviderError } from './providers.js';
import { HttpError, json } from './security.js';
import { StoreError } from './store.js';

// Na internet (Vercel) os erros são genéricos. No seu computador mostramos o detalhe para facilitar.
const showDetails = !process.env.VERCEL;

const GENERIC = {
  misconfigured: [500, 'O servidor ainda não foi configurado.'],
  auth: [502, 'Não consegui falar com a IA agora.'],
  rate_limit: [429, 'A IA está ocupada. Tente de novo em instantes.'],
  timeout: [504, 'A IA demorou demais para responder. Tente de novo.'],
  upstream: [502, 'Não consegui falar com a IA agora.'],
};

export function errorResponse(err, route = 'chat') {
  if (err instanceof HttpError) {
    const headers = {};
    if (err.status === 429) headers['retry-after'] = String(err.extra?.retryAfter ?? 30);
    if (err.status === 405) headers.allow = 'POST';
    return json(err.status, { error: err.message, code: err.code, ...err.extra }, headers);
  }
  if (err instanceof ProviderError) {
    const [status, message] = GENERIC[err.kind] ?? GENERIC.upstream;
    // O registro guarda só o tipo do erro: nunca o texto dos alunos nem chaves.
    console.error(`[${route}] erro da IA: ${err.kind}${showDetails ? ` - ${err.detail}` : ''}`);
    return json(status, { error: showDetails ? err.detail : message, code: err.kind });
  }
  if (err instanceof StoreError) {
    console.error(`[${route}] erro do banco de dados: ${err.code}`);
    const notReady = err.code === 'not_configured';
    return json(503, {
      error: notReady ? 'As parties ainda não foram ligadas a um banco de dados.' : 'O banco de dados não respondeu. Tente de novo.',
      code: notReady ? 'party_unavailable' : 'store_down',
    });
  }
  console.error(`[${route}] erro inesperado: ${err?.name ?? 'desconhecido'}`);
  return json(500, { error: 'Algo deu errado no servidor.', code: 'internal' });
}
