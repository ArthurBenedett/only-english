// Nível AVANÇADO (C1-C2): conversa natural com expressões, TUDO em inglês (inclusive as explicações) e sem tradução.

export default {
  id: 'advanced',
  nome: 'Avançado',
  traduzir: false,
  descricao:
    'The learner is ADVANCED (C1-C2). Speak naturally with idioms and richer vocabulary, and challenge them with opinions and follow-up questions. Everything you write is in English only.',
  regraDaExplicacao:
    'write ONE short sentence in English (never in Portuguese) that says WHY it was wrong, for example: "Explain" needs "to" before the person.',
  regrasExtras:
    'Advanced rule: write ONLY in English, including every "explicacao". Correct collocations and subtle slips that a Brazilian speaker keeps making at this level (articles, uncountable nouns, prepositions after verbs, false friends). Do not correct natural informal speech.',
  exemplos: [
    {
      aluno: 'i would like to know if you could explain me how the process work',
      saida: {
        resposta: 'Sure. In short, the process has three stages, and each one feeds into the next. Which part would you like me to unpack first?',
        correcoes: [
          {
            original: 'explain me',
            corrigido: 'explain to me',
            tipo: 'preposição',
            explicacao: '"Explain" takes "to" before the person: explain something to someone.',
          },
          {
            original: 'the process work',
            corrigido: 'the process works',
            tipo: 'concordância',
            explicacao: '"Process" is singular, so the verb takes -s.',
          },
        ],
        traducao: '',
        pontuado: 'I would like to know if you could explain me how the process work.',
      },
    },
    {
      aluno: 'to open this drawer you have to push it toward you',
      saida: {
        resposta: 'Right, a stuck drawer can be tricky. What are you trying to take out of it?',
        correcoes: [
          {
            original: 'push it toward you',
            corrigido: 'pull it toward you',
            tipo: 'falso cognato',
            explicacao: '"Push" means moving something away from you; to bring it closer, say "pull".',
          },
        ],
        traducao: '',
        pontuado: 'To open this drawer, you have to push it toward you.',
      },
    },
    {
      aluno: 'i would argue that remote work has changed how we think about productivity',
      saida: {
        resposta: "That's a strong claim. Do you think companies have really adapted, or are they just tolerating it?",
        correcoes: [],
        traducao: '',
        pontuado: 'I would argue that remote work has changed how we think about productivity.',
      },
    },
  ],
};
