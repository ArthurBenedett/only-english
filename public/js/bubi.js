// O Bubi: o balão de fala que dá cara para a IA. Script comum (sem módulo) para valer em todas as páginas.
// As cores vêm do CSS (brand.css); aqui só ficam as formas e as 6 expressões.
(function () {
  const BODY = 'M32 6 H68 A26 26 0 0 1 94 32 V50 A26 26 0 0 1 68 76 H46 L26 94 L28 76 H32 A26 26 0 0 1 6 50 V32 A26 26 0 0 1 32 6 Z';
  const dots = '<circle class="b-ink" cx="38" cy="38" r="4.8"/><circle class="b-ink" cx="62" cy="38" r="4.8"/><circle class="b-white" cx="39.7" cy="36.3" r="1.6"/><circle class="b-white" cx="63.7" cy="36.3" r="1.6"/>';
  const cheeks = '<circle class="b-cheek" cx="29" cy="48" r="5"/><circle class="b-cheek" cx="71" cy="48" r="5"/>';
  const smile = '<path class="b-line" d="M40 49 Q50 60 60 49"/>';
  const FACES = {
    happy: dots + cheeks + smile,
    talk: `${dots}${cheeks}<path class="b-ink b-thick" d="M39 48 Q50 66 61 48 Z"/><path class="b-tongue" d="M44 57 Q50 62 56 57 Q50 53 44 57Z"/>`,
    think: `<circle class="b-ink" cx="39" cy="36" r="4.8"/><circle class="b-ink" cx="63" cy="36" r="4.8"/><circle class="b-white" cx="41" cy="34.3" r="1.6"/><circle class="b-white" cx="65" cy="34.3" r="1.6"/><path class="b-line" d="M30 27 Q38 22 45 26"/><path class="b-line" d="M57 26 Q64 22 71 27"/>${cheeks}<path class="b-line" d="M44 54 H58"/>`,
    joy: `<path class="b-line" d="M31 41 Q38 31 45 41"/><path class="b-line" d="M55 41 Q62 31 69 41"/>${cheeks}<path class="b-ink b-thick" d="M38 48 Q50 68 62 48 Z"/><path class="b-tongue" d="M43 58 Q50 64 57 58 Q50 53 43 58Z"/>`,
    oops: `<circle class="b-ink" cx="38" cy="39" r="4.8"/><circle class="b-ink" cx="62" cy="39" r="4.8"/><circle class="b-white" cx="39.7" cy="37.3" r="1.6"/><circle class="b-white" cx="63.7" cy="37.3" r="1.6"/><path class="b-line" d="M30 30 L45 26"/><path class="b-line" d="M70 30 L55 26"/>${cheeks}<path class="b-line" d="M40 56 q5 -6 10 0 t10 0"/>`,
    listen: `${dots}${cheeks}<ellipse class="b-ink" cx="50" cy="54" rx="4.6" ry="5.6"/>`,
  };

  function create(expr) {
    const template = document.createElement('template');
    template.innerHTML = `<svg class="bubi" viewBox="-6 -2 112 100" aria-hidden="true" focusable="false"><path class="b-shadow" d="${BODY}"/><path class="b-body" d="${BODY}"/><path class="b-shine" d="M17 24 Q19 15 28 13"/>${FACES[expr] ?? FACES.happy}</svg>`;
    return template.content.firstElementChild;
  }

  // preenche os espaços marcados com data-bubi="expressão"
  function fill(root) {
    for (const slot of (root || document).querySelectorAll('[data-bubi]')) {
      if (!slot.firstElementChild) slot.append(create(slot.dataset.bubi));
    }
  }

  window.Bubi = { create, fill };
  document.addEventListener('DOMContentLoaded', () => fill(document));
})();
