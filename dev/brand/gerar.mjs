// Gera os arquivos do logo em public/img (PNG recortados, favicon e ícones).
// Uso: node dev/brand/gerar.mjs   (precisa do Chrome instalado; troque o caminho com CHROME=...)
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', '..', 'public', 'img');
mkdirSync(out, { recursive: true });
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const page = (hash) => `${pathToFileURL(join(here, 'assets.html')).href}#${hash}`;
const base = ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--virtual-time-budget=12000'];

// formas do "!" (as mesmas do logo)
const lib = new Function(`${readFileSync(join(here, 'logos4.js'), 'utf8')}; return { bang, INK, SUN, COR, BODY, DOT };`)();

function logo(kind, scale, file) {
  const dom = execFileSync(chrome, [...base, '--dump-dom', page(kind)], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const m = dom.match(/<pre id="bb"[^>]*>([^<]+)<\/pre>/);
  if (!m) throw new Error('não consegui medir o logo');
  const b = JSON.parse(m[1]);
  const pad = 26, w = Math.ceil((b.w + 2 * pad) * scale), h = Math.ceil((b.h + 2 * pad) * scale);
  execFileSync(chrome, [...base, '--default-background-color=00000000', `--window-size=${w},${h}`, `--screenshot=${join(out, file)}`, page(`${kind}:${scale}:${b.x}:${b.y}:${b.w}:${b.h}`)], { stdio: 'ignore' });
  console.log(file, `${w}x${h}`);
}

// ícone do app: o "!" com ponto-balão em um quadrado azul-marinho (só formas, sem fonte)
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#0a2540"/><g transform="translate(32 29) scale(.205)">${lib.bang({ x: 0, y: 0, s: 1, rot: 8, shadow: 'none', stroke: lib.INK, sw: 9 }).replace(/<path d="[^"]*" fill="none"[^>]*transform="translate\(0 8\)"\/>/g, '')}</g></svg>`;
writeFileSync(join(out, 'favicon.svg'), icon);
function png(px, file) {
  writeFileSync(join(here, 'icon.html'), `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:transparent}img{display:block;width:${px}px;height:${px}px}</style><img src="${pathToFileURL(join(out, 'favicon.svg')).href}">`);
  execFileSync(chrome, [...base, '--default-background-color=00000000', `--window-size=${px},${px}`, `--screenshot=${join(out, file)}`, pathToFileURL(join(here, 'icon.html')).href], { stdio: 'ignore' });
  console.log(file, px);
}

logo('mark', 1.2, 'logo.png');
logo('full', 1.6, 'logo-full.png');
png(180, 'apple-touch-icon.png');
png(192, 'icon-192.png');
png(512, 'icon-512.png');
