// "Meu desempenho": guarda as frases do aluno NESTE navegador e pergunta ao agente (/api/agent) sobre elas.
// Carrega depois de app.js e usa o que já existe lá: $, accessCode, askAccessCode, demo, renderDemo, setMenu...
const HISTORY_KEY = 'sentences';
const HISTORY_MAX = 50; // o servidor também só conta as 50 mais recentes

function readSentences() {
  try {
    const list = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((item) => typeof item?.frase === 'string' && Array.isArray(item.correcoes)) : [];
  } catch {
    return []; // armazenamento bloqueado ou estragado: segue sem histórico
  }
}

// chamada pelo app.js a cada frase que o coach respondeu
function saveSentence(frase, changes) {
  const item = {
    frase: frase.slice(0, 200),
    correcoes: changes.map(({ said, better, type }) => ({ said: said.slice(0, 100), better: better.slice(0, 100), type })),
  };
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify([...readSentences(), item].slice(-HISTORY_MAX)));
  } catch { /* sem armazenamento, a conversa funciona igual */ }
}

const perf = $('#perf');
const perfCount = $('#perf-count');
const perfInput = $('#perf-question');
const perfAnswer = $('#perf-answer');
const perfErase = $('#perf-erase');
let perfAsking = false;

function renderPerf() {
  const n = readSentences().length;
  perfCount.textContent = n
    ? `${n} ${n === 1 ? 'frase guardada' : 'frases guardadas'} neste navegador (ficam as últimas ${HISTORY_MAX}).`
    : 'Ainda não há histórico. Converse com o coach e volte aqui.';
  perf.querySelectorAll('[data-ask], #perf-submit').forEach((button) => { button.disabled = !n || perfAsking; });
  perfInput.disabled = !n;
  perfErase.hidden = !n;
  perfErase.textContent = 'Apagar histórico';
  delete perfErase.dataset.confirm;
}

function showAnswer(text) {
  perfAnswer.hidden = !text;
  perfAnswer.textContent = text; // sempre como texto: nada que venha da IA vira HTML
}

function openPerf() {
  setMenu(false);
  stopSpeaking();
  abortListening();
  if (!busy) setStatus();
  renderPerf();
  perf.showModal();
}

async function askPerf(question) {
  const historico = readSentences();
  if (perfAsking || !question || !historico.length) return; // sem histórico não gastamos a cota
  perfAsking = true;
  renderPerf();
  showAnswer('Olhando o seu histórico…');
  try {
    const res = await fetch('/api/agent', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(accessCode() && { 'x-access-code': accessCode() }) },
      body: JSON.stringify({ pergunta: question, historico }),
    });
    const data = await res.json().catch(() => ({}));

    if (res.status === 401 && data.code === 'access_required') {
      const hadCode = Boolean(accessCode());
      forgetAccessCode();
      renderDemo();
      showAnswer('');
      perf.close(); // o campo do código aparece na conversa
      askAccessCode(() => { openPerf(); askPerf(question); }, hadCode);
      return;
    }
    if (res.status === 429 && data.code === 'demo_limit') {
      demo.remaining = 0;
      if (data.scope === 'site_day') demo.siteOpen = false;
      renderDemo();
    }
    if (!res.ok) throw new Error(data.error || 'Algo deu errado.');
    if (data.demo) {
      Object.assign(demo, data.demo, { enabled: true });
      renderDemo();
    }
    showAnswer(data.resposta);
  } catch (err) {
    showAnswer(err instanceof TypeError ? 'Não consegui falar com o servidor. Verifique a conexão.' : err.message);
  } finally {
    perfAsking = false;
    renderPerf();
  }
}

$('#perf-open').onclick = openPerf;
$('#perf-close').onclick = () => perf.close();
perf.addEventListener('click', (event) => {
  if (event.target === perf) return perf.close(); // clicou fora da janela
  const suggestion = event.target.closest('[data-ask]');
  if (!suggestion) return;
  perfInput.value = suggestion.textContent;
  askPerf(suggestion.textContent);
});
$('#perf-form').onsubmit = (event) => {
  event.preventDefault();
  askPerf(perfInput.value.trim());
};
// apagar pede dois cliques, para não sumir tudo sem querer
perfErase.onclick = () => {
  if (!perfErase.dataset.confirm) {
    perfErase.dataset.confirm = '1';
    perfErase.textContent = 'Clique de novo para apagar tudo';
    return;
  }
  try { localStorage.removeItem(HISTORY_KEY); } catch { /* tudo bem */ }
  perfInput.value = '';
  showAnswer('');
  renderPerf();
};
