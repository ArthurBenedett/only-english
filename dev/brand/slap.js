// Adesivo "slap": borda branca recortada, leve inclinação, fundo pontilhado. Sem frase embaixo.
// Cada variação muda ONDE fica o "!" (o ponto de exclamação com ponto-balão).
const SLAP_DEFS = `<defs>
  <filter id="die" filterUnits="userSpaceOnUse" x="-120" y="-120" width="880" height="600"><feMorphology in="SourceAlpha" operator="dilate" radius="10" result="d"/><feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="w"/><feMerge><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <pattern id="dd" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="1.8" fill="#fff" opacity=".25"/></pattern></defs>`;
const slap = (inner, { tilt = -3, fit = '' } = {}) =>
  `<svg width="640" height="360" viewBox="0 0 640 360" xmlns="http://www.w3.org/2000/svg" style="display:block;background:${SKY}">${SLAP_DEFS}<rect width="640" height="360" fill="url(#dd)"/><g transform="${fit} rotate(${tilt} 320 180)">${inner}</g></svg>`;
const die = (inner) => `<g filter="url(#die)">${inner}</g>`;
const words = (x = 44, y1 = 150, y2 = 270, size = 116) => wtext('Only', x, y1, size) + wtext('English', x, y2, size);

const SLAPS = [
  ['A', 'À direita, alto', 'Como é hoje: o “!” cobre as duas linhas, no canto direito.',
    () => slap(die(words() + bang({ x: 566, y: 172 })), { tilt: -3, fit: 'translate(18 10) scale(.94)' })],
  ['B', 'À direita, só ao lado de “English”', 'O “!” fica na altura da linha de baixo e “Only” sobra por cima. Conjunto mais compacto.',
    () => slap(die(words(40, 140, 262) + bang({ x: 546, y: 232, s: .7 })), { tilt: -2, fit: 'translate(26 10) scale(.92)' })],
  ['C', 'Colado como letra', '“English!” lê como uma palavra só: o “!” tem a altura das letras.',
    () => slap(die(wtext('Only', 34, 148, 128) + wtext('English', 34, 275, 128) + bang({ x: 566, y: 250, s: .48 })), { tilt: -3, fit: 'translate(14 -6) scale(.94)' })],
  ['D', 'À esquerda', 'O “!” abre a frase, como um grito antes de “Only English”.',
    () => slap(die(bang({ x: 66, y: 178, s: .95, rot: -10 }) + words(134)), { tilt: 3, fit: 'translate(10 10) scale(.92)' })],
  ['E', 'Gigante, atrás das letras', 'O “!” vira o fundo do adesivo e aparece por cima e por baixo do nome.',
    () => slap(die(bang({ x: 548, y: 132, s: 1.12, rot: 14 }) + words(40)), { tilt: -4, fit: 'translate(18 30) scale(.88)' })],
  ['F', 'Na frente das letras', 'O “!” sobreposto às letras “sh”, como um adesivo colado em cima.',
    () => slap(die(words(40) + bang({ x: 520, y: 172, s: .85, rot: 10 })), { tilt: -3, fit: 'translate(20 10) scale(.94)' })],
  ['G', 'Logo depois de “Only”', '“Only!” em cima e “English” embaixo: o grito já na primeira palavra.',
    () => slap(die(words(44) + bang({ x: 372, y: 104, s: .52, rot: 10 })), { tilt: -3, fit: 'translate(50 10) scale(.94)' })],
  ['H', 'Linha única', 'Tudo numa linha só, com o “!” crescendo no fim. Para cabeçalhos e barras de topo.',
    () => slap(die(wtext('Only English', 24, 214, 80, { sw: 12, dy: 7 }) + bang({ x: 594, y: 140, s: .72, sw: 11 })), { tilt: -2, fit: 'translate(8 10) scale(.98)' })],
  ['I', 'Segundo adesivo', 'O “!” é outro adesivo, com borda própria, colado por cima e mais inclinado.',
    () => slap(die(words(40)) + die(bang({ x: 536, y: 176, s: 1.02, rot: 18 })), { tilt: -3, fit: 'translate(20 10) scale(.94)' })],
];
