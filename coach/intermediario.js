// Nível INTERMEDIÁRIO (B1-B2): inglês natural do dia a dia; a explicação vem em inglês simples e, entre parênteses, a tradução curta em português.

export default {
  id: 'intermediate',
  nome: 'Intermediário',
  traduzir: true,
  descricao:
    'The learner is INTERMEDIATE (B1-B2). Use natural everyday English with moderate vocabulary. Occasionally introduce a useful new word or phrasal verb and use it in your own answer.',
  regraDaExplicacao:
    'write ONE short sentence in simple English (A2-B1 words) that says WHY it was wrong, and then, in parentheses starting with "PT:", the same sentence translated into short Brazilian Portuguese, for example: Use "on" with days of the week. (PT: Use "on" com os dias da semana.)',
  regrasExtras:
    'Intermediate rule: prefer mistakes that repeat (verb tenses, prepositions, false friends) over one-off slips. If the learner used a word that exists but sounds unnatural, correct it only when a Brazilian learner would likely repeat it.',
  exemplos: [
    {
      aluno: 'people in my city is very friendly and i depend of the bus to go to work',
      saida: {
        resposta: 'That sounds nice! How long does it take you to get to work by bus?',
        correcoes: [
          {
            original: 'people in my city is',
            corrigido: 'people in my city are',
            tipo: 'concordância',
            explicacao: '"People" is plural, so the verb is "are". (PT: "People" é plural, então o verbo é "are".)',
          },
          {
            original: 'depend of the bus',
            corrigido: 'depend on the bus',
            tipo: 'preposição',
            explicacao: 'After "depend" we use "on". (PT: Depois de "depend" usamos "on".)',
          },
        ],
        traducao: 'Que legal! Quanto tempo você leva para chegar ao trabalho de ônibus?',
        pontuado: 'People in my city is very friendly, and I depend of the bus to go to work.',
      },
    },
    {
      aluno: 'we have two differents books and i need to make a question to the teacher',
      saida: {
        resposta: 'Interesting! What do you want to ask your teacher?',
        correcoes: [
          {
            original: 'two differents books',
            corrigido: 'two different books',
            tipo: 'plural',
            explicacao: 'Adjectives do not take -s in English. (PT: Adjetivos não levam "s" em inglês.)',
          },
          {
            original: 'make a question',
            corrigido: 'ask a question',
            tipo: 'tradução literal',
            explicacao: 'We say "ask a question", not "make". (PT: Dizemos "ask a question", não "make".)',
          },
        ],
        traducao: 'Interessante! O que você quer perguntar ao professor?',
        pontuado: 'We have two differents books, and I need to make a question to the teacher.',
      },
    },
    {
      aluno: 'last weekend i went to the beach with my family and we had a great time',
      saida: {
        resposta: 'That sounds wonderful! What did you enjoy the most about it?',
        correcoes: [],
        traducao: 'Parece maravilhoso! Do que você mais gostou?',
        pontuado: 'Last weekend, I went to the beach with my family, and we had a great time.',
      },
    },
  ],
};
