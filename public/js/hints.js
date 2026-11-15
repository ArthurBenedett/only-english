// Cartões que aparecem ao passar o mouse: uma miniatura do que é o botão e um texto curto embaixo.
// As miniaturas são desenhadas aqui mesmo (SVG), então acompanham o tema: Adesivo, Minimal, claro e escuro.
(() => {
  const SHOW_DELAY_MS = 450;   // espera um pouco antes de abrir, para não piscar quando o mouse só passa
  const QUICK_DELAY_MS = 120;  // ao ir de um botão para o vizinho, abre mais rápido
  const hoverBox = document.querySelector('#hovercards');

  // ---------- peças para desenhar as miniaturas ----------
  const rect = (x, y, w, h, rx, cls) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="${cls}"/>`;
  const text = (x, y, s, cls = 'a-t', anchor = 'start') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${s}</text>`;
  const path = (d, cls = 'a-line') => `<path d="${d}" class="${cls}"/>`;
  const circle = (cx, cy, r, cls) => `<circle cx="${cx}" cy="${cy}" r="${r}" class="${cls}"/>`;
  const wavy = (x, y, w) => path(`M${x} ${y}q1.5 2.4 3 0${'t3 0'.repeat(Math.max(1, Math.round(w / 3) - 1))}`, 'a-wave');
  const key = (x, y, label, w = 40) => rect(x, y, w, 15, 4, 'a-key') + text(x + w / 2, y + 10.5, label, 'a-ts', 'middle');
  const micGlyph = (cx, cy) => rect(cx - 3.5, cy - 8, 7, 11, 3.5, 'a-ink') + path(`M${cx - 7} ${cy - 1}a7 7 0 0 0 14 0M${cx} ${cy + 6}v3`);
  const speaker = (cx, cy, s = 1) =>
    `<g transform="translate(${cx} ${cy}) scale(${s})">${path('M-9 -4h4l6 -5v18l-6 -5h-4z', 'a-ink')}${path('M5 -5a6 6 0 0 1 0 10M9 -8a10 10 0 0 1 0 16')}</g>`;
  const arrow = (x, y) => path(`M${x} ${y}h14m-6 -6l6 6l-6 6`);
  const bars = (x, y, heights) => heights.map((h, i) => rect(x + i * 7, y - h / 2, 4, h, 2, 'a-blue')).join('');

  const bubbleUser = (x, y, w, h = 30) => rect(x, y, w, h, 12, 'a-user');
  const bubbleAi = (x, y, w, h = 30) => rect(x, y, w, h, 12, 'a-surf');
  const button = (x, y, w, label, active) =>
    rect(x, y, w, 24, 8, active ? 'a-yellow' : 'a-surf') + text(x + w / 2, y + 16, label, active ? 'a-t' : 'a-ts', 'middle');
  const segment = (labels, active, y = 40) => {
    const w = 200 / labels.length;
    return rect(20, y, 200, 32, 12, 'a-surf') + labels
      .map((label, i) => {
        const cx = 20 + i * w + w / 2;
        return i === active ? rect(23 + i * w, y + 3, w - 6, 26, 9, 'a-ink') + text(cx, y + 20, label, 'a-tw', 'middle') : text(cx, y + 20, label, 'a-ts', 'middle');
      })
      .join('');
  };
  const dock = (inner) => rect(8, 62, 224, 42, 16, 'a-surf') + inner;
  const field = (y, label) => rect(10, y, 172, 30, 10, 'a-surf') + text(22, y + 19, label, 'a-ts');
  const sendButton = (y, active) => rect(190, y, 36, 30, 10, active ? 'a-yellow' : 'a-ink') + path(`M200 ${y + 15}h14m-6 -6l6 6l-6 6`, active ? 'a-line' : 'a-linew');
  const wrongWord = (x, y, w) => wavy(x, y, w);

  // ---------- as miniaturas (uma por botão) ----------
  const SCENES = {
    mic: () =>
      bubbleUser(96, 10, 132) + text(108, 30, 'Hello, I like pizza', 'a-tu') +
      dock(circle(34, 83, 15, 'a-blue') + micGlyph(34, 83) + text(58, 78, 'Fale em inglês', 'a-t') + text(58, 91, 'Aperte de novo para enviar', 'a-ts') + key(186, 76, 'Espaço', 40)),
    clear: () =>
      bubbleUser(36, 10, 168) + text(48, 30, 'Yesterday I go', 'a-tu') +
      button(36, 58, 80, 'Apagar', true) + button(124, 58, 80, 'Cancelar', false) + key(36, 90, 'Backspace', 62) + text(106, 101, 'recomeça', 'a-ts'),
    cancel: () =>
      bubbleUser(36, 10, 168) + text(48, 30, 'Yesterday I go', 'a-tu') +
      button(36, 58, 80, 'Apagar', false) + button(124, 58, 80, 'Cancelar', true) + key(124, 90, 'Esc', 36) + text(166, 101, 'não envia', 'a-ts'),
    send: () => field(34, 'Hello, I am Arthur.') + sendButton(34, true) + key(176, 76, 'Enter', 50) + text(14, 88, 'envia para o coach', 'a-ts'),
    live: () =>
      bubbleUser(30, 8, 180) + text(42, 28, 'I go to the market', 'a-tu') + wrongWord(54, 31, 12) +
      rect(30, 50, 180, 50, 10, 'a-tip') + text(42, 66, 'Dica', 'a-ts') + text(42, 84, 'go', 'a-ts') + path('M58 80l5 0m-2 -3l3 3l-3 3') + text(72, 84, 'went', 'a-t') + text(150, 96, 'antes de enviar', 'a-ts'),
    review: () =>
      field(30, 'Hello, I am Arthur.') + sendButton(30, false) + key(158, 74, 'Enter', 52) + text(14, 86, 'revise o texto e', 'a-ts') + text(14, 98, 'aperte Enter', 'a-ts'),
    handsfree: () =>
      bubbleAi(12, 12, 140) + text(24, 32, 'What did you do?', 'a-t') +
      path('M96 48c0 18 14 22 30 24') + circle(150, 80, 16, 'a-coral') + micGlyph(150, 80) + text(14, 92, 'abre sozinho', 'a-ts') + path('M176 70a22 22 0 0 1 0 20'),
    sounds: () => speaker(84, 56, 2.2) + path('M138 40v32', 'a-line') + circle(132, 74, 7, 'a-ink') + path('M138 40l20 -6v28', 'a-line') + circle(152, 64, 7, 'a-ink'),
    hints: () =>
      rect(74, 10, 104, 94, 12, 'a-surf') + rect(74, 10, 104, 46, 12, 'a-soft') + rect(86, 66, 60, 8, 4, 'a-ink') + rect(86, 80, 80, 6, 3, 'a-soft') + rect(86, 91, 66, 6, 3, 'a-soft') +
      path('M62 72l0 22l6 -5l5 10l4 -2l-5 -10l8 -1z', 'a-ink'),
    style: () =>
      rect(30, 24, 82, 70, 12, 'a-shadow') + rect(24, 18, 82, 70, 12, 'a-thick') + text(65, 58, 'Adesivo', 'a-t', 'middle') +
      rect(128, 18, 82, 70, 14, 'a-thin') + text(169, 58, 'Minimal', 'a-t', 'middle'),
    mode: () =>
      rect(24, 16, 96, 80, 14, 'a-light') + circle(72, 56, 16, 'a-sunc') +
      rect(120, 16, 96, 80, 14, 'a-dark') + circle(168, 56, 16, 'a-moonc') + circle(176, 50, 14, 'a-cut'),
    level: () => segment(['Iniciante', 'Médio', 'Avançado'], 1) + text(120, 94, 'muda como o coach fala', 'a-ts', 'middle'),
    rate: () => segment(['Lenta', 'Calma', 'Normal'], 2) + bars(78, 90, [8, 16, 24, 14, 20, 10, 18, 8, 12, 6]),
    voice: () =>
      speaker(36, 22, 1) + rect(20, 44, 200, 34, 12, 'a-surf') + text(34, 65, 'Google US English (en-US)', 'a-t') + path('M200 59l6 6l6 -6') + text(120, 98, 'escolha quem fala', 'a-ts', 'middle'),
    reset: () =>
      bubbleAi(20, 10, 110) + rect(30, 20, 60, 5, 2.5, 'a-soft') + bubbleUser(110, 46, 110) + rect(124, 56, 62, 5, 2.5, 'a-soft') +
      rect(20, 76, 28, 26, 8, 'a-yellow') + path('M34 83v12M28 89h12') + text(58, 93, 'nova conversa', 'a-ts'),
    replay: () =>
      bubbleAi(20, 12, 160) + text(32, 32, 'Sounds great!', 'a-t') +
      rect(20, 58, 112, 26, 13, 'a-surf') + speaker(40, 71, 0.8) + text(58, 75, 'Ouvir de novo', 'a-ts'),
    translate: () =>
      bubbleAi(20, 8, 170) + text(32, 28, 'Sounds great!', 'a-t') +
      rect(20, 42, 96, 24, 12, 'a-surf') + path('M30 50h14m-4 -3l4 3l-4 3M44 58h-14m4 -3l-4 3l4 3') + text(66, 58, 'Traduzir', 'a-ts') +
      rect(20, 74, 190, 28, 10, 'a-dash') + text(32, 92, 'Parece ótimo!', 'a-ts'),
    err: () =>
      bubbleUser(24, 8, 192) + text(36, 28, 'Yesterday I go to the market', 'a-tu') + wrongWord(102, 31, 12) +
      rect(24, 52, 192, 48, 10, 'a-tip') + text(36, 68, 'Dica', 'a-ts') + text(36, 88, 'go', 'a-ts') + path('M52 84h8m-3 -3l3 3l-3 3') + text(68, 88, 'went', 'a-t') + text(120, 88, 'Use o passado.', 'a-ts'),
  };

  // ---------- os textos ----------
  const dark = () => document.documentElement.dataset.mode === 'dark';
  const HINTS = {
    mic: {
      title: 'Microfone',
      text: (el) => (el.dataset.state === 'listening'
        ? 'Gravando. Aperte de novo (ou espaço) para enviar o que você falou.'
        : 'Aperte espaço ou clique para falar em inglês. Pode fazer pausas. Aperte de novo para enviar.'),
    },
    clear: { title: 'Apagar', text: 'Joga fora o que você já falou e continua gravando, para você dizer de novo. Atalho: Backspace.' },
    cancel: { title: 'Cancelar', text: 'Descarta a gravação sem enviar nada. Atalho: Esc.' },
    send: { title: 'Enviar', text: 'Envia o texto da caixa para o coach. Atalho: Enter.' },
    live: { title: 'Correção ao vivo', text: 'Enquanto você fala, a IA confere cada pausa e sublinha o que está errado, antes de você enviar. Usa mais pedidos da IA gratuita: desligue se quiser poupar.' },
    review: { title: 'Conferir antes de enviar', text: 'Quando você fala, o texto vai para a caixa de baixo. Corrija o que quiser e só então envie com Enter.' },
    handsfree: { title: 'Conversa contínua', text: 'Depois que o coach termina de falar, o microfone abre sozinho para você responder.' },
    sounds: { title: 'Efeitos sonoros', text: 'Sons curtos ao gravar, enviar, receber a resposta e clicar.' },
    hints: { title: 'Dicas ao passar o mouse', text: 'São estes cartões que explicam cada botão. Desligue se não quiser mais vê-los.' },
    style: { title: 'Visual', text: 'Adesivo tem contornos grossos e sombras. Minimal é mais limpo e suave.' },
    mode: {
      title: () => (dark() ? 'Modo claro' : 'Modo escuro'),
      text: () => (dark() ? 'Volta para as cores claras.' : 'Troca para cores escuras, que cansam menos à noite.'),
    },
    level: { title: 'Nível', text: 'Muda o jeito que o coach fala: frases bem simples (Iniciante) ou mais naturais, com expressões (Avançado).' },
    rate: { title: 'Velocidade da voz', text: 'Deixa a voz do coach mais lenta ou normal, para você entender melhor.' },
    voice: { title: 'Voz do coach', text: 'Escolha a voz que fala em inglês. No Edge, as vozes com "Natural" no nome costumam soar melhor.' },
    reset: { title: 'Recomeçar do zero', text: 'Apaga a conversa desta tela e começa uma nova.' },
    replay: { title: 'Ouvir de novo', text: 'O coach repete esta resposta em voz alta.' },
    translate: { title: 'Traduzir', text: 'Mostra esta resposta em português, num cartão logo abaixo.' },
    err: { title: 'Palavra sublinhada', text: 'Esta palavra está errada. A dica mostra como seria certo, e a sua frase continua exatamente como você falou.' },
  };

  const value = (v, target) => (typeof v === 'function' ? v(target) : v);
  const artFor = (name) => `<svg viewBox="0 0 240 112" aria-hidden="true" focusable="false">${SCENES[name]?.() ?? ''}</svg>`;

  // ---------- o cartão ----------
  const card = document.createElement('div');
  card.id = 'hintcard';
  card.className = 'hintcard';
  card.setAttribute('role', 'tooltip');
  card.hidden = true;
  card.innerHTML = '<div class="hint-art"></div><div class="hint-body"><p class="hint-title"></p><p class="hint-text"></p></div>';
  document.body.appendChild(card);
  const art = card.querySelector('.hint-art');
  const titleEl = card.querySelector('.hint-title');
  const textEl = card.querySelector('.hint-text');

  let current = null;
  let showTimer = null;
  let hideTimer = null;
  let lastHiddenAt = 0;

  const enabled = () => !hoverBox || hoverBox.checked;

  function place(target) {
    const gap = 12;
    const t = target.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    let left;
    let top;
    if (target.closest('.rail') && window.innerWidth >= 860) {
      left = target.closest('.rail').getBoundingClientRect().right + gap; // itens da barra lateral: o cartão abre ao lado, fora dela
      top = t.top + t.height / 2 - c.height / 2;
    } else {
      left = t.left + t.width / 2 - c.width / 2; // o resto: em cima (ou embaixo, se não couber)
      top = t.top - c.height - gap;
      if (top < gap) top = t.bottom + gap;
    }
    card.style.left = `${Math.min(Math.max(left, gap), window.innerWidth - c.width - gap)}px`;
    card.style.top = `${Math.min(Math.max(top, gap), window.innerHeight - c.height - gap)}px`;
  }

  function show(target) {
    const name = target.dataset.hint;
    const hint = HINTS[name];
    if (!hint || !enabled()) return;
    current = target;
    art.innerHTML = artFor(name); // só desenhos criados aqui, nunca texto de fora
    titleEl.textContent = value(hint.title, target);
    textEl.textContent = value(hint.text, target);
    clearTimeout(hideTimer);
    card.hidden = false;
    place(target);
    target.setAttribute('aria-describedby', card.id);
    void card.offsetWidth; // força o navegador a "ver" o cartão fechado antes de abrir, para a animação rodar
    card.dataset.show = 'true';
  }

  function hide() {
    clearTimeout(showTimer);
    if (!current) return;
    current.removeAttribute('aria-describedby');
    current = null;
    lastHiddenAt = Date.now();
    card.dataset.show = 'false';
    hideTimer = setTimeout(() => { if (!current) card.hidden = true; }, 180);
  }

  document.addEventListener('pointerover', (event) => {
    if (event.pointerType !== 'mouse' || !enabled()) return;
    const target = event.target.closest?.('[data-hint]');
    if (!target || target === current) return;
    clearTimeout(showTimer);
    if (current) hide();
    showTimer = setTimeout(() => show(target), Date.now() - lastHiddenAt < 400 ? QUICK_DELAY_MS : SHOW_DELAY_MS);
  });

  document.addEventListener('pointerout', (event) => {
    const target = event.target.closest?.('[data-hint]');
    if (!target || target.contains(event.relatedTarget)) return;
    clearTimeout(showTimer);
    if (target === current) hide();
  });

  // quem navega pelo teclado também vê o cartão
  document.addEventListener('focusin', (event) => {
    const target = event.target.closest?.('[data-hint]');
    if (target && event.target.matches?.(':focus-visible') && enabled()) show(target);
  });
  document.addEventListener('focusout', hide);

  document.addEventListener('pointerdown', hide, true);
  document.addEventListener('scroll', hide, true);
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') hide(); }, true);
  hoverBox?.addEventListener('change', () => { if (!enabled()) hide(); });

  const savedPref = (() => { try { return localStorage.getItem('hovercards'); } catch { return null; } })();
  if (hoverBox) {
    hoverBox.checked = savedPref !== '0';
    hoverBox.addEventListener('change', () => {
      try { localStorage.setItem('hovercards', hoverBox.checked ? '1' : '0'); } catch { /* tudo bem */ }
    });
  }

  // usado só nos testes, para conferir todas as miniaturas de uma vez
  window.hintCards = { names: () => Object.keys(HINTS), art: artFor, title: (name) => value(HINTS[name].title) };
})();
