// Transforma os números de cada rodada em eval/resultados.md. Nada é digitado à mão: tudo vem de pontuar.js.
// Uma "rodada" é uma execução completa da avaliação (4 configurações: especializado/genérico × 2 modelos).
// Aqui o relatório mostra várias rodadas lado a lado (Rodadas 1, 2, 3b e 3) para dar para comparar o antes e o depois.
import { wilson } from './pontuar.js';

const virgula = (numero, casas = 1) => numero.toFixed(casas).replace('.', ',');
const pct = (parte) => `${virgula(parte * 100)}%`;

// "52/60 = 86,7% (IC 95%: 75,8–93,1)"
export function proporcao({ ok, n }, { intervalo = true } = {}) {
  if (!n) return '—';
  const base = `${ok}/${n} = ${pct(ok / n)}`;
  if (!intervalo) return base;
  const [baixo, alto] = wilson(ok, n);
  return `${base} (IC 95%: ${virgula(baixo * 100)}–${virgula(alto * 100)})`;
}
const curto = ({ ok, n }) => (n ? `${ok}/${n}` : '—');
const seg = (v) => (v == null ? '—' : `${virgula(v / 1000, 2)} s`);
const tokens = (v) => (v == null ? '—' : String(Math.round(v)));
const linhaTabela = (celulas) => `| ${celulas.join(' | ')} |`;
const tabela = (cabecalho, linhas) => [linhaTabela(cabecalho), linhaTabela(cabecalho.map(() => '---')), ...linhas.map(linhaTabela)].join('\n');

export function nomeDaRodada({ prompt, modelo }) {
  return `${prompt === 'generico' ? 'Genérico' : 'Especializado'} · ${modelo.replace('openai/', '')}`;
}

// A tabela do README.md (mesmos números do public/data/avaliacao.json, que vem do mesmo cálculo do resultados.md)
export function tabelaParaReadme(dados) {
  return tabela(
    ['Configuração', 'Erros detectados', 'Correção certa (dos detectados)', 'Alarmes falsos (frases corretas)', 'Correção inválida descartada pelo servidor', 'Latência mediana'],
    dados.configs.map((c) => [
      `**${c.prompt === 'generico' ? 'Genérico' : 'Especializado'}** · ${c.modelo}${c.producao ? ' (modelo do site)' : ''}`,
      proporcao(c.detectou, { intervalo: false }),
      proporcao(c.correcaoCerta, { intervalo: false }),
      proporcao(c.falsosAlarmes, { intervalo: false }),
      proporcao(c.descartadas, { intervalo: false }),
      seg(c.latenciaMedianaMs),
    ]),
  );
}

const NIVEIS = ['iniciante', 'intermediário', 'avançado'];

// ---------- a tabela principal de um grupo de configurações ----------
function tabelaPrincipal(grupo, total) {
  return tabela(
    ['Configuração', 'Erros detectados', 'Correção certa (dos detectados)', 'Para revisão manual (detectou, mas diferente do esperado)', 'Falsos alarmes (frases corretas)', 'Latência (mediana / p95)', 'JSON válido', 'Tokens por pedido (prompt / resposta)'],
    grupo.rodadas.map((r) => [
      `**${nomeDaRodada(r)}**${r.parcial ? ` _(parcial: ${r.resumo.respondidas}/${total})_` : ''}`,
      proporcao(r.resumo.deteccao),
      proporcao(r.resumo.correcaoCerta),
      String(r.resumo.correcaoCerta.n - r.resumo.correcaoCerta.ok),
      proporcao(r.resumo.falsosAlarmes),
      `${seg(r.resumo.latencia.mediana)} / ${seg(r.resumo.latencia.p95)}`,
      proporcao(r.resumo.jsonValido, { intervalo: false }),
      `${tokens(r.resumo.tokens.prompt)} / ${tokens(r.resumo.tokens.resposta)}`,
    ]),
  );
}

// ---------- o resto: por lista, por tipo, por nível, exemplos, quem errou ----------
function blocoDeDetalhes(grupo) {
  const rodadas = grupo.rodadas;
  const tipos = [...new Set(rodadas.flatMap((r) => Object.keys(r.resumo.porTipo)))];

  const lista = tabela(
    ['Configuração', 'Detectados: erro DA lista do prompt', 'Detectados: erro FORA da lista', 'Falsos alarmes em frase correta que usa padrão da lista', 'Falsos alarmes nas outras frases corretas'],
    rodadas.map((r) => [nomeDaRodada(r), curto(r.resumo.lista.sim), curto(r.resumo.lista.nao), curto(r.resumo.alarmesPorLista.sim), curto(r.resumo.alarmesPorLista.nao)]),
  );
  const porTipo = tabela(['Configuração', ...tipos], rodadas.map((r) => [nomeDaRodada(r), ...tipos.map((t) => curto(r.resumo.porTipo[t] ?? { n: 0 }))]));
  const porNivel = tabela(
    ['Configuração', ...NIVEIS.flatMap((n) => [`${n}: detectados`, `${n}: falsos alarmes`])],
    rodadas.map((r) => [nomeDaRodada(r), ...NIVEIS.flatMap((n) => {
      const x = r.resumo.porNivel[n];
      return x ? [curto(x.erros), x.corretas.n ? `${x.corretas.alarmes}/${x.corretas.n}` : '—'] : ['—', '—'];
    })]),
  );
  const outros = tabela(
    ['Configuração', 'Frases com erro em que a IA também corrigiu OUTRA parte da frase', 'Respostas em que o servidor descartou alguma correção'],
    rodadas.map((r) => [nomeDaRodada(r), proporcao(r.resumo.extras, { intervalo: false }), proporcao(r.resumo.descartadas, { intervalo: false })]),
  );

  // 3 acertos e 3 erros do prompt especializado (os 3 primeiros de cada, na ordem das frases: sem escolher os melhores)
  const principal = rodadas.find((r) => r.prompt === 'especializado' && r.modelo.includes('120b')) ?? rodadas.find((r) => r.prompt === 'especializado') ?? rodadas[0];
  const mostraExemplo = (n, certo) => {
    const dado = n.nota.propostas_detalhe ?? [];
    const proposta = dado.length ? dado.map((p) => `"${p.said}" → "${p.better}" (${p.type}) — ${p.explanation || 'sem explicação'}`).join('; ') : 'nenhuma correção';
    return `- \`${n.linha.id}\` (${n.linha.nivel}) **"${n.linha.frase}"**\n  - a IA: ${proposta}\n  - esperado: "${n.linha.esperado.split('|')[0].trim()}"${certo ? '' : `; resultado da correção aplicada: "${n.nota.aplicada ?? '—'}"`}`;
  };
  const f0 = principal.resumo.falhas;
  const erros3 = [...f0.naoDetectados, ...f0.correcaoErrada, ...f0.alarmes].slice(0, 3);
  const exemplos = [
    `Configuração: **${nomeDaRodada(principal)}**. Escolha sem filtro: os 3 primeiros acertos e os 3 primeiros erros, na ordem das frases (não escolhi os melhores).`,
    '',
    '**Acertos**',
    ...principal.resumo.acertos.slice(0, 3).map((n) => mostraExemplo(n, true)),
    '',
    erros3.length ? '**Erros**' : '**Erros:** nenhum nesta configuração.',
    ...erros3.map((n) => mostraExemplo(n, false)),
  ].join('\n');

  const detalhes = rodadas.map((r) => {
    const f = r.resumo.falhas;
    const mostra = (n) => `\`${n.linha.id}\` "${n.linha.frase}"`;
    const partes = [
      `**Erro não detectado (${f.naoDetectados.length}):**`,
      ...f.naoDetectados.map((n) => `- ${mostra(n)} — certo seria "${n.linha.esperado.split('|')[0].trim()}"; a IA propôs: ${n.nota.propostas_texto.join('; ') || 'nada'}`),
      `**Detectou, mas a correção não bate com a esperada (${f.correcaoErrada.length}):**`,
      ...f.correcaoErrada.map((n) => `- ${mostra(n)} — esperado "${n.linha.esperado}"; a IA deu "${n.nota.aplicada}"`),
      `**Falso alarme em frase correta (${f.alarmes.length}):**`,
      ...f.alarmes.map((n) => `- ${mostra(n)} — a IA propôs: ${n.nota.propostas_texto.join('; ')}`),
    ];
    return `<details><summary>${nomeDaRodada(r)}: o que errou</summary>\n\n${partes.join('\n')}\n\n</details>`;
  });

  return `**Detecção: erros da lista do prompt × erros fora da lista.** O prompt especializado traz uma lista de erros típicos de brasileiros. Para não medir só "decorou a lista", ${rodadas[0]?.resumo.lista.sim.n ?? 0} das frases com erro usam padrões da lista (em frases novas) e ${rodadas[0]?.resumo.lista.nao.n ?? 0} usam padrões que **não** estão na lista.

${lista}

**Detecção por tipo de erro (detectados/total)**

${porTipo}

**Por nível do aluno**

${porNivel}

**Outros números**

${outros}

**Exemplos do prompt especializado (3 acertos e 3 erros)**

${exemplos}

**Quem errou o quê (lista para revisão manual).** Os itens de "detectou, mas a correção não bate" são **casos para você julgar**: o script não decide sozinho se a correção da IA era aceitável. A taxa de "correção certa" é um **piso** (conta como errado tudo que não bate com o CSV).

${detalhes.join('\n\n')}`;
}

// ---------- o documento inteiro ----------
// grupos: do mais antigo para o mais novo. Cada grupo: { id, titulo, descricao, temperatura, rodadas: [{ prompt, modelo, resumo, parcial }] }
export function gerarMarkdown({ grupos, total, data, hashes, sobreposicao }) {
  const maisNovo = grupos.at(-1);
  const completo = grupos.every((g) => g.rodadas.every((r) => !r.parcial));

  // "Antes e depois": uma linha por configuração, uma coluna por rodada
  const configs = [...new Map(grupos.flatMap((g) => g.rodadas).map((r) => [`${r.prompt}|${r.modelo}`, r])).values()];
  const resumoCelula = (r) => (r ? `detectou ${curto(r.resumo.deteccao)} · correção certa ${curto(r.resumo.correcaoCerta)} · alarmes falsos ${curto(r.resumo.falsosAlarmes)} · ${seg(r.resumo.latencia.mediana)}` : '—');
  const antesDepois = grupos.length > 1
    ? tabela(['Configuração', ...grupos.map((g) => g.titulo)], configs.map((c) => [`**${nomeDaRodada(c)}**`, ...grupos.map((g) => resumoCelula(g.rodadas.find((r) => r.prompt === c.prompt && r.modelo === c.modelo)))]))
    : '';

  // do mais novo para o mais antigo: a Rodada 2 em cima, com tudo aberto; as anteriores com a tabela principal e o resto recolhido
  const secoes = [...grupos].reverse().map((g, i) => {
    const principal = `### ${g.titulo}\n\n${g.descricao}\n\n${tabelaPrincipal(g, total)}`;
    const detalhes = blocoDeDetalhes(g);
    return i === 0 ? `${principal}\n\n${detalhes}` : `${principal}\n\n<details><summary>Detalhes da ${g.titulo.split(':')[0]} (por lista, tipo, nível, exemplos e quem errou)</summary>\n\n${detalhes}\n\n</details>`;
  });

  const assinaturas = (g) => (hashes[g.id] ? Object.entries(hashes[g.id]).map(([k, v]) => `${k} \`${v}\``).join(', ') : '—');

  return `# Resultados da avaliação do coach

> Gerado automaticamente por \`eval/avaliar.js\` em ${data}. **Todos os números vêm do script** (nada foi digitado à mão).
> ${completo ? `Todas as rodadas estão completas (${total} frases por configuração).` : '**Atenção: há rodadas parciais (marcadas nas tabelas).**'}

## Resumo: antes e depois das mudanças

${grupos.length > 1 ? `${antesDepois}\n\nTodas as rodadas usam as mesmas 80 frases. **Duas coisas diferem entre elas**: (1) o nível do prompt: nas Rodadas 1 e 2 cada frase recebe o prompt do **seu próprio nível** (como o app faz); nas Rodadas 3 e 3b **todas as 80 frases usam o prompt do nível intermediário**, como o briefing pede. (2) A temperatura: a Rodada 1 usou 0,7 (a do site); as demais usam 0. **A comparação limpa do efeito das mudanças no prompt é a Rodada 3b (antes) contra a Rodada 3 (depois)**: mesmo nível, mesma temperatura. O prompt genérico não depende de nível, então as respostas dele nas Rodadas 3 e 3b são as mesmas da Rodada 2 (mesmo pedido).` : '(só há uma rodada)'}

\`IC 95%\` (nas tabelas abaixo) é o intervalo de confiança (método de Wilson): com poucas frases, uma diferença de poucos pontos entre duas linhas pode ser só sorte. Se os intervalos de duas linhas se cruzam bastante, **não dá para dizer que uma é melhor que a outra**.

## Tabelas por rodada

${secoes.join('\n\n')}

## Como ler cada número

- **Erros detectados:** nas frases com erro, a IA propôs alguma correção que **cai em cima** do trecho errado anotado. Correção no lugar errado não conta.
- **Correção certa:** entre os detectados, aplicar as correções da IA que caem no trecho errado dá a frase esperada (ou uma das alternativas anotadas). Maiúscula e pontuação são ignoradas.
- **Falsos alarmes:** nas frases já corretas, a IA corrigiu algo mesmo assim (o que o aluno veria como "dica").
- **Latência:** tempo da chamada à Groq, medido do meu computador (não inclui a Vercel). Esperas por limite de uso não entram.
- **Tokens por pedido:** informados pela própria Groq (quanto o prompt e a resposta custam do limite de 8.000 tokens por minuto).
- Antes de contar, **as respostas passam pelo mesmo filtro do servidor** (\`lib/coach.js\`): correção que cita palavras que o aluno não disse, que só muda maiúscula/pontuação, ou que passa de 2 por resposta, é descartada.

## Verificação automática: exemplos do prompt × frases de teste

Antes de cada execução, \`eval/avaliar.js\` compara tudo que o prompt mostra como exemplo com as frases de teste e **para com erro** se encontrar sobreposição (\`eval/sobreposicao.js\`). Resultado desta geração: **${sobreposicao.texto}**.

- Frase de teste barrada se tiver 5 palavras seguidas iguais, ou 60% das palavras em comum, com uma **frase de exemplo** (a fala de um aluno nos exemplos); ou se contiver **inteiro** um trecho de exemplo de 4 palavras ou mais (como "I have a doubt").
- **Pode coincidir** o tipo do erro: padrões curtos (1 a 3 palavras, como "depend of" ou "people is") aparecem nos exemplos e nas frases de teste, porque o que se mede é se a IA reconhece o tipo de erro em frases **novas**.

## Como foi medido (e limites)

- **As rodadas:**
${grupos.map((g) => `  - **${g.titulo}**: ${g.descricao} Assinaturas dos prompts (SHA-256, 8 primeiros caracteres): ${assinaturas(g)}.`).join('\n')}
- **Dados:** \`eval/frases.csv\`, ${total} frases (60 com um erro anotado e 20 corretas), escritas em estilo de fala (minúsculas, sem pontuação). **As frases e as correções esperadas foram escritas por uma IA (Claude); o Arthur revisou a lista (\`eval/revisao-frases.md\`).**
- **Prompts:** *especializado* = o de \`coach/\`, por nível, no modo fala (Rodadas 1 e 2: cada frase recebe o prompt do **seu próprio nível**; Rodadas 3 e 3b: **todas** recebem o do nível intermediário); *genérico* = "você é um professor de inglês, corrija o aluno" + só o formato do JSON (\`eval/prompt-generico.js\`). O texto completo de cada prompt fica em \`eval/prompts/\`.
- **Modelos:** gpt-oss-120b (o de produção) e gpt-oss-20b, na Groq, com as configurações da produção (esforço de raciocínio baixo, no máximo 500 tokens de resposta). Temperatura: ${grupos.map((g) => `${g.id} = ${String(g.temperatura).replace('.', ',')}`).join('; ')} (a conversa do site usa 0,7).
- **Temperatura 0** faz a IA tender a dar a mesma resposta para a mesma frase, mas a Groq não garante isso 100%. **Uma execução por configuração**: não repeti rodadas além das descritas, então pode haver margem de erro além do intervalo mostrado.
- **Correção válida que eu não anotei conta como errada.** O script só aceita as alternativas escritas no CSV; se a IA propõe outra correção boa, ela entra em "detectou, mas a correção não bate". Por isso "Correção certa" tende a estar um pouco **subestimada** (confira a lista "Quem errou o quê").
- **Só texto:** as frases entram como texto, não como áudio. O reconhecimento de voz do Chrome não faz parte desta medição.
- **Cada frase é um pedido isolado** (sem histórico de conversa).
- **Frases de um erro só:** frases com dois erros ao mesmo tempo (e a regra de no máximo 2 correções) não foram o foco desta medição.
- **Os erros do briefing nos exemplos novos** (make a question, went in the party, differents, push) entraram no prompt novo (Rodadas 2 e 3), mas **o CSV não tem frases testando esses padrões**, então esta avaliação não mede se a IA os acerta.
- **Fine-tuning:** esta tabela ainda não tem a linha do modelo treinado (Fase 2).
- Última geração: ${maisNovo.titulo}.
`;
}
