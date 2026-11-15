// Logo final: posição C + etiqueta vermelha com a frase 6, com a borda branca em UMA forma só (sem frestas azuis).
const PHRASE = 'CONVERSA DE VERDADE, EM INGLÊS';

// "fechamento": expande 22px e encolhe 11px. O contorno final é de 11px e os vãos de até ~22px entre as letras ficam preenchidos de branco.
const DIE2 = `<defs><filter id="die2" filterUnits="userSpaceOnUse" x="-150" y="-150" width="940" height="660">
  <feMorphology in="SourceAlpha" operator="dilate" radius="22" result="big"/>
  <feMorphology in="big" operator="erode" radius="11" result="closed"/>
  <feFlood flood-color="#fff"/><feComposite in2="closed" operator="in" result="white"/>
  <feMerge><feMergeNode in="white"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;

const finalInner = () => wtext('Only', 34, 148, 128) + wtext('English', 34, 275, 128) + bang({ x: 566, y: 250, s: .48 }) + tagBox(PHRASE);

const finalSvg = ({ bg = SKY, dots = false, closing = true } = {}) =>
  `<svg width="640" height="360" viewBox="0 0 640 360" xmlns="http://www.w3.org/2000/svg" style="display:block;background:${bg}">${DIE2}${SLAP_DEFS}${dots ? '<rect width="640" height="360" fill="url(#dd)"/>' : ''}<g transform="translate(46 8) scale(.86) rotate(-3 320 180)"><g filter="url(#${closing ? 'die2' : 'die'})">${finalInner()}</g></g></svg>`;
