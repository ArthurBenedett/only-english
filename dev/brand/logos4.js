// Variações do logo "Exclamação-balão": o "!" cujo ponto é um balão de fala.
const INK = '#0A2540', SKY = '#38B6FF', SUN = '#FFD23F', COR = '#FF5D5D', MINT = '#3FCF8E', GRAPE = '#8B7CFF', CREAM = '#FFF7E6';
const BODY = 'M-30 -118 Q-30 -132 -16 -132 H16 Q30 -132 30 -118 L18 20 Q17 30 0 30 Q-17 30 -18 20 Z';
const DOT = 'M-34 -4 Q-34 -34 0 -34 Q34 -34 34 -4 Q34 24 6 26 L-26 44 L-18 22 Q-34 16 -34 -4 Z';
const BUBI = 'M32 6 H68 A26 26 0 0 1 94 32 V50 A26 26 0 0 1 68 76 H46 L26 94 L28 76 H32 A26 26 0 0 1 6 50 V32 A26 26 0 0 1 32 6 Z';

// texto com contorno grosso e sombra dura (a mesma receita do logo base)
const wtext = (str, x, y, size, { fill = '#fff', stroke = INK, sw = 16, shadow = INK, dy = 8, ls = 0, anchor = 'start' } = {}) => {
  const a = `font-family="Titan One" font-size="${size}" ${ls ? `letter-spacing="${ls}"` : ''} text-anchor="${anchor}"`;
  return `<g stroke-linejoin="round"><text x="${x}" y="${y + dy}" ${a} fill="${shadow}" stroke="${shadow}" stroke-width="${sw}">${str}</text><text x="${x}" y="${y}" ${a} fill="${fill}" stroke="${stroke}" stroke-width="${sw}" paint-order="stroke">${str}</text></g>`;
};

// o "!" com ponto em balão. Origem = centro do corpo; o ponto fica 100 abaixo.
function bang({ x = 0, y = 0, s = 1, rot = 10, body = SUN, dot = COR, kind = 'dots', stroke = INK, shadow = INK, sw = 10, shine = true, dotColor = '#fff' } = {}) {
  const sh = (p) => `<path d="${p}" fill="${shadow}" stroke="${shadow}" transform="translate(0 8)"/>`;
  let inner = '';
  if (kind === 'dots') inner = `<g fill="${dotColor}"><circle cx="-13" cy="-3" r="5.5"/><circle cx="0" cy="-3" r="5.5"/><circle cx="13" cy="-3" r="5.5"/></g>`;
  if (kind === 'face') inner = `<circle cx="-11" cy="-8" r="4.6" fill="${INK}"/><circle cx="11" cy="-8" r="4.6" fill="${INK}"/><path d="M-10 4 Q0 14 10 4" stroke="${INK}" stroke-width="4.4" fill="none"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round">
    ${sh(BODY)}<path d="${BODY}" fill="${body}" stroke="${stroke}"/>
    ${shine ? `<path d="M-13 -108 L-8 -44" stroke="#fff" stroke-width="8" fill="none" opacity=".85"/>` : ''}
    <g transform="translate(0 100)">${sh(DOT)}<path d="${DOT}" fill="${dot}" stroke="${stroke}"/>${inner}</g></g>`;
}

const svg = (inner, bg = SKY, extra = '') => `<svg width="640" height="360" viewBox="0 0 640 360" xmlns="http://www.w3.org/2000/svg" style="display:block;background:${bg}">${extra}${inner}</svg>`;

// ---------- 1. base refinada ----------
const baseWords = (c1 = '#fff', c2 = '#fff', sh = INK) => wtext('Only', 48, 150, 116, { fill: c1, shadow: sh }) + wtext('English', 48, 270, 116, { fill: c2, shadow: sh });
const L1 = () => svg(`${baseWords()}${bang({ x: 566, y: 172, s: 1 })}
  <path d="M600 36 l5 12 12 2 -9 9 3 12 -11 -6 -11 6 3 -12 -9 -9 12 -2z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round" transform="translate(-6 2) scale(.9)"/>`);

// ---------- 2. linha única ----------
const L2 = () => svg(`${wtext('Only English', 24, 222, 76, { sw: 11, dy: 7 })}${bang({ x: 592, y: 146, s: .7, sw: 11, rot: 10 })}`);

// ---------- 4. Bubi é o ponto ----------
const bubiDot = (x, y, s, rot, fill = SKY) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s}) translate(-50 -50)" stroke-linejoin="round" stroke-linecap="round">
  <path d="${BUBI}" fill="${INK}" stroke="${INK}" stroke-width="6" transform="translate(0 6)"/>
  <path d="${BUBI}" fill="${fill}" stroke="${INK}" stroke-width="6"/>
  <path d="M17 24 Q19 15 28 13" stroke="#fff" stroke-width="5" fill="none" opacity=".85"/>
  <circle cx="38" cy="38" r="5" fill="${INK}"/><circle cx="62" cy="38" r="5" fill="${INK}"/><circle cx="39.8" cy="36.2" r="1.7" fill="#fff"/><circle cx="63.8" cy="36.2" r="1.7" fill="#fff"/>
  <circle cx="28" cy="48" r="5" fill="${COR}" opacity=".8"/><circle cx="72" cy="48" r="5" fill="${COR}" opacity=".8"/>
  <path d="M39 48 Q50 64 61 48 Z" fill="${INK}" stroke="${INK}" stroke-width="3"/><path d="M44 57 Q50 62 56 57 Q50 53 44 57Z" fill="${COR}"/></g>`;
const bangNoDot = (x, y, s, rot) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" stroke-width="10" stroke-linejoin="round"><path d="${BODY}" fill="${INK}" stroke="${INK}" transform="translate(0 8)"/><path d="${BODY}" fill="${SUN}" stroke="${INK}"/><path d="M-13 -108 L-8 -44" stroke="#fff" stroke-width="8" opacity=".85"/></g>`;
const L4 = () => svg(`${baseWords()}${bangNoDot(566, 164, 1, 10)}${bubiDot(549, 264, 1.0, 10, SKY)}`, '#38B6FF');

// ---------- 5. DM + exclamação ----------
const bub1 = 'M44 52Q44 24 72 24H300Q328 24 328 52V120Q328 148 300 148H120L66 190L82 148H72Q44 148 44 120Z';
const bub2 = 'M180 188Q180 160 208 160H500Q528 160 528 188V258Q528 286 500 286H480L506 326L432 286H208Q180 286 180 258Z';
const L5 = () => svg(`
  <g transform="translate(0 9)" fill="${INK}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"><g transform="rotate(-4 200 120)"><path d="${bub1}"/></g><g transform="rotate(3 360 240)"><path d="${bub2}"/></g></g>
  <g transform="rotate(-4 200 120)"><path d="${bub1}" fill="${SUN}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M70 44Q140 36 210 42" stroke="#fff" stroke-opacity=".7" stroke-width="7" fill="none" stroke-linecap="round"/><text x="186" y="122" text-anchor="middle" font-family="Titan One" font-size="94" fill="${INK}" stroke="${INK}" stroke-width="2">Only</text></g>
  <g transform="rotate(3 360 240)"><path d="${bub2}" fill="#fff" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><text x="346" y="248" text-anchor="middle" font-family="Titan One" font-size="80" fill="${INK}" stroke="${INK}" stroke-width="2">English</text></g>
  ${bang({ x: 592, y: 170, s: .88, kind: 'dots', dot: GRAPE })}
  <g transform="rotate(-8 90 262)"><rect x="44" y="234" width="106" height="56" rx="28" fill="${INK}"/><rect x="44" y="228" width="106" height="56" rx="28" fill="${GRAPE}" stroke="${INK}" stroke-width="7"/><circle cx="77" cy="256" r="8" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="97" cy="256" r="8" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="117" cy="256" r="8" fill="#fff" stroke="${INK}" stroke-width="3"/></g>`);

// ---------- 6. ponto com fone ----------
const L6 = () => {
  const phones = `<g transform="translate(549 266) rotate(10)" stroke-linejoin="round" stroke-linecap="round">
    <path d="M-36 -8 Q-36 -52 0 -52 Q36 -52 36 -8" fill="none" stroke="${INK}" stroke-width="17"/><path d="M-36 -8 Q-36 -52 0 -52 Q36 -52 36 -8" fill="none" stroke="${SUN}" stroke-width="7"/>
    <rect x="-47" y="-14" width="19" height="34" rx="9" fill="${SUN}" stroke="${INK}" stroke-width="7"/><rect x="28" y="-14" width="19" height="34" rx="9" fill="${SUN}" stroke="${INK}" stroke-width="7"/>
    <path d="M44 14 Q52 38 22 46" fill="none" stroke="${INK}" stroke-width="5"/><circle cx="20" cy="46" r="5" fill="${COR}" stroke="${INK}" stroke-width="3"/></g>`;
  return svg(`${baseWords()}${bang({ x: 566, y: 168, s: 1, kind: 'face', shine: true })}${phones}`);
};

// ---------- 7. selo ----------
const L7 = () => svg(`
  <circle cx="320" cy="188" r="150" fill="${INK}"/><circle cx="320" cy="180" r="150" fill="${SUN}" stroke="${INK}" stroke-width="8"/>
  <circle cx="320" cy="180" r="140" fill="none" stroke="${INK}" stroke-width="3.5" stroke-dasharray="2 10" stroke-linecap="round"/>
  <path id="t7" d="M 220 180 A 100 100 0 0 1 420 180" fill="none"/><path id="b7" d="M 202 180 A 118 118 0 0 0 438 180" fill="none"/>
  <text font-family="Titan One" font-size="25" fill="#fff" stroke="${INK}" stroke-width="6" paint-order="stroke" letter-spacing="2" text-anchor="middle"><textPath href="#t7" startOffset="50%">ONLY ENGLISH</textPath></text>
  <text font-family="Nunito" font-weight="900" font-size="17" fill="${INK}" letter-spacing="4" text-anchor="middle"><textPath href="#b7" startOffset="50%">FALE SEM MEDO</textPath></text>
  ${bang({ x: 322, y: 192, s: .5, body: '#fff', rot: 8, sw: 14 })}`);

// ---------- 8. adesivo "slap" ----------
const L8 = () => {
  const die = `<filter id="die" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="11" result="d"/><feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="w"/><feMerge><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  return svg(`<g transform="translate(14 -2) rotate(-4 320 180) scale(.86) translate(20 2)"><g filter="url(#die)">${baseWords()}${bang({ x: 566, y: 172 })}</g>
    <g transform="translate(40 312) rotate(-2)"><rect x="0" y="0" width="390" height="42" rx="21" fill="${INK}" transform="translate(0 5)"/><rect x="0" y="0" width="390" height="42" rx="21" fill="${COR}" stroke="${INK}" stroke-width="5"/><text x="195" y="28" text-anchor="middle" font-family="Nunito" font-weight="900" font-size="19" letter-spacing="2" fill="#fff" stroke="${INK}" stroke-width="0">FALE SEM MEDO. PODE ERRAR.</text></g></g>`, SKY, `<defs>${die}</defs><pattern id="dd" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="1.8" fill="#fff" opacity=".25"/></pattern><rect width="640" height="360" fill="url(#dd)"/>`);
};

// ---------- 9. modo escuro ----------
const L9 = () => svg(`${wtext('Only', 48, 150, 116, { fill: SUN, shadow: SKY, stroke: INK })}${wtext('English', 48, 270, 116, { fill: '#fff', shadow: SKY, stroke: INK })}${bang({ x: 566, y: 172, body: COR, dot: SUN, shadow: SKY, dotColor: INK })}`, INK);

// ---------- 10. uma cor ----------
const mono = (c) => `<g fill="${c}"><text x="48" y="150" font-family="Titan One" font-size="116">Only</text><text x="48" y="270" font-family="Titan One" font-size="116">English</text>
  <g transform="translate(566 172) rotate(10)"><path d="${BODY}"/><g transform="translate(0 100)"><path d="${DOT}" fill="none" stroke="${c}" stroke-width="11" stroke-linejoin="round"/><circle cx="-13" cy="-3" r="5.5"/><circle cx="0" cy="-3" r="5.5"/><circle cx="13" cy="-3" r="5.5"/></g></g></g>`;
const L10 = () => svg(`<rect x="14" y="40" width="296" height="280" rx="26" fill="${CREAM}" stroke="${INK}" stroke-width="5"/><g transform="translate(34 100) scale(.4)">${mono(INK)}</g>
  <rect x="330" y="40" width="296" height="280" rx="26" fill="${INK}" stroke="${INK}" stroke-width="5"/><g transform="translate(350 100) scale(.4)">${mono('#fff')}</g>
  <text x="162" y="300" text-anchor="middle" font-family="Nunito" font-weight="900" font-size="15" fill="${INK}" letter-spacing="1.5">CARIMBO / FOTOCÓPIA</text><text x="478" y="300" text-anchor="middle" font-family="Nunito" font-weight="900" font-size="15" fill="#fff" letter-spacing="1.5">1 COR, FUNDO ESCURO</text>`, SKY);

// ---------- ícones ----------
function iconTile({ bg, body, dot, px, kind = 'dots', dotColor = '#fff', stroke = INK }) {
  const r = px * .26, s = px / 360 * 1.02;
  return `<svg width="${px}" height="${px}" viewBox="0 0 ${px} ${px}" style="display:block;overflow:visible">
    <rect x="${px * .02}" y="${px * .05}" width="${px * .96}" height="${px * .96}" rx="${r}" fill="${INK}"/>
    <rect x="${px * .02}" y="${px * .02}" width="${px * .96}" height="${px * .96}" rx="${r}" fill="${bg}" stroke="${INK}" stroke-width="${Math.max(2, px * .035)}"/>
    <g transform="translate(${px * .5} ${px * .5 - 6 * s})">${bang({ s: s, rot: 8, body, dot, kind, dotColor, stroke, sw: 10, shadow: INK })}</g></svg>`;
}
const ICONS = (px) => [
  iconTile({ bg: INK, body: SUN, dot: COR, px, kind: 'dots' }),
  iconTile({ bg: SUN, body: '#fff', dot: COR, px }),
  iconTile({ bg: SKY, body: SUN, dot: COR, px }),
  iconTile({ bg: '#fff', body: SUN, dot: COR, px }),
];
const L3 = () => `<div style="display:flex;gap:18px;align-items:center;justify-content:center;height:360px;background:${SKY}">${ICONS(128).map((s) => s).join('')}</div>`;

const LOGOS = [
  [1, 'Base refinada', 'O “!” com brilho, o ponto-balão com “digitando…” e uma estrela. É o logo principal.', L1],
  [2, 'Linha única', 'Para cabeçalhos largos e barras de topo: “Only English” numa linha só com o “!” crescendo no fim.', L2],
  [3, 'Ícone do app', 'Só o “!”: aba do navegador, tela inicial do celular, foto de perfil. 4 fundos.', L3],
  [4, 'Bubi vira o ponto', 'O ponto do “!” é o próprio mascote, ligando o logo ao personagem.', L4],
  [5, 'DM + exclamação', 'A ideia “conversa de chat” do Pedro: balões, “digitando…” e o ponto-balão roxo.', L5],
  [6, 'Ponto com fone', 'O ponto vira um rostinho de fone de ouvido: voz, aula, escuta.', L6],
  [7, 'Selo redondo', 'Adesivo circular com o “!” no centro: certificado, mural, redes sociais.', L7],
  [8, 'Adesivo “slap”', 'Borda branca recortada e etiqueta “Fale sem medo. Pode errar.”: sticker de caderno.', L8],
  [9, 'Modo escuro', 'Fundo azul-marinho, “Only” em amarelo, sombra em azul-céu e “!” coral.', L9],
  [10, 'Uma cor', 'Carimbo e fotocópia (azul-marinho) e versão branca para fundos escuros.', L10],
];
