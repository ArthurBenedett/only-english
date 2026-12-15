// Testes do agente SEM chamar a Groq (não gasta cota): um "modelo de mentira" responde o que o teste mandar.
// Rode com: npm run test:agent
import assert from 'node:assert/strict';
import { historicoFala, rodarAgente, MAX_VOLTAS } from '../lib/agent.js';
import { historico } from './agent-exemplo.js';

let total = 0;
async function teste(nome, fn) {
  await fn();
  total++;
  console.log(`✓ ${nome}`);
}

const pedirTool = (nome = 'resumo_do_aluno') => ({ content: null, tool_calls: [{ id: 'call_1', type: 'function', function: { name: nome, arguments: '{}' } }] });

// modelo de mentira: devolve as respostas na ordem e anota o que recebeu
function modeloFalso(...respostas) {
  const chamadas = [];
  const chamar = async (entrada) => {
    chamadas.push(structuredClone(entrada));
    return respostas[Math.min(chamadas.length, respostas.length) - 1];
  };
  return { chamar, chamadas };
}

await teste('a tool conta frases, frases sem correção e erros por tipo', () => {
  const r = historicoFala(historico);
  assert.equal(r.totalFrases, 4);
  assert.equal(r.semCorrecao, 1);
  assert.deepEqual(r.errosPorTipo, { 'tradução literal': 1, 'concordância': 2 });
  assert.deepEqual(r.tiposMaisComuns, ['concordância']);
  assert.equal(r.vezes, 2);
});

await teste('os exemplos são só do tipo mais comum, do mais recente ao mais antigo', () => {
  const { exemplos } = historicoFala(historico);
  assert.deepEqual(exemplos.map((e) => e.frase), ['people is nice', 'she go to school']);
});

await teste('histórico vazio não quebra: tudo zero', () => {
  const r = historicoFala([]);
  assert.equal(r.totalFrases, 0);
  assert.equal(r.vezes, 0);
  assert.deepEqual(r.tiposMaisComuns, []);
});

await teste('empate: os dois tipos aparecem', () => {
  const r = historicoFala(historico.slice(0, 2));
  assert.deepEqual(r.tiposMaisComuns, ['tradução literal', 'concordância']);
  assert.equal(r.vezes, 1);
});

await teste('o loop roda a tool e devolve o resultado ao modelo', async () => {
  const modelo = modeloFalso(pedirTool(), { content: ' Concordância, 2 vezes. ' });
  const r = await rodarAgente({ pergunta: 'maior dificuldade?', historico, chamarModelo: modelo.chamar });
  assert.equal(r.resposta, 'Concordância, 2 vezes.');
  assert.deepEqual(r.ferramentasUsadas, ['resumo_do_aluno']);
  assert.equal(r.voltas, 2);
  const enviado = modelo.chamadas[1].messages.at(-1);
  assert.equal(enviado.role, 'tool');
  assert.equal(enviado.tool_call_id, 'call_1');
  assert.equal(JSON.parse(enviado.content).totalFrases, 4);
});

await teste('pergunta que não precisa da tool: uma volta só', async () => {
  const modelo = modeloFalso({ content: 'Pergunte ao coach no chat.' });
  const r = await rodarAgente({ pergunta: 'como se diz saudade?', historico, chamarModelo: modelo.chamar });
  assert.deepEqual(r.ferramentasUsadas, []);
  assert.equal(r.voltas, 1);
});

await teste('ferramenta que não existe devolve erro, sem rodar nada', async () => {
  const modelo = modeloFalso(pedirTool('apagar_tudo'), { content: 'ok' });
  await rodarAgente({ pergunta: 'x', historico, chamarModelo: modelo.chamar });
  assert.match(modelo.chamadas[1].messages.at(-1).content, /não existe/);
});

await teste(`o loop para em ${MAX_VOLTAS} voltas mesmo se o modelo insistir`, async () => {
  const modelo = modeloFalso(pedirTool());
  const r = await rodarAgente({ pergunta: 'x', historico, chamarModelo: modelo.chamar });
  assert.equal(modelo.chamadas.length, MAX_VOLTAS);
  assert.match(r.resposta, /Não consegui/);
});

console.log(`\n${total} testes passaram.`);
