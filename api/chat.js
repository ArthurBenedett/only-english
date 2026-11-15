// Porta de entrada pública para a IA na Vercel: /api/chat
// A lógica fica em lib/ (a Vercel manda deixar o código compartilhado fora de api/).
import { handleChat } from '../lib/chat-handler.js';

export default { fetch: handleChat };
