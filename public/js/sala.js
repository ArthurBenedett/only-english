// Página do aluno: entra na sala, acompanha a conversa da roda e fala quando for a vez dele.
import {
  $, el, api, ApiError, play, setupAudioUnlock, setupTheme, speak, stopSpeaking, createMic, createPoller, speechSupported,
  avatarFor, aiAvatar, colorOf, createRing, setRing, feedbackExtra, markWrongWords, buildExtras,
  readJson, writeJson, dropKey, secondsLeft, cleanCode, confirmDialog, loadPref, savePref,
  createSettingsMenu, englishVoices, onVoicesChanged, getSoundsEnabled, setSoundsEnabled, speechOutputSupported,
} from './common.js';
import { sceneById, showScene } from './scenes.js';
import { createTable } from './table.js';

const SESSION_KEY = 'oe-student';
const BEAT_EVERY_MS = 12_000;                // de quanto em quanto tempo avisa o professor que está presente
const touch = window.matchMedia('(pointer: coarse)').matches;
const TAP = touch ? 'Toque no microfone' : 'Clique no microfone';

setupTheme({ modeBtn: $('#mode'), styleBtn: $('#style') });
setupAudioUnlock();

let me = readJson('session', SESSION_KEY);   // { code, id, key, name }
let view = null;
let transcript = null;                       // a conversa da roda (se o professor deixou a turma ver)
let history = [];                            // as MINHAS correções, da mais nova para a mais antiga
let pending = null;                          // fala que acabei de enviar e ainda não apareceu na conversa
let rev = null;
let offset = 0;                              // diferença entre o relógio do servidor e o deste aparelho
let lastBeat = 0;
let seenTurn = null;                         // número da vez que já foi mostrada
let renderedRows = 0;
const shownRows = new Set();                // falas já mostradas (só as novas fazem a animação de entrada)
let busy = false;                            // enviando a fala
const knownCrew = new Set();                 // quem já apareceu na lista (só quem acabou de chegar anima)

// A conversa rola por dentro: fica sempre colada no fim (a pergunta de agora sempre à vista),
// a não ser que o aluno role para cima de propósito para reler.
const scroller = $('#main');
let stick = true;
scroller.addEventListener('scroll', () => { stick = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 90; }, { passive: true });
const toEnd = (behavior = 'auto') => scroller.scrollTo({ top: scroller.scrollHeight, behavior });
new ResizeObserver(() => { if (stick) toEnd(); }).observe($('#feed')); // dicas, fontes e traduções que abrem não empurram a conversa para fora

const ring = createRing();
$('#ring-slot').append(ring);

// a mesa visual do cenário (se a aula tiver cenário e o professor deixar a cena ligada)
const table = createTable();
$('#table-play').append(table.root);
let viewMode = loadPref('sceneTab', 'table') === 'chat' ? 'chat' : 'table';
for (const button of document.querySelectorAll('#viewtabs [data-view]')) {
  button.addEventListener('click', () => {
    viewMode = button.dataset.view;
    savePref('sceneTab', viewMode);
    if (view) renderScenery();
    if (viewMode === 'chat') { stick = true; toEnd(); }
  });
}

// o que a turma disse por último (só vale a fala da vez anterior), para o balão de fala em cima da pessoa
function lastSaid() {
  if (!view?.turn || !me) return null;
  let said = null;
  if (pending?.text) said = { studentId: me.id, text: pending.text, n: pending.n };
  else {
    const shared = view.config.shareTranscript && transcript ? [...transcript].reverse().find((entry) => entry.text && !entry.skipped && !entry.left) : null;
    if (shared) said = { studentId: shared.studentId, text: shared.text, n: shared.n };
    else if (history[0]) said = { studentId: me.id, text: history[0].text, n: history[0].n };
  }
  return said && said.n >= view.turn.n - 1 ? said : null;
}

function renderScenery() {
  const scene = sceneById(view.config.scene);
  const visual = Boolean(scene) && view.config.sceneView !== false;
  const showTable = visual && viewMode === 'table';
  $('#viewtabs').hidden = !visual;
  $('#table-play').hidden = !showTable;
  $('#feed').hidden = showTable;
  $('#crew-play').hidden = showTable;
  if (!visual) return;
  $('#tab-table').textContent = `${scene.emoji} ${scene.spot}`;
  $('#tab-table').setAttribute('aria-pressed', String(showTable));
  $('#tab-chat').setAttribute('aria-pressed', String(!showTable));
  table.update({ scene: scene.id, students: view.students, order: view.order, turn: view.turn, paused: view.status === 'paused', meId: me.id, said: lastSaid() });
}

// ---------- telas ----------
function show(name) {
  document.querySelectorAll('[data-screen]').forEach((screen) => { screen.hidden = screen.dataset.screen !== name; });
  $('#turnbar').hidden = name !== 'play';
  syncDock(name);
}

const isMyTurn = () => Boolean(me && view?.status === 'running' && view.turn?.studentId === me.id);

// a barra do microfone só existe na vez do aluno; se a vez acabar no meio da gravação, a gravação é descartada
function syncDock(screen = 'play') {
  const visible = screen === 'play' && isMyTurn();
  $('#dock').hidden = !visible;
  if (!visible && mic.listening) {
    mic.cancel();
    showDraft({ finals: '', interim: '' });
  }
}

function renderCrew(list) {
  list.replaceChildren();
  for (const student of view.students) {
    const item = el('li');
    if (!knownCrew.has(student.id)) { knownCrew.add(student.id); item.dataset.new = 'true'; }
    item.append(avatarFor(student.name, '', student.c), document.createTextNode(student.name));
    if (student.id === me.id) { item.dataset.me = 'true'; item.append(el('small', '', '(você)')); }
    if (view.turn?.studentId === student.id && view.status !== 'lobby') item.dataset.speaking = 'true';
    list.append(item);
  }
}

// ---------- fim da sessão ----------
function endSession(title, message) {
  poller.stop();
  mic.cancel();
  stopSpeaking();
  dropKey('session', SESSION_KEY);
  wakeLock?.release().catch(() => {});
  $('#end-title').textContent = title;
  $('#end-lede').textContent = message;
  $('#code-badge').hidden = true;
  renderSummary();
  me = null;
  show('end');
}

// resumo das minhas falas: números e o histórico completo, com as correções
function renderSummary() {
  const stats = $('#end-stats');
  const wrap = $('#end-history-wrap');
  wrap.querySelectorAll('.row').forEach((row) => row.remove());
  stats.hidden = history.length === 0;
  wrap.hidden = history.length === 0;
  if (!history.length) return;
  const clean = history.filter((fb) => !fb.changes?.length && !fb.correction && !fb.unavailable).length;
  const trocas = history.reduce((sum, fb) => sum + (fb.changes?.length ?? 0), 0);
  stats.replaceChildren(...[['Falas', history.length], ['Sem erros', clean], ['Para revisar', trocas]].map(([label, value]) => {
    const item = el('li');
    item.append(el('b', '', String(value)), el('span', '', label));
    return item;
  }));
  for (const fb of [...history].reverse()) wrap.append(sayRow({ n: fb.n, studentId: me?.id, name: me?.name ?? '', text: fb.text }, new Map([[fb.n, fb]])));
}

// ---------- entrar ----------
const params = new URLSearchParams(location.search);
$('#code').value = cleanCode(params.get('c'));
$('#code').addEventListener('input', (event) => { event.target.value = cleanCode(event.target.value); });

function joinError(message) {
  const box = $('#join-error');
  box.textContent = message;
  box.hidden = !message;
}

const JOIN_MESSAGES = {
  name_taken: 'Esse apelido já está na sala. Escolha outro (por exemplo, com uma letra a mais). Se era você, peça ao professor para remover o antigo.',
  party_not_found: 'Não achei essa sala. Confira o código na tela do professor.',
  ended: 'Essa aula já terminou.',
  full: 'A sala está cheia.',
};

$('#join-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const code = cleanCode($('#code').value);
  const name = $('#name').value.replace(/\s+/g, ' ').trim();
  if (code.length !== 5) return joinError('O código tem 5 letras ou números.');
  if (!name) return joinError('Escolha um apelido.');
  joinError('');
  $('#join-btn').disabled = true;
  try {
    const joined = await api('join', { code, name });
    me = { code, id: joined.studentId, key: joined.studentKey, name: joined.name };
    writeJson('session', SESSION_KEY, me);
    play('on');
    begin();
  } catch (err) {
    play('error');
    joinError(err instanceof ApiError ? (JOIN_MESSAGES[err.code] ?? err.message) : 'Algo deu errado. Tente de novo.');
  } finally {
    $('#join-btn').disabled = false;
  }
});

async function leave() {
  const ok = await confirmDialog({ title: 'Sair da sala?', message: 'Para voltar, você entra de novo com o código. Ao sair, mostramos o resumo das suas correções uma única vez.', confirm: 'Sair da sala', cancel: 'Ficar', danger: true });
  if (!ok) return;
  endSession('Você saiu da sala', 'Para voltar, entre de novo com o código.');
}
$('#leave-wait').onclick = leave;
$('#leave-play').onclick = leave;

// ---------- acompanhar a sala ----------
const poller = createPoller(async () => {
  if (!me) return false;
  const beat = Date.now() - lastBeat > BEAT_EVERY_MS;
  try {
    const data = await api('state', { code: me.code, role: 'student', id: me.id, key: me.key, rev, beat });
    if (!me) return false; // saiu da sala enquanto esperava a resposta
    if (beat) lastBeat = Date.now();
    $('#offline').hidden = true;
    offset = data.now - Date.now();
    rev = data.rev;
    if (!data.unchanged) {
      view = data.view;
      transcript = data.transcript ?? null;
      render();
    }
  } catch (err) {
    if (!me) return false;
    if (err.status === 404) { endSession('A sala acabou', 'O professor encerrou a sala ou ela expirou.'); return false; }
    if (err.status === 403) { endSession('Você saiu da sala', 'O professor tirou você da sala, ou a sua identidade expirou. Entre de novo com o código.'); return false; }
    $('#offline').hidden = false;
  }
  return true;
});

function begin() {
  rev = null;
  lastBeat = 0;
  seenTurn = null;
  history = [];
  pending = null;
  renderedRows = 0;
  shownRows.clear();
  poller.start();
  restoreHistory();
  keepScreenOn();
}

async function restoreHistory() {
  try {
    const result = await api('feedback', { code: me.code, id: me.id, key: me.key });
    if (result.history?.length) { history = result.history; if (view) renderFeed(); }
  } catch { /* sem histórico anterior, tudo bem */ }
}

function render() {
  if (!view || !me) return;
  $('#code-badge').textContent = view.code;
  $('#code-badge').hidden = false;

  if (view.status === 'ended') return endSession('Aula encerrada', 'Obrigado por participar! Os dados da sala serão apagados.');
  if (view.status === 'lobby' || !view.turn) {
    show('wait');
    $('#wait-lede').textContent = `Olá, ${me.name}! Esperando o professor começar a aula…`;
    showScene($('#scene-wait'), view.config.scene);
    renderCrew($('#crew-wait'));
    return;
  }
  renderPlay();
}

// quantos alunos faltam antes de mim (1 = sou o próximo)
function waitingNote() {
  const order = view.order ?? [];
  const current = order.indexOf(view.turn.studentId);
  const mine = order.indexOf(me.id);
  if (current < 0 || mine < 0) return 'Escute e espere a sua vez.';
  const ahead = (mine - current + order.length) % order.length;
  if (ahead === 1) return 'Você é o próximo! Prepare-se para falar.';
  const before = ahead - 1;
  return `Escute. ${before === 1 ? 'Falta 1 aluno' : `Faltam ${before} alunos`} antes de você.`;
}

function renderPlay() {
  const { turn } = view;
  const mine = isMyTurn();
  const paused = view.status === 'paused';
  show('play');
  showScene($('#scene-play'), view.config.scene);

  if (turn.n !== seenTurn) {
    const first = seenTurn === null;
    seenTurn = turn.n;
    timeoutHandled = null;
    if (!first) play('receive');
    if (mine) {
      play('turn');
      if (loadPref('vibrate', '1') === '1') navigator.vibrate?.([120, 60, 120]);
      setLive(`É a sua vez! ${TAP} e fale em inglês.`);
    }
    if (!first || mine) readPromptAloud(turn.prompt.text, mine);
  }

  const bar = $('#turnbar');
  bar.dataset.mine = String(mine);
  const speaker = view.students.find((student) => student.id === turn.studentId);
  $('#turn-avatar').replaceChildren(avatarFor(speaker?.name ?? turn.name, '', speaker?.c));
  $('#turn-small').textContent = paused ? 'Em pausa' : mine ? 'Fale em inglês' : 'Falando agora';
  $('#whose').textContent = paused ? 'Aula em pausa' : mine ? 'É a sua vez!' : turn.name;

  const note = $('#turn-note');
  note.hidden = mine && !paused;
  if (paused) note.textContent = 'O professor pausou a aula. Já volta.';
  else if (!mine) note.textContent = waitingNote();

  if (!speechSupported) $('#mic').disabled = true;
  renderCrew($('#crew-play'));
  renderFeed();
  renderScenery();
  updateTimer();
}

// ---------- a conversa da roda ----------
function aiRow(ai, withExtras) {
  const row = el('div', 'row ai');
  const col = el('div', 'col');
  col.append(el('div', 'bubble', ai.text));
  if (withExtras) buildExtras(col, ai.text, ai.translation);
  row.append(aiAvatar('sm', sceneById(view?.config?.scene)?.emoji), col); // com cenário, quem fala é o personagem (o emoji do lugar)
  return row;
}

// a fala de um aluno, do jeito que ele disse. Só quem falou vê os erros marcados e a dica.
function sayRow(entry, byN, { typing = false } = {}) {
  const mine = entry.studentId === me?.id;
  const row = el('div', `row say${mine ? ' mine' : ''}`);
  const color = entry.c ?? view?.students.find((student) => student.id === entry.studentId)?.c ?? colorOf(entry.name);
  row.dataset.c = String(color);
  const col = el('div', 'col');
  if (!mine) col.append(el('p', 'name', entry.name));
  const bubble = el('div', 'bubble', entry.text);
  const fb = mine ? byN.get(entry.n) : null;
  if (fb) markWrongWords(bubble, fb.wrong);
  col.append(bubble);
  if (fb) col.append(feedbackExtra(fb));
  if (typing) {
    const dots = el('div', 'bubble typing');
    dots.setAttribute('role', 'status');
    dots.setAttribute('aria-label', 'A IA está respondendo');
    dots.append(el('i'), el('i'), el('i'));
    col.append(dots);
  }
  row.append(avatarFor(entry.name, 'sm', color), col);
  return row;
}

const eventRow = (text) => el('p', 'event', text);

// marca cada linha com uma chave; linha nova ganha a classe da animação de entrada, linha antiga fica quieta
function keyed(node, key) {
  if (!shownRows.has(key)) { shownRows.add(key); if (renderedRows > 0) node.classList.add('enter'); }
  return node;
}

function renderFeed() {
  if (!view?.turn || !me) return;
  const feed = $('#feed');
  const byN = new Map(history.map((fb) => [fb.n, fb]));

  // com a conversa liberada, vem a roda toda; senão, só as minhas falas
  let entries = view.config.shareTranscript && transcript
    ? transcript
    : [...history].reverse().map((fb) => ({ n: fb.n, studentId: me.id, name: me.name, text: fb.text }));
  if (pending && entries.some((entry) => entry.studentId === me.id && entry.n === pending.n)) pending = null; // já apareceu de verdade

  feed.replaceChildren();
  const lastAiIndex = entries.reduce((last, entry, i) => (entry.ai ? i : last), -1);
  entries.forEach((entry, i) => {
    if (entry.left) feed.append(keyed(eventRow(`${entry.name} saiu da sala`), `left:${entry.n}:${entry.studentId}`));
    else if (entry.skipped) feed.append(keyed(eventRow(entry.timeout ? `O tempo de ${entry.name} acabou` : `A vez de ${entry.name} foi pulada`), `skip:${entry.n}:${entry.studentId}`));
    else if (entry.text) feed.append(keyed(sayRow(entry, byN), `say:${entry.n}:${entry.studentId}`));
    if (entry.ai) feed.append(keyed(aiRow(entry.ai, i === lastAiIndex), `ai:${entry.n}`));
  });
  if (pending) feed.append(keyed(sayRow({ n: pending.n, studentId: me.id, name: me.name, text: pending.text }, byN, { typing: pending.waiting }), `say:${pending.n}:${me.id}`));

  // garante que a pergunta de agora aparece, mesmo que a conversa ainda não tenha chegado
  const shown = entries.at(lastAiIndex)?.ai?.text;
  if (shown !== view.turn.prompt.text) feed.append(keyed(aiRow(view.turn.prompt, true), `ai:now:${view.turn.n}`));
  if (draftWrap) feed.append(draftWrap);

  if (feed.children.length > renderedRows) { stick = true; toEnd(renderedRows ? 'smooth' : 'auto'); }
  renderedRows = feed.children.length;
}

// o relógio da vez; quando acaba, o que acontece depende da configuração da aula (esperar, enviar o que falou, ou só passar)
let timeoutHandled = null;   // número da vez cujo fim de tempo já foi tratado
let timedOut = false;        // o microfone foi parado porque o tempo acabou
function updateTimer() {
  if (!view?.turn || view.status === 'lobby' || view.status === 'ended') { setRing(ring, { idle: true }); return; }
  const left = secondsLeft(view.turn, view.config, offset);
  setRing(ring, { left, total: view.config.turnSeconds, paused: view.status === 'paused' });
  if (left <= 0 && view.status === 'running' && isMyTurn() && timeoutHandled !== view.turn.n) handleTimeout(view.turn.n);
}
setInterval(updateTimer, 500);

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function handleTimeout(n) {
  timeoutHandled = n;
  const mode = view.config.onTimeout ?? 'wait';
  if (mode === 'wait') { setLive('O tempo acabou. O professor decide quando passar a vez.'); return; }
  if (busy) return; // já está enviando: a vez passa junto com o envio
  if (mode === 'send') {
    if (mic.listening) { // para de gravar e envia o que já foi dito (se não deu para ouvir nada, só passa a vez)
      timedOut = true;
      setLive('O tempo acabou. Enviando o que você falou…', 'thinking');
      play('micOff');
      mic.stop();
      return;
    }
    const typed = textInput.value.trim();
    if (typed) { setLive('O tempo acabou. Enviando o que você escreveu…', 'thinking'); sendTyped(typed); return; }
  }
  mic.cancel();
  showDraft({ finals: '', interim: '' });
  setLive('O tempo acabou. Passando a vez…', 'thinking');
  await expireTurn(n);
}

// pede ao servidor para passar a vez (ele confere se o tempo acabou de verdade)
async function expireTurn(n, retried = false) {
  try {
    await api('expire', { code: me.code, id: me.id, key: me.key, n });
  } catch (err) {
    if (err.code === 'too_early' && !retried) { await sleep(1700); return expireTurn(n, true); } // os relógios diferem por um instante
    // qualquer outro erro (a vez já mudou, etc.) não importa: a próxima consulta mostra o que aconteceu
  } finally {
    rev = null;
    poller.poke();
  }
}

// ---------- falar ----------
const live = $('#live');
const statusBox = $('#status');
const micBtn = $('#mic');
const textInput = $('#text');

function setLive(text, state = 'idle') {
  live.textContent = text;
  statusBox.dataset.state = state;
}

let draftWrap = null;
function showDraft({ finals, interim }) {
  if (!finals && !interim) { draftWrap?.remove(); draftWrap = null; return; }
  if (!draftWrap) {
    draftWrap = el('div', 'row say mine draft');
    const myColor = view?.students.find((student) => student.id === me?.id)?.c ?? colorOf(me?.name ?? '');
    draftWrap.dataset.c = String(myColor);
    const col = el('div', 'col');
    col.append(el('div', 'bubble'));
    draftWrap.append(avatarFor(me?.name ?? '', 'sm', myColor), col);
  }
  if (!draftWrap.isConnected) $('#feed').append(draftWrap);
  const bubble = draftWrap.querySelector('.bubble');
  bubble.replaceChildren(finals);
  if (interim) bubble.append(finals ? ' ' : '', el('span', 'interim', interim));
  stick = true;
  toEnd('smooth');
}

const mic = createMic({
  onDraft: showDraft,
  onState: (on) => {
    micBtn.dataset.state = on ? 'listening' : 'idle';
    micBtn.setAttribute('aria-label', on ? 'Parar e enviar' : 'Falar');
    if (on) { setLive('Ouvindo. Toque no ■ para enviar.', 'listening'); play('micOn'); }
  },
  onError: (error) => {
    if (error === 'not-allowed' || error === 'service-not-allowed') setLive('O navegador bloqueou o microfone. Permita nas configurações do site, ou escreva abaixo.');
    else setLive(`O reconhecimento de voz falhou (${error}). Escreva abaixo.`);
  },
  onFinish: (result) => {
    showDraft({ finals: '', interim: '' });
    const byTimeout = timedOut;
    timedOut = false;
    if (!result?.text) {
      if (byTimeout && view?.turn) expireTurn(view.turn.n); // o tempo acabou e não deu para ouvir nada: só passa a vez
      else if (result) setLive(`Não ouvi nada. ${TAP} e tente de novo.`);
      return;
    }
    if (!isMyTurn()) return; // a vez passou enquanto falava: não envia
    if (loadPref('review', '0') === '1' && !byTimeout) { reviewText(result); return; }
    submit(result.text, { voice: true, unsure: result.unsure });
  },
});

// "Conferir antes de enviar": o que foi falado vai para a caixa de texto, e a pessoa corrige antes de mandar
let voiceDraft = null;
function reviewText(result) {
  voiceDraft = result;
  textInput.value = result.text;
  syncSend();
  textInput.focus();
  setLive('Confira o texto, corrija se precisar e toque em enviar.');
}

micBtn.onclick = () => {
  if (busy || !isMyTurn()) return;
  if (mic.listening) { play('micOff'); setLive('Enviando…', 'thinking'); mic.stop(); } else { stopSpeaking(); mic.start(); }
};
$('#clear').onclick = () => { play('erase'); mic.clear(); };
$('#cancel').onclick = () => { play('cancel'); mic.cancel(); showDraft({ finals: '', interim: '' }); setLive(`Gravação cancelada. ${TAP} para tentar de novo.`); };

const syncSend = () => { $('#send').disabled = busy || !textInput.value.trim(); };
textInput.addEventListener('input', syncSend);

function sendTyped(text) {
  if (!text || busy || !isMyTurn()) return;
  mic.cancel();
  showDraft({ finals: '', interim: '' });
  textInput.value = '';
  syncSend();
  // se o texto veio da fala e não foi mexido na caixa, continua valendo como fala (o coach ignora pontuação)
  const fromVoice = Boolean(voiceDraft) && voiceDraft.text === text;
  const unsure = fromVoice && voiceDraft.unsure;
  voiceDraft = null;
  submit(text, { voice: fromVoice, unsure });
}

$('#form').addEventListener('submit', (event) => {
  event.preventDefault();
  sendTyped(textInput.value.trim());
});

async function submit(text, { voice, unsure }) {
  if (busy || !me) return;
  busy = true;
  micBtn.disabled = true;
  syncSend();
  play('send');
  setLive('A IA está corrigindo e já passa a vez…', 'thinking');
  // a fala já aparece na conversa, com "digitando…" até a IA responder
  pending = { n: view.turn.n, text: text.replace(/\s+/g, ' ').trim(), waiting: true };
  renderFeed();
  try {
    const result = await api('submit', { code: me.code, id: me.id, key: me.key, text, voice, unsure });
    history = result.history ?? [result.feedback, ...history];
    pending = { n: result.feedback.n, text: result.feedback.text, waiting: false };
    play('receive');
    setLive('');
  } catch (err) {
    pending = null;
    play('error');
    setLive(err.status === 409 ? 'A vez mudou antes de você enviar. Espere a sua próxima vez.' : err.message);
  } finally {
    busy = false;
    micBtn.disabled = !speechSupported;
    syncSend();
    if (view) renderFeed();
    rev = null; // pede a sala completa de novo: a vez já passou
    poller.poke();
  }
}

// ---------- tela sempre ligada ----------
// Celular que apaga a tela perde a conexão e some da roda. Enquanto o aluno está na sala, pedimos ao navegador para manter a tela acesa.
let wakeLock = null;
async function keepScreenOn() {
  try {
    if (!me || wakeLock || document.hidden || !navigator.wakeLock || loadPref('wakelock', '1') !== '1') return;
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => { wakeLock = null; });
  } catch { /* o aparelho não deixou: o aviso na tela cobre */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) keepScreenOn(); });

// ---------- voz da IA no celular ----------
// Cada pergunta nova é lida em voz alta aqui também (a escolha é de cada aluno, e o professor pode desligar para a aula toda).
// Se o celular bloquear o som automático, aparece um aviso com um botão: o toque libera a voz.
let currentPrompt = '';
function readPromptAloud(text, mine) {
  currentPrompt = text;
  $('#sound-note').hidden = true;
  if (view?.config.studentVoice === false || !speechOutputSupported) return;
  const mode = loadPref('studentVoice', 'all'); // all | mine | off
  if (mode === 'off' || (mode === 'mine' && !mine)) return;
  if (mic.listening) return; // não fala por cima de quem está gravando
  speak(text, undefined, { onBlocked: showSoundBlocked });
}
const showSoundBlocked = () => { $('#sound-note').hidden = false; };
$('#sound-fix').onclick = () => {
  $('#sound-note').hidden = true;
  speak(currentPrompt || 'Hello! Can you hear me?', undefined, { onBlocked: showSoundBlocked }); // agora é um toque: o celular libera
};

// ---------- configurações (o menu do botão de engrenagem) ----------
function testSound() {
  if (!speechOutputSupported) return;
  speak('Hello! This is how the questions will sound.', undefined, { onBlocked: showSoundBlocked });
}

const settingsMenu = createSettingsMenu({
  button: $('#settings-btn'),
  groups: () => {
    const classVoice = view?.config.studentVoice !== false;
    const voices = englishVoices();
    const voiceItems = speechOutputSupported
      ? [
        { kind: 'choice', label: 'Ler as perguntas no meu celular', value: loadPref('studentVoice', 'all'), disabled: !classVoice,
          options: [{ value: 'all', label: 'Todas' }, { value: 'mine', label: 'Só as minhas' }, { value: 'off', label: 'Desligado' }],
          hint: classVoice ? 'Use "Só as minhas" se vários celulares falando juntos atrapalharem a sala.' : 'O professor desligou a leitura nos celulares desta aula.',
          onChange: (value) => savePref('studentVoice', value) },
        { kind: 'choice', label: 'Velocidade da voz', value: loadPref('rate', '1'),
          options: [{ value: '0.75', label: 'Lenta' }, { value: '0.9', label: 'Calma' }, { value: '1', label: 'Normal' }],
          onChange: (value) => savePref('rate', value) },
        voices.length
          ? { kind: 'select', label: 'Voz', value: loadPref('voice', ''), options: [{ value: '', label: 'Automática' }, ...voices.map((v) => ({ value: v.name, label: `${v.name} (${v.lang})` }))], onChange: (value) => savePref('voice', value) }
          : { kind: 'info', text: 'Este aparelho ainda não carregou as vozes em inglês. Use "Testar o som" abaixo; se não tocar, instale uma voz em inglês nas configurações do celular.' },
        { kind: 'action', label: 'Testar o som', hint: 'Toca uma frase para você ouvir.', button: 'Tocar', onClick: testSound },
      ]
      : [{ kind: 'info', text: 'Este navegador não sabe falar em voz alta. Use o Chrome para ouvir as perguntas.' }];
    return [
      { title: 'Voz da IA', items: voiceItems },
      {
        title: 'Meu celular',
        items: [
          { kind: 'switch', label: 'Efeitos sonoros', hint: 'Sons ao gravar, enviar e quando chega a sua vez.', checked: getSoundsEnabled(), onChange: setSoundsEnabled },
          { kind: 'switch', label: 'Vibrar na minha vez', checked: loadPref('vibrate', '1') === '1', onChange: (on) => savePref('vibrate', on ? '1' : '0') },
          { kind: 'switch', label: 'Conferir antes de enviar', hint: 'O que você falar vai para a caixa de texto, e você corrige antes de mandar.', checked: loadPref('review', '0') === '1', onChange: (on) => savePref('review', on ? '1' : '0') },
          { kind: 'switch', label: 'Manter a tela ligada', hint: 'Evita sumir da roda quando o celular apaga a tela.', checked: loadPref('wakelock', '1') === '1',
            onChange: (on) => { savePref('wakelock', on ? '1' : '0'); if (on) keepScreenOn(); else wakeLock?.release().catch(() => {}); } },
        ],
      },
    ];
  },
});
onVoicesChanged(() => settingsMenu.refresh());

// ---------- começo ----------
if (!speechSupported) {
  setLive('Este navegador não reconhece voz. Escreva em inglês na caixa abaixo (ou abra no Chrome).');
}

if (me) {
  $('#name').value = me.name;
  show('wait');
  $('#wait-lede').textContent = 'Reconectando à sala…';
  begin();
} else {
  show('join');
  if ($('#code').value.length === 5) $('#name').focus();
}
