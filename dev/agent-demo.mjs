// Conversa com o agente pelo terminal, usando a Groq de verdade e o histórico de exemplo.
// Mostra cada passo do loop. ATENÇÃO: cada pergunta sobre o histórico gasta 2 pedidos da sua cota.
// Uso: node --env-file=.env dev/agent-demo.mjs "Qual é a minha maior dificuldade?"
import { rodarAgente } from '../lib/agent.js';
import { askWithTools, ProviderError } from '../lib/providers.js';
import { historico } from './agent-exemplo.js';

const pergunta = process.argv.slice(2).join(' ').trim() || 'Qual é a minha maior dificuldade?';
let volta = 0;

async function chamarMostrando(entrada) {
  volta++;
  const ultima = entrada.messages.at(-1);
  if (ultima.role === 'tool') console.log(`   o código rodou a tool e devolveu: ${ultima.content.slice(0, 160)}...`);
  console.log(`\nVolta ${volta}: mandando para o modelo...`);
  const resposta = await askWithTools(entrada);
  console.log(resposta.tool_calls?.length
    ? `   o modelo PEDIU a tool: ${resposta.tool_calls.map((t) => t.function.name).join(', ')}`
    : '   o modelo respondeu com texto (fim do loop)');
  return resposta;
}

console.log(`Pergunta: ${pergunta}`);
try {
  const { resposta } = await rodarAgente({ pergunta, historico, chamarModelo: chamarMostrando });
  console.log(`\nResposta do agente: ${resposta}`);
} catch (err) {
  if (!(err instanceof ProviderError)) throw err;
  console.error(`\nA Groq recusou o pedido (${err.kind}): ${err.kind === 'rate_limit' ? 'a cota acabou por agora, espere alguns minutos.' : err.detail}`);
  process.exitCode = 1;
}
