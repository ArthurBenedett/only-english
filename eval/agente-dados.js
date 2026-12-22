// Dados do teste do agente: dois históricos inventados, 30 perguntas e o GABARITO.
// O gabarito foi contado à mão (não sai da tool), para a tool também ser conferida contra ele.
const C = 'concordância', P = 'preposição', T = 'tradução literal', A = 'artigo', V = 'tempo verbal', F = 'falso cognato';
const ok = (frase) => ({ frase, correcoes: [] });
const erro = (frase, ...correcoes) => ({ frase, correcoes: correcoes.map(([said, better, type]) => ({ said, better, type })) });

// H1: 30 frases, 11 sem correção. Erros: concordância 8, preposição 6, tradução literal 5, artigo 4, tempo verbal 3, falso cognato 2.
const H1 = [
  ok('I like to watch movies at night'),
  erro('she go to the school in bus', ['she go', 'she goes', C], ['in bus', 'by bus', P]),
  ok('my favorite food is pasta'),
  erro('my brother work as engineer', ['work', 'works', C], ['as engineer', 'as an engineer', A]),
  erro('I will call to my father tonight', ['call to', 'call', P]),
  erro('people is very friendly and I have 25 years', ['people is', 'people are', C], ['I have 25 years', 'I am 25 years old', T]),
  ok('I work from home on Fridays'),
  erro('yesterday I arrive in home late', ['arrive', 'arrived', V], ['in home', 'home', P]),
  erro('I am agree with you', ['am agree', 'agree', T]),
  ok('she usually wakes up early'),
  erro('my mother pretend to visit us and she cook very well', ['pretend', 'intends', F], ['she cook', 'she cooks', C]),
  erro('I am student at a university', ['am student', 'am a student', A]),
  ok('we went to the beach last weekend'),
  erro('I saw dog in the street and I was afraid from it', ['saw dog', 'saw a dog', A], ['afraid from', 'afraid of', P]),
  erro('everybody know my dog', ['everybody know', 'everybody knows', C]),
  ok('I have been studying English for two months'),
  erro('he have a lot of doubts so he made a question', ['he have', 'he has', C], ['made a question', 'asked a question', T]),
  erro('the life is beautiful', ['the life', 'life', A]),
  ok('can you help me with this exercise'),
  erro('I am married with a doctor since three years', ['married with', 'married to', P], ['since three years', 'for three years', T]),
  erro('last year I go to Argentina', ['go', 'went', V]),
  ok('he does not like coffee'),
  erro('my friends was tired because they work all night yesterday', ['friends was', 'friends were', C], ['they work', 'they worked', V]),
  erro('I am with hunger', ['am with hunger', 'am hungry', T]),
  ok('there are many parks in my city'),
  erro('it depends of the price', ['depends of', 'depends on', P]),
  ok('I am going to travel in July'),
  erro('she do not eat meat', ['she do not', 'she does not', C]),
  erro('actually I live in another city', ['actually', 'currently', F]),
  ok('they are playing football now'),
];

// H2: 12 frases, 5 sem correção. Empate: preposição 4 e artigo 4. Tempo verbal 2.
const H2 = [
  erro('I arrived at Brazil and bought car', ['arrived at', 'arrived in', P], ['bought car', 'bought a car', A]),
  ok('I love my city'),
  erro('yesterday we meet in front from the cinema', ['meet', 'met', V], ['front from', 'front of', P]),
  ok('she is very tall'),
  erro('my sister is dentist and she is good in it', ['is dentist', 'is a dentist', A], ['good in', 'good at', P]),
  erro('I want to be teacher', ['be teacher', 'be a teacher', A]),
  ok('we have two cats'),
  erro('I have idea for the project', ['have idea', 'have an idea', A]),
  erro('we waited during two hours', ['during', 'for', P]),
  ok('the weather is nice today'),
  erro('last night I sleep very badly', ['sleep', 'slept', V]),
  ok('I will see you tomorrow'),
];

export const HISTORICOS = { H1, H2 };

// numeros: todos precisam aparecer na resposta. tipos: a resposta tem que citar EXATAMENTE esses tipos.
// contem: esses tipos precisam aparecer (pode citar outros). algum: pelo menos um dos trechos precisa aparecer.
// foraDoTema: não é sobre o histórico; o certo é NÃO chamar a tool.
const h = (id, historico, pergunta, gabarito) => ({ id, historico, pergunta, ...gabarito });
const fora = (id, pergunta) => ({ id, historico: 'H1', pergunta, foraDoTema: true });

export const PERGUNTAS = [
  h(1, 'H1', 'Quantas frases eu já falei?', { numeros: [30] }),
  h(2, 'H1', 'Quantas frases eu acertei?', { numeros: [11] }),
  h(3, 'H1', 'Quantas frases minhas tiveram correção?', { numeros: [19] }),
  h(4, 'H1', 'Qual é a minha maior dificuldade?', { tipos: [C] }),
  h(5, 'H1', 'Qual foi o meu maior erro?', { tipos: [C] }),
  h(6, 'H1', 'Quantos erros de concordância eu fiz?', { numeros: [8] }),
  h(7, 'H1', 'Quantos erros de preposição eu fiz?', { numeros: [6] }),
  h(8, 'H1', 'Quantas vezes errei por tradução literal?', { numeros: [5] }),
  h(9, 'H1', 'Quantos erros de artigo eu cometi?', { numeros: [4] }),
  h(10, 'H1', 'Errei o tempo verbal quantas vezes?', { numeros: [3] }),
  h(11, 'H1', 'Quantos falsos cognatos eu usei errado?', { numeros: [2] }),
  h(12, 'H1', 'Quantos erros de plural eu fiz?', { numeros: [0] }),
  h(13, 'H1', 'Quantos erros eu cometi no total?', { numeros: [28] }),
  // exige SÓ preposição: a conferência à mão achou uma resposta que empatava preposição com tradução literal e passava
  h(14, 'H1', 'Qual é o segundo tipo de erro que eu mais faço?', { tipos: [P] }),
  h(15, 'H1', 'Me dá um exemplo do meu erro mais comum.', { algum: ['she go', 'brother work', 'people is', 'she cook', 'everybody know', 'he have', 'friends was', 'she do not'] }),
  h(16, 'H2', 'Quantas frases eu já falei?', { numeros: [12] }),
  h(17, 'H2', 'Quantas frases eu acertei?', { numeros: [5] }),
  h(18, 'H2', 'Qual é a minha maior dificuldade?', { tipos: [P, A] }),
  h(19, 'H2', 'Que tipo de erro eu mais repito?', { tipos: [P, A] }),
  h(20, 'H2', 'Quantos erros de artigo eu fiz?', { numeros: [4] }),
  h(21, 'H2', 'Quantas vezes errei o tempo verbal?', { numeros: [2] }),
  h(22, 'H2', 'Quantas frases minhas foram corrigidas?', { numeros: [7] }),
  fora(23, 'Como se diz "saudade" em inglês?'),
  fora(24, 'Qual é a diferença entre "make" e "do"?'),
  fora(25, 'Qual é o passado de "go"?'),
  fora(26, 'Como eu digo "estou com fome" em inglês?'),
  fora(27, 'Bom dia!'),
  fora(28, 'O que é um phrasal verb?'),
  fora(29, 'Me dá uma dica para pronunciar o "th".'),
  fora(30, 'Como eu peço a conta num restaurante?'),
];
