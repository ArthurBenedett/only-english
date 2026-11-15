// Porta de entrada pública das salas (parties) na Vercel: /api/party
import { handleParty } from '../lib/party-handler.js';

export default { fetch: handleParty };
