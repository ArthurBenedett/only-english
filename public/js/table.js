// A mesa visual do cenário: os alunos sentados ao redor (um círculo com a inicial de cada um),
// o personagem da IA (o garçom, a barista...) ao lado e um balão de fala em cima de quem está falando.
// Só desenha: quem chama diz quem são os alunos, de quem é a vez e o que foi dito por último.
import { el, avatarFor } from './common.js';
import { sceneById } from './scenes.js';

const clip = (text, max) => {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
};

function bubble(text, { dots = false } = {}) {
  const node = el('div', dots ? 'ts-bubble dots' : 'ts-bubble');
  if (dots) node.append(el('i'), el('i'), el('i'));
  else node.textContent = text;
  return node;
}

export function createTable() {
  const root = el('div', 'table-scene');
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'Cenário da aula');

  const top = el('div', 'ts-top');
  const npc = el('div', 'ts-npc');
  const face = el('span', 'avatar lg');
  face.dataset.ai = 'true';
  face.dataset.emoji = 'true';
  face.setAttribute('aria-hidden', 'true');
  const npcName = el('small', 'ts-name');
  npc.append(face, npcName);
  const npcSlot = el('div', 'ts-npc-say');
  top.append(npc, npcSlot);

  const area = el('div', 'ts-area');
  const board = el('div', 'ts-board');
  const props = el('span', 'ts-props');
  props.setAttribute('aria-hidden', 'true');
  board.append(props);
  area.append(board);
  root.append(top, area);

  // o tamanho dos círculos acompanha o espaço: nunca maiores do que cabem na largura nem na altura da mesa
  function fit() {
    const w = root.clientWidth;
    const h = area.clientHeight;
    if (!w || !h) return;
    const factor = root.dataset.size === 'l' ? 0.62 : root.dataset.size === 'm' ? 0.8 : 1;
    const px = Math.max(30, Math.min(w * 0.12, h * 0.22, 84) * factor);
    area.style.setProperty('--seat', `${px.toFixed(1)}px`);
  }
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(fit);
    observer.observe(root);
    observer.observe(area);
  }

  const seats = new Map();   // id do aluno -> { node, slot, name }
  let promptKey = null;

  function seatFor(student) {
    let seat = seats.get(student.id);
    if (seat) return seat;
    const node = el('div', 'ts-seat');
    const slot = el('div', 'ts-slot');
    const name = el('small', 'ts-name');
    node.append(slot, avatarFor(student.name, '', student.c), name);
    area.append(node);
    seat = { node, slot, name, key: '' };
    seats.set(student.id, seat);
    return seat;
  }

  // students: [{id,name,c}], order: ids na ordem da roda, turn: {studentId,n,prompt}, said: {studentId,text,n} | null
  function update({ scene: sceneId, students, order = [], turn, said = null, paused = false, meId = null }) {
    const scene = sceneById(sceneId);
    if (!scene) return;
    root.dataset.scene = scene.id;
    face.textContent = scene.npc;
    npcName.textContent = scene.who.split(' ').pop(); // só o nome do personagem (Marco, Mia...)
    props.textContent = scene.props;

    // a ordem em que se senta é a da roda: quem fala depois fica ao lado, no sentido horário
    const byId = new Map(students.map((s) => [s.id, s]));
    const seated = [...order.filter((id) => byId.has(id)), ...students.map((s) => s.id).filter((id) => !order.includes(id))];
    const count = seated.length;
    root.dataset.size = count <= 6 ? 's' : count <= 10 ? 'm' : 'l';

    for (const [id, seat] of seats) if (!byId.has(id)) { seat.node.remove(); seats.delete(id); }

    seated.forEach((id, index) => {
      const student = byId.get(id);
      const seat = seatFor(student);
      const angle = Math.PI / 2 + (index * 2 * Math.PI) / count; // começa embaixo e gira no sentido horário
      const x = 50 + 40 * Math.cos(angle);
      const y = 50 + 38 * Math.sin(angle);
      seat.node.style.left = `${x}%`;
      seat.node.style.top = `${y}%`;
      seat.node.dataset.edge = x < 24 ? 'l' : x > 76 ? 'r' : 'c';
      seat.node.dataset.speaking = String(id === turn?.studentId && !paused);
      seat.node.dataset.me = String(id === meId);
      seat.name.textContent = clip(student.name, 12);

      // o balão: o que a pessoa acabou de dizer, ou "..." se é a vez dela
      let want = null;
      if (said && said.studentId === id) want = { key: `say:${said.n}:${said.text}`, text: clip(said.text, 90) };
      else if (id === turn?.studentId && !paused) want = { key: `dots:${turn.n}`, dots: true };
      const key = want?.key ?? '';
      if (seat.key !== key) {
        seat.key = key;
        seat.slot.replaceChildren(...(want ? [bubble(want.text, { dots: want.dots })] : []));
      }
    });

    fit();

    // a fala da IA (a pergunta de agora) aparece ao lado do personagem; some o balão se a aula parou
    const key = turn ? `${turn.n}` : '';
    if (key !== promptKey) {
      promptKey = key;
      npcSlot.replaceChildren(...(turn ? [bubble(clip(turn.prompt.text, 170))] : []));
    }
  }

  return { root, update };
}
