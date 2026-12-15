// Porta de entrada do agente na Vercel: /api/agent
// A lógica fica em lib/ (a Vercel manda deixar o código compartilhado fora de api/).
import { handleAgent } from '../lib/agent-handler.js';

export default { fetch: handleAgent };
