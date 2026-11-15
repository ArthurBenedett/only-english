// Testes das regras do coach: rode com "npm run test:coach".
// Conferem que a fala do aluno nunca é trocada, que os erros são marcados certo, que são no máximo 2 por resposta
// e que cada nível (pasta coach/) tem o seu jeito.
import { buildCheckPrompt, buildSystemPrompt, parseCheckReply, parseCoachReply } from '../lib/coach.js';
import { MAX_CORRECOES, TIPOS } from '../coach/base.js';
import { PERFIS } from '../coach/index.js';
import { ERROS_BRASILEIROS } from '../coach/erros-brasileiros.js';

let failed = 0;
const t = (name, ok, extra = '') => {
  console.log(`${ok ? '✓' : '✗'} ${name}${ok ? '' : ` ${extra}`}`);
  if (!ok) failed++;
};
const reply = (fields, options) => parseCoachReply(JSON.stringify({ resposta: 'Nice!', traducao: 'Legal!', correcoes: [], ...fields }), options);
const fix = (original, corrigido, extra = {}) => ({ original, corrigido, tipo: 'tempo verbal', explicacao: 'Use o passado.', ...extra });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- texto pontuado ("pontuado"): só maiúscula e pontuação ----------
const spoken = 'Hello my name is arthur i live in brazil and i like pizza do you like pizza too';
t('aceita o texto pontuado quando as palavras são as mesmas',
  reply({ pontuado: 'Hello, my name is Arthur. I live in Brazil, and I like pizza. Do you like pizza too?' }, { original: spoken, voice: true }).heard === 'Hello, my name is Arthur. I live in Brazil, and I like pizza. Do you like pizza too?');
t('RECUSA se a IA trocou uma palavra', reply({ pontuado: 'Hello, my name is Arthur. I live in Brazil.' }, { original: spoken, voice: true }).heard === null);
t('RECUSA se a IA consertou um erro de gramática', reply({ pontuado: 'Yesterday I went to the market.' }, { original: 'Yesterday I go to the market', voice: true }).heard === null);
t('em mensagem digitada, ignora o campo', reply({ pontuado: 'Hello.' }, { original: 'hello', voice: false }).heard === null);
t('conserta "I" e o começo das frases mesmo se a IA errar',
  reply({ pontuado: 'hello, my name is arthur. i live in brazil, and i like pizza. do you like pizza too?' }, { original: spoken, voice: true }).heard === 'Hello, my name is arthur. I live in brazil, and I like pizza. Do you like pizza too?');
t('não mexe em "it", "in" e "is"', reply({ pontuado: 'It is in the kitchen.' }, { original: 'it is in the kitchen', voice: true }).heard === 'It is in the kitchen.');
t("contrações: i'm e i've", reply({ pontuado: "i'm fine. i've got it." }, { original: "i'm fine i've got it", voice: true }).heard === "I'm fine. I've got it.");

// ---------- correções da IA: só valem se baterem com o que o aluno disse ----------
const market = 'Yesterday I go to the market and buy some apple.';
const a = reply({ correcoes: [fix('I go', 'I went'), fix('buy some apple', 'bought some apples', { tipo: 'plural', explicacao: 'Plural.' })] }, { original: market });
t('marca só as palavras erradas dentro do trecho (go, buy, apple)', same(a.wrong, [2, 7, 9]), JSON.stringify(a.wrong));
t('cada correção vem com o que disse, o certo, o tipo e a explicação',
  same(a.changes, [
    { said: 'I go', better: 'I went', type: 'tempo verbal', explanation: 'Use o passado.' },
    { said: 'buy some apple', better: 'bought some apples', type: 'plural', explanation: 'Plural.' },
  ]), JSON.stringify(a.changes));
t('monta a frase certa inteira, mantendo a pontuação', a.fixed === 'Yesterday I went to the market and bought some apples.', a.fixed);
t('a explicação resumida junta as das correções', a.correction === 'Use o passado. Plural.', a.correction);

const lower = reply({ correcoes: [fix('I go', 'I went')] }, { original: 'yesterday i go home' });
t('o "dito" é sempre a fala do aluno (minúscula dele), nunca a cópia da IA', lower.changes[0].said === 'i go', lower.changes[0].said);

t('INVENTADA: citou palavras que o aluno não disse → descartada', reply({ correcoes: [fix('I goes', 'I went')] }, { original: market }).changes.length === 0);
t('PARAFRASEADA: mudou a ordem das palavras → descartada', reply({ correcoes: [fix('market the to go', 'went to the market')] }, { original: market }).changes.length === 0);
t('só maiúscula ou pontuação → não é erro, descartada', reply({ correcoes: [fix('i like brazil', 'I like Brazil.')] }, { original: 'i like brazil' }).changes.length === 0);
t('sem nenhuma correção válida: sem dica, sem marcação, sem frase certa', (() => { const r = reply({ correcoes: [fix('xyz', 'abc')] }, { original: market }); return r.correction === null && r.wrong.length === 0 && r.fixed === null; })());

const three = reply({ correcoes: [fix('I go', 'I went'), fix('buy', 'bought'), fix('apple', 'apples', { tipo: 'plural' })] }, { original: market });
t(`NO MÁXIMO ${MAX_CORRECOES} correções, mesmo que a IA mande 3 (a regra vale também no servidor)`, three.changes.length === MAX_CORRECOES, String(three.changes.length));
t('o corte fica com as primeiras que a IA mandou', three.changes[0].said === 'I go' && three.changes[1].said === 'buy');
t('descartada não ocupa vaga: 1 inventada + 2 boas = 2 boas', reply({ correcoes: [fix('nada disso', 'x'), fix('I go', 'I went'), fix('buy', 'bought')] }, { original: market }).changes.length === 2);

t('a mesma palavra não é corrigida duas vezes', reply({ correcoes: [fix('go', 'went'), fix('go', 'went')] }, { original: 'I go to school' }).changes.length === 1);
t('tipo desconhecido vira "outro"', reply({ correcoes: [fix('I go', 'I went', { tipo: 'gramática inventada' })] }, { original: market }).changes[0].type === 'outro');
t('o tipo aceita maiúsculas e espaços', reply({ correcoes: [fix('I go', 'I went', { tipo: '  Preposição ' })] }, { original: market }).changes[0].type === 'preposição');
t('explicação ausente não derruba a correção', reply({ correcoes: [{ original: 'I go', corrigido: 'I went' }] }, { original: market }).changes[0].explanation === '');
t('lixo no lugar da lista de correções é ignorado', reply({ correcoes: 'oi' }, { original: market }).changes.length === 0 && reply({ correcoes: [null, 3, {}] }, { original: market }).changes.length === 0);
t('sem o texto do aluno (pedido de sistema) nada é corrigido', reply({ correcoes: [fix('I go', 'I went')] }).changes.length === 0);

const missing = reply({ correcoes: [fix('want go', 'want to go', { tipo: 'preposição' })] }, { original: 'I want go to school' });
t('palavra que faltou: a troca aparece, mas nada é sublinhado', missing.changes.length === 1 && missing.wrong.length === 0 && missing.fixed === 'I want to go to school', JSON.stringify([missing.wrong, missing.fixed]));
const extra = reply({ correcoes: [fix('like the pizza', 'like pizza', { tipo: 'artigo' })] }, { original: 'I like the pizza' });
t('palavra a mais: fica sublinhada', same(extra.wrong, [2]) && extra.fixed === 'I like pizza', JSON.stringify([extra.wrong, extra.fixed]));
t('"i have 20 years" → "I am 20 years old" sublinha só o verbo', same(reply({ correcoes: [fix('i have 20 years', 'I am 20 years old', { tipo: 'tradução literal' })] }, { original: 'my name is ana i have 20 years' }).wrong, [5]));

t('o formato antigo (reply/fixed) não vale mais como correção', (() => { const r = parseCoachReply(JSON.stringify({ reply: 'Nice!', fixed: 'x' }), { original: 'x' }); return r.changes.length === 0 && r.fixed === null; })());
t('resposta que não é JSON continua funcionando', (() => { const r = parseCoachReply('só texto'); return r.reply === 'só texto' && r.wrong.length === 0 && r.changes.length === 0; })());
t('traducao ausente vira texto vazio', reply({ traducao: undefined }, { original: 'hi' }).translation === '');

// ---------- conferência ao vivo (a frase pode estar cortada no meio) ----------
const check = (fixed, original) => parseCheckReply(JSON.stringify({ fixed }), original);
const live = check('I went to the market and bought some apples', 'i go to the market and buy some apple');
t('ao vivo: marca as palavras erradas', same(live.wrong, [1, 6, 8]), JSON.stringify(live.wrong));
t('ao vivo: lista o que mudou', same(live.changes.map((c) => `${c.said}>${c.better}`), ['go>went', 'buy>bought', 'apple>apples']));

const cut = check('Yesterday I went to the market', 'yesterday i go to the');
t('ao vivo: ignora palavras que a IA "completou" no fim da frase cortada', same(cut.changes, [{ said: 'go', better: 'went' }]), JSON.stringify(cut.changes));
t('ao vivo: só completou o fim, sem erro nenhum → nada', same(check('yesterday i went to the market', 'yesterday i went to the'), { wrong: [], changes: [] }));
t('ao vivo: frase correta → nada', same(check('I like pizza', 'i like pizza'), { wrong: [], changes: [] }));
t('ao vivo: erro no meio continua valendo mesmo com palavra a mais no fim', check('She likes coffee very much', 'she like coffee').changes.some((c) => c.said === 'like' && c.better === 'likes'));
t('ao vivo: resposta quebrada não derruba nada', same(parseCheckReply('não é json', 'i like pizza'), { wrong: [], changes: [] }) && same(parseCheckReply(JSON.stringify({ fixed: 42 }), 'i like pizza'), { wrong: [], changes: [] }));
const livePrompt = buildCheckPrompt();
t('ao vivo: o pedido proíbe completar a frase e mexer na pontuação', livePrompt.includes('Do NOT complete') && livePrompt.includes('Do NOT add or change punctuation'));

// ---------- regras enviadas à IA (pasta coach/) ----------
const spokenPrompt = buildSystemPrompt('beginner', { voice: true });
const unsurePrompt = buildSystemPrompt('beginner', { voice: true, unsure: true });
const typedPrompt = buildSystemPrompt('beginner');
t('pede o formato novo (resposta, correcoes, traducao)', ['"resposta"', '"correcoes"', '"traducao"', '"original"', '"corrigido"', '"tipo"', '"explicacao"'].every((k) => typedPrompt.includes(k)));
t('não pede mais o formato antigo', !typedPrompt.includes('"fixed"') && !typedPrompt.includes('"reply"') && !typedPrompt.includes('"correction"'));
t('fala: pede "pontuado" e manda não corrigir pontuação', spokenPrompt.includes('"pontuado"') && spokenPrompt.includes('SPOKEN'));
t('digitado: não pede "pontuado"', !typedPrompt.includes('pontuado') && !typedPrompt.includes('SPOKEN'));
t('microfone em dúvida: avisa a IA para não corrigir "mal ouvido"', unsurePrompt.includes('NOT confident') && !spokenPrompt.includes('NOT confident'));
t('o prompt diz o máximo de correções e todos os tipos aceitos', typedPrompt.includes(`AT MOST ${MAX_CORRECOES}`) && TIPOS.every((tipo) => typedPrompt.includes(`"${tipo}"`)));
t('o prompt traz os erros típicos de brasileiros', ['I have 20 years', 'I am agree', 'people is', 'depend of', 'pretend'].every((e) => typedPrompt.includes(e)) && ERROS_BRASILEIROS.length >= 15);
t('o prompt traz os 4 erros do briefing: make a question, went in the party, differents, push', ['make a question', 'went in the party', 'differents', 'push'].every((e) => typedPrompt.includes(e)));
t('e há exemplos completos (few-shot) para eles, nos níveis certos', JSON.stringify(PERFIS.intermediate.exemplos).includes('differents') && JSON.stringify(PERFIS.intermediate.exemplos).includes('make a question') && JSON.stringify(PERFIS.beginner.exemplos).includes('went in the party') && JSON.stringify(PERFIS.advanced.exemplos).includes('push it toward you'));
t('o conteúdo extra (sala) continua entrando no prompt', buildSystemPrompt('beginner', { extra: 'EXTRA-DA-SALA' }).includes('EXTRA-DA-SALA'));

const niveis = ['beginner', 'intermediate', 'advanced'];
t('existe um perfil (arquivo) para cada nível, com exemplos', niveis.every((n) => PERFIS[n]?.exemplos?.length >= 2));
const prompts = Object.fromEntries(niveis.map((n) => [n, buildSystemPrompt(n, { voice: true })]));
t('os três níveis têm prompts diferentes', new Set(Object.values(prompts)).size === 3);
t('iniciante: explicação em português simples e tradução pedida', prompts.beginner.includes('BEGINNER') && prompts.beginner.includes('in Brazilian Portuguese (never in English)') && prompts.beginner.includes('natural Brazilian Portuguese translation'));
t('intermediário: explicação em inglês simples + tradução curta em português entre parênteses ("PT:")', prompts.intermediate.includes('INTERMEDIATE') && prompts.intermediate.includes('in simple English') && prompts.intermediate.includes('"PT:"') && !prompts.intermediate.includes('in Brazilian Portuguese (never in English)'));
t('avançado: tudo em inglês e tradução sempre vazia', prompts.advanced.includes('ADVANCED') && prompts.advanced.includes('in English (never in Portuguese)') && prompts.advanced.includes('always an empty string') && !prompts.advanced.includes('natural Brazilian Portuguese translation'));
t('nível desconhecido usa o intermediário', buildSystemPrompt('qualquer', { voice: true }) === prompts.intermediate);

// Os exemplos do prompt precisam passar pelas MESMAS regras que o servidor aplica às respostas da IA (senão ensinariam errado).
for (const nivel of niveis) {
  for (const [i, ex] of PERFIS[nivel].exemplos.entries()) {
    const r = parseCoachReply(JSON.stringify(ex.saida), { original: ex.aluno, voice: true });
    const quer = ex.saida.correcoes.length;
    t(`${nivel} · exemplo ${i + 1}: as ${quer} correção(ões) citam só o que o aluno disse`, r.changes.length === quer, JSON.stringify(r.changes));
    t(`${nivel} · exemplo ${i + 1}: o texto pontuado mantém as palavras do aluno`, r.heard !== null);
    t(`${nivel} · exemplo ${i + 1}: no máximo ${MAX_CORRECOES} correções e tipos válidos`, quer <= MAX_CORRECOES && ex.saida.correcoes.every((c) => TIPOS.includes(c.tipo)));
  }
}
const accents = /[ãõçáéíóúâêô]/i;
t('avançado: exemplos sem tradução e com explicações em inglês', PERFIS.advanced.exemplos.every((ex) => ex.saida.traducao === '' && ex.saida.correcoes.every((c) => !accents.test(c.explicacao))));
t('iniciante: explicações dos exemplos em português (sem "PT:")', PERFIS.beginner.exemplos.every((ex) => ex.saida.correcoes.every((c) => (accents.test(c.explicacao) || /\b(use|com|para|vem)\b/i.test(c.explicacao)) && !c.explicacao.includes('(PT:'))));
t('intermediário: toda explicação dos exemplos é curta e tem "(PT: ...)" depois do inglês', PERFIS.intermediate.exemplos.every((ex) => ex.saida.correcoes.every((c) => c.explicacao.indexOf('(PT:') > 10 && c.explicacao.endsWith(')') && c.explicacao.length <= 220)));
t('intermediário: a parte em inglês (antes do "PT:") não tem acento', PERFIS.intermediate.exemplos.every((ex) => ex.saida.correcoes.every((c) => !accents.test(c.explicacao.slice(0, c.explicacao.indexOf('(PT:'))))));
t('os erros típicos usam só tipos válidos', ERROS_BRASILEIROS.every((e) => TIPOS.includes(e.tipo)));

console.log(failed ? `\n${failed} teste(s) falharam.` : '\nTodos os testes do coach passaram.');
process.exit(failed ? 1 : 0);
