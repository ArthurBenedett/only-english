// Servidor local: entrega a pasta public/ e a rota /api/chat no seu computador.
// Aplica os mesmos cabeçalhos de segurança do vercel.json, para você testar como será na internet.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import { handleChat } from '../lib/chat-handler.js';
import { handleCheck } from '../lib/check-handler.js';
import { handleParty } from '../lib/party-handler.js';
import { handleAgent } from '../lib/agent-handler.js';
import { providerConfig, ProviderError } from '../lib/providers.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = join(ROOT, 'public');
const PORT = Number(process.env.PORT) || 3000;

// avisa logo, de forma amigável, se faltar a chave
let config;
try {
  config = providerConfig();
} catch (err) {
  if (!(err instanceof ProviderError)) throw err;
  console.error(`\n${err.detail}\nAbra o arquivo .env (modelo em .env.example) e preencha a chave.\n`);
  process.exit(1);
}

// cabeçalhos de segurança: lidos do vercel.json (uma fonte só)
const vercelConfig = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));
const securityHeaders = Object.fromEntries(
  (vercelConfig.headers.find((h) => h.source === '/(.*)')?.headers ?? []).map(({ key, value }) => [key.toLowerCase(), value]),
);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

// só hosts locais: protege contra "DNS rebinding" (sites maliciosos apontando para o seu computador)
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

function send(res, status, body = '', headers = {}) {
  res.writeHead(status, { ...securityHeaders, ...headers });
  res.end(body);
}

// transforma o caminho pedido num arquivo DENTRO de public/, ou null se for suspeito
function resolvePublicFile(pathname) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { return null; }
  if (decoded.includes('\0')) return null;
  if (decoded.endsWith('/')) decoded += 'index.html';

  const file = resolve(PUBLIC_DIR, `.${decoded}`);
  if (!file.startsWith(PUBLIC_DIR + sep)) return null;              // fora de public/ (ex.: ../.env)
  if (file.slice(PUBLIC_DIR.length).split(sep).some((part) => part.startsWith('.'))) return null; // arquivos escondidos
  return file;
}

async function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Método não permitido', { allow: 'GET, HEAD' });
  const file = resolvePublicFile(pathname);
  if (!file) return send(res, 404, 'Não encontrado', { 'content-type': MIME['.txt'] });
  try {
    const data = await readFile(file);
    send(res, 200, req.method === 'HEAD' ? '' : data, {
      'content-type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream',
      'cache-control': 'no-cache',
    });
  } catch {
    send(res, 404, 'Não encontrado', { 'content-type': MIME['.txt'] });
  }
}

// as únicas rotas da IA: cada uma tem o seu arquivo em api/ na Vercel
const API_ROUTES = { '/api/chat': handleChat, '/api/check': handleCheck, '/api/party': handleParty, '/api/agent': handleAgent };

async function serveApi(req, res, url, handler) {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) headers.set(name, Array.isArray(value) ? value.join(', ') : value);
  // o cliente não pode escolher o próprio IP: descartamos os cabeçalhos que ele poderia inventar
  headers.delete('x-vercel-forwarded-for');
  headers.delete('x-forwarded-for');
  headers.set('x-real-ip', req.socket.remoteAddress ?? 'local');

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  const request = new Request(url, { method: req.method, headers, body: hasBody ? Readable.toWeb(req) : undefined, duplex: 'half' });
  const response = await handler(request);

  res.writeHead(response.status, { ...securityHeaders, ...Object.fromEntries(response.headers) });
  res.end(Buffer.from(await response.arrayBuffer()));
}

const server = createServer(async (req, res) => {
  try {
    if (!LOCAL_HOST.test(req.headers.host ?? '')) return send(res, 400, 'Host não permitido');
    const url = new URL(req.url, `http://${req.headers.host}`);
    const apiHandler = API_ROUTES[url.pathname];
    if (apiHandler) return await serveApi(req, res, url, apiHandler);
    await serveStatic(req, res, url.pathname);
  } catch (err) {
    console.error(`[dev] erro inesperado: ${err?.name ?? 'desconhecido'}`);
    if (!res.headersSent) send(res, 500, 'Erro interno');
    else res.end();
  }
});

server.on('clientError', (_err, socket) => socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'));

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Only English! rodando em http://localhost:${PORT}  (${config.name}, modelo: ${config.model})`);
  console.log(process.env.ACCESS_CODE ? 'Código de acesso: ATIVADO' : 'Código de acesso: desligado (normal no seu computador)');
});
