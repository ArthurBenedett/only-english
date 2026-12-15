const $ = (sel) => document.querySelector(sel);
const chat = $('#chat');
const micBtn = $('#mic');
const live = $('#live');
const statusBox = $('#status');
const voiceSel = $('#voice');
const handsFreeBox = $('#handsfree');

// no celular não existe espaço, Backspace nem Esc: os avisos falam do toque
const touch = window.matchMedia('(pointer: coarse)').matches;
const TAP = touch ? 'Toque no microfone' : 'Aperte espaço';
const HINT = touch
  ? 'Toque no microfone e fale em inglês.'
  : 'Aperte espaço para falar em inglês. Aperte de novo para enviar.';
const LISTENING_HINT = touch
  ? 'Ouvindo. Toque no ■ para enviar.'
  : 'Ouvindo. Pode fazer pausas. Espaço envia, Backspace apaga, Esc cancela.';
live.textContent = HINT;
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;

let history = [];          // [{ role: 'user' | 'assistant', content }]
let lastUserMsg = null;    // onde a dica do coach é encaixada
let listening = false;
let busy = false;
let recognition = null;
let finalText = '';

// ---------- preferências ----------
function loadPref(key, fallback) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
function savePref(key, value) {
  try { localStorage.setItem(key, value); } catch { /* sem armazenamento, tudo bem */ }
}
const getOpt = (name) => document.querySelector(`input[name="${name}"]:checked`).value;
function setOpt(name, value) {
  const el = document.querySelector(`input[name="${name}"][value="${value}"]`);
  if (el) el.checked = true;
}

setOpt('level', loadPref('level', 'intermediate'));
setOpt('rate', loadPref('rate', '1'));
handsFreeBox.checked = loadPref('handsfree', '1') === '1';
document.querySelectorAll('input[name="level"], input[name="rate"]').forEach((input) => {
  input.onchange = () => savePref(input.name, input.value);
});
handsFreeBox.onchange = () => savePref('handsfree', handsFreeBox.checked ? '1' : '0');
voiceSel.onchange = () => savePref('voice', voiceSel.value);

// ---------- tema ----------
const root = document.documentElement;
const modeBtn = $('#mode');
function syncTheme() {
  setOpt('style', root.dataset.style);
  const dark = root.dataset.mode === 'dark';
  modeBtn.setAttribute('aria-pressed', String(dark));
  modeBtn.setAttribute('aria-label', dark ? 'Voltar para o modo claro' : 'Ativar modo escuro');
}
document.querySelectorAll('input[name="style"]').forEach((input) => {
  input.onchange = () => {
    root.dataset.style = input.value;
    savePref('style', input.value);
    play('theme');
  };
});
modeBtn.onclick = () => {
  root.dataset.mode = root.dataset.mode === 'dark' ? 'light' : 'dark';
  savePref('mode', root.dataset.mode);
  syncTheme();
  play('theme');
};
syncTheme();

const reviewBox = $('#review');
reviewBox.checked = loadPref('review', '0') === '1';
reviewBox.onchange = () => savePref('review', reviewBox.checked ? '1' : '0');

// correção ao vivo: confere o que você fala a cada pausa e mostra os erros antes de enviar
const liveCheckBox = $('#live-check');
liveCheckBox.checked = loadPref('livecheck', '1') === '1';
liveCheckBox.onchange = () => {
  savePref('livecheck', liveCheckBox.checked ? '1' : '0');
  if (liveCheckBox.checked) {
    scheduleLiveCheck();
  } else {
    clearTimeout(liveTimer);
    liveSeq++;
    liveMarks = null;
    renderDraft();
  }
};

// ---------- sons ----------
// Tudo é sintetizado na hora com Web Audio: não há arquivo de áudio para baixar.
const soundBox = $('#sounds');
soundBox.checked = loadPref('sounds', '1') === '1';
soundBox.onchange = () => savePref('sounds', soundBox.checked ? '1' : '0');

let audioCtx = null;
function audio() {
  if (!soundBox.checked) return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  audioCtx ??= new AudioCtx();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone({ freq, to = freq, dur = 0.1, type = 'sine', gain = 0.1, delay = 0 }) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.03);
}

// chiado filtrado que sobe ou desce de tom: vira "whoosh" ao enviar e "borracha" ao apagar
function noise({ dur = 0.15, from = 2000, to = 600, gain = 0.08, delay = 0 }) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + dur);
  const amp = ac.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + dur * 0.25);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t);
}

const sfx = {
  micOn: () => {
    tone({ freq: 520, to: 760, dur: 0.09, type: 'triangle' });
    tone({ freq: 780, to: 1100, dur: 0.11, type: 'triangle', delay: 0.08 });
  },
  micOff: () => tone({ freq: 900, to: 480, dur: 0.13, type: 'triangle' }),
  send: () => {
    noise({ dur: 0.2, from: 800, to: 3600, gain: 0.07 });
    tone({ freq: 620, to: 940, dur: 0.1, gain: 0.07, delay: 0.05 });
  },
  receive: () => {
    tone({ freq: 784, dur: 0.14, gain: 0.08 });
    tone({ freq: 1175, dur: 0.22, gain: 0.07, delay: 0.1 });
  },
  erase: () => {
    noise({ dur: 0.18, from: 3200, to: 600, gain: 0.09 });
    tone({ freq: 260, to: 140, dur: 0.12, gain: 0.07, delay: 0.1 });
  },
  cancel: () => tone({ freq: 320, to: 170, dur: 0.16, type: 'sawtooth', gain: 0.05 }),
  click: () => tone({ freq: 1500, to: 950, dur: 0.04, type: 'square', gain: 0.03 }),
  on: () => tone({ freq: 700, to: 1000, dur: 0.06, type: 'triangle', gain: 0.07 }),
  off: () => tone({ freq: 1000, to: 640, dur: 0.06, type: 'triangle', gain: 0.07 }),
  theme: () => {
    tone({ freq: 660, dur: 0.07, type: 'triangle', gain: 0.07 });
    tone({ freq: 990, dur: 0.1, type: 'triangle', gain: 0.07, delay: 0.07 });
  },
  error: () => tone({ freq: 240, to: 180, dur: 0.22, type: 'sawtooth', gain: 0.06 }),
};

function play(name) {
  try { sfx[name]?.(); } catch { /* sem áudio, o app segue normal */ }
}

// o navegador só libera o som depois do primeiro toque ou tecla
['pointerdown', 'keydown'].forEach((type) => document.addEventListener(type, audio, { once: true, capture: true }));

// cliques em botões e troca de opções
document.addEventListener('click', (event) => {
  const button = event.target.closest?.('button');
  if (button && !button.closest('#mic') && !['mode', 'clear', 'cancel'].includes(button.id)) play('click');
});
document.addEventListener('change', (event) => {
  const el = event.target;
  if (el.matches?.('input[type="checkbox"]')) play(el.checked ? 'on' : 'off');
  else if (el.matches?.('input[name="style"]')) return; // esse já toca o som de tema
  else if (el.matches?.('input[type="radio"], select')) play('click');
});

// os ajustes ficam sempre abertos (no celular eles ficam dentro do menu)
const settings = $('#settings');
settings.open = true;
settings.querySelector('summary').addEventListener('click', (event) => event.preventDefault());

// ---------- menu do celular ----------
// Na tela estreita, os ajustes abrem numa tela cheia por cima da conversa.
const rail = $('#rail');
const menuBtn = $('#menu');
function setMenu(open) {
  rail.dataset.open = String(open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Fechar ajustes' : 'Abrir ajustes');
  document.body.classList.toggle('menu-open', open);
}
menuBtn.onclick = () => setMenu(rail.dataset.open !== 'true');
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && rail.dataset.open === 'true') setMenu(false);
});
window.matchMedia('(min-width: 54em)').addEventListener('change', (event) => { if (event.matches) setMenu(false); });

// ---------- vozes ----------
function loadVoices() {
  const english = synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
  const saved = loadPref('voice', '');
  voiceSel.innerHTML = '';
  english
    .sort((a, b) => Number(/natural|online/i.test(b.name)) - Number(/natural|online/i.test(a.name)))
    .forEach((v) => {
      const opt = document.createElement('option');
      opt.value = v.name;
      opt.textContent = `${v.name} (${v.lang})`;
      voiceSel.appendChild(opt);
    });
  if (saved && english.some((v) => v.name === saved)) voiceSel.value = saved;
}
synth.onvoiceschanged = loadVoices;
loadVoices();

// Cada fala tem um número; só a mais recente avisa quando termina (as canceladas ficam mudas).
let speakId = 0;
function stopSpeaking() {
  speakId++;
  synth.cancel();
}

function speak(text, onDone) {
  synth.cancel();
  const id = ++speakId;
  const done = () => { if (id === speakId) onDone?.(); };
  const utter = new SpeechSynthesisUtterance(text);
  const voice = synth.getVoices().find((v) => v.name === voiceSel.value);
  if (voice) { utter.voice = voice; utter.lang = voice.lang; } else { utter.lang = 'en-US'; }
  utter.rate = Number(getOpt('rate'));
  utter.onend = done;
  utter.onerror = done;
  setStatus('O coach está falando…', 'speaking');
  synth.speak(utter);
}

// ---------- interface ----------
function setStatus(text = '', state = 'idle') {
  live.textContent = text || HINT;
  statusBox.dataset.state = state;
}

function scrollToEnd() {
  window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ponto onde o texto começa num elemento (a caixa de escrever ou a frase que aparece ao gravar)
function originOf(node) {
  const rect = node.getBoundingClientRect();
  const padding = parseFloat(getComputedStyle(node).paddingLeft) || 0;
  return { x: rect.left + padding, y: rect.top + rect.height / 2 };
}

// Faz a mensagem enviada "sair" de onde estava e deslizar até o lugar dela na conversa.
function flyFrom(wrap, from) {
  if (!from || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const bubble = wrap.querySelector('.bubble');
  const to = bubble.getBoundingClientRect();
  const dx = from.x - to.left;
  const dy = from.y - (to.top + to.height / 2);
  if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; // já está no lugar (ex.: o rascunho virou mensagem): sem animação
  wrap.style.position = 'relative';
  wrap.style.zIndex = 'calc(var(--z-dock) + 1)'; // passa por cima da barra de baixo durante o voo
  const flight = bubble.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) scale(.94)`, opacity: 0 },
      { opacity: 1, offset: 0.2 },
      { transform: 'none' },
    ],
    { duration: 650, easing: 'cubic-bezier(.2, .9, .25, 1)' },
  );
  const land = () => { wrap.style.position = ''; wrap.style.zIndex = ''; };
  flight.finished.then(land, land);
  setTimeout(land, 800); // garantia: o balão nunca fica preso por cima da barra
  return flight;
}

function addMessage(role, text, { from } = {}) {
  $('#empty')?.remove();
  const wrap = el('div', `msg ${role}`);
  wrap.append(el('span', 'who', role === 'user' ? 'você' : 'coach'), el('div', 'bubble', text));
  if (role !== 'user') wrap.prepend(bubiAvatar('happy'));
  if (from) wrap.style.animation = 'none'; // o voo já faz a entrada
  chat.appendChild(wrap);
  scrollToEnd();
  flyFrom(wrap, from);
  return wrap;
}

// o rostinho da IA ao lado das respostas
function bubiAvatar(expr) {
  const slot = el('span', 'bubi-av');
  if (window.Bubi) slot.append(window.Bubi.create(expr));
  return slot;
}

function addTyping() {
  const wrap = el('div', 'msg ai');
  const bubble = el('div', 'bubble typing');
  bubble.setAttribute('role', 'status');
  bubble.setAttribute('aria-label', 'O coach está escrevendo');
  bubble.append(el('i'), el('i'), el('i'));
  wrap.append(bubiAvatar('think'), el('span', 'who', 'coach'), bubble);
  chat.appendChild(wrap);
  scrollToEnd();
  return wrap;
}

// A dica mostra, palavra por palavra, o que você disse e como seria certo: "go → went".
// "o que disse → como fica certo" (a IA manda o trecho inteiro; na conferência ao vivo vêm pedaços)
function changeChip({ said, better }) {
  const item = el('span', 'chg');
  if (said) item.append(el('s', '', said));
  if (said && better) item.append(document.createTextNode('→'));
  if (!said) item.append(el('span', 'plus', 'faltou'));
  item.append(better ? el('b', '', better) : el('span', 'plus', '(a mais)'));
  return item;
}

function addTip(wrap, text, changes = [], fixed = null) {
  const tip = el('aside', 'tip');
  tip.append(el('strong', '', 'Dica'));
  // com explicação por correção (o coach novo): cada erro vem com a etiqueta do tipo e o porquê
  const explained = changes.some((c) => c.explanation);
  if (explained) {
    const list = el('ul', 'whys');
    for (const change of changes) {
      const row = el('li', 'why');
      const head = el('p', 'changes');
      head.append(changeChip(change));
      if (change.type) head.append(el('span', 'kind', change.type));
      row.append(head);
      if (change.explanation) row.append(el('p', 'because', change.explanation));
      list.appendChild(row);
    }
    tip.appendChild(list);
  } else if (changes.length) {
    const list = el('p', 'changes');
    for (const change of changes) list.appendChild(changeChip(change));
    tip.appendChild(list);
  }
  if (fixed) {
    const line = el('p', 'fixed');
    line.append(el('b', '', 'Certo: '), document.createTextNode(fixed));
    tip.appendChild(line);
  }
  if (text && !explained) tip.appendChild(el('p', '', text));
  wrap.appendChild(tip);
  return tip;
}

// Sublinha, na própria frase do aluno, as palavras erradas. A frase em si nunca é trocada.
// "wrong" conta só as palavras (pedaços com letra ou número), na mesma ordem em que o servidor comparou.
function markWrongWords(bubble, wrong) {
  if (!wrong.length) return;
  const marked = new Set(wrong);
  const parts = bubble.textContent.split(/(\s+)/);
  bubble.textContent = '';
  let index = 0;
  for (const part of parts) {
    if (!/[a-z0-9]/i.test(part)) {
      bubble.append(part); // espaço ou sinal solto
      continue;
    }
    if (marked.has(index)) {
      const [, before, word, after] = part.match(/^([^\w']*)(.*?)([^\w']*)$/);
      const span = el('span', 'err', word); // o sublinhado cobre só a palavra, sem a pontuação
      span.dataset.hint = 'err';
      bubble.append(before, span, after);
    } else {
      bubble.append(part);
    }
    index++;
  }
}

function addNote(wrap, text) {
  wrap.appendChild(el('p', 'note', text));
}

let trCount = 0;

function addAiExtras(wrap, reply, translation) {
  const extras = el('div', 'extras');

  const replay = el('button', 'pill');
  replay.type = 'button';
  replay.dataset.hint = 'replay';
  replay.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg><span>Ouvir de novo</span>';
  replay.onclick = () => speak(reply, () => setStatus());
  extras.appendChild(replay);
  wrap.appendChild(extras);

  if (translation) {
    const panelId = `traducao-${++trCount}`;
    const toggle = el('button', 'pill');
    toggle.type = 'button';
    toggle.dataset.hint = 'translate';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', panelId);
    toggle.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/></svg><span>Traduzir</span>';

    const panel = el('div', 'tr');
    panel.id = panelId;
    panel.inert = true;
    const inner = el('div', 'tr-inner');
    inner.appendChild(el('p', '', translation));
    panel.appendChild(inner);

    toggle.onclick = () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      toggle.querySelector('span').textContent = open ? 'Ocultar tradução' : 'Traduzir';
      panel.dataset.open = String(open);
      panel.inert = !open;
      // espera o cartão abrir e rola só o necessário para ele ficar acima da barra de baixo
      if (open) setTimeout(() => panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 320);
    };
    extras.appendChild(toggle);
    wrap.appendChild(panel);
  }

  scrollToEnd(); // as ações entram depois do balão, então rola de novo para elas aparecerem
}

function showError(message, title = 'Algo falhou') {
  play('error');
  const box = el('div', 'error');
  box.append(el('b', '', title), document.createTextNode(message));
  chat.appendChild(box);
  scrollToEnd();
}

function renderEmpty() {
  chat.appendChild($('#tpl-empty').content.cloneNode(true));
  window.Bubi?.fill(chat);
}

function updateMic() {
  micBtn.dataset.state = listening ? 'listening' : 'idle';
  micBtn.setAttribute('aria-label', listening ? 'Parar e enviar' : 'Falar');
}

// ---------- código de acesso ----------
// Quando o servidor exige um código (ACCESS_CODE), pedimos uma vez e guardamos só nesta aba.
let memoryCode = '';
function accessCode() {
  try { return sessionStorage.getItem('accessCode') ?? memoryCode; } catch { return memoryCode; }
}
function forgetAccessCode() {
  memoryCode = '';
  try { sessionStorage.removeItem('accessCode'); } catch { /* tudo bem */ }
}

function askAccessCode(retry, wrong) {
  const form = el('form', 'error access');
  const label = el('label', '', wrong ? 'Código incorreto. Tente de novo.' : demo.enabled ? 'Digite o código de acesso para usar sem os limites da demonstração.' : 'Esta sala pede um código de acesso.');
  const input = el('input');
  input.type = 'password';
  input.autocomplete = 'off';
  input.placeholder = 'Código de acesso';
  const button = el('button', 'btn btn-primary', 'Entrar');
  button.type = 'submit';
  form.append(label, input, button);
  form.onsubmit = (event) => {
    event.preventDefault();
    const code = input.value.trim();
    if (!code) return;
    memoryCode = code;
    liveBlockedUntil = 0; // a conferência ao vivo volta a funcionar
    try { sessionStorage.setItem('accessCode', code); } catch { /* o código vale só em memória */ }
    form.remove();
    retry();
  };
  chat.appendChild(form);
  input.focus();
  scrollToEnd();
}

// ---------- modo demonstração ----------
// Se o servidor está em modo demonstração (DEMO_MODE) e a pessoa não digitou um código, ela conversa com limites:
// mostramos quantas mensagens restam e desligamos a correção ao vivo (que dobraria as chamadas à IA).
let demo = { enabled: false };
const demoBanner = $('#demo-banner');
const liveHint = document.querySelector('[data-hint="live"] small');
const liveHintOriginal = liveHint?.textContent ?? '';
const inDemo = () => demo.enabled && !accessCode();

function renderDemo() {
  const on = inDemo();
  liveCheckBox.disabled = on;
  if (liveHint) liveHint.textContent = on ? 'Indisponível na demonstração. Com um código de acesso ela volta.' : liveHintOriginal;
  if (on) liveBlockedUntil = Number.MAX_SAFE_INTEGER;
  demoBanner.hidden = !on;
  if (!on) return;
  const text = demo.siteOpen === false
    ? 'A demonstração de hoje esgotou para todo mundo. Volte amanhã ou use um código de acesso.'
    : `Modo demonstração: ${demo.remaining} ${demo.remaining === 1 ? 'mensagem restante' : 'mensagens restantes'} (até ${demo.limits.hour} por hora e ${demo.limits.day} por dia). Mensagens de até ${demo.maxChars} letras, sem correção ao vivo.`;
  const button = el('button', 'mini', 'Tenho um código');
  button.type = 'button';
  button.onclick = () => { demoBanner.querySelector('form')?.remove(); askAccessCode(renderDemo, false); };
  demoBanner.replaceChildren(el('span', '', text), button);
}

async function refreshDemo() {
  try {
    const res = await fetch('/api/chat?status=1');
    demo = res.ok ? ((await res.json()).demo ?? { enabled: false }) : { enabled: false };
  } catch {
    demo = { enabled: false };
  }
  renderDemo();
}

// ---------- conversa ----------
async function send(text, { hidden = false, from, voice = false, unsure = false, marks = null } = {}) {
  if (busy) return;
  busy = true;
  history.push({ role: 'user', content: text });
  if (!hidden) {
    lastUserMsg = addMessage('user', text, { from });
    play('send');
  }

  const userMsg = hidden ? null : lastUserMsg;
  if (unsure && userMsg) addNote(userMsg, 'O microfone teve dúvida ao ouvir esta frase. Pode ser erro dele, e não seu.');

  // o que a conferência ao vivo já achou aparece na hora, sem esperar a resposta do coach
  let preview = null;
  if (marks?.changes.length && userMsg) {
    markWrongWords(userMsg.querySelector('.bubble'), marks.wrong);
    preview = addTip(userMsg, null, marks.changes);
  }
  const typing = addTyping();
  setStatus('O coach está pensando…', 'thinking');

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(accessCode() && { 'x-access-code': accessCode() }) },
      body: JSON.stringify({ messages: history.slice(-20), level: getOpt('level'), voice, unsure }),
    });
    const data = await res.json().catch(() => ({}));
    typing.remove();

    if (res.status === 401 && data.code === 'access_required') {
      const hadCode = Boolean(accessCode());
      forgetAccessCode();
      renderDemo();
      history.pop();
      if (!hidden && lastUserMsg) { lastUserMsg.remove(); lastUserMsg = null; }
      busy = false;
      setStatus();
      askAccessCode(() => send(text, { hidden, voice, unsure }), hadCode);
      return;
    }
    if (res.status === 429 && data.code === 'demo_limit') {
      demo.remaining = 0;
      if (data.scope === 'site_day') demo.siteOpen = false;
      renderDemo();
    }
    if (!res.ok) {
      const failure = new Error(data.error || 'Algo deu errado.');
      if (String(data.code).startsWith('demo_')) failure.title = 'Limite da demonstração'; // não é uma falha: é o limite do modo demo
      throw failure;
    }
    if (data.demo) Object.assign(demo, data.demo, { enabled: true });
    renderDemo(); // com um código aceito, o aviso some e a correção ao vivo volta

    // a IA devolveu o que você falou com maiúsculas e pontuação completas: troca o texto do balão
    if (voice && data.heard && userMsg?.isConnected) {
      userMsg.querySelector('.bubble').textContent = data.heard;
      history[history.length - 1].content = data.heard;
    }
    history.push({ role: 'assistant', content: data.reply });
    // para o "Meu desempenho" (desempenho.js): a frase do aluno e o que o coach corrigiu nela
    if (!hidden) saveSentence(voice && data.heard ? data.heard : text, data.changes ?? []);
    preview?.remove(); // a dica completa do coach substitui a prévia
    if (userMsg?.isConnected) {
      markWrongWords(userMsg.querySelector('.bubble'), data.wrong ?? []);
      if (data.correction || data.changes?.length) addTip(userMsg, data.correction, data.changes ?? [], data.fixed);
    }
    const aiWrap = addMessage('ai', data.reply);
    play('receive');
    addAiExtras(aiWrap, data.reply, data.translation);

    busy = false;
    speak(data.reply, () => {
      setStatus();
      // com uma janela aberta por cima, o microfone não abre sozinho
      if (handsFreeBox.checked && !document.querySelector('dialog[open]')) startListening();
    });
  } catch (err) {
    typing.remove();
    history.pop(); // tira a mensagem que não foi respondida
    busy = false;
    showError(err instanceof TypeError ? 'Não consegui falar com o servidor. Verifique a conexão.' : err.message, err.title);
    setStatus();
  }
}

// ---------- pontuação do que foi falado ----------
// O Chrome entrega a fala em minúsculas e sem pontuação. Aqui arrumamos o básico na hora;
// logo depois o coach devolve uma versão mais completa (vírgulas, nomes próprios) que substitui esta.
const QUESTION_START = /^(who|whom|whose|what|when|where|why|which|how|do|does|did|is|are|am|was|were|can|could|will|would|shall|should|may|might|have|has|had|isn't|aren't|wasn't|weren't|don't|doesn't|didn't|can't|couldn't|won't|wouldn't|shouldn't|haven't|hasn't|hadn't)\b/i;
let voiceDraft = ''; // texto falado que foi para a caixa de "conferir antes de enviar"
let voiceUnsure = false; // o microfone teve dúvida nesse texto

// primeira letra e "I" maiúsculos (sem mexer na pontuação)
function capitalizeBasics(raw) {
  let text = raw.replace(/\s+/g, ' ').trim();
  if (!text) return '';
  text = text.replace(/\bi(['’](?:m|ve|ll|d))?(?![\w'’])/gi, (_match, contraction = '') => `I${contraction}`);
  return text[0].toUpperCase() + text.slice(1);
}

function formatSpeech(raw) {
  let text = capitalizeBasics(raw);
  if (!text) return '';
  if (!/[.!?…]$/.test(text)) text += QUESTION_START.test(text) ? '?' : '.';
  return text;
}

// ---------- rascunho ao vivo ----------
// Enquanto você fala, as palavras aparecem num balão de rascunho na conversa.
// A cada pausa, a IA confere o que já foi dito, e o rascunho já mostra o que está errado, antes de enviar.
let draftWrap = null;
let draftBubble = null;
let currentInterim = '';  // trecho que o Chrome ainda está ouvindo (ainda pode mudar)
let liveMarks = null;     // { text, wrong, changes } do último resultado da conferência
let liveTimer = null;
let liveBusy = false;
let liveSeq = 0;          // sobe a cada nova gravação, para descartar respostas atrasadas
let liveLastAt = 0;
let liveLastText = '';
let liveBlockedUntil = 0;

const LIVE_MIN_WORDS = 3;     // frases menores que isso não valem uma conferência
const LIVE_QUIET_MS = 900;    // espera a fala "assentar" antes de conferir
const LIVE_MIN_GAP_MS = 2500; // no mínimo 2,5 s entre uma conferência e outra

const tokenNorms = (text) =>
  text.split(/\s+/).filter((t) => /[a-z0-9]/i.test(t)).map((t) => t.toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9']/g, ''));

// só o que já ficou "fechado" (sem o trecho que ainda pode mudar)
const finalSoFar = () => `${committed} ${finalText}`.replace(/\s+/g, ' ').trim();

// as marcações só valem se o texto conferido é o começo do que está na tela
function marksFor(text) {
  if (!liveMarks) return null;
  const checked = tokenNorms(liveMarks.text);
  const now = tokenNorms(text);
  return checked.length <= now.length && checked.every((word, i) => word === now[i]) ? liveMarks : null;
}

function removeDraft() {
  draftWrap?.remove();
  draftWrap = null;
  draftBubble = null;
}

function renderDraft() {
  const finals = finalSoFar();
  const interim = currentInterim.trim();
  if (!listening || (!finals && !interim)) {
    removeDraft();
    return;
  }

  if (!draftWrap?.isConnected) {
    $('#empty')?.remove();
    draftWrap = el('div', 'msg user draft');
    draftWrap.setAttribute('aria-hidden', 'true'); // o texto é lido no envio, e não a cada palavra
    draftBubble = el('div', 'bubble');
    draftWrap.appendChild(draftBubble);
    chat.appendChild(draftWrap);
  }

  draftBubble.textContent = capitalizeBasics(finals);
  const marks = liveCheckBox.checked ? marksFor(finals) : null;
  if (marks) markWrongWords(draftBubble, marks.wrong);
  if (interim) draftBubble.append(finals ? ' ' : '', el('span', 'interim', finals ? interim : capitalizeBasics(interim)));

  draftWrap.querySelector('.tip')?.remove();
  if (marks?.changes.length) addTip(draftWrap, null, marks.changes);
  scrollToEnd();
}

function scheduleLiveCheck() {
  if (!liveCheckBox.checked || !listening) return;
  const text = finalSoFar();
  if (tokenNorms(text).length < LIVE_MIN_WORDS || text === liveLastText) return;
  clearTimeout(liveTimer);
  liveTimer = setTimeout(runLiveCheck, Math.max(LIVE_QUIET_MS, liveLastAt + LIVE_MIN_GAP_MS - Date.now()));
}

async function runLiveCheck() {
  if (!liveCheckBox.checked || !listening || liveBusy || Date.now() < liveBlockedUntil) return;
  const text = finalSoFar();
  if (tokenNorms(text).length < LIVE_MIN_WORDS || text === liveLastText) return;

  liveBusy = true;
  liveLastAt = Date.now();
  liveLastText = text;
  const seq = liveSeq;
  try {
    const res = await fetch('/api/check', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(accessCode() && { 'x-access-code': accessCode() }) },
      body: JSON.stringify({ text }),
    });
    if (res.status === 401) liveBlockedUntil = Number.MAX_SAFE_INTEGER; // o chat pede o código, e depois a conferência volta
    else if (res.status === 429) liveBlockedUntil = Date.now() + 30_000;
    else if (!res.ok) liveBlockedUntil = Date.now() + 10_000;
    else {
      const data = await res.json();
      if (seq === liveSeq && listening) {
        liveMarks = { text, wrong: data.wrong ?? [], changes: data.changes ?? [] };
        renderDraft();
      }
    }
  } catch {
    liveBlockedUntil = Date.now() + 10_000; // sem internet ou erro: para um instante, sem fazer barulho
  } finally {
    liveBusy = false;
    scheduleLiveCheck(); // se você falou mais enquanto isso, confere de novo
  }
}

function resetLive() {
  clearTimeout(liveTimer);
  liveSeq++;
  liveMarks = null;
  liveLastText = '';
  currentInterim = '';
}

// ---------- microfone ----------
// O microfone fica aberto até você mandar parar (espaço ou toque no botão).
// O Chrome encerra o reconhecimento sozinho a cada pausa, então reiniciamos e juntamos o texto.
let wantListening = false;
let discardNext = false;
let restarting = false;
let committed = '';
let sessionConf = []; // confiança (0 a 1) que o Chrome deu aos trechos já fechados
let currentConf = []; // confiança dos trechos da gravação atual

function createRecognition() {
  const rec = new SpeechRecognition();
  rec.lang = 'en-US';
  rec.interimResults = true;
  rec.continuous = true;

  rec.onresult = (event) => {
    let interim = '';
    finalText = '';
    currentConf = [];
    for (const result of event.results) {
      if (result.isFinal) {
        finalText += result[0].transcript;
        if (result[0].confidence > 0) currentConf.push(result[0].confidence);
      } else {
        interim += result[0].transcript;
      }
    }
    currentInterim = interim;
    renderDraft();
    scheduleLiveCheck();
  };

  rec.onerror = (event) => {
    if (event.error === 'no-speech' || event.error === 'aborted') return; // silêncio não encerra: segue ouvindo
    wantListening = false;
    discardNext = true;
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      showError('O navegador bloqueou o microfone. Clique no cadeado ao lado do endereço, permita o microfone e tente de novo.');
    } else {
      showError('O reconhecimento de voz falhou: ' + event.error);
    }
  };

  rec.onend = () => {
    if (rec !== recognition) return; // instância antiga, já descartada
    if (wantListening) {
      sessionConf.push(...currentConf);
      currentConf = [];
      committed = `${committed} ${finalText}`.trim();
      finalText = '';
      try {
        recognition = createRecognition();
        recognition.start();
        return;
      } catch { /* cai no encerramento abaixo */ }
    }
    finishListening();
  };

  return rec;
}

function finishListening() {
  listening = false;
  updateMic();
  const origin = draftBubble ? originOf(draftBubble) : originOf(live); // de onde a mensagem "sai"
  const marks = marksFor(finalSoFar());                                // o que a conferência ao vivo já achou
  const text = formatSpeech(`${committed} ${finalText}`);
  // se o próprio Chrome ficou em dúvida, avisamos: pode ser erro do microfone, não seu
  sessionConf.push(...currentConf);
  const average = sessionConf.length ? sessionConf.reduce((sum, c) => sum + c, 0) / sessionConf.length : 1;
  const unsure = average < 0.75;
  sessionConf = [];
  currentConf = [];
  committed = '';
  finalText = '';
  recognition = null;
  removeDraft();
  resetLive();
  if (discardNext) {
    discardNext = false;
    setStatus();
    return;
  }
  if (!text) {
    setStatus(`Não ouvi nada. ${TAP} e tente de novo.`);
  } else if (reviewBox.checked) {
    const input = $('#text');
    input.value = text;
    voiceDraft = text;
    voiceUnsure = unsure;
    input.focus();
    setStatus('Confira o texto, corrija se precisar e aperte Enter para enviar.');
  } else {
    send(text, { from: origin, voice: true, unsure, marks });
  }
}

function startListening() {
  if (!SpeechRecognition || listening || busy) return;
  stopSpeaking();
  committed = '';
  finalText = '';
  sessionConf = [];
  currentConf = [];
  removeDraft();
  resetLive();
  wantListening = true;
  discardNext = false;
  recognition = createRecognition();
  try {
    recognition.start();
    listening = true;
    updateMic();
    setStatus(LISTENING_HINT, 'listening');
    play('micOn');
  } catch {
    wantListening = false;
    recognition = null;
  }
}

function stopListening() {
  if (!listening || restarting) return;
  wantListening = false;
  setStatus('Enviando…', 'thinking');
  play('micOff');
  recognition.stop();
}

function abortListening() {
  if (!listening) return;
  wantListening = false;
  const rec = recognition;
  recognition = null;
  committed = '';
  finalText = '';
  sessionConf = [];
  currentConf = [];
  listening = false;
  removeDraft();
  resetLive();
  updateMic();
  rec.abort();
}

function toggleMic() {
  if (listening) stopListening();
  else startListening();
}

micBtn.onclick = toggleMic;

// Apagar o que foi falado (e seguir ouvindo) ou cancelar a gravação inteira.
function clearTranscript() {
  if (!listening || restarting) return;
  play('erase');
  committed = '';
  finalText = '';
  sessionConf = [];
  currentConf = [];
  removeDraft();
  resetLive();
  restarting = true;
  const old = recognition;
  const fresh = createRecognition();
  recognition = fresh;
  old.onresult = null;
  old.onerror = null;
  old.onend = () => {
    restarting = false;
    if (recognition !== fresh) return;
    try {
      fresh.start();
      setStatus(LISTENING_HINT, 'listening');
    } catch {
      wantListening = false;
      listening = false;
      recognition = null;
      updateMic();
      setStatus();
    }
  };
  old.abort();
}

function cancelListening() {
  if (!listening) return;
  play('cancel');
  restarting = false;
  abortListening();
  setStatus(`Gravação cancelada. ${TAP} para tentar de novo.`);
}

$('#clear').onclick = clearTranscript;
$('#cancel').onclick = cancelListening;

document.addEventListener('keydown', (event) => {
  if (!listening || event.repeat) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    cancelListening();
  } else if ((event.key === 'Backspace' || event.key === 'Delete') && !event.target.closest?.('input, textarea, select, [contenteditable]')) {
    event.preventDefault();
    clearTranscript();
  }
});

// Espaço = começar a falar / enviar. Fica de fora quando você está digitando ou usando outro controle.
document.addEventListener('keydown', (event) => {
  if (event.code !== 'Space' || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
  if (document.querySelector('dialog[open]')) return; // numa janela aberta, o espaço não liga o microfone
  const target = event.target;
  if (target.closest?.('input, textarea, select, summary, [contenteditable]')) return;
  if (target.closest?.('button') && target !== micBtn) return;
  event.preventDefault();
  micBtn.blur();
  if (busy || !SpeechRecognition) return;
  stopSpeaking(); // interrompe o coach, se ele estiver falando
  toggleMic();
});

// Depois de usar o mouse ou o toque num controle, tira o foco dele para o espaço voltar a ser do microfone.
let pointerUsed = false;
document.addEventListener('pointerdown', () => { pointerUsed = true; }, true);
document.addEventListener('keydown', (event) => { if (event.code !== 'Space') pointerUsed = false; }, true);
document.addEventListener('change', (event) => { if (pointerUsed) event.target.blur?.(); });
document.addEventListener('click', (event) => { if (pointerUsed) event.target.closest?.('button')?.blur(); });

// ---------- ações ----------
$('#form').onsubmit = (event) => {
  event.preventDefault();
  const input = $('#text');
  const text = input.value.trim();
  if (!text) return;
  const from = originOf(input);
  input.value = '';
  input.blur();
  abortListening();
  stopSpeaking();
  const voice = text === voiceDraft; // veio da fala e não foi mexido na caixa
  const unsure = voice && voiceUnsure;
  voiceDraft = '';
  voiceUnsure = false;
  send(text, { from, voice, unsure });
};

function startConversation(topic) {
  const about = topic ? ` about ${topic}` : '';
  send(`Please start the conversation with a friendly greeting and one simple question${about}.`, { hidden: true });
}
chat.addEventListener('click', (event) => {
  const starter = event.target.closest('[data-start]');
  if (starter) startConversation(starter.dataset.topic);
});

$('#reset').onclick = () => {
  setMenu(false);
  stopSpeaking();
  abortListening();
  history = [];
  lastUserMsg = null;
  busy = false;
  setStatus();
  chat.innerHTML = '';
  renderEmpty();
};

if (!SpeechRecognition) {
  $('#support-banner').hidden = false;
  micBtn.disabled = true;
  micBtn.title = 'Este navegador não suporta reconhecimento de voz';
}

renderEmpty();
refreshDemo(); // pergunta ao servidor se é modo demonstração e quantas mensagens restam
