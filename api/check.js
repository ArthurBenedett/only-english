// Porta de entrada pública da conferência ao vivo na Vercel: /api/check
import { handleCheck } from '../lib/check-handler.js';

export default { fetch: handleCheck };
