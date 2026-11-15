// Peças compartilhadas pelas páginas de sala (sala.js do aluno e professor.js).
// Tudo que vem do servidor entra na página só como TEXTO (textContent), nunca como HTML.

export const $ = (selector, root = document) => root.querySelector(selector);

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ---------- armazenamento (se o navegador bloquear, o app segue funcionando sem lembrar) ----------
const area = (kind) => { try { return kind === 'local' ? localStorage : sessionStorage; } catch { return null; } };
export function readJson(kind, key) {
  try { return JSON.parse(area(kind)?.getItem(key) ?? 'null'); } catch { return null; }
}
export function writeJson(kind, key, value) {
  try { area(kind)?.setItem(key, JSON.stringify(value)); } catch { /* tudo bem */ }
}
export function dropKey(kind, key) {
  try { area(kind)?.removeItem(key); } catch { /* tudo bem */ }
}
export function loadPref(key, fallback) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
export function savePref(key, value) {
  try { localStorage.setItem(key, value); } catch { /* tudo bem */ }
}

// ---------- código de acesso (o mesmo guardado pela página principal, só nesta aba) ----------
export const getAccessCode = () => { try { return sessionStorage.getItem('accessCode') ?? ''; } catch { return ''; } };
export const setAccessCode = (code) => { try { sessionStorage.setItem('accessCode', code); } catch { /* tudo bem */ } };

// ---------- conversa com o servidor ----------
export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function api(action, body = {}, { access = false } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (access && getAccessCode()) headers['x-access-code'] = getAccessCode();
  let res;
  try {
    res = await fetch('/api/party', { method: 'POST', headers, body: JSON.stringify({ action, ...body }) });
  } catch {
    throw new ApiError(0, 'offline', 'Sem conexão com o servidor.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.code ?? 'error', data.error || 'Algo deu errado.');
  return data;
}

// ---------- pop-up de confirmação (no lugar do alerta feio do navegador) ----------
// Devolve uma promessa: true se a pessoa confirmou; false se cancelou, apertou Esc ou clicou fora.
let modalCount = 0;
export function confirmDialog({ title, message = '', confirm = 'Confirmar', cancel = 'Cancelar', danger = false }) {
  if (typeof HTMLDialogElement === 'undefined') return Promise.resolve(window.confirm(`${title}\n${message}`));
  return new Promise((resolve) => {
    const id = ++modalCount;
    const dialog = el('dialog', 'modal');
    dialog.setAttribute('aria-labelledby', `modal-title-${id}`);
    dialog.setAttribute('aria-describedby', `modal-text-${id}`);
    const form = el('form');
    form.method = 'dialog';
    const heading = el('h2', '', title);
    heading.id = `modal-title-${id}`;
    const text = el('p', 'modal-text', message);
    text.id = `modal-text-${id}`;
    const actions = el('div', 'modal-actions');
    const no = el('button', 'btn', cancel);
    no.type = 'button';
    const yes = el('button', danger ? 'btn btn-danger' : 'btn btn-primary', confirm);
    yes.type = 'submit';
    yes.value = 'ok';
    actions.append(no, yes);
    form.append(heading, text, actions);
    dialog.append(form);

    no.onclick = () => dialog.close('cancel');
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close('cancel'); }); // clicou fora
    dialog.addEventListener('keydown', (event) => { if (event.key === 'Escape') { event.preventDefault(); dialog.close('cancel'); } }); // Esc cancela
    dialog.addEventListener('close', () => { const ok = dialog.returnValue === 'ok'; dialog.remove(); play(ok ? 'on' : 'off'); resolve(ok); });
    document.body.append(dialog);
    dialog.showModal();
    (danger ? no : yes).focus(); // numa ação perigosa, o foco começa em "Cancelar"
  });
}

// ---------- menu de configurações (o "leque" com vários liga/desliga) ----------
// groups() devolve a lista atual: [{ title, note, items: [...] }]. Cada item é um destes tipos:
//   { kind: 'switch', label, hint, checked, onChange(bool) }
//   { kind: 'choice', label, hint, value, options: [{ value, label }], onChange(value) }
//   { kind: 'select', label, value, options: [{ value, label }], onChange(value) }
//   { kind: 'action', label, hint, button, onClick() }
//   { kind: 'info', text }
// O painel é refeito toda vez que abre (e quando a página pede refresh()), então mostra sempre o valor de agora.
let menuCount = 0;
export function createSettingsMenu({ button, groups, title = 'Configurações' }) {
  const id = `settings-menu-${++menuCount}`;
  const panel = el('div', 'pop');
  panel.id = id;
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', title);
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-controls', id);
  button.setAttribute('aria-expanded', 'false');
  document.body.append(panel);

  let radioCount = 0;
  function buildItem(item) {
    if (item.kind === 'info') return el('p', 'pop-info', item.text);

    if (item.kind === 'switch') {
      const row = el('label', 'switch');
      const input = el('input');
      input.type = 'checkbox';
      input.setAttribute('role', 'switch');
      input.checked = Boolean(item.checked);
      input.disabled = Boolean(item.disabled);
      input.addEventListener('change', () => { play(input.checked ? 'on' : 'off'); item.onChange(input.checked); });
      const track = el('span', 'track');
      track.append(el('span', 'thumb'));
      row.append(input, track, el('b', '', item.label));
      if (item.hint) row.append(el('small', '', item.hint));
      return row;
    }

    if (item.kind === 'choice') {
      const box = el('fieldset', 'pfield');
      box.append(el('legend', '', item.label));
      const seg = el('div', 'seg');
      const name = `choice-${id}-${++radioCount}`;
      for (const option of item.options) {
        const label = el('label');
        const input = el('input');
        input.type = 'radio';
        input.name = name;
        input.value = option.value;
        input.checked = option.value === item.value;
        input.disabled = Boolean(item.disabled);
        input.addEventListener('change', () => { play('click'); item.onChange(option.value); });
        label.append(input, el('span', '', option.label));
        seg.append(label);
      }
      box.append(seg);
      if (item.hint) box.append(el('small', 'pop-hint', item.hint));
      return box;
    }

    if (item.kind === 'select') {
      const box = el('div', 'pfield');
      const select = el('select');
      const selectId = `${id}-sel-${++radioCount}`;
      select.id = selectId;
      const label = el('label', '', item.label);
      label.htmlFor = selectId;
      for (const option of item.options) {
        const node = el('option', '', option.label);
        node.value = option.value;
        select.append(node);
      }
      select.value = item.value;
      select.addEventListener('change', () => { play('click'); item.onChange(select.value); });
      box.append(label, select);
      if (item.hint) box.append(el('small', 'pop-hint', item.hint));
      return box;
    }

    // action
    const row = el('div', 'pop-action');
    const text = el('div');
    text.append(el('b', '', item.label));
    if (item.hint) text.append(el('small', 'pop-hint', item.hint));
    const act = el('button', 'btn', item.button ?? 'Fazer');
    act.type = 'button';
    act.addEventListener('click', () => item.onClick());
    row.append(text, act);
    return row;
  }

  function render() {
    const keep = panel.querySelector('.pop-body')?.scrollTop ?? 0;
    panel.replaceChildren();
    const head = el('div', 'pop-head');
    head.append(el('h2', '', title));
    const close = el('button', 'mini', 'Fechar');
    close.type = 'button';
    close.addEventListener('click', () => { closeMenu(); button.focus(); });
    head.append(close);
    const body = el('div', 'pop-body');
    for (const group of groups()) {
      const section = el('section', 'pop-group');
      section.append(el('h3', '', group.title));
      if (group.note) section.append(el('p', 'pop-info', group.note));
      for (const item of group.items) section.append(buildItem(item));
      body.append(section);
    }
    panel.append(head, body);
    body.scrollTop = keep;
  }

  function openMenu() {
    render();
    panel.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    panel.querySelector('input, select, button')?.focus({ preventScroll: true });
  }
  function closeMenu() {
    panel.hidden = true;
    button.setAttribute('aria-expanded', 'false');
  }

  button.addEventListener('click', () => (panel.hidden ? openMenu() : closeMenu()));
  document.addEventListener('pointerdown', (event) => {
    if (!panel.hidden && !panel.contains(event.target) && !button.contains(event.target)) closeMenu();
  }, true);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden && !document.querySelector('dialog[open]')) { event.preventDefault(); closeMenu(); button.focus(); }
  });

  return { refresh() { if (!panel.hidden) render(); }, close: closeMenu, get isOpen() { return !panel.hidden; } };
}

// ---------- consultas periódicas ----------
// UM único ciclo de consultas por página. Pedir uma atualização extra (poke) nunca cria um segundo ciclo:
// se já há uma consulta em andamento, só agenda mais uma logo depois dela.
// A tarefa devolve false quando não há mais o que acompanhar.
export function createPoller(task, { every = 3000, hiddenEvery = 10_000 } = {}) {
  let timer = null;
  let running = false;
  let again = false;
  let stopped = true;

  const schedule = () => {
    clearTimeout(timer);
    if (!stopped) timer = setTimeout(run, document.hidden ? hiddenEvery : every);
  };

  async function run() {
    clearTimeout(timer);
    if (stopped) return;
    if (running) { again = true; return; }
    running = true;
    let keepGoing = true;
    try { keepGoing = (await task()) !== false; } catch { /* a tarefa trata os próprios erros */ } finally { running = false; }
    if (stopped) return;
    if (!keepGoing) { stopped = true; return; }
    if (again) { again = false; run(); return; }
    schedule();
  }

  document.addEventListener('visibilitychange', () => { if (!document.hidden) run(); });
  return {
    start() { stopped = false; again = false; run(); },
    poke() { run(); },
    stop() { stopped = true; clearTimeout(timer); },
  };
}

// ---------- tema ----------
export function setupTheme({ modeBtn, styleBtn }) {
  const root = document.documentElement;
  const sync = () => {
    const dark = root.dataset.mode === 'dark';
    modeBtn.setAttribute('aria-pressed', String(dark));
    modeBtn.setAttribute('aria-label', dark ? 'Voltar para o modo claro' : 'Ativar modo escuro');
    const sticker = root.dataset.style !== 'minimal';
    styleBtn.textContent = sticker ? 'Adesivo' : 'Minimal';
    styleBtn.setAttribute('aria-label', `Visual ${sticker ? 'Adesivo' : 'Minimal'}. Tocar para trocar`);
  };
  modeBtn.onclick = () => {
    root.dataset.mode = root.dataset.mode === 'dark' ? 'light' : 'dark';
    savePref('mode', root.dataset.mode);
    sync();
    play('theme');
  };
  styleBtn.onclick = () => {
    root.dataset.style = root.dataset.style === 'minimal' ? 'sticker' : 'minimal';
    savePref('style', root.dataset.style);
    sync();
    play('theme');
  };
  sync();
}

// ---------- sons (sintetizados na hora, sem arquivos) ----------
let soundsOn = loadPref('sounds', '1') === '1';
let audioCtx = null;

function audio() {
  if (!soundsOn) return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  audioCtx ??= new Ctx();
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
  turn: () => { // "é a sua vez!": três notas subindo
    tone({ freq: 660, dur: 0.12, type: 'triangle', gain: 0.09 });
    tone({ freq: 880, dur: 0.12, type: 'triangle', gain: 0.09, delay: 0.11 });
    tone({ freq: 1320, dur: 0.24, type: 'triangle', gain: 0.09, delay: 0.22 });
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

export function play(name) {
  try { sfx[name]?.(); } catch { /* sem áudio, segue normal */ }
}

export const getSoundsEnabled = () => soundsOn;
export function setSoundsEnabled(value) {
  soundsOn = Boolean(value);
  savePref('sounds', soundsOn ? '1' : '0');
}

// o navegador só libera o som e a fala depois do primeiro toque ou tecla
export function setupAudioUnlock() {
  ['pointerdown', 'keydown'].forEach((type) => document.addEventListener(type, audio, { once: true, capture: true }));
  ['pointerdown', 'touchend', 'keydown'].forEach((type) => document.addEventListener(type, unlockSpeech, { once: true, capture: true }));
}

export function setupSoundButton(button) {
  const sync = () => {
    button.setAttribute('aria-pressed', String(soundsOn));
    button.setAttribute('aria-label', soundsOn ? 'Desligar efeitos sonoros' : 'Ligar efeitos sonoros');
  };
  button.onclick = () => {
    soundsOn = !soundsOn;
    savePref('sounds', soundsOn ? '1' : '0');
    sync();
    play('on');
  };
  sync();
  // o navegador só libera o som e a fala depois do primeiro toque ou tecla
  ['pointerdown', 'keydown'].forEach((type) => document.addEventListener(type, audio, { once: true, capture: true }));
  ['pointerdown', 'touchend', 'keydown'].forEach((type) => document.addEventListener(type, unlockSpeech, { once: true, capture: true }));
}

// ---------- voz que fala (a mesma voz e velocidade escolhidas na página principal) ----------
const synth = window.speechSynthesis;
export const speechOutputSupported = Boolean(synth);

// Vozes em inglês, as mais naturais primeiro. No celular a lista chega vazia e só enche depois.
export function englishVoices() {
  const list = (synth?.getVoices() ?? []).filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('en'));
  return list.sort((a, b) => Number(/natural|online|enhanced|premium/i.test(b.name)) - Number(/natural|online|enhanced|premium/i.test(a.name)));
}
export function onVoicesChanged(callback) {
  synth?.addEventListener?.('voiceschanged', callback);
}

// Os celulares só liberam a fala depois de um toque na tela. Na primeira interação, "destravamos" a voz
// com uma frase vazia, para as próximas perguntas poderem ser lidas sozinhas.
let speechUnlocked = false;
export function unlockSpeech() {
  if (!synth || speechUnlocked) return;
  speechUnlocked = true;
  try {
    const silent = new SpeechSynthesisUtterance(' ');
    silent.volume = 0;
    synth.speak(silent);
  } catch { /* sem voz neste aparelho */ }
}

let current = null; // guarda a frase em andamento: se o navegador a "coletar", ela para de falar no meio (defeito conhecido)

// Lê o texto em voz alta. Devolve false se o aparelho não tem voz. onBlocked é chamado se nada começou a falar
// (o celular bloqueou o som automático ou está sem voz): aí a tela mostra um botão para a pessoa tocar.
export function speak(text, onDone, { onBlocked } = {}) {
  if (!synth) { onBlocked?.(); onDone?.(); return false; }
  const run = () => {
    const utter = new SpeechSynthesisUtterance(text);
    const voice = englishVoices().find((v) => v.name === loadPref('voice', '')) ?? englishVoices()[0];
    if (voice) { utter.voice = voice; utter.lang = voice.lang; } else { utter.lang = 'en-US'; }
    utter.rate = Number(loadPref('rate', '1')) || 1;
    utter.volume = 1;
    let started = false;
    utter.onstart = () => { started = true; };
    utter.onend = () => { current = null; onDone?.(); };
    utter.onerror = () => { current = null; onDone?.(); };
    current = utter;
    synth.speak(utter);
    // se nada começou em 1,5 s, o aparelho provavelmente bloqueou o som automático
    setTimeout(() => { if (!started && current === utter && !synth.speaking) onBlocked?.(); }, 1500);
  };
  // cancelar e falar no mesmo instante faz o Chrome do celular engolir a frase: dá um respiro
  if (synth.speaking || synth.pending) { synth.cancel(); setTimeout(run, 120); } else { run(); }
  return true;
}
export const stopSpeaking = () => { current = null; synth?.cancel(); };

// ---------- pontuação do que foi falado ----------
const QUESTION_START = /^(who|whom|whose|what|when|where|why|which|how|do|does|did|is|are|am|was|were|can|could|will|would|shall|should|may|might|have|has|had|isn't|aren't|wasn't|weren't|don't|doesn't|didn't|can't|couldn't|won't|wouldn't|shouldn't|haven't|hasn't|hadn't)\b/i;

export function capitalizeBasics(raw) {
  const text = raw.replace(/\s+/g, ' ').trim().replace(/\bi(['’](?:m|ve|ll|d))?(?![\w'’])/gi, (_m, contraction = '') => `I${contraction}`);
  return text ? text[0].toUpperCase() + text.slice(1) : '';
}

export function formatSpeech(raw) {
  let text = capitalizeBasics(raw);
  if (!text) return '';
  if (!/[.!?…]$/.test(text)) text += QUESTION_START.test(text) ? '?' : '.';
  return text;
}

// ---------- microfone ----------
// Fica aberto até a pessoa mandar parar. O Chrome encerra sozinho a cada pausa, então reiniciamos e juntamos o texto.
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
export const speechSupported = Boolean(SpeechRecognition);

export function createMic({ onDraft = () => {}, onFinish = () => {}, onError = () => {}, onState = () => {} } = {}) {
  let rec = null;
  let listening = false;
  let want = false;
  let discard = false;
  let committed = '';
  let finalText = '';
  let interim = '';
  let confidences = [];
  let currentConf = [];

  const reset = () => { committed = ''; finalText = ''; interim = ''; confidences = []; currentConf = []; };
  const emitDraft = () => onDraft({ finals: `${committed} ${finalText}`.replace(/\s+/g, ' ').trim(), interim: interim.trim() });

  function make() {
    const r = new SpeechRecognition();
    r.lang = 'en-US';
    r.interimResults = true;
    r.continuous = true;
    r.onresult = (event) => {
      let rest = '';
      finalText = '';
      currentConf = [];
      for (const result of event.results) {
        if (result.isFinal) {
          finalText += result[0].transcript;
          if (result[0].confidence > 0) currentConf.push(result[0].confidence);
        } else {
          rest += result[0].transcript;
        }
      }
      interim = rest;
      emitDraft();
    };
    r.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') return;
      want = false;
      discard = true;
      onError(event.error);
    };
    r.onend = () => {
      if (r !== rec) return; // instância antiga, já descartada
      if (want) {
        confidences.push(...currentConf);
        currentConf = [];
        committed = `${committed} ${finalText}`.trim();
        finalText = '';
        interim = '';
        try { rec = make(); rec.start(); return; } catch { /* cai no encerramento */ }
      }
      finish();
    };
    return r;
  }

  function finish() {
    listening = false;
    onState(false);
    confidences.push(...currentConf);
    const average = confidences.length ? confidences.reduce((sum, c) => sum + c, 0) / confidences.length : 1;
    const text = formatSpeech(`${committed} ${finalText}`);
    rec = null;
    reset();
    if (discard) { discard = false; onFinish(null); return; }
    onFinish({ text, unsure: average < 0.75 });
  }

  return {
    get listening() { return listening; },
    start() {
      if (!SpeechRecognition || listening) return false;
      reset();
      want = true;
      discard = false;
      rec = make();
      try {
        rec.start();
        listening = true;
        onState(true);
        return true;
      } catch {
        want = false;
        rec = null;
        return false;
      }
    },
    stop() { // envia o que foi dito
      if (!listening) return;
      want = false;
      rec.stop();
    },
    cancel() { // descarta tudo
      if (!listening) return;
      want = false;
      const old = rec;
      rec = null;
      reset();
      listening = false;
      onState(false);
      old.abort();
    },
    clear() { // apaga o que foi dito e continua ouvindo
      if (!listening) return;
      reset();
      emitDraft();
      const old = rec;
      const fresh = make();
      rec = fresh;
      old.onresult = null;
      old.onerror = null;
      old.onend = () => {
        if (rec !== fresh) return;
        try { fresh.start(); } catch { want = false; rec = null; listening = false; onState(false); }
      };
      old.abort();
    },
  };
}

// ---------- avatares ----------
// Cada pessoa ganha uma cor (sempre a mesma para o mesmo apelido), para a turma se reconhecer de relance.
export function colorOf(name) {
  let hash = 0;
  for (const char of String(name)) hash = (hash * 31 + char.codePointAt(0)) % 997;
  return hash % 6;
}
export function avatarFor(name, extra = '', color) {
  const node = el('span', `avatar ${extra}`.trim(), String(name).trim().slice(0, 1) || '?');
  node.dataset.c = String(color ?? colorOf(name)); // a cor vem do servidor (ordem de chegada); o cálculo pelo apelido é só reserva
  node.setAttribute('aria-hidden', 'true');
  return node;
}
export function aiAvatar(extra = '', label = 'IA') {
  const node = el('span', `avatar ${extra}`.trim(), label === 'IA' && window.Bubi ? '' : label);
  if (label === 'IA' && window.Bubi) { node.append(window.Bubi.create('happy')); node.dataset.face = 'true'; }
  node.dataset.ai = 'true';
  if (label !== 'IA') node.dataset.emoji = 'true'; // com cenário, o avatar da IA é o emoji do lugar
  node.setAttribute('aria-hidden', 'true');
  return node;
}

// ---------- relógio em anel ----------
const SVG_NS = 'http://www.w3.org/2000/svg';
export function createRing(big = false) {
  const ring = el('div', big ? 'ring big' : 'ring');
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 36 36');
  svg.setAttribute('aria-hidden', 'true');
  for (const kind of ['ring-bg', 'ring-fg']) {
    const circle = document.createElementNS(SVG_NS, 'circle');
    circle.setAttribute('class', kind);
    circle.setAttribute('cx', '18');
    circle.setAttribute('cy', '18');
    circle.setAttribute('r', '15.9155'); // circunferência = 100, para o traço ser uma porcentagem
    if (kind === 'ring-fg') { circle.setAttribute('stroke-dasharray', '100 100'); circle.setAttribute('stroke-dashoffset', '0'); }
    svg.append(circle);
  }
  ring.append(svg, el('span', 'timer'));
  return ring;
}

// left = segundos que faltam; total = segundos da vez; paused/idle = sem contagem
export function setRing(ring, { left, total, paused = false, idle = false }) {
  const timer = ring.querySelector('.timer');
  ring.dataset.paused = String(paused);
  if (idle) {
    timer.textContent = '';
    ring.querySelector('.ring-fg').setAttribute('stroke-dashoffset', '100');
    ring.dataset.low = 'false';
    return;
  }
  const share = Math.max(0, Math.min(1, left / total));
  ring.querySelector('.ring-fg').setAttribute('stroke-dashoffset', String(100 - share * 100));
  ring.dataset.low = String(left <= 10 && !paused);
  timer.textContent = paused ? '⏸' : left > 0 ? clock(left) : '0:00';
}

// ---------- cartão de correção ----------
// Parte o texto do aluno em pedaços e diz quais são erro. O texto em si nunca é trocado:
// juntando os pedaços sai exatamente o que o aluno disse. "wrong" são as posições das PALAVRAS (pedaços com letra ou número).
export function wrongSegments(text, wrong = []) {
  const marked = new Set(wrong);
  const segments = [];
  let index = 0;
  for (const part of String(text).split(/(\s+)/)) {
    if (!part) continue;
    if (!/[a-z0-9]/i.test(part)) { segments.push({ text: part, err: false }); continue; }
    if (marked.has(index)) {
      const [, before, word, after] = part.match(/^([^\w']*)(.*?)([^\w']*)$/); // o sublinhado cobre só a palavra, sem a pontuação
      if (before) segments.push({ text: before, err: false });
      segments.push({ text: word, err: true });
      if (after) segments.push({ text: after, err: false });
    } else {
      segments.push({ text: part, err: false });
    }
    index++;
  }
  return segments;
}

// Sublinha, na própria frase do aluno, as palavras erradas.
export function markWrongWords(bubble, wrong) {
  if (!wrong?.length) return;
  const segments = wrongSegments(bubble.textContent, wrong);
  bubble.textContent = '';
  for (const { text, err } of segments) bubble.append(err ? el('span', 'err', text) : text);
}

function changeChip({ said, better }) {
  const item = el('span', 'chg');
  if (said) item.append(el('s', '', said));
  if (said && better) item.append(document.createTextNode('→'));
  if (!said) item.append(el('span', 'plus', 'faltou'));
  item.append(better ? el('b', '', better) : el('span', 'plus', '(a mais)'));
  return item;
}

export function buildTip(text, changes = [], fixed = null) {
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
  return tip;
}

// O que vem junto da fala de um aluno: a dica (se houver erro), um elogio (se não houver) ou um aviso.
export function feedbackExtra(fb) {
  if (fb.correction || fb.changes?.length) return buildTip(fb.correction, fb.changes, fb.fixed);
  if (fb.unavailable) return el('p', 'note', 'A IA não conseguiu corrigir esta fala.');
  return el('p', 'praise', 'Sem erros. Muito bem!');
}

// Fala do aluno EXATAMENTE como ele disse, com os erros marcados à parte (usado no histórico do professor).
export function renderFeedback(fb) {
  const wrap = el('div', 'msg user');
  const bubble = el('div', 'bubble', fb.text);
  markWrongWords(bubble, fb.wrong);
  wrap.append(bubble, feedbackExtra(fb));
  return wrap;
}

// ---------- "ouvir de novo" e "traduzir" ----------
let extrasCount = 0;
const ICON_SOUND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>';
const ICON_TRANSLATE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/></svg>';

export function buildExtras(wrap, text, translation) {
  const extras = el('div', 'extras');
  const listen = el('button', 'pill');
  listen.type = 'button';
  listen.innerHTML = `${ICON_SOUND}<span>Ouvir</span>`;
  listen.onclick = () => speak(text);
  extras.append(listen);
  wrap.append(extras);

  if (!translation) return;
  const panelId = `traducao-${++extrasCount}`;
  const toggle = el('button', 'pill');
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', panelId);
  toggle.innerHTML = `${ICON_TRANSLATE}<span>Traduzir</span>`;
  const panel = el('div', 'tr');
  panel.id = panelId;
  panel.inert = true;
  const inner = el('div', 'tr-inner');
  inner.append(el('p', '', translation));
  panel.append(inner);
  toggle.onclick = () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('span').textContent = open ? 'Ocultar tradução' : 'Traduzir';
    panel.dataset.open = String(open);
    panel.inert = !open;
  };
  extras.append(toggle);
  wrap.append(panel);
}

// ---------- relógio ----------
// Segundos que faltam na vez (usa a hora do servidor, para todos verem o mesmo).
export const secondsLeft = (turn, config, offset) =>
  Math.ceil(config.turnSeconds - (Date.now() + offset - turn.startedAt) / 1000);

export const clock = (seconds) => {
  const s = Math.max(0, seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// o código da sala sem letras que se confundem; o aluno digita do jeito que vê
export const cleanCode = (raw) => String(raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
