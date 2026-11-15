// Testa o gerador de QR code: rode com "npm run test:qr".
// Não existe câmera aqui, então conferimos de três jeitos: números conhecidos da especificação do QR,
// uma "leitura" feita por um decodificador escrito à parte e, no fim, o seu celular (aponte a câmera para a tela).
import { makeQr, rsRemainder, formatBits, versionBits, EC_TABLE } from '../public/js/qr.js';

const results = [];
const check = (ok, text, detail = '') => results.push({ ok, text, detail });

// ---------- números conhecidos da especificação ----------
// exemplo clássico "HELLO WORLD" (versão 1, nível M): 16 bytes de dados e os 10 bytes de correção
const helloData = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
const helloEc = [196, 35, 39, 119, 235, 215, 231, 226, 93, 23];
check(rsRemainder(helloData, 10).join() === helloEc.join(), 'Bytes de correção (Reed-Solomon) batem com o exemplo da especificação');

const knownFormat = [0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0]; // nível M, máscaras 0 a 7
check(knownFormat.every((value, mask) => formatBits(mask) === value), 'Informação de formato (nível M, 8 máscaras) bate com a tabela da especificação');
const knownVersion = { 7: 0x07c94, 8: 0x085bc, 9: 0x09a99, 10: 0x0a4d3 };
check(Object.entries(knownVersion).every(([v, value]) => versionBits(Number(v)) === value), 'Informação de versão (7 a 10) bate com a tabela da especificação');

const rawTotal = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
const dataTotal = [0, 16, 28, 44, 64, 86, 108, 124, 154, 182, 216];
let tablesOk = true;
for (let v = 1; v <= 10; v++) {
  const [ec, groups] = EC_TABLE[v];
  const blocks = groups.reduce((sum, [count]) => sum + count, 0);
  const data = groups.reduce((sum, [count, len]) => sum + count * len, 0);
  if (data !== dataTotal[v] || data + blocks * ec !== rawTotal[v]) tablesOk = false;
}
check(tablesOk, 'Tabela de blocos das versões 1 a 10 bate com os totais da especificação');

// ---------- decodificador independente ----------
const EXP = []; const LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = (x << 1) ^ (x & 128 ? 0x11d : 0); }
const gmul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
const alignCenters = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

function decode(qr) {
  const n = qr.size;
  const v = (n - 17) / 4;
  const dark = (r, c) => qr.isDark(r, c);

  // áreas fixas, achadas por retângulos (outro caminho, de propósito)
  const fixed = Array.from({ length: n }, () => Array(n).fill(false));
  const block = (r1, c1, r2, c2) => { for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) fixed[r][c] = true; };
  block(0, 0, 8, 8); block(0, n - 8, 8, n - 1); block(n - 8, 0, n - 1, 8); // cantos com os três quadrados e o formato
  block(6, 0, 6, n - 1); block(0, 6, n - 1, 6);                              // linhas de sincronia
  const centers = alignCenters[v];
  for (const r of centers) for (const c of centers) {
    const last = centers[centers.length - 1];
    if ((r === 6 && c === 6) || (r === 6 && c === last) || (r === last && c === 6)) continue;
    block(r - 2, c - 2, r + 2, c + 2);
  }
  if (v >= 7) { block(0, n - 11, 5, n - 9); block(n - 11, 0, n - 9, 5); }

  // formato: lê as duas cópias e exige que sejam iguais
  const copy1 = [[0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [7, 8], [8, 8], [8, 7], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0]];
  const copy2 = [[8, n - 1], [8, n - 2], [8, n - 3], [8, n - 4], [8, n - 5], [8, n - 6], [8, n - 7], [8, n - 8], [n - 7, 8], [n - 6, 8], [n - 5, 8], [n - 4, 8], [n - 3, 8], [n - 2, 8], [n - 1, 8]];
  const read = (list) => list.reduce((acc, [r, c], i) => acc | ((dark(r, c) ? 1 : 0) << i), 0);
  const f1 = read(copy1);
  if (f1 !== read(copy2)) return { error: 'as duas cópias do formato são diferentes' };
  const mask = knownFormat.indexOf(f1);
  if (mask < 0) return { error: 'formato inválido' };
  if (!dark(n - 8, 8)) return { error: 'falta o módulo escuro' };

  // dados em zigue-zague, de baixo para cima e de cima para baixo, em pares de colunas
  const maskFns = [
    (i, j) => (i + j) % 2 === 0, (i) => i % 2 === 0, (i, j) => j % 3 === 0, (i, j) => (i + j) % 3 === 0,
    (i, j) => (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0, (i, j) => (i * j) % 2 + (i * j) % 3 === 0,
    (i, j) => ((i * j) % 2 + (i * j) % 3) % 2 === 0, (i, j) => (((i + j) % 2) + ((i * j) % 3)) % 2 === 0,
  ];
  const bits = [];
  let col = n - 1;
  let up = true;
  while (col > 0) {
    if (col === 6) col--;
    for (let step = 0; step < n; step++) {
      const r = up ? n - 1 - step : step;
      for (const c of [col, col - 1]) {
        if (fixed[r][c]) continue;
        bits.push(dark(r, c) !== maskFns[mask](r, c) ? 1 : 0);
      }
    }
    up = !up;
    col -= 2;
  }

  const [ecLen, groups] = EC_TABLE[v];
  const total = rawTotal[v];
  const bytes = [];
  for (let i = 0; i < total; i++) bytes.push(parseInt(bits.slice(i * 8, i * 8 + 8).join(''), 2));

  // desfaz a intercalação
  const lengths = groups.flatMap(([count, len]) => Array(count).fill(len));
  const blocks = lengths.map(() => ({ data: [], ec: [] }));
  let p = 0;
  for (let i = 0; i < Math.max(...lengths); i++) lengths.forEach((len, b) => { if (i < len) blocks[b].data.push(bytes[p++]); });
  for (let i = 0; i < ecLen; i++) blocks.forEach((b) => b.ec.push(bytes[p++]));

  // cada bloco, com seus bytes de correção, tem que dar zero em ecLen pontos
  for (const { data, ec } of blocks) {
    const word = [...data, ...ec];
    for (let i = 0; i < ecLen; i++) {
      let acc = 0;
      for (const byte of word) acc = gmul(acc, EXP[i]) ^ byte;
      if (acc !== 0) return { error: 'a correção de erros não fecha' };
    }
  }

  // lê o texto (modo byte)
  const stream = blocks.flatMap((b) => b.data).flatMap((byte) => Array.from({ length: 8 }, (_, k) => (byte >> (7 - k)) & 1));
  const num = (from, len) => parseInt(stream.slice(from, from + len).join(''), 2);
  if (num(0, 4) !== 0b0100) return { error: 'não é modo byte' };
  const countBits = v < 10 ? 8 : 16;
  const length = num(4, countBits);
  const out = [];
  for (let i = 0; i < length; i++) out.push(num(4 + countBits + i * 8, 8));
  return { text: new TextDecoder().decode(Uint8Array.from(out)), mask, version: v };
}

// ---------- ida e volta ----------
const samples = [
  'https://only-english-mu.vercel.app/sala.html?c=B64M5',
  'http://localhost:3001/sala.html?c=ABCDE',
  'a',
  'x'.repeat(14), 'y'.repeat(15), 'z'.repeat(26), 'w'.repeat(42), 'u'.repeat(62), 'v'.repeat(63),
  'abc '.repeat(20), 'k'.repeat(100), 'l'.repeat(118),'https://exemplo.com.br/sala.html?c=K7P2Q&x=' + 'm'.repeat(80), 'q'.repeat(130), 'r'.repeat(160), 's'.repeat(200), 't'.repeat(213),
  'Aula de inglês: olá, São Paulo! ✓',
];
const versionsSeen = new Set();
for (const text of samples) {
  const qr = makeQr(text);
  if (!qr) { check(false, `Gera o QR de "${text.slice(0, 30)}…" (${text.length} bytes)`, 'devolveu null'); continue; }
  const back = decode(qr);
  versionsSeen.add(qr.version);
  check(back.text === text, `Lê de volta (versão ${qr.version}, máscara ${qr.mask}): "${text.slice(0, 24)}${text.length > 24 ? '…' : ''}" (${new TextEncoder().encode(text).length} bytes)`, back.error ?? `leu "${String(back.text).slice(0, 30)}"`);
}
check([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((v) => versionsSeen.has(v)), 'Todas as versões de 1 a 10 foram exercitadas', [...versionsSeen].sort((a, b) => a - b).join(','));
check(makeQr('n'.repeat(214)) === null, 'Texto grande demais devolve null (sem desenhar lixo)');

// os três quadrados dos cantos precisam estar no lugar certo
const qr = makeQr('https://only-english-mu.vercel.app/sala.html?c=B64M5');
const finderOk = (r0, c0) => [0, 1, 2, 3, 4, 5, 6].every((i) => qr.isDark(r0, c0 + i) && qr.isDark(r0 + 6, c0 + i) && qr.isDark(r0 + i, c0) && qr.isDark(r0 + i, c0 + 6)) && qr.isDark(r0 + 3, c0 + 3) && !qr.isDark(r0 + 1, c0 + 1);
check(finderOk(0, 0) && finderOk(0, qr.size - 7) && finderOk(qr.size - 7, 0), 'Os três quadrados de localização estão nos cantos certos');

let failed = 0;
for (const r of results) {
  console.log(`${r.ok ? '✓' : '✗'} ${r.text}${!r.ok && r.detail ? `\n    -> ${r.detail}` : ''}`);
  if (!r.ok) failed++;
}
console.log(failed ? `\n${failed} de ${results.length} testes falharam.` : `\nTudo certo: ${results.length} testes do QR code passaram.`);
process.exit(failed ? 1 : 0);
