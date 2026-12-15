// Verificador de segurança: rode com "npm run check" antes de publicar.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const rel = (p) => relative(ROOT, p).replaceAll('\\', '/');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

const results = [];
const check = (ok, text, detail = '') => results.push({ ok, text, detail });

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git' || name === '.vercel') continue;
    const full = join(dir, name);
    statSync(full).isDirectory() ? walk(full, out) : out.push(full);
  }
  return out;
}

const files = walk(ROOT);
const textFiles = files.filter((f) => /\.(js|mjs|json|html|css|md|bat|txt|example)$/i.test(f) || f.endsWith('.gitignore') || f.endsWith('.vercelignore'));

// 1. chaves de verdade espalhadas pelo projeto (o .env é o único lugar permitido)
const SECRET_PATTERNS = [/gsk_[A-Za-z0-9]{20,}/, /sk-ant-[A-Za-z0-9_-]{20,}/, /sk-[A-Za-z0-9]{32,}/, /AIza[0-9A-Za-z_-]{30,}/, /xox[baprs]-[A-Za-z0-9-]{10,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/];
const leaks = [];
for (const f of textFiles) {
  if (rel(f) === '.env') continue;
  const content = readFileSync(f, 'utf8');
  if (SECRET_PATTERNS.some((re) => re.test(content))) leaks.push(rel(f));
}
check(leaks.length === 0, 'Nenhuma chave de API escrita nos arquivos (fora do .env)', leaks.join(', '));

// 2. o .env está protegido
const gitignore = existsSync(join(ROOT, '.gitignore')) ? read('.gitignore') : '';
const vercelignore = existsSync(join(ROOT, '.vercelignore')) ? read('.vercelignore') : '';
check(/^\.env\*?$/m.test(gitignore) || /^\.env$/m.test(gitignore), '.gitignore protege o .env');
check(/^\.env/m.test(vercelignore), '.vercelignore impede o envio do .env para a Vercel');

// 3. nada secreto dentro de public/ (tudo lá é público)
const publicFiles = files.filter((f) => rel(f).startsWith('public/'));
const hidden = publicFiles.filter((f) => rel(f).split('/').some((part) => part.startsWith('.') ) || /\.(map|env|pem|key)$/i.test(f));
check(hidden.length === 0, 'public/ não tem arquivos escondidos, chaves ou mapas', hidden.map(rel).join(', '));
const serverWords = publicFiles.filter((f) => /\.(js|html)$/.test(f) && /process\.env|GROQ_API_KEY|ANTHROPIC_API_KEY/.test(readFileSync(f, 'utf8')));
check(serverWords.length === 0, 'O código do navegador não toca em chaves nem em variáveis do servidor', serverWords.map(rel).join(', '));

// 4. a página não tem código ou estilo embutido (necessário para a CSP rígida)
const pages = files.filter((f) => rel(f).startsWith('public/') && f.endsWith('.html'));
check(pages.length >= 3, 'As três páginas existem (principal, sala do aluno e professor)', pages.map(rel).join(', '));
for (const page of pages) {
  const html = readFileSync(page, 'utf8');
  const inline = [/<script(?![^>]*\ssrc=)[^>]*>/i, /<style[\s>]/i, /\son[a-z]+\s*=/i, /\sstyle\s*=/i].filter((re) => re.test(html));
  check(inline.length === 0, `${rel(page)} sem script, estilo ou evento embutido`);
}

// 4a. logo e ícones: os arquivos existem, são usados pelas páginas e toda imagem tem tamanho (não pula a tela ao carregar)
for (const name of ['logo.png', 'logo-full.png', 'favicon.svg', 'apple-touch-icon.png']) {
  check(existsSync(join(ROOT, 'public', 'img', name)), `public/img/${name} existe`);
}
for (const page of pages) {
  const html = readFileSync(page, 'utf8');
  check(html.includes('/img/logo.png') && html.includes('/img/favicon.svg'), `${rel(page)} usa o logo e o favicon novos`);
  const imgs = [...html.matchAll(/<img[^>]*>/gi)].map((m) => m[0]);
  const bad = imgs.filter((tag) => !/salts*=/.test(tag) || !/swidths*=/.test(tag) || !/sheights*=/.test(tag));
  check(bad.length === 0, `${rel(page)}: toda <img> tem alt, largura e altura`, bad.join(' '));
}

// 4b. nenhum alerta/confirmação feio do navegador: tudo usa o pop-up do app
const nativeDialogs = files.filter((f) => rel(f).startsWith('public/js/') && f.endsWith('.js') && /\b(alert|confirm|prompt)\(/.test(readFileSync(f, 'utf8').replace(/window\.confirm\(/g, '')));
check(nativeDialogs.length === 0, 'Nenhum alert/confirm/prompt nativo do navegador (usa o pop-up do app)', nativeDialogs.map(rel).join(', '));

// 5. cabeçalhos de segurança
let headerKeys = [];
let csp = '';
try {
  const cfg = JSON.parse(read('vercel.json'));
  const all = cfg.headers?.find((h) => h.source === '/(.*)')?.headers ?? [];
  headerKeys = all.map((h) => h.key.toLowerCase());
  csp = all.find((h) => h.key.toLowerCase() === 'content-security-policy')?.value ?? '';
} catch { /* tratado abaixo */ }
for (const key of ['content-security-policy', 'strict-transport-security', 'x-content-type-options', 'x-frame-options', 'referrer-policy', 'permissions-policy']) {
  check(headerKeys.includes(key), `Cabeçalho ${key} configurado no vercel.json`);
}
check(csp !== '' && !/unsafe-inline|unsafe-eval/.test(csp), "A CSP não usa 'unsafe-inline' nem 'unsafe-eval'");
check(/frame-ancestors 'none'/.test(csp), 'A CSP impede o site de ser colocado dentro de outro site');

// 6. o arquivo de exemplo não tem segredos
const example = existsSync(join(ROOT, '.env.example')) ? read('.env.example') : '';
const exampleLeak = example.split('\n').filter((l) => /^[A-Z_]*(KEY|CODE|TOKEN|SECRET)=/.test(l) && !/=(cole_sua_chave_aqui)?\s*$/.test(l));
check(example !== '' && exampleLeak.length === 0, '.env.example só tem marcadores, sem valores reais');

// 6b. na internet, todas as rotas da IA têm a trava que fecha tudo sem código de acesso forte
for (const file of ['lib/chat-handler.js', 'lib/check-handler.js', 'lib/party-handler.js', 'lib/agent-handler.js']) {
  check(existsSync(join(ROOT, file)) && /enforceProductionSafety\(\)/.test(read(file)), `${file} usa a trava "sem código de acesso, fechado" na internet`);
}
const apiFiles = files.filter((f) => rel(f).startsWith('api/')).map(rel).sort();
check(JSON.stringify(apiFiles) === JSON.stringify(['api/agent.js', 'api/chat.js', 'api/check.js', 'api/party.js']), 'A pasta api/ só tem as quatro rotas (agent, chat, check e party)', apiFiles.join(', '));
// só quem tem o código de acesso cria salas (é o que impede estranhos de gastar a IA)
check(/action === 'create'[\s\S]{0,200}enforceAccessCode/.test(read('lib/party-handler.js')), 'Criar sala exige o código de acesso');

// 7. sem dependências externas (menos risco de pacote malicioso)
const pkg = JSON.parse(read('package.json'));
const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
check(deps.length === 0, 'Nenhuma dependência externa (sem risco de pacote malicioso)', deps.join(', '));

let failed = 0;
for (const r of results) {
  console.log(`${r.ok ? '✓' : '✗'} ${r.text}${!r.ok && r.detail ? `  -> ${r.detail}` : ''}`);
  if (!r.ok) failed++;
}
console.log(failed ? `\n${failed} problema(s) encontrado(s). Corrija antes de publicar.` : '\nTudo certo: nada de errado encontrado.');
process.exit(failed ? 1 : 0);
