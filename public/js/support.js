// Aviso de navegador sem voz. Está em todas as páginas que precisam de voz: se o navegador não tem a Web Speech API,
// mostra o #support-banner (que já vem escondido no HTML) recomendando o Chrome.
//   data-needs="recognition"  precisa ouvir você (SpeechRecognition): alunos e o coach
//   data-needs="synthesis"    precisa falar em voz alta (speechSynthesis): o professor
(() => {
  const banner = document.getElementById('support-banner');
  if (!banner) return;
  const ouve = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const fala = 'speechSynthesis' in window;
  const ok = banner.dataset.needs === 'synthesis' ? fala : ouve;
  banner.hidden = ok;
})();
