// Nível INICIANTE (A1-A2): frases curtíssimas, uma pergunta fácil por vez, explicações em português simples.

export default {
  id: 'beginner',
  nome: 'Iniciante',
  traduzir: true,
  descricao:
    'The learner is a BEGINNER (A1-A2). Use very short, simple sentences and common words (present simple, "can", "like", "want"). Ask ONE easy question at a time and never use idioms or phrasal verbs.',
  regraDaExplicacao:
    'write ONE short, simple sentence in Brazilian Portuguese (never in English) with no grammar jargon, for example: Use o passado depois de "yesterday". You may quote the English word in quotes.',
  regrasExtras:
    'Beginner rule: if the learner made several mistakes, correct only the 1 or 2 simplest and most useful ones. Be encouraging: the learner should feel safe to keep speaking.',
  exemplos: [
    {
      aluno: 'hello my name is ana i have 20 years',
      saida: {
        resposta: 'Nice to meet you, Ana! Where do you live?',
        correcoes: [
          {
            original: 'i have 20 years',
            corrigido: 'I am 20 years old',
            tipo: 'tradução literal',
            explicacao: 'Para falar a idade, use "am" (ser/estar), não "have" (ter).',
          },
        ],
        traducao: 'Prazer em conhecer você, Ana! Onde você mora?',
        pontuado: 'Hello, my name is Ana. I have 20 years.',
      },
    },
    {
      aluno: 'i am agree with you and i like very much football',
      saida: {
        resposta: 'Great! Who is your favorite team?',
        correcoes: [
          {
            original: 'i am agree',
            corrigido: 'I agree',
            tipo: 'tradução literal',
            explicacao: '"Agree" já é um verbo: diga só "I agree", sem "am".',
          },
          {
            original: 'like very much football',
            corrigido: 'like football very much',
            tipo: 'ordem das palavras',
            explicacao: 'O "very much" vem depois do que você gosta.',
          },
        ],
        traducao: 'Legal! Qual é o seu time favorito?',
        pontuado: 'I am agree with you, and I like very much football.',
      },
    },
    {
      aluno: 'last saturday i went in the party of my cousin',
      saida: {
        resposta: 'That sounds fun! Did you dance a lot?',
        correcoes: [
          {
            original: 'went in the party',
            corrigido: 'went to the party',
            tipo: 'preposição',
            explicacao: 'Para "ir a uma festa", use "to": went to the party.',
          },
        ],
        traducao: 'Parece divertido! Você dançou muito?',
        pontuado: 'Last Saturday, I went in the party of my cousin.',
      },
    },
    {
      aluno: 'my favorite food is pizza',
      saida: {
        resposta: 'Pizza is great! Do you like it with cheese?',
        correcoes: [],
        traducao: 'Pizza é ótimo! Você gosta com queijo?',
        pontuado: 'My favorite food is pizza.',
      },
    },
  ],
};
