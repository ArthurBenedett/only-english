// Corretor automático das respostas do teste do agente. Não usa IA: só procura o que o gabarito pede.
const semAcento = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’]/g, "'");

// como reconhecer cada tipo de erro no texto (serve para singular e plural)
const TIPOS_NO_TEXTO = {
  'concordância': /concordanc/,
  'preposição': /preposic/,
  'artigo': /\bartigos?\b/,
  'plural': /\bplura(l|is)\b/,
  'tempo verbal': /tempos? verba/,
  'ordem das palavras': /ordem das palavras/,
  'falso cognato': /cognato/,
  'tradução literal': /traduc(ao|oes) litera/,
  'vocabulário': /vocabulario/,
};

export function tiposCitados(texto) {
  const t = semAcento(texto);
  return Object.keys(TIPOS_NO_TEXTO).filter((tipo) => TIPOS_NO_TEXTO[tipo].test(t));
}

// número escrito com algarismo; zero também vale como "nenhum" ou "não"
function temNumero(texto, n) {
  if (n === 0) return /\b(0|zero|nenhum|nenhuma|nao)\b/.test(texto);
  return new RegExp(`(?<![\\d.,])${n}(?![\\d]|[.,]\\d)`).test(texto);
}

// true/false para perguntas sobre o histórico; null para as fora do tema (nelas só se mede a escolha da tool)
export function respostaCerta(pergunta, resposta) {
  if (pergunta.foraDoTema) return null;
  const texto = semAcento(resposta);
  if (!texto.trim()) return false;
  if (pergunta.numeros) return pergunta.numeros.every((n) => temNumero(texto, n));
  if (pergunta.algum) return pergunta.algum.some((trecho) => texto.includes(semAcento(trecho)));
  const citados = tiposCitados(resposta);
  if (pergunta.contem) return pergunta.contem.every((tipo) => citados.includes(tipo));
  return citados.length === pergunta.tipos.length && pergunta.tipos.every((tipo) => citados.includes(tipo));
}
