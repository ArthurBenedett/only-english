// Testa a lógica das páginas das salas, sem navegador: rode com "npm run test:ui".
// (O visual e o microfone real são conferidos olhando a tela e num celular de verdade.)
const listeners = [];
globalThis.window = { matchMedia: () => ({ matches: false }) };
globalThis.document = { hidden: false, addEventListener: (type, fn) => listeners.push([type, fn]) };

const { wrongSegments, colorOf, cleanCode, clock, secondsLeft, createPoller, formatSpeech, capitalizeBasics } = await import('../public/js/common.js');

const results = [];
const check = (ok, text, detail = '') => results.push({ ok, text, detail });
const join = (segments) => segments.map((s) => s.text).join('');

// ---------- sublinhar as palavras erradas ----------
const said = 'I go to Italy yesterday and I eat many pizzas';
let segs = wrongSegments(said, [1, 7]);
check(join(segs) === said, 'Juntando os pedaços sai EXATAMENTE o que o aluno disse (nada é trocado)');
check(segs.filter((s) => s.err).map((s) => s.text).join() === 'go,eat', 'Só as palavras erradas (go, eat) são marcadas', JSON.stringify(segs.filter((s) => s.err)));
segs = wrongSegments('Yesterday, I go to school.', [2]);
check(join(segs) === 'Yesterday, I go to school.' && segs.find((s) => s.err)?.text === 'go', 'A pontuação nunca entra no sublinhado');
segs = wrongSegments('Hello, my name is Arthur!', [4]);
check(segs.find((s) => s.err)?.text === 'Arthur' && join(segs).endsWith('Arthur!'), 'Marca a palavra sem o ponto de exclamação');
check(join(wrongSegments("I don't like it", [1])) === "I don't like it" && wrongSegments("I don't like it", [1]).find((s) => s.err)?.text === "don't", 'Apóstrofo faz parte da palavra');
check(wrongSegments('something with  two   spaces', [2]).map((s) => s.text).join('') === 'something with  two   spaces', 'Espaços repetidos são preservados');
check(wrongSegments('hello world', []).every((s) => !s.err) && wrongSegments('', [0]).length === 0, 'Sem erros ou texto vazio: nada é marcado');
for (const word of ['yesterday', 'pizzas', 'Italy', 'sister', 'always']) {
  check(wrongSegments(`I ${word} now`, [1]).find((s) => s.err)?.text === word, `Palavras com a letra "s" ou "w" não são cortadas ao meio (${word})`);
}

// ---------- avatares e utilidades ----------
check(colorOf('Ana') === colorOf('Ana') && [...'ABCDEFGHIJ'].every((c) => colorOf(c) >= 0 && colorOf(c) <= 5), 'A cor do avatar é sempre a mesma para o mesmo apelido, entre 0 e 5');
check(new Set(['Ana', 'Bia', 'Caio', 'Dani', 'Eva', 'Gui', 'Hana']).size === 7 && new Set(['Ana', 'Bia', 'Caio', 'Dani', 'Eva', 'Gui', 'Hana'].map(colorOf)).size >= 4, 'Apelidos diferentes costumam ganhar cores diferentes');
check(cleanCode(' b6-4m5x9 ') === 'B64M5' && cleanCode(null) === '' && cleanCode('abcdefgh') === 'ABCDE', 'O código da sala é limpo e cortado em 5 caracteres');
check(clock(65) === '1:05' && clock(0) === '0:00' && clock(-3) === '0:00' && clock(9) === '0:09', 'O relógio mostra minutos e segundos (e nunca negativo)');
check(secondsLeft({ startedAt: 1_000_000 }, { turnSeconds: 45 }, 0) <= 45, 'Segundos que faltam nunca passam do tempo da vez');
check(formatSpeech('hello my name is arthur') === 'Hello my name is arthur.' && formatSpeech('do you like pizza') === 'Do you like pizza?' && capitalizeBasics('i am here') === 'I am here', 'A fala ganha maiúscula, "I" e ponto ou interrogação');

// ---------- cenários: o navegador e o servidor precisam falar dos mesmos lugares ----------
const clientScenes = await import('../public/js/scenes.js');
const serverScenes = await import('../lib/party-scenes.js');
const clientIds = clientScenes.SCENES.map((s) => s.id).sort();
check(JSON.stringify(clientIds) === JSON.stringify([...serverScenes.SCENE_IDS].sort()), 'Os cenários do navegador e do servidor têm os mesmos ids', `${clientIds} | ${serverScenes.SCENE_IDS}`);
check(clientScenes.SCENES.every((s) => s.emoji && s.name && s.who && s.you), 'Todo cenário tem emoji, nome e a explicação de quem é quem');
check(clientScenes.sceneById('restaurant')?.name === 'Restaurante' && clientScenes.sceneById('xyz') === null && clientScenes.sceneById(null) === null, 'Cenário desconhecido vira "sem cenário"');
for (const [id, scene] of Object.entries(serverScenes.SCENES)) {
  check(scene.beats.length >= 5 && scene.beats.every((b) => b.en && b.ask?.length === 2 && b.ask[0].includes('{name}') && b.ask[1].includes('{name}')), `Cenário ${id}: tem pelo menos 5 etapas, cada uma com pergunta pronta em inglês e português`);
}
check(serverScenes.ANGLE_IDS.length >= 12 && serverScenes.ANGLE_IDS.every((id) => serverScenes.ANGLES[id].ask.length === 2), 'Existem pelo menos 12 jeitos de perguntar, cada um com pergunta pronta');
const recent = serverScenes.ANGLE_IDS.slice(0, 4);
check(Array.from({ length: 200 }, () => serverScenes.pickAngle(recent)).every((id) => !recent.includes(id)), 'O jeito de perguntar escolhido nunca é um dos usados há pouco');
check(serverScenes.beatFor('restaurant', 1).index === 0 && serverScenes.beatFor('restaurant', 8).index === 0 && serverScenes.beatFor('restaurant', 8).round === 1 && serverScenes.beatFor('xyz', 1) === null, 'A história anda uma etapa por vez e recomeça no fim');

// ---------- um único ciclo de consultas ----------
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let calls = 0;
let running = 0;
let overlap = false;
const poller = createPoller(async () => {
  calls++;
  running++;
  if (running > 1) overlap = true;
  await sleep(15);
  running--;
  return true;
}, { every: 40, hiddenEvery: 400 });
poller.start();
await sleep(400);
const alone = calls;                  // ritmo normal em 400 ms
calls = 0;
for (let i = 0; i < 8; i++) poller.poke(); // 8 cliques de uma vez
await sleep(400);
const withPokes = calls;              // mesma janela de 400 ms, agora com os cliques
poller.stop();
check(!overlap, 'Nunca há duas consultas ao mesmo tempo (nem com vários cliques seguidos)');
check(alone >= 3 && alone <= 10, 'Sozinho, o ciclo roda no ritmo esperado', `${alone} consultas em ~400 ms (a cada 40 ms + tempo da consulta)`);
check(withPokes <= alone + 2, 'Pedir atualização 8 vezes seguidas não cria ciclos extras (no máximo 1 consulta a mais)', `${withPokes} com os cliques, contra ${alone} sem`);
const callsAtStop = calls;
await sleep(150);
check(calls === callsAtStop, 'Depois de parar, não há mais nenhuma consulta');

let stopsByTask = 0;
const ender = createPoller(async () => { stopsByTask++; return false; }, { every: 20 });
ender.start();
await sleep(120);
check(stopsByTask === 1, 'Quando a tarefa devolve "false", o ciclo termina sozinho');
ender.stop();

let failed = 0;
for (const r of results) {
  console.log(`${r.ok ? '✓' : '✗'} ${r.text}${!r.ok && r.detail ? `\n    -> ${r.detail}` : ''}`);
  if (!r.ok) failed++;
}
console.log(failed ? `\n${failed} de ${results.length} testes falharam.` : `\nTudo certo: ${results.length} testes da lógica das páginas passaram.`);
process.exit(failed ? 1 : 0);
