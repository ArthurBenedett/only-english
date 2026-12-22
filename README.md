# Only English!

Um coach de conversação em inglês **por voz**, feito para brasileiros: você fala, a IA responde, corrige os seus erros e traduz.

- **Site no ar:** https://only-english-mu.vercel.app (qualquer pessoa pode testar, com limites de uso)
- **Como o coach funciona (com a tabela de avaliação):** https://only-english-mu.vercel.app/como-funciona.html
- **Feito por:** Arthur Benedetti · [GitHub](https://github.com/ArthurBenedett) · [LinkedIn](https://linkedin.com/in/arthurbenedetti)

> **O que este projeto mostra:** consumir um LLM por API (Groq) com a chave protegida no servidor; **especializá-lo com prompts** (por nível, com regras pedagógicas, exemplos e saída em JSON); **desconfiar da resposta** e validá-la no servidor; e **medir** se a especialização funciona, com números gerados por script. Não é um modelo treinado: é um modelo configurado.

## O problema

Quem aprende inglês no Brasil quase nunca tem com quem conversar em voz alta e receber correção na hora. E os erros de brasileiros são muito previsíveis, quase sempre uma tradução literal do português: *"I have 20 years"*, *"people is"*, *"I'm agree"*, *"make a question"*, *"I went in the party"*, falsos cognatos como *"pretend"*, *"actually"* e *"push"*.

Um chatbot genérico corrige "qualquer coisa" e explica de qualquer jeito. O Only English! foca nesses erros, ajusta a explicação ao nível de quem fala e nunca corrige o que já está certo.

## Como funciona

1. Você fala em inglês (ou digita).
2. O **Chrome transcreve** a sua voz (Web Speech API).
3. O texto vai para uma **função serverless da Vercel** (`/api/chat`), onde fica a chave da Groq.
4. O servidor monta o **prompt especializado do seu nível** (`coach/`) e chama o modelo **gpt-oss-120b** pela Groq, em modo JSON.
5. A IA devolve a próxima pergunta, **até 2 correções** e a tradução.
6. O servidor **confere cada correção** (`lib/coach.js`) e só então a tela mostra: palavras erradas sublinhadas, a frase certa, o porquê, a tradução, e o coach fala a resposta em voz alta.

Além do chat, existem as **salas de aula**: o professor cria uma sala, os alunos entram pelo celular e a IA conduz a roda de conversa, corrigindo cada aluno em particular.

### Arquitetura

```mermaid
flowchart LR
  A["Você fala em inglês"] --> B["Chrome transcreve<br/>(Web Speech API)"]
  B -- "texto" --> C["/api/chat<br/>função da Vercel"]
  C --> D["coach/ monta o prompt<br/>do seu nível"]
  D --> E["Groq<br/>gpt-oss-120b<br/>(modo JSON)"]
  E -- "JSON" --> F["lib/coach.js confere<br/>cada correção"]
  F -- "resposta + correções" --> G["Tela: sublinha, explica,<br/>traduz e fala"]
  C -. "limites e salas" .-> R[("Redis (Upstash)")]
```

Resumo das peças:

| Peça | Onde | Para quê |
| --- | --- | --- |
| Interface | `public/` | HTML, CSS e JavaScript puros (sem framework e sem build). Nada secreto aqui. |
| Rotas | `api/` | Quatro funções da Vercel: `chat`, `check` (correção ao vivo), `agent` (Meu desempenho) e `party` (salas). |
| Prompt especializado | `coach/` | Regras comuns, erros típicos de brasileiros e um arquivo por nível. |
| Servidor | `lib/` | Chamada à Groq, validação da resposta, limites de uso, salas. |
| Avaliação | `eval/` | 80 frases de teste, o script que mede e o `resultados.md`. |
| Testes | `dev/` | Servidor local e os testes automáticos. |

## O agente "Meu desempenho"

Quando o aluno pergunta sobre o próprio treino ("qual é a minha maior dificuldade?", "quantas eu acertei?"), um agente consulta o histórico de frases e erros e responde com os números reais.

```mermaid
flowchart LR
  P["Pergunta do aluno"] --> M["Modelo"]
  M -- "pede a tool" --> T["resumo_do_aluno<br/>(o código conta)"]
  T -- "números prontos" --> M
  M --> R["Resposta em português"]
```

São três peças, em [`lib/agent.js`](lib/agent.js): a **tool** (uma função que faz as contas), a **descrição** dela (para o modelo saber quando pedir) e o **loop** (no máximo 3 voltas). A ideia é simples: **quem conta é o código, não a IA**. A rota é `/api/agent`, com as mesmas proteções do chat. O histórico (até 50 frases) fica só no navegador, e no modo demonstração cada pergunta vale 2 mensagens. A Groq não aceita o modo JSON junto com tools, por isso o agente usa uma chamada separada do coach.

### Medi o agente

30 perguntas com gabarito contado à mão, sobre dois históricos inventados: 22 sobre o histórico e 8 fora do assunto. Comparei **sem agente** (o histórico inteiro vai no prompt e o modelo conta) com **com agente**. Mesmo modelo (`gpt-oss-120b`), temperatura 0.

| Perguntas sobre o histórico | Respostas certas |
| --- | --- |
| Sem agente | 17/22 |
| Com agente, primeira rodada | 20/22 |
| Com agente, depois de consertar a tool | 22/22 |

- O agente chamou a tool nas 22 perguntas sobre o histórico e não chamou nas 8 fora do assunto, nas duas rodadas.
- Os 2 erros da primeira rodada vieram de dados que a tool não devolvia (o total de erros e os tipos com zero).
- **Os 22/22 não são um teste limpo:** o conserto foi feito olhando essas mesmas perguntas.
- Depois de conferir as respostas à mão, apertei o gabarito de uma pergunta que aceitava uma resposta errada da versão sem agente.
- É pouca pergunta, uma rodada só. O agente também é um pouco mais lento (0,81 s contra 0,56 s de mediana), porque faz duas chamadas. Os tokens ficaram parecidos.
- A qualidade das respostas fora do assunto não foi avaliada.

Relatórios gerados por script: [primeira rodada](eval/agente-resultados-antes.md) e [depois do conserto](eval/agente-resultados.md).

## Decisões técnicas

**Por que a Groq.** O plano grátis dá respostas em menos de 1 segundo (mediana de 0,84 s no meu teste), o que importa numa conversa por voz, e o `gpt-oss-120b` aceita o modo JSON. O servidor também está preparado para falar com o Claude (`PROVIDER=anthropic`, que eu não usei nos testes), então a escolha do modelo é uma configuração, não uma dependência.

**Por que a resposta é em JSON.** A tela precisa de pedaços separados: a resposta, cada correção (o trecho errado, o certo, o tipo, o porquê) e a tradução. Em texto livre eu teria que "adivinhar" o que é cada parte. Com JSON, a interface sublinha exatamente as palavras erradas. Se a IA devolver algo inválido, a tela não quebra: o usuário recebe só a resposta.

**Por que essas regras pedagógicas.**
- *No máximo 2 correções por resposta*: corrigir tudo de uma vez desanima e a pessoa para de falar.
- *Iniciante: explicação curta em português. Intermediário: inglês simples com tradução curta em português. Avançado: tudo em inglês.* A explicação acompanha o nível.
- *Sempre termina com uma pergunta*: para a pessoa seguir falando.
- *Não corrige o que está certo*: alarme falso ensina errado e tira a confiança.
- *Foco nos erros de brasileiros*: uma lista de erros típicos no prompt, para a IA procurar primeiro por eles.

**Por que o servidor não confia na IA.** Um LLM às vezes inventa, parafraseia ou corrige o que não precisava. Por isso uma correção só vale se o trecho "errado" realmente aparece na fala do aluno, se muda mais do que maiúscula ou pontuação, e se não passa de 2 por resposta (o limite vale no prompt e também no código). A fala do aluno nunca é trocada. No teste, isso descartou correções inválidas em 1 de 80 respostas do coach especializado, contra 26 de 80 do prompt genérico.

**Por que a chave fica só no servidor.** O navegador nunca vê a chave da Groq: ele chama `/api/chat`, e é a função da Vercel que chama a Groq. A chave vive em variável de ambiente da Vercel (e no `.env` local, que o git ignora). Há cabeçalhos de segurança rígidos (CSP sem script inline), limite de pedidos e código de acesso opcional.

**Por que sem dependências externas.** O projeto roda só com o Node 24: nenhum pacote de terceiros que possa ser contaminado, e nada para instalar.

**Por que Web Speech API no navegador.** É de graça, não precisa de servidor de voz e o áudio não passa pelo meu servidor. O custo é depender do Chrome (veja "Limites").

## Como medi se funciona

Testei com **80 frases** em estilo de fala: 60 com um erro típico de brasileiro (de 9 tipos) e 20 já corretas (para medir alarme falso). Comparei o **prompt especializado** com um **prompt genérico** ("você é professor de inglês, corrija o aluno") em **dois modelos** da Groq (`gpt-oss-120b`, o do site, e `gpt-oss-20b`). Todas no nível intermediário, com temperatura 0.

Resultado (gerado por `eval/avaliar.js`; esta tabela é reescrita pelo script, nunca digitada à mão):

<!-- AVALIACAO:INICIO -->
| Configuração | Erros detectados | Correção certa (dos detectados) | Alarmes falsos (frases corretas) | Correção inválida descartada pelo servidor | Latência mediana |
| --- | --- | --- | --- | --- | --- |
| **Especializado** · gpt-oss-120b (modelo do site) | 56/60 = 93,3% | 52/56 = 92,9% | 0/20 = 0,0% | 1/80 = 1,3% | 0,84 s |
| **Genérico** · gpt-oss-120b (modelo do site) | 57/60 = 95,0% | 51/57 = 89,5% | 1/20 = 5,0% | 26/80 = 32,5% | 0,66 s |
| **Especializado** · gpt-oss-20b | 45/60 = 75,0% | 41/45 = 91,1% | 0/20 = 0,0% | 2/80 = 2,5% | 0,53 s |
| **Genérico** · gpt-oss-20b | 58/60 = 96,7% | 53/58 = 91,4% | 0/20 = 0,0% | 29/80 = 36,3% | 0,45 s |
<!-- AVALIACAO:FIM -->

**Como ler:**
- **No modelo do site, o especializado e o genérico detectam quase o mesmo número de erros.** Com 60 frases, a diferença de uma frase é pequena demais para dizer que um é melhor.
- **Onde o especializado ajuda:** respostas mais confiáveis (o servidor descarta bem menos correções inválidas), nenhum alarme falso nas 20 frases corretas, e explicações no estilo de cada nível.
- **No modelo menor (`gpt-oss-20b`), o prompt especializado detecta menos erros que o genérico.** O prompt longo atrapalha o modelo pequeno.
- **Mudar o prompt (explicação do intermediário e exemplos novos) não alterou a detecção.** Comparei o prompt antigo com o novo nas mesmas condições (Rodadas 3b e 3 do `eval/resultados.md`).

**Cuidados na medição:**
- Antes de cada execução, o script **verifica que nenhuma frase de exemplo do prompt aparece nas frases de teste** (se aparecer, ele para com erro). Senão a nota do prompt especializado seria inflada por "ensinar a prova".
- As frases foram **escritas com ajuda de uma IA e revisadas por mim**.
- Foi **uma execução por configuração**; com 60 frases, diferenças de poucos pontos podem ser sorte. O `resultados.md` mostra os intervalos de confiança.
- "Correção certa" é um **mínimo**: só conta as alternativas que eu anotei; os casos em que a IA acertou de outro jeito aparecem numa lista para revisão manual.
- O teste usa **texto**, então não mede o reconhecimento de voz do Chrome.
- As frases **não testam** os quatro padrões que entraram depois nos exemplos do prompt (*make a question*, *went in the party*, *differents*, *push*): não dá para dizer se a IA os acerta.

O relatório completo (3 acertos e 3 erros, lista de revisão manual, detecção por tipo e por nível, rodadas anteriores) está em [`eval/resultados.md`](eval/resultados.md). As respostas cruas de cada chamada estão em `eval/saidas/`, e dá para recalcular tudo sem chamar a Groq: `node eval/avaliar.js --so-pontuar`.

## Como rodar no seu computador

Precisa do **Node 24** e de uma chave grátis da Groq. Não há `npm install`.

```bash
cp .env.example .env     # no Windows: copy .env.example .env
# abra o .env e cole a sua chave em GROQ_API_KEY (crie em https://console.groq.com/keys)
npm run dev              # abre em http://localhost:3000, no Chrome ou no Edge
```

O `.env.example` não tem chave nenhuma, e o `.env` fica fora do git. Para a avaliação: `npm run eval -- --rodada 3` (leva cerca de uma hora e meia e gasta bastante da cota diária da Groq).

**Testes (não precisam de internet nem de chave):**

```bash
npm run check          # nenhuma chave solta, .env protegido, cabeçalhos de segurança
npm run test:security  # ataques simulados
npm run test:coach     # a fala do aluno nunca é trocada, erros marcados certo
npm run test:agent     # a tool, o loop e a rota do agente, com um modelo de mentira
npm run test:eval      # frases da avaliação, conta de pontos, verificação de sobreposição
npm run test:site      # rodapé, aviso de navegador sem voz, página "Como o coach funciona"
npm run test:party     # uma aula inteira nas salas
npm run test:demo      # limites do modo demonstração
npm run test:store     # banco das salas
npm run test:ui        # lógica das páginas
npm run test:qr        # QR code
```

## Limites

- **A voz só funciona no Chrome** (o Edge usa o mesmo motor, mas não testei). Em navegadores sem a Web Speech API o site mostra um aviso recomendando o Chrome, e dá para digitar. Não testei em iPhone nem em Firefox.
- **Limite de uso da Groq (plano grátis).** O plano tem teto por minuto e por dia. Medi os 8.000 tokens por minuto, e o `gpt-oss-120b` recusou pedidos ao passar de 200 mil tokens em um dia. Cada mensagem do coach custa cerca de 2.200 tokens por causa do prompt especializado. Por isso o **modo demonstração** (quem abre o site sem código) tem teto de 8 mensagens por hora e 15 por dia por visitante, e 80 por dia no site todo. Se o teto acabar, o site avisa.
- **O coach pode errar.** Detectou 56 dos 60 erros no meu teste, e uma explicação pode estar incompleta. Ele não substitui um professor.
- **O limite de pedidos por minuto é contado em memória**, por instância da função: uma proteção básica, não uma trava absoluta.
- **Ainda não existe a linha do modelo treinado** na tabela: ajustar (fazer fine-tuning de) um modelo pequeno e comparar na mesma avaliação é um próximo passo, ainda não feito.

## Privacidade

- **O servidor não guarda o que você fala nem escreve no chat individual.** O texto passa pela função, vai para a Groq para gerar a resposta e a resposta volta. Não há banco de conversas nem contas.
- **O "Meu desempenho" guarda as últimas 50 frases e correções só no seu navegador** (dá para apagar). Quando você faz uma pergunta lá, elas vão para o servidor, que manda à Groq um resumo com os números e até 3 exemplos.
- **O áudio é transcrito pelo Chrome**, que o envia ao Google. O áudio não passa pelo meu servidor. O texto transcrito vai para a Groq. **Não diga dados pessoais.**
- **Nas salas de aula** ficam guardados só apelidos e o texto das falas, por no máximo 6 horas (1 hora depois de a aula acabar), com um botão "Apagar tudo agora". A correção de um aluno aparece só para ele e para o professor.
- **No modo demonstração** o endereço (IP) do visitante nunca é guardado, só uma impressão dele (HMAC), e os contadores somem em até 26 horas.

## Mais detalhes

[`docs/DETALHES.md`](docs/DETALHES.md) tem o resto: como funcionam as salas, o modo demonstração camada por camada, as regras de segurança, a publicação na Vercel e a marca.
