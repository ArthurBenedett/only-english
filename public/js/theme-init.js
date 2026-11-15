  /* aplica o tema salvo antes da página aparecer, para não piscar */
  (() => {
    const root = document.documentElement;
    let style = 'sticker', mode = 'light';
    try {
      if (localStorage.getItem('style') === 'minimal') style = 'minimal';
      if (localStorage.getItem('mode') === 'dark') mode = 'dark';
    } catch { /* sem armazenamento: fica no padrão */ }
    root.dataset.style = style;
    root.dataset.mode = mode;
  })();
