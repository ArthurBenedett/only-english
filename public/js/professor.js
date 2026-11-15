// Página do professor: cria a sala, mostra o código e controla a aula.
import {
  $, el, api, ApiError, play, setupAudioUnlock, setupTheme, speak, stopSpeaking, createPoller, createRing, setRing,
  avatarFor, colorOf, renderFeedback, buildExtras,
  readJson, writeJson, dropKey, loadPref, savePref, setAccessCode, getAccessCode, secondsLeft, confirmDialog,
  createSettingsMenu, englishVoices, onVoicesChanged, getSoundsEnabled, setSoundsEnabled, speechOutputSupported,
} from './common.js';
import { makeQr } from './qr.js';
import { SCENES, sceneById, showScene } from './scenes.js';
import { createTable } from './table.js';

const SESSION_KEY = 'oe-teacher';
const PRESENT_MS = 40_000;   // sem sinal do aluno por mais que isso: a bolinha fica cinza
const LEVEL_NAMES = { beginner: 'Iniciante', intermediate: 'Médio', advanced: 'Avançado' };

setupTheme({ modeBtn: $('#mode'), styleBtn: $('#style') });
setupAudioUnlock();
const EXPIRE_AFTER_S = 12; // se o aluno da vez não passou a vez 12 s depois do fim do tempo (celular sumiu), esta tela passa

let room = readJson('local', SESSION_KEY);   // { code, key }
let view = null;
let log = [];
let seen = {};
let offset = 0;
let seenTurn = null;                         // número da vez que já apareceu na tela
let logSignature = '';
let filterId = null;                         // mostrar só um aluno no histórico
let busy = false;
const knownCrew = new Set();                // quem já apareceu na lista (só quem acabou de chegar anima)

const table = createTable();
$('#stage-table').append(table.root);

const ring = createRing(true);
$('#ring-slot').append(ring);

// ---------- telas ----------
function show(name) {
  document.querySelectorAll('[data-screen]').forEach((screen) => { screen.hidden = screen.dataset.screen !== name; });
}

function setError(box, message) {
  box.textContent = message;
  box.hidden = !message;
}

const studentLink = () => `${location.origin}/sala.html?c=${room.code}`;

// ---------- criar sala ----------
$('#access').value = getAccessCode();
$('#topic').addEventListener('change', () => {
  const custom = $('#topic').value === '__custom';
  $('#topic-custom').hidden = !custom;
  if (custom) $('#topic-custom').focus();
});

// cenários: uma grade de "cartões" com emoji (o primeiro é "sem cenário")
const chosenScene = () => document.querySelector('input[name="scene"]:checked')?.value || '';
{
  const grid = $('#scene-grid');
  for (const scene of [{ id: '', emoji: '💬', name: 'Só conversa' }, ...SCENES]) {
    const label = el('label', 'scene-tile');
    const input = el('input');
    input.type = 'radio';
    input.name = 'scene';
    input.value = scene.id;
    input.checked = scene.id === '';
    const face = el('span');
    const emoji = el('i', '', scene.emoji);
    emoji.setAttribute('aria-hidden', 'true');
    face.append(emoji, el('b', '', scene.name));
    label.append(input, face);
    grid.append(label);
  }
  grid.addEventListener('change', () => {
    const scene = sceneById(chosenScene());
    $('#scene-view-row').hidden = !scene;
    $('#topic').disabled = Boolean(scene);
    $('#topic-custom').disabled = Boolean(scene);
    $('#scene-hint').textContent = scene
      ? `A IA vira ${scene.who} e conduz a história, uma etapa por vez. Cada aluno é ${scene.you}. O assunto abaixo não é usado.`
      : 'Escolha um lugar e a IA vira um personagem dele (garçom, atendente, entrevistador...) e conduz a história, uma etapa por vez. Sem cenário, é só uma conversa sobre o assunto.';
  });
}

$('#setup-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const error = $('#setup-error');
  setError(error, '');
  const scene = chosenScene();
  const topic = $('#topic').value === '__custom' ? $('#topic-custom').value.trim() : $('#topic').value;
  if (!topic && !scene) return setError(error, 'Escreva o assunto da conversa.');
  const access = $('#access').value.trim();
  if (access) setAccessCode(access);

  $('#create-btn').disabled = true;
  try {
    const created = await api('create', {
      topic: topic || undefined,
      scene: scene || undefined,
      sceneView: $('#scene-view').checked,
      level: document.querySelector('input[name="level"]:checked').value,
      turnSeconds: Number($('#seconds').value),
      shuffle: $('#shuffle').checked,
      shareTranscript: $('#share').checked,
      onTimeout: $('#on-timeout').value,
      studentVoice: $('#student-voice').checked,
      mode: 'circle',
    }, { access: true });
    room = { code: created.code, key: created.teacherKey };
    writeJson('local', SESSION_KEY, room);
    play('on');
    beginRoom();
  } catch (err) {
    play('error');
    setError(error, err instanceof ApiError ? err.message : 'Algo deu errado. Tente de novo.');
  } finally {
    $('#create-btn').disabled = false;
  }
});

function forgetRoom(message) {
  poller.stop();
  stopSpeaking();
  if (document.fullscreenElement) document.exitFullscreen?.();
  dropKey('local', SESSION_KEY);
  room = null;
  view = null;
  seenTurn = null;
  logSignature = '';
  filterId = null;
  $('#code-badge').hidden = true;
  show('setup');
  setError($('#setup-error'), message ?? '');
}

// ---------- QR code (o aluno aponta a câmera do celular e cai direto na sala) ----------
const SVG_NS = 'http://www.w3.org/2000/svg';
function renderQr(container, text) {
  container.replaceChildren();
  const qr = makeQr(text);
  if (!qr) return; // texto grande demais: o link e o código continuam valendo
  const count = qr.size;
  const quiet = 4; // margem em branco, exigida pelos leitores de QR
  const size = count + quiet * 2;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'QR code para entrar na sala');
  svg.setAttribute('shape-rendering', 'crispEdges');
  const bg = document.createElementNS(SVG_NS, 'rect');
  bg.setAttribute('width', String(size));
  bg.setAttribute('height', String(size));
  bg.setAttribute('fill', '#ffffff');
  let d = '';
  for (let r = 0; r < count; r++) for (let c = 0; c < count; c++) if (qr.isDark(r, c)) d += `M${c + quiet} ${r + quiet}h1v1h-1z`;
  // (cada módulo é um quadradinho; o desenho todo é um único traço, leve e nítido em qualquer tamanho)
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', '#0a2540');
  svg.append(bg, path);
  container.append(svg);
}

// ---------- acompanhar a sala ----------
function beginRoom() {
  seenTurn = null;
  logSignature = '';
  filterId = null;
  $('#bigcode').replaceChildren(...[...room.code].map((letter) => el('span', '', letter)));
  $('#link').textContent = studentLink();
  $('#join-host').textContent = `${location.host}/sala.html`;
  $('#code-badge').textContent = room.code;
  $('#code-badge').hidden = false;
  renderQr($('#qr'), studentLink());
  show('room');
  poller.start();
}

const poller = createPoller(async () => {
  if (!room) return false;
  try {
    const data = await api('state', { code: room.code, role: 'teacher', key: room.key });
    if (!room) return false; // saiu ou apagou a sala enquanto esperava a resposta
    $('#offline').hidden = true;
    offset = data.now - Date.now();
    view = data.view;
    log = data.log ?? [];
    seen = data.seen ?? {};
    render(data.now);
  } catch (err) {
    if (!room) return false;
    if (err.status === 404) { forgetRoom('A sala expirou ou foi apagada. Crie uma nova.'); return false; }
    if (err.status === 403) { forgetRoom('Esta página perdeu o acesso à sala. Crie uma nova.'); return false; }
    $('#offline').hidden = false;
  }
  return view?.status !== 'ended'; // acabou: nada mais muda, então para de consultar
});

function render(serverNow) {
  if (!view) return;
  const status = view.status;
  const lobby = status === 'lobby';
  const live = status === 'running' || status === 'paused';
  if (lobby && seenTurn === null) seenTurn = 0; // a primeira pergunta da aula será lida em voz alta

  $('#invite').hidden = !lobby;
  $('#stage').hidden = !live;
  $('#options').hidden = status === 'ended';
  $('#ended-panel').hidden = status !== 'ended';

  $('#start').disabled = busy || view.students.length === 0;
  $('#start').title = view.students.length === 0 ? 'Espere pelo menos um aluno entrar' : '';
  $('#pause').textContent = status === 'paused' ? 'Retomar' : 'Pausar';
  for (const id of ['#pause', '#skip', '#end']) $(id).disabled = busy;

  renderRoster(serverNow);
  renderFilters();
  renderLog();

  if (status === 'ended') {
    const spoken = log.filter((entry) => !entry.skipped);
    const speakers = new Set(spoken.map((entry) => entry.studentId)).size;
    $('#ended-lede').textContent = `${spoken.length} ${spoken.length === 1 ? 'fala' : 'falas'} de ${speakers} ${speakers === 1 ? 'aluno' : 'alunos'}. As correções continuam aqui ao lado até você apagar a sala.`;
    $('#report').hidden = spoken.length === 0;
    stopSpeaking();
    return;
  }
  if (live) renderStage();
}

function renderRoster(serverNow) {
  $('#roster-count').textContent = `(${view.students.length})`;
  const spoken = log.filter((entry) => !entry.skipped);
  const speakers = new Set(spoken.map((entry) => entry.studentId)).size;
  $('#meter').replaceChildren(
    ...[[spoken.length, spoken.length === 1 ? 'fala' : 'falas'], [`${speakers}/${view.students.length}`, 'já falaram']].map(([value, label]) => {
      const item = el('li');
      item.append(el('b', '', String(value)), document.createTextNode(` ${label}`));
      return item;
    }),
  );

  const list = $('#roster');
  list.replaceChildren();
  if (!view.students.length) {
    const empty = el('li', 'crew-empty');
    const slot = el('span', 'bubi-slot');
    slot.dataset.bubi = 'listen';
    empty.append(slot, document.createTextNode('Ninguém entrou ainda. Mostre o código para a turma!'));
    list.append(empty);
    window.Bubi?.fill(list);
    return;
  }
  // com a aula andando, a lista segue a ordem da roda
  const position = new Map((view.order ?? []).map((id, index) => [id, index + 1]));
  const students = [...view.students].sort((a, b) => (position.get(a.id) ?? 99) - (position.get(b.id) ?? 99));
  for (const student of students) {
    const item = el('li');
    if (!knownCrew.has(student.id)) { knownCrew.add(student.id); item.dataset.new = 'true'; }
    if (position.has(student.id)) item.append(el('span', 'pos', String(position.get(student.id))));
    const dot = el('span', 'dot');
    dot.dataset.on = String(serverNow - Number(seen[student.id] ?? 0) < PRESENT_MS);
    dot.setAttribute('role', 'img');
    dot.setAttribute('aria-label', dot.dataset.on === 'true' ? 'Conectado' : 'Sem sinal');
    item.append(avatarFor(student.name, '', student.c), dot, document.createTextNode(student.name));
    if (view.turn?.studentId === student.id && view.status !== 'lobby') item.dataset.speaking = 'true';

    const remove = el('button', 'mini', 'Remover');
    remove.type = 'button';
    remove.setAttribute('aria-label', `Remover ${student.name} da sala`);
    remove.onclick = () => removeStudent(student);
    item.append(remove);
    list.append(item);
  }
}

$('#speak-prompts').checked = loadPref('speakPrompts', '1') === '1';
$('#speak-prompts').addEventListener('change', () => {
  savePref('speakPrompts', $('#speak-prompts').checked ? '1' : '0');
  if (!$('#speak-prompts').checked) stopSpeaking();
});

// ---------- o palco ----------
function renderStage() {
  const { turn } = view;
  const paused = view.status === 'paused';
  $('#stage').dataset.paused = String(paused);
  $('#stage-label').textContent = paused ? 'Aula em pausa' : 'Falando agora';
  $('#turn-name').textContent = turn.name;
  const visual = Boolean(sceneById(view.config.scene)) && view.config.sceneView !== false;
  showScene($('#stage-scene'), visual ? null : view.config.scene); // com a mesa na tela, o aviso do cenário fica repetido
  $('#stage').dataset.table = String(visual);
  $('#stage-table').hidden = !visual;
  if (visual) {
    const last = log.find((entry) => entry.text && !entry.skipped);
    table.update({ scene: view.config.scene, students: view.students, order: view.order, turn, paused, said: last && last.n >= turn.n - 1 ? { studentId: last.studentId, text: last.text, n: last.n } : null });
  }
  $('#stage-avatar').replaceChildren(avatarFor(turn.name, 'xl', view.students.find((student) => student.id === turn.studentId)?.c));
  if (turn.n !== seenTurn) {
    const announce = seenTurn !== null; // ao recarregar a página no meio da aula, não repete a pergunta em voz alta
    seenTurn = turn.n;
    $('#prompt-text').textContent = turn.prompt.text;
    const extras = $('#prompt-extras');
    extras.replaceChildren();
    buildExtras(extras, turn.prompt.text, turn.prompt.translation);
    if (announce) {
      play('receive');
      if ($('#speak-prompts').checked && !paused) speak(turn.prompt.text);
    }
  }
  updateTimer();
}

function updateTimer() {
  if (!view?.turn || !['running', 'paused'].includes(view.status)) { setRing(ring, { idle: true }); return; }
  const left = secondsLeft(view.turn, view.config, offset);
  setRing(ring, { left, total: view.config.turnSeconds, paused: view.status === 'paused' });
  // acabou o tempo: o botão de pular ganha destaque (quem decide é o professor)...
  const over = view.status === 'running' && left <= 0;
  $('#skip').classList.toggle('btn-primary', over);
  $('#skip').classList.toggle('attention', over);
  // ...a não ser que a aula esteja configurada para passar sozinha: o celular do aluno faz isso na hora;
  // se ele não fez (celular sumiu), esta tela faz depois de uma folga
  if (over && (view.config.onTimeout ?? 'wait') !== 'wait' && left <= -EXPIRE_AFTER_S && expireTried !== view.turn.n && !busy) {
    expireTried = view.turn.n;
    api('expire', { code: room.code, key: room.key, n: view.turn.n }).catch(() => {}).finally(() => poller.poke());
  }
}
let expireTried = null;
setInterval(updateTimer, 500);

// tela cheia: só o palco, em letras grandes, para projetar na sala
const fullscreenBtn = $('#fullscreen');
fullscreenBtn.hidden = !document.fullscreenEnabled;
fullscreenBtn.onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else $('#stage').requestFullscreen?.().catch(() => {});
};
document.addEventListener('fullscreenchange', () => { fullscreenBtn.textContent = document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia'; });

// ---------- histórico ----------
function renderFilters() {
  const box = $('#filters');
  const spokenIds = new Set(log.map((entry) => entry.studentId));
  const students = view.students.filter((student) => spokenIds.has(student.id));
  const signature = `${filterId}|${students.map((s) => s.id).join(',')}`;
  if (box.dataset.signature === signature) return;
  box.dataset.signature = signature;
  box.replaceChildren();
  box.hidden = students.length < 2;
  const choose = (id) => { filterId = id; logSignature = ''; renderFilters(); renderLog(); };
  const all = el('button', 'filter all', 'Todos');
  all.type = 'button';
  all.setAttribute('aria-pressed', String(filterId === null));
  all.onclick = () => choose(null);
  box.append(all);
  for (const student of students) {
    const chip = el('button', 'filter');
    chip.type = 'button';
    chip.setAttribute('aria-pressed', String(filterId === student.id));
    chip.append(avatarFor(student.name, '', student.c), document.createTextNode(student.name));
    chip.onclick = () => choose(filterId === student.id ? null : student.id);
    box.append(chip);
  }
}

function renderLog() {
  // só refaz a lista quando chegou algo novo (assim a tradução aberta e a rolagem não se perdem)
  const signature = `${filterId}|${log.length}|${log[0]?.ts ?? ''}`;
  if (signature === logSignature) return;
  logSignature = signature;
  const box = $('#log');
  box.replaceChildren();
  const entries = filterId ? log.filter((entry) => entry.studentId === filterId) : log;
  if (!entries.length) { box.append(el('p', 'log-empty', log.length ? 'Esse aluno ainda não falou.' : 'Ainda ninguém falou.')); return; }
  for (const entry of entries) {
    const item = el('article', 'log-item');
    const color = entry.c ?? colorOf(entry.name);
    item.dataset.c = String(color);
    const time = new Date(entry.ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const name = el('p', 'log-name');
    name.append(avatarFor(entry.name, 'sm', color), document.createTextNode(entry.name), el('small', '', entry.skipped ? `${entry.timeout ? 'tempo esgotado' : 'vez pulada'} · ${time}` : time));
    item.append(name);
    if (!entry.skipped) {
      item.append(renderFeedback(entry));
      if (entry.reaction) item.append(el('p', 'reaction', `IA: ${entry.reaction}`));
    }
    box.append(item);
  }
}

// ---------- relatório (um arquivo de texto no computador do professor) ----------
function buildReport() {
  const lines = [
    'Only English! · Relatório da aula',
    `Sala ${room.code} · ${sceneById(view.config.scene) ? `Cenário: ${sceneById(view.config.scene).name}` : `Assunto: ${view.config.topic}`} · Nível: ${LEVEL_NAMES[view.config.level] ?? view.config.level}`,
    `Gerado em ${new Date().toLocaleString('pt-BR')}`,
    'Atenção: contém apelidos e falas dos alunos. Guarde com cuidado e apague quando não precisar mais.',
    '',
  ];
  const byStudent = new Map();
  for (const entry of [...log].reverse()) { // do mais antigo para o mais novo
    if (!byStudent.has(entry.studentId)) byStudent.set(entry.studentId, { name: entry.name, entries: [] });
    byStudent.get(entry.studentId).entries.push(entry);
  }
  for (const { name, entries } of byStudent.values()) {
    lines.push(`=== ${name} ===`);
    for (const entry of entries) {
      const time = new Date(entry.ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      if (entry.skipped) { lines.push(`[${time}] (vez pulada)`, ''); continue; }
      lines.push(`[${time}] Disse: ${entry.text}`);
      if (entry.fixed) lines.push(`        Certo: ${entry.fixed}`);
      if (entry.changes?.length) lines.push(`        Trocas: ${entry.changes.map((c) => `${c.said || '(faltou)'} → ${c.better || '(a mais)'}`).join('; ')}`);
      if (entry.correction) lines.push(`        Dica: ${entry.correction}`);
      if (!entry.fixed && !entry.correction && !entry.unavailable) lines.push('        Nenhum erro encontrado.');
      if (entry.unavailable) lines.push('        (A IA não conseguiu corrigir esta fala.)');
      lines.push('');
    }
  }
  return lines.join('\n');
}

$('#report').onclick = () => {
  const blob = new Blob([buildReport()], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = el('a');
  link.href = url;
  link.download = `aula-${room.code}.txt`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

// ---------- ações do professor ----------
async function run(action, extra = {}, { refresh = true } = {}) {
  if (busy || !room) return false;
  busy = true;
  setError($('#room-error'), '');
  render(Date.now() + offset);
  try {
    await api(action, { code: room.code, key: room.key, ...extra });
    return true;
  } catch (err) {
    play('error');
    setError($('#room-error'), err instanceof ApiError ? err.message : 'Algo deu errado. Tente de novo.');
    return false;
  } finally {
    busy = false;
    if (refresh) poller.poke();
  }
}

$('#start').onclick = async () => {
  stopSpeaking();
  $('#start').textContent = 'A IA está preparando…';
  const ok = await run('start');
  $('#start').textContent = 'Começar a aula';
  if (ok) play('on');
};
$('#pause').onclick = () => run(view?.status === 'paused' ? 'resume' : 'pause');
$('#skip').onclick = async () => { stopSpeaking(); await run('skip'); };
$('#end').onclick = async () => {
  const ok = await confirmDialog({ title: 'Encerrar a aula?', message: 'Todos os alunos vão ver que a aula acabou. Você ainda poderá ler as correções e baixar o relatório.', confirm: 'Encerrar aula', danger: true });
  if (!ok) return;
  stopSpeaking();
  if (document.fullscreenElement) document.exitFullscreen?.();
  await run('end');
};
$('#wipe').onclick = async () => {
  const ok = await confirmDialog({ title: 'Apagar tudo agora?', message: 'A sala, as falas e as correções serão apagadas para sempre. Baixe o relatório antes, se quiser guardar.', confirm: 'Apagar tudo', danger: true });
  if (!ok) return;
  if (await run('wipe', {}, { refresh: false })) forgetRoom('Sala apagada. Nada ficou guardado.');
};
$('#again').onclick = () => forgetRoom('');

async function removeStudent(student) {
  const ok = await confirmDialog({ title: `Remover ${student.name}?`, message: 'O aluno sai da sala e perde o histórico dele. Ele pode entrar de novo, com um apelido que não esteja em uso.', confirm: 'Remover', danger: true });
  if (ok) run('remove', { studentId: student.id });
}

$('#copy').onclick = async () => {
  const button = $('#copy');
  try {
    await navigator.clipboard.writeText(studentLink());
    button.textContent = 'Copiado!';
  } catch {
    button.textContent = 'Copie o link ao lado';
  }
  setTimeout(() => { button.textContent = 'Copiar link'; }, 2000);
};

// ---------- configurações (o menu do botão de engrenagem) ----------
// "Esta aula" vale para todos e é guardada na sala; "Este computador" só muda o que você ouve aqui.
async function saveClassSettings(changes) {
  if (!room || !view) return;
  Object.assign(view.config, changes); // já mostra o novo valor; o servidor confirma em seguida
  if ('scene' in changes) view.config.scene = changes.scene === 'none' ? null : changes.scene;
  if (('scene' in changes || 'sceneView' in changes) && view.turn) renderStage();
  try {
    await api('settings', { code: room.code, key: room.key, settings: changes });
    updateTimer();
  } catch (err) {
    setError($('#room-error'), err instanceof ApiError ? err.message : 'Não consegui salvar a configuração.');
    play('error');
  } finally {
    poller.poke();
    settingsMenu.refresh();
  }
}

const settingsMenu = createSettingsMenu({
  button: $('#settings-btn'),
  groups: () => {
    const live = Boolean(room && view && view.status !== 'ended');
    const config = view?.config ?? {};
    const voices = englishVoices();
    return [
      live
        ? {
          title: 'Esta aula (vale para todos)',
          items: [
            { kind: 'choice', label: 'Quando o tempo do aluno acabar', value: config.onTimeout ?? 'wait',
              options: [{ value: 'wait', label: 'Esperar eu' }, { value: 'send', label: 'Enviar e passar' }, { value: 'skip', label: 'Só passar' }],
              hint: { wait: 'A roda espera você apertar "Pular a vez".', send: 'Envia o que o aluno já falou (ou escreveu) para a IA corrigir, e passa a vez.', skip: 'Passa a vez sem enviar nada.' }[config.onTimeout ?? 'wait'],
              onChange: (value) => saveClassSettings({ onTimeout: value }) },
            { kind: 'select', label: 'Cenário', value: config.scene ?? 'none', hint: 'A IA vira um personagem do lugar e a história anda a cada vez. Vale a partir da próxima pergunta.',
              options: [{ value: 'none', label: 'Só conversa (sem cenário)' }, ...SCENES.map((s) => ({ value: s.id, label: `${s.emoji} ${s.name}` }))],
              onChange: (value) => saveClassSettings({ scene: value }) },
            ...(config.scene ? [{ kind: 'switch', label: 'Mostrar a cena na tela', hint: 'A mesa com os alunos sentados e os balões de fala, para você e para os alunos.', checked: config.sceneView !== false, onChange: (on) => saveClassSettings({ sceneView: on }) }] : []),
            { kind: 'select', label: 'Tempo de cada vez', value: String(config.turnSeconds ?? 45),
              options: [30, 45, 60, 90].map((s) => ({ value: String(s), label: s < 60 ? `${s} segundos` : s === 60 ? '1 minuto' : '1 minuto e meio' })),
              onChange: (value) => saveClassSettings({ turnSeconds: Number(value) }) },
            { kind: 'switch', label: 'Mostrar a conversa para a turma', hint: 'Cada aluno lê o que os colegas falaram. As correções continuam privadas.', checked: config.shareTranscript !== false, onChange: (on) => saveClassSettings({ shareTranscript: on }) },
            { kind: 'switch', label: 'Celulares leem as perguntas', hint: 'Cada aluno ouve a IA no próprio celular. Desligue se o barulho atrapalhar a sala.', checked: config.studentVoice !== false, onChange: (on) => saveClassSettings({ studentVoice: on }) },
            { kind: 'switch', label: 'Pular quem ficou sem sinal', hint: 'Se o celular de um aluno apagar a tela, a vez passa direto para o próximo.', checked: config.skipAbsent !== false, onChange: (on) => saveClassSettings({ skipAbsent: on }) },
          ],
        }
        : { title: 'Esta aula', items: [{ kind: 'info', text: 'Crie uma sala para ajustar o tempo, a conversa e o que acontece quando o tempo acaba.' }] },
      {
        title: 'Este computador',
        items: [
          { kind: 'switch', label: 'Ler as perguntas em voz alta', hint: 'Esta tela lê cada pergunta da IA, para a turma toda ouvir.', checked: $('#speak-prompts').checked,
            onChange: (on) => { $('#speak-prompts').checked = on; savePref('speakPrompts', on ? '1' : '0'); if (!on) stopSpeaking(); } },
          ...(speechOutputSupported
            ? [
              { kind: 'choice', label: 'Velocidade da voz', value: loadPref('rate', '1'),
                options: [{ value: '0.75', label: 'Lenta' }, { value: '0.9', label: 'Calma' }, { value: '1', label: 'Normal' }], onChange: (value) => savePref('rate', value) },
              voices.length
                ? { kind: 'select', label: 'Voz', value: loadPref('voice', ''), options: [{ value: '', label: 'Automática' }, ...voices.map((v) => ({ value: v.name, label: `${v.name} (${v.lang})` }))], onChange: (value) => savePref('voice', value) }
                : { kind: 'info', text: 'Nenhuma voz em inglês foi encontrada neste computador.' },
              { kind: 'action', label: 'Testar a voz', button: 'Tocar', onClick: () => speak('Hello! This is how the questions will sound.') },
            ]
            : [{ kind: 'info', text: 'Este navegador não sabe falar em voz alta. Use o Chrome.' }]),
          { kind: 'switch', label: 'Efeitos sonoros', checked: getSoundsEnabled(), onChange: setSoundsEnabled },
        ],
      },
    ];
  },
});
onVoicesChanged(() => settingsMenu.refresh());
$('#speak-prompts').addEventListener('change', () => settingsMenu.refresh());

// ---------- começo ----------
if (room) beginRoom();
else show('setup');
