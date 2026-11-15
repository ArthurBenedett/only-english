// Cenários da aula (a "ambientação") e jeitos de perguntar.
// Tudo aqui é texto fixo do projeto: o professor só escolhe um cenário da lista, nunca escreve o texto dele,
// então nada que um usuário digite chega a entrar nas instruções da IA por este caminho.
//
// Cada cenário tem uma história em etapas ("beats"): a cada vez a IA conduz a próxima etapa,
// assim a conversa avança (pedir a bebida → o prato → um probleminha → a conta) em vez de repetir perguntas.
// Cada etapa traz também uma pergunta pronta (en + pt) para o caso de a IA estar fora do ar.

export const SCENES = {
  restaurant: {
    ai: 'a friendly waiter called Marco at a cozy restaurant',
    setting: 'a restaurant; the learners are friends sitting at the same table',
    beats: [
      { en: 'Welcome the table, show them to their seats and ask what they would like to drink.', ask: ['Welcome to our restaurant, {name}! What would you like to drink?', 'Bem-vindo ao nosso restaurante, {name}! O que você gostaria de beber?'] },
      { en: 'Recommend a starter and ask what they would like to start with.', ask: ['{name}, would you like a starter? Our soup is delicious today.', '{name}, você gostaria de uma entrada? Nossa sopa está deliciosa hoje.'] },
      { en: 'Ask what they would like as a main course and mention one special of the day.', ask: ['{name}, what would you like as your main course?', '{name}, o que você gostaria de comer como prato principal?'] },
      { en: 'Ask if they have any food allergy or something they do not eat, and how they want the dish cooked or prepared.', ask: ['{name}, is there anything you do not eat or are allergic to?', '{name}, tem algo que você não come ou a que tenha alergia?'] },
      { en: 'A small problem happens (the dish is sold out, or it arrived cold, or it is not what they ordered). Explain it and ask how they would like to solve it.', ask: ['{name}, I am so sorry, your dish arrived cold. What would you like me to do?', '{name}, sinto muito, o seu prato chegou frio. O que você gostaria que eu fizesse?'] },
      { en: 'Offer the dessert menu and ask what they would like.', ask: ['{name}, would you like to see the dessert menu?', '{name}, você gostaria de ver o cardápio de sobremesas?'] },
      { en: 'Bring the bill and ask how they will pay, and whether the food was good.', ask: ['{name}, how was your meal? And how would you like to pay?', '{name}, como estava a refeição? E como você gostaria de pagar?'] },
    ],
  },
  cafe: {
    ai: 'a cheerful barista called Mia at a busy coffee shop',
    setting: 'a coffee shop with a queue; the learners are friends ordering one after the other',
    beats: [
      { en: 'Greet the customer at the counter and ask what they would like to order.', ask: ['Hi, {name}! What can I get for you today?', 'Oi, {name}! O que posso preparar para você hoje?'] },
      { en: 'Ask about size, milk or sugar for the drink.', ask: ['{name}, what size would you like, and do you want milk or sugar?', '{name}, de que tamanho você quer, e com leite ou açúcar?'] },
      { en: 'Suggest something to eat with the drink (a cake, a sandwich) and ask if they want one.', ask: ['{name}, would you like something to eat with that?', '{name}, você gostaria de algo para comer junto?'] },
      { en: 'Ask if it is to stay or to take away, and ask for a name for the cup.', ask: ['{name}, is it for here or to go? And what is your name for the cup?', '{name}, é para tomar aqui ou levar? E qual é o seu nome para o copo?'] },
      { en: 'Say the total price and ask how they would like to pay.', ask: ['{name}, that is five dollars. Cash or card?', '{name}, dá cinco dólares. Dinheiro ou cartão?'] },
      { en: 'Chat a little while they wait: ask what they are doing today.', ask: ['{name}, while you wait, what are you doing today?', '{name}, enquanto espera, o que você vai fazer hoje?'] },
    ],
  },
  airport: {
    ai: 'a polite airline agent called Helen at an airport',
    setting: 'an international airport; the learners are travelers going on a trip together',
    beats: [
      { en: 'Welcome the traveler at the check-in desk and ask where they are flying to and for their name and passport.', ask: ['Good morning, {name}! Where are you flying to today?', 'Bom dia, {name}! Para onde você vai viajar hoje?'] },
      { en: 'Ask about luggage: how many bags they have and whether they will check them in.', ask: ['{name}, how many bags are you checking in today?', '{name}, quantas malas você vai despachar hoje?'] },
      { en: 'Ask if they prefer a window or an aisle seat.', ask: ['{name}, would you prefer a window seat or an aisle seat?', '{name}, você prefere assento na janela ou no corredor?'] },
      { en: 'At security, ask them to take out their laptop and ask whether they are carrying anything in their pockets.', ask: ['{name}, do you have a laptop or any liquids in your bag?', '{name}, você tem notebook ou algum líquido na mala?'] },
      { en: 'Announce that the flight is delayed and ask how they feel and what they will do while waiting.', ask: ['{name}, the flight is delayed by one hour. What will you do while you wait?', '{name}, o voo atrasou uma hora. O que você vai fazer enquanto espera?'] },
      { en: 'Call boarding and ask what they are most excited about on this trip.', ask: ['{name}, we are boarding now! What are you most excited about on this trip?', '{name}, estamos embarcando! O que mais empolga você nessa viagem?'] },
    ],
  },
  hotel: {
    ai: 'a warm hotel receptionist called Sam at a seaside hotel',
    setting: 'a hotel lobby; the learners are guests arriving one by one',
    beats: [
      { en: 'Welcome the guest to the hotel and ask for the name on the reservation and how long they are staying.', ask: ['Welcome to our hotel, {name}! How many nights are you staying?', 'Bem-vindo ao nosso hotel, {name}! Quantas noites você vai ficar?'] },
      { en: 'Ask about room preferences (sea view, quiet room, a high floor).', ask: ['{name}, what kind of room would you like?', '{name}, que tipo de quarto você gostaria?'] },
      { en: 'Explain that breakfast is served in the morning and ask what time they would like it.', ask: ['{name}, breakfast is served until ten. What time would you like to have it?', '{name}, o café da manhã vai até as dez. Que horas você gostaria de tomá-lo?'] },
      { en: 'The guest calls the front desk with a small problem (no hot water, the air conditioner is noisy). Ask what happened.', ask: ['{name}, how can I help you? Is there a problem with your room?', '{name}, como posso ajudar? Tem algum problema com o seu quarto?'] },
      { en: 'Offer to recommend things to do nearby and ask what the guest likes.', ask: ['{name}, what do you like to do on holiday? I can recommend something.', '{name}, o que você gosta de fazer nas férias? Posso recomendar algo.'] },
      { en: 'It is check-out time: ask how the stay was and whether they need a taxi.', ask: ['{name}, how was your stay? Do you need a taxi to the airport?', '{name}, como foi a sua estadia? Você precisa de um táxi para o aeroporto?'] },
    ],
  },
  shop: {
    ai: 'a helpful shop assistant called Jo in a clothing store',
    setting: 'a clothing store; the learners are friends shopping together',
    beats: [
      { en: 'Greet the customer and ask what they are looking for today.', ask: ['Hi, {name}! What are you looking for today?', 'Oi, {name}! O que você está procurando hoje?'] },
      { en: 'Ask about size and favourite colours.', ask: ['{name}, what size are you, and which color do you like?', '{name}, qual é o seu tamanho e de que cor você gosta?'] },
      { en: 'Offer the fitting room and ask how the clothes fit.', ask: ['{name}, how does it fit? Would you like a bigger or smaller size?', '{name}, como ficou? Você gostaria de um tamanho maior ou menor?'] },
      { en: 'Mention a discount or a different item that goes well with it and ask what they think.', ask: ['{name}, this jacket goes well with it, and it is on sale. What do you think?', '{name}, esta jaqueta combina e está em promoção. O que você acha?'] },
      { en: 'Say the price and ask whether they will take it and how they will pay.', ask: ['{name}, it is thirty dollars. Will you take it?', '{name}, custa trinta dólares. Você vai levar?'] },
      { en: 'Ask if they want a gift bag or a receipt and say goodbye warmly.', ask: ['{name}, do you want a bag or a gift box?', '{name}, você quer uma sacola ou uma caixa de presente?'] },
    ],
  },
  doctor: {
    ai: 'a kind doctor called Dr. Lee at a health clinic',
    setting: 'a friendly health clinic; the learners are patients with small, harmless problems (a cold, a headache, a sore throat)',
    beats: [
      { en: 'Greet the patient and ask what the problem is today.', ask: ['Hello, {name}. What brings you here today?', 'Olá, {name}. O que traz você aqui hoje?'] },
      { en: 'Ask how long they have felt this way.', ask: ['{name}, how long have you felt like this?', '{name}, há quanto tempo você se sente assim?'] },
      { en: 'Ask about other symptoms (fever, cough, tiredness).', ask: ['{name}, do you have a fever, a cough or any other symptom?', '{name}, você tem febre, tosse ou algum outro sintoma?'] },
      { en: 'Ask about their daily habits (sleep, water, food, exercise).', ask: ['{name}, how many hours do you sleep and what do you usually eat?', '{name}, quantas horas você dorme e o que costuma comer?'] },
      { en: 'Give simple advice (rest, drink water, medicine from the pharmacy) and ask if they have any question.', ask: ['{name}, you should rest and drink a lot of water. Do you have any questions?', '{name}, você deve descansar e beber muita água. Tem alguma pergunta?'] },
    ],
  },
  interview: {
    ai: 'a professional but friendly interviewer called Ms. Clark at a company',
    setting: 'a job interview for a part-time job at a company; each learner is a candidate',
    beats: [
      { en: 'Welcome the candidate and ask them to introduce themselves.', ask: ['Welcome, {name}. Please, tell me a little about yourself.', 'Bem-vindo, {name}. Por favor, conte um pouco sobre você.'] },
      { en: 'Ask why they want this job.', ask: ['{name}, why do you want this job?', '{name}, por que você quer esse emprego?'] },
      { en: 'Ask about their experience or something they are proud of.', ask: ['{name}, what is something you are proud of?', '{name}, de que você tem orgulho?'] },
      { en: 'Ask about a strength and a weakness.', ask: ['{name}, what is your best quality? And one thing you want to improve?', '{name}, qual é a sua melhor qualidade? E algo que você quer melhorar?'] },
      { en: 'Ask a short situational question (what would you do if a customer were upset).', ask: ['{name}, what would you do if a customer were upset?', '{name}, o que você faria se um cliente estivesse chateado?'] },
      { en: 'Ask if they have any question for the company and say thank you.', ask: ['{name}, do you have any questions for us?', '{name}, você tem alguma pergunta para nós?'] },
    ],
  },
  school: {
    ai: 'a friendly exchange student called Alex at a new school',
    setting: 'the first day at an international school; Alex is a new classmate who wants to make friends with the learners',
    beats: [
      { en: 'Say hi, introduce yourself and ask the learner their name and where they are from.', ask: ['Hi, {name}! I am new here. Where are you from?', 'Oi, {name}! Sou novo aqui. De onde você é?'] },
      { en: 'Ask about their favourite subject at school and why.', ask: ['{name}, what is your favorite subject, and why?', '{name}, qual é a sua matéria favorita e por quê?'] },
      { en: 'Ask what they like to do after school or on weekends.', ask: ['{name}, what do you like to do after school?', '{name}, o que você gosta de fazer depois da aula?'] },
      { en: 'Ask about their family, pets or best friend.', ask: ['{name}, do you have any brothers, sisters or pets?', '{name}, você tem irmãos ou animais de estimação?'] },
      { en: 'Invite them to do something together (lunch, a game, the school club) and ask what they think.', ask: ['{name}, would you like to have lunch with me? What is good here?', '{name}, quer almoçar comigo? O que tem de bom aqui?'] },
      { en: 'Ask for advice about the school (the best teacher, the best place to sit, a club to join).', ask: ['{name}, which club should I join?', '{name}, em qual clube eu devo entrar?'] },
    ],
  },
  city: {
    ai: 'a friendly local called Kim in a big city',
    setting: 'the street of a big city; the learners are tourists who need help one by one',
    beats: [
      { en: 'Notice that the tourist looks lost and ask where they want to go.', ask: ['Hi, {name}! You look lost. Where do you want to go?', 'Oi, {name}! Você parece perdido. Aonde quer ir?'] },
      { en: 'Give simple directions (turn left, go straight, next to the bank) and ask if they understood.', ask: ['{name}, go straight and turn left at the bank. Can you repeat that?', '{name}, siga em frente e vire à esquerda no banco. Pode repetir?'] },
      { en: 'Ask if they prefer to walk, take the bus, the subway or a taxi.', ask: ['{name}, would you like to walk or take the bus?', '{name}, você prefere ir a pé ou de ônibus?'] },
      { en: 'Ask what they would like to see or eat in the city and recommend one place.', ask: ['{name}, what would you like to see in this city?', '{name}, o que você gostaria de ver nesta cidade?'] },
      { en: 'Ask where the tourist is from and how it compares with this city.', ask: ['{name}, where are you from, and is it different from here?', '{name}, de onde você é, e é diferente daqui?'] },
      { en: 'Offer to take a photo of the tourist and say goodbye with a tip for the day.', ask: ['{name}, would you like me to take a photo of you?', '{name}, quer que eu tire uma foto sua?'] },
    ],
  },
};

export const SCENE_IDS = Object.keys(SCENES);

// Jeitos de perguntar quando NÃO há cenário. A cada vez a IA recebe um diferente, para as perguntas não ficarem iguais.
export const ANGLES = {
  experience: { en: 'ask about a real PAST experience (something that happened to them: "Tell us about a time when...")', ask: ['{name}, tell us about the last time you did something related to {topic}.', '{name}, conte a última vez que você fez algo relacionado a {topic}.'] },
  opinion: { en: 'ask for an OPINION with a reason ("Do you think... Why?")', ask: ['{name}, what do you think about {topic}? Why?', '{name}, o que você acha de {topic}? Por quê?'] },
  hypothetical: { en: 'ask a fun "What would you do if..." HYPOTHETICAL question', ask: ['{name}, what would you do if you won a trip about {topic}?', '{name}, o que você faria se ganhasse uma viagem sobre {topic}?'] },
  choice: { en: 'give two options and ask "Would you rather... or...?"', ask: ['{name}, would you rather learn more about {topic} or just enjoy it? Why?', '{name}, você prefere aprender mais sobre {topic} ou só curtir? Por quê?'] },
  future: { en: 'ask about FUTURE plans or dreams related to the topic', ask: ['{name}, what is one thing you want to do with {topic} in the future?', '{name}, o que você quer fazer com {topic} no futuro?'] },
  describe: { en: 'ask them to DESCRIBE something (a place, a person, an object, a favourite thing) in detail', ask: ['{name}, describe your favorite thing about {topic}.', '{name}, descreva a sua coisa favorita sobre {topic}.'] },
  recommend: { en: 'ask them to RECOMMEND something to the group and say why', ask: ['{name}, what would you recommend to the group about {topic}?', '{name}, o que você recomendaria ao grupo sobre {topic}?'] },
  compare: { en: 'ask them to COMPARE two things, or the past and the present', ask: ['{name}, how is {topic} today different from when you were a child?', '{name}, como {topic} hoje é diferente de quando você era criança?'] },
  story: { en: 'ask them to tell a very short STORY or give an example from their life', ask: ['{name}, tell us a short story about {topic}.', '{name}, conte uma história curta sobre {topic}.'] },
  advice: { en: 'ask what ADVICE they would give a friend about this topic', ask: ['{name}, what advice would you give a friend about {topic}?', '{name}, que conselho você daria a um amigo sobre {topic}?'] },
  favourite: { en: 'ask about a FAVOURITE (the best, the worst, the most surprising) and why', ask: ['{name}, what is the best thing about {topic}?', '{name}, qual é a melhor coisa sobre {topic}?'] },
  challenge: { en: 'give a small speaking CHALLENGE (for example "say three things you like about it" or "use the word ... in a sentence")', ask: ['{name}, quick challenge: say three things about {topic}.', '{name}, desafio rápido: diga três coisas sobre {topic}.'] },
  guess: { en: 'play a tiny GUESSING game ("I am thinking of something... can you guess?") related to the topic and let the learner answer or ask you a question', ask: ['{name}, can you ask me one question about {topic}?', '{name}, você consegue me fazer uma pergunta sobre {topic}?'] },
  group: { en: 'connect the learner with the classmate who just spoke ("<classmate> said ... do you agree?") and ask them to agree, disagree or add something', ask: ['{name}, do you agree with your classmates about {topic}?', '{name}, você concorda com os colegas sobre {topic}?'] },
};
export const ANGLE_IDS = Object.keys(ANGLES);

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_m, key) => values[key] ?? '');

// escolhe um jeito de perguntar que não foi usado nas últimas vezes
export function pickAngle(recent = [], random = Math.random) {
  const fresh = ANGLE_IDS.filter((id) => !recent.includes(id));
  const pool = fresh.length ? fresh : ANGLE_IDS;
  return pool[Math.floor(random() * pool.length)];
}

// a etapa do cenário para esta vez (n = número da vez, a partir de 1); depois da última volta ao começo com uma "rodada nova"
export function beatFor(sceneId, n) {
  const scene = SCENES[sceneId];
  if (!scene) return null;
  const index = Math.max(0, (Number(n) || 1) - 1) % scene.beats.length;
  return { index, beat: scene.beats[index], round: Math.floor(Math.max(0, (Number(n) || 1) - 1) / scene.beats.length) };
}

// pergunta pronta, usada só quando a IA está fora do ar: também varia, e segue o cenário se houver
export function fallbackFor({ scene, topic }, name, n, recent = [], random = Math.random) {
  if (scene && SCENES[scene]) {
    const [en, pt] = beatFor(scene, n).beat.ask;
    return { text: fill(en, { name }), translation: fill(pt, { name }), angle: `scene:${beatFor(scene, n).index}` };
  }
  const id = pickAngle(recent, random);
  const [en, pt] = ANGLES[id].ask;
  return { text: fill(en, { name, topic }), translation: fill(pt, { name, topic }), angle: id };
}
