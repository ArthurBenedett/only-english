// Logo escolhido: posição C (“English!” colado como letra), com etiqueta vermelha embaixo. Só a frase muda.
const tagBox = (text) => {
  const w = Math.round(text.length * 13.6 + 50);
  return `<g transform="translate(${312 - w / 2} 298) rotate(-2 ${w / 2} 21)">
    <rect x="0" y="0" width="${w}" height="44" rx="22" fill="${INK}" transform="translate(0 6)"/>
    <rect x="0" y="0" width="${w}" height="44" rx="22" fill="${COR}" stroke="${INK}" stroke-width="5"/>
    <text x="${w / 2}" y="29.5" text-anchor="middle" font-family="Nunito" font-weight="900" font-size="19" letter-spacing="1.6" fill="#fff">${text}</text></g>`;
};
const logoC = (text) => slap(
  die(wtext('Only', 34, 148, 128) + wtext('English', 34, 275, 128) + bang({ x: 566, y: 250, s: .48 }) + tagBox(text)),
  { tilt: -3, fit: 'translate(46 8) scale(.86)' });

const FRASES = [
  ['1', 'AQUI SÓ SE FALA INGLÊS', 'A frase que o app já usa. Funciona como regra de sala (a professora gostou), mas fica só no mural e na apostila.'],
  ['2', 'FALE. ERRE. APRENDA.', 'Curta, em três tempos. Tira o medo e explica o método, sem texto longo.'],
  ['3', 'PODE ERRAR, A GENTE CORRIGE', 'A mais acolhedora. Diz o que o app faz (corrige) e acalma quem tem vergonha.'],
  ['4', 'BORA FALAR INGLÊS?', 'Mais jovem, parece convite. Combina com o jeito de jogo que o Pedro pediu.'],
  ['5', 'SPEAK UP! MISTAKES WELCOME', 'Em inglês, já treina o olho do aluno. Mais “de marca”, menos explicativa.'],
  ['6', 'CONVERSA DE VERDADE, EM INGLÊS', 'Fala do valor do app (conversar com uma IA), mais séria. É a mais longa.'],
];
