// Erros que falantes de português cometem com MAIS frequência em inglês.
// Entram no prompt para a IA procurar primeiro por eles (a regra é: no máximo 2 correções, e estes têm prioridade).
// Cada item: o que o aluno costuma dizer, o certo, o tipo e o motivo (a causa quase sempre é o português).

export const ERROS_BRASILEIROS = [
  { errado: 'I have 20 years', certo: 'I am 20 years old', tipo: 'tradução literal', motivo: 'Portuguese uses "ter" for age; English uses "to be"' },
  { errado: "I'm agree / I am agree", certo: 'I agree', tipo: 'tradução literal', motivo: '"agree" is already a verb; no "to be" before it' },
  { errado: 'people is', certo: 'people are', tipo: 'concordância', motivo: '"people" is plural in English' },
  { errado: 'she don\'t like / he have', certo: "she doesn't like / he has", tipo: 'concordância', motivo: 'he/she/it takes -s (does, has)' },
  { errado: 'yesterday I go', certo: 'yesterday I went', tipo: 'tempo verbal', motivo: 'finished past time needs the past simple' },
  { errado: 'since 3 years / am working since', certo: 'for 3 years / have been working since', tipo: 'tempo verbal', motivo: 'Portuguese uses the present; English uses present perfect with "since/for"' },
  { errado: 'depend of', certo: 'depend on', tipo: 'preposição', motivo: 'fixed preposition' },
  { errado: 'in Monday / in my birthday', certo: 'on Monday / on my birthday', tipo: 'preposição', motivo: 'days and dates take "on"' },
  { errado: 'go to home', certo: 'go home', tipo: 'preposição', motivo: 'no "to" before "home"' },
  { errado: 'listen music / look the screen', certo: 'listen to music / look at the screen', tipo: 'preposição', motivo: 'these verbs need "to" / "at"' },
  { errado: 'I am student', certo: 'I am a student', tipo: 'artigo', motivo: 'jobs need "a/an" (Portuguese does not)' },
  { errado: 'the informations / the advices', certo: 'the information / the advice', tipo: 'plural', motivo: 'uncountable nouns have no plural' },
  { errado: 'I like very much pizza', certo: 'I like pizza very much', tipo: 'ordem das palavras', motivo: 'the object comes right after the verb' },
  { errado: 'Is very good / Is raining', certo: 'It is very good / It is raining', tipo: 'tradução literal', motivo: 'English needs a subject; Portuguese can drop it' },
  { errado: 'I lost the bus', certo: 'I missed the bus', tipo: 'tradução literal', motivo: '"perder o ônibus" is "miss the bus"' },
  { errado: 'have a doubt', certo: 'have a question / be unsure', tipo: 'tradução literal', motivo: '"doubt" in English means distrust, not "dúvida"' },
  { errado: 'make a question', certo: 'ask a question', tipo: 'tradução literal', motivo: '"fazer uma pergunta" is "ask a question"' },
  { errado: 'went in the party', certo: 'went to the party', tipo: 'preposição', motivo: 'events take "to" after a verb of movement' },
  { errado: 'two differents books', certo: 'two different books', tipo: 'plural', motivo: 'adjectives never take -s in English' },
  { errado: 'push (when the learner means "puxar")', certo: 'pull', tipo: 'falso cognato', motivo: '"push" is "empurrar", "pull" is "puxar"' },
  { errado: 'I pretend to travel', certo: 'I plan to travel / I intend to travel', tipo: 'falso cognato', motivo: '"pretend" means "fingir"' },
  { errado: "actually (when the learner means 'atualmente')", certo: 'currently / nowadays', tipo: 'falso cognato', motivo: '"actually" means "na verdade"' },
];

// No prompt vai só "errado → certo (tipo)": o "motivo" fica aqui no arquivo (para documentação), porque cada token
// do prompt conta no limite de tokens por minuto da Groq (medido: 8.000 por minuto no plano grátis).
export function errosParaOPrompt() {
  const linhas = ERROS_BRASILEIROS.map((e) => `- "${e.errado}" → "${e.certo}" (${e.tipo})`);
  return `Typical mistakes of Brazilian speakers. Look for these first, and only correct them when the learner really made them:\n${linhas.join('\n')}`;
}
