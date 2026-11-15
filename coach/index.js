// Monta o prompt do coach: papel + jeito do nível + regras de correção + erros típicos + formato + exemplos.
// Um arquivo por nível (iniciante.js, intermediario.js, avancado.js): para mudar o jeito de um nível, edite só o arquivo dele.
import { COMPORTAMENTO, PAPEL, formatoDaResposta, regraDeVoz, regrasDeCorrecao } from './base.js';
import { errosParaOPrompt } from './erros-brasileiros.js';
import iniciante from './iniciante.js';
import intermediario from './intermediario.js';
import avancado from './avancado.js';

export const PERFIS = {
  [iniciante.id]: iniciante,
  [intermediario.id]: intermediario,
  [avancado.id]: avancado,
};

// Os exemplos viram JSON de verdade (assim o formato nunca sai torto). Só mensagens faladas levam "pontuado".
function exemplosParaOPrompt(perfil, voice) {
  const blocos = perfil.exemplos.map((exemplo, i) => {
    const saida = { ...exemplo.saida };
    if (!voice) delete saida.pontuado;
    return `Example ${i + 1}\nLearner's last message: "${exemplo.aluno}"\nYour answer: ${JSON.stringify(saida)}`;
  });
  return `Examples of the exact format and level of correction expected (the learner's words in the examples are always copied exactly in "original"):\n\n${blocos.join('\n\n')}`;
}

export function montarPrompt(level, { voice = false, unsure = false, extra = '' } = {}) {
  const perfil = PERFIS[level] ?? PERFIS.intermediate;
  return [
    PAPEL,
    perfil.descricao,
    COMPORTAMENTO,
    `${regrasDeCorrecao(perfil.regraDaExplicacao)}\n- ${perfil.regrasExtras}`,
    errosParaOPrompt(),
    voice ? regraDeVoz(unsure) : '',
    extra,
    formatoDaResposta({ voice, traduzir: perfil.traduzir }),
    exemplosParaOPrompt(perfil, voice),
  ]
    .filter(Boolean)
    .join('\n\n');
}
