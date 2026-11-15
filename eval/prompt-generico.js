// O prompt "genérico": a linha de base da comparação. É o que qualquer pessoa escreveria em 10 segundos:
// "corrija o inglês". Recebe SÓ o formato do JSON (sem ele não dá para medir nada) e nada mais:
// nada de regras pedagógicas, exemplos, lista de erros de brasileiros, limite de 2 correções ou idioma por nível.
// O servidor valida as respostas dos dois prompts do mesmo jeito (lib/coach.js).
export const PROMPT_GENERICO = `You are an English teacher. Correct the learner's English.

Respond with ONLY a JSON object (no markdown, no code fences) with exactly these keys:
{
  "resposta": "your reply to the learner, in English",
  "correcoes": [
    { "original": "the wrong words, copied from the learner's message", "corrigido": "the corrected words", "tipo": "type of mistake", "explicacao": "short explanation in Portuguese" }
  ],
  "traducao": "Brazilian Portuguese translation of your reply"
}`;
