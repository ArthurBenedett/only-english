// Cenários da aula (a ambientação): o que o professor escolhe e o aviso que professor e alunos veem.
// As instruções da IA para cada cenário ficam no servidor (lib/party-scenes.js); aqui só ficam nome, emoji e explicação.
// Os ids precisam ser os mesmos nos dois lugares (o teste "npm run test:ui" confere).
import { el } from './common.js';

export const SCENES = [
  { id: 'restaurant', emoji: '🍽️', name: 'Restaurante', npc: '🤵', props: '🍽️ 🍷 🕯️', spot: 'Mesa', who: 'o garçom Marco', you: 'um cliente sentado à mesa com os amigos' },
  { id: 'cafe', emoji: '☕', name: 'Cafeteria', npc: '🧑‍🍳', props: '☕ 🥐', spot: 'Balcão', who: 'a barista Mia', you: 'um cliente na fila do balcão' },
  { id: 'airport', emoji: '✈️', name: 'Aeroporto', npc: '🧑‍✈️', props: '🧳 🎫', spot: 'Check-in', who: 'a atendente Helen', you: 'um viajante no check-in' },
  { id: 'hotel', emoji: '🏨', name: 'Hotel', npc: '🛎️', props: '🔑 🧳', spot: 'Recepção', who: 'o recepcionista Sam', you: 'um hóspede chegando' },
  { id: 'shop', emoji: '👕', name: 'Loja de roupas', npc: '🧑‍💼', props: '👕 🛍️', spot: 'Loja', who: 'o vendedor Jo', you: 'um cliente fazendo compras' },
  { id: 'doctor', emoji: '🩺', name: 'Consulta médica', npc: '🧑‍⚕️', props: '🩺 📋', spot: 'Consultório', who: 'a Dra. Lee', you: 'um paciente com um probleminha (um resfriado, por exemplo)' },
  { id: 'interview', emoji: '💼', name: 'Entrevista de emprego', npc: '👩‍💼', props: '💼 📄', spot: 'Sala', who: 'a entrevistadora Clark', you: 'um candidato à vaga' },
  { id: 'school', emoji: '🎒', name: 'Primeiro dia de aula', npc: '🧒', props: '📚 ✏️', spot: 'Pátio', who: 'o colega novo Alex', you: 'um aluno que acabou de conhecê-lo' },
  { id: 'city', emoji: '🗺️', name: 'Perdido na cidade', npc: '🧑', props: '🗺️ 🚏', spot: 'Rua', who: 'a moradora Kim', you: 'um turista precisando de ajuda' },
];

export const sceneById = (id) => SCENES.find((scene) => scene.id === id) ?? null;

// o cartão "onde estamos": emoji, nome do cenário e quem é quem
export function sceneBanner(id) {
  const scene = sceneById(id);
  if (!scene) return null;
  const box = el('div', 'scene-banner');
  box.dataset.scene = scene.id;
  const emoji = el('span', 'scene-emoji', scene.emoji);
  emoji.setAttribute('aria-hidden', 'true');
  const text = el('div', 'scene-text');
  text.append(el('b', '', `Cenário: ${scene.name}`), el('small', '', `A IA é ${scene.who}. Você é ${scene.you}.`));
  box.append(emoji, text);
  return box;
}

// mostra (ou esconde) o cartão dentro de uma caixa; só refaz quando o cenário muda
export function showScene(container, id) {
  if (!container) return;
  const key = sceneById(id)?.id ?? '';
  if (container.dataset.shown === key) return;
  container.dataset.shown = key;
  const banner = key ? sceneBanner(key) : null;
  container.replaceChildren(...(banner ? [banner] : []));
  container.hidden = !banner;
}
