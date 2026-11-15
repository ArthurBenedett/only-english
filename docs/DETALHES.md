# Only English!: detalhes técnicos

> Este arquivo guarda os detalhes (salas de aula, modo demonstração, marca, segurança, publicação). O resumo do projeto, a arquitetura, as decisões e a avaliação estão no [README](../README.md).

## Como usar no seu computador

1. Copie `.env.example` para `.env` e cole a sua chave do Groq em `GROQ_API_KEY` (crie em https://console.groq.com/keys).
2. Dê dois cliques em `iniciar.bat` (ou rode `npm run dev`).
3. Abra `http://localhost:3000` no **Chrome ou Edge** (eles têm reconhecimento de voz embutido).

## Como a pasta está organizada

```
public/      tudo que o navegador baixa (página, estilo, scripts, logo). Nada secreto aqui.
  index.html · css/styles.css · js/app.js · js/hints.js (cartões do mouse) · js/theme-init.js · img/
  sala.html (aluno) · professor.html · css/party.css · js/sala.js · js/professor.js · js/common.js · js/qr.js (gerador de QR code próprio)
api/         as portas públicas (funções da Vercel): chat.js, check.js e party.js
coach/       o prompt especializado: um arquivo por nível, as regras comuns e os erros típicos de brasileiros
lib/         código que só roda no servidor
  coach.js          confere a resposta da IA (correções só valem se baterem com a fala do aluno, no máximo 2)
  providers.js      conversa com o Groq ou o Claude (a chave só existe aqui)
  security.js       limites, validação e código de acesso
  errors.js         transforma qualquer erro numa resposta segura
  chat-handler.js   a rota /api/chat (a conversa)
  check-handler.js  a rota /api/check (a correção ao vivo, enquanto você fala)
  party-handler.js  a rota /api/party (todas as ações das salas)
  party.js          regras da sala: entrar, vez de cada aluno, correção privada, apagar
  party-ai.js       a IA que conduz a roda (com pergunta simples se a IA cair)
  store.js          onde as salas ficam: Redis da Upstash na internet, memória no seu computador
dev/         ferramentas do seu computador (não vão para a internet)
  server.js          servidor local
  check.js           verificador de segurança
  security-test.mjs  ataques simulados
  party-test.mjs     teste completo de uma aula (IA simulada)
  store-test.mjs     a mesma aula passando por um Upstash de mentira (testa o banco da internet)
  qr-test.mjs        confere o gerador de QR code (números da especificação + leitura de volta)
_arquivo/    backups antigos
.env         a sua chave (só no seu computador)
vercel.json  cabeçalhos de segurança e configuração da Vercel
```

## Segurança: as regras de ouro

- **A chave fica só no `.env`** (no seu computador) e, na internet, nas variáveis da Vercel como **Secret**. Nunca no código, nunca no chat, nunca em print.
- **Na internet, defina sempre `ACCESS_CODE`.** Sem ele, qualquer pessoa que descubra o endereço pode gastar a sua cota da IA.
- **Antes de publicar, rode:**
  - `npm run check`: confere se não há chave solta, se o `.env` está protegido e se os cabeçalhos de segurança estão ligados.
  - `npm run test:security`: simula ataques e confere se o servidor barra todos.
  - `npm run test:party`: simula uma aula inteira (professor, alunos, vez, pausa, remoção, IA fora do ar, 24 entrando juntos).
  - `npm run test:store`: roda a aula pelo caminho do banco da internet (com um Upstash simulado), inclusive banco com defeito ou fora do ar.
  - `npm run test:qr`: confere o QR code.
  - `npm run test:ui`: confere a lógica das páginas (sublinhar só as palavras erradas, cores, relógio, um único ciclo de consultas).
  - `npm run test:demo`: simula visitantes sem código (limites por hora, por dia e do site inteiro, mensagens curtas, banco fora do ar).
  - `npm run test:eval`: confere as frases da avaliação e a conta de pontos (sem internet).
  - `npm run test:site`: confere o rodapé, o aviso de navegador sem voz e a página "Como o coach funciona" (inclusive que os números da tabela batem com as respostas guardadas).
  - `npm run test:coach`: confere que a fala do aluno nunca é trocada (só pontuação) e que os erros são marcados certo.
- **Sem dependências externas:** não existe pacote de terceiros que possa ser contaminado.
- **Nenhum dado de aluno é guardado.** O texto vai ao Groq para gerar a resposta, e o áudio é transcrito pelo Chrome (que o envia ao Google). Avise a escola e os responsáveis.
- **Se a chave vazar:** apague-a no site do Groq e crie outra. Pronto.

## Publicar na Vercel (checklist)

1. Conta no plano **Hobby** (uso pessoal e não comercial).
2. Publicar a pasta (comando `npx vercel`). O `.vercelignore` impede o envio do `.env`.
3. Em *Settings → Environment Variables*, criar como **Secret**: `GROQ_API_KEY` e `ACCESS_CODE`. Criar também `PROVIDER=groq`.
4. Abrir o endereço no celular e testar o microfone.

## Salas (parties) para a aula

- **Professor:** abre `/professor.html`, escolhe assunto e nível, cria a sala e mostra o código na tela. Só quem tem o `ACCESS_CODE` cria salas.
- **Alunos:** abrem `/sala.html` no celular (ou o link com o código), escolhem um apelido e esperam. Não precisam do código de acesso.
- **A IA conduz a roda:** pergunta a um aluno de cada vez, ouve, corrige só aquele aluno (em particular) e passa a vez. O professor pausa, pula, remove alunos, encerra e apaga tudo. Se o celular de um aluno fica sem sinal por mais de 1 minuto, a roda pula esse aluno sozinha.
- **Conversa da roda (histórico):** cada aluno lê, como num chat, o que os colegas falaram e as respostas da IA, e guarda o histórico das próprias correções, dentro das próprias falas. As correções NUNCA vão para os colegas. O professor pode desligar "Mostrar a conversa para a turma" ao criar a sala.
- **Para projetar:** o painel do professor tem um palco grande (aluno da vez, pergunta em letra grande, relógio) e o botão "Tela cheia".
- **Tela do celular:** enquanto o aluno está na sala, o app pede ao navegador para não apagar a tela (celular apagado some da roda).
- **Quando o tempo do aluno acaba** (o professor escolhe ao criar a sala e pode mudar com a aula andando): *Enviar o que falou e passar* (padrão: manda o texto já falado ou escrito para a IA corrigir e passa a vez), *Só passar* ou *Esperar o professor*. Quem passa a vez é o celular do aluno; se ele sumiu, a tela do professor passa 12 s depois. O servidor sempre confere que o tempo acabou de verdade.
- **Configurações (botão de engrenagem):** o professor ajusta, com a aula andando, o tempo de cada vez, o que acontece quando o tempo acaba, mostrar a conversa, celulares lerem as perguntas e pular quem ficou sem sinal; e, só no computador dele, a voz, a velocidade e o som. Cada aluno ajusta no próprio celular a leitura das perguntas (todas, só as minhas ou desligado), a voz, os efeitos sonoros, a vibração, "conferir antes de enviar" e a tela ligada.
- **Voz no celular:** cada pergunta nova é lida no celular do aluno. O celular só libera a fala depois de um toque; se bloquear, aparece o aviso "Ativar som". Em "Testar o som" o aluno confere.
- **Perguntas variadas:** a cada vez a IA recebe um *jeito de perguntar* diferente do das últimas vezes (opinião, experiência passada, "e se...", "prefere... ou...", recomendar, comparar, descrever, desafio rápido, ligar com o que um colega falou...) e a lista do que já foi perguntado, para não repetir. A temperatura da IA da roda é um pouco mais alta. Se a IA cair, as perguntas prontas também variam.
- **Cenários (ambientação):** ao criar a sala o professor pode escolher um lugar: restaurante, cafeteria, aeroporto, hotel, loja de roupas, consulta médica, entrevista de emprego, primeiro dia de aula ou perdido na cidade. A IA vira um personagem (o garçom Marco, a barista Mia...) e conduz uma *história em etapas* (bebida → entrada → prato → um probleminha → sobremesa → conta); quando acaba, começa uma rodada nova. Cada aluno é um cliente/viajante/candidato. As correções continuam sendo de professor de inglês, fora do personagem. O professor pode trocar ou tirar o cenário com a aula andando (engrenagem → "Cenário"). O professor só escolhe da lista: nenhum texto livre vai para a IA. Os textos de cada cenário ficam em `lib/party-scenes.js` (servidor) e o nome/emoji em `public/js/scenes.js` (o teste de interface confere que os ids batem).
- **Mesa visual (a cena na tela):** com um cenário escolhido, a tela mostra o lugar de verdade: uma mesa (no restaurante, com toalha xadrez) vista de cima, cada aluno sentado ao redor num círculo colorido com a inicial, o personagem da IA (garçom, atendente...) ao lado com a pergunta num balão, e um balão de fala em cima de quem acabou de falar ("…" em cima de quem está na vez). Aparece no palco do professor (e em tela cheia) e, no celular do aluno, na aba "Mesa" (a aba "Conversa" mostra o histórico e as correções). O professor liga ou desliga ao criar a sala ou na engrenagem ("Mostrar a cena na tela"). Código: `public/js/table.js` + estilos "mesa visual" em `party.css`.
- **Tudo cabe na janela:** no computador (professor) a criação da sala, a espera e a aula ao vivo cabem numa tela só, de 1280x640 até 1920x1080; a mesa visual ocupa o espaço que sobra e os círculos se ajustam à largura e à altura. Com a mesa ligada, o palco vira "mesa em cima e uma linha de controles embaixo" (a pergunta já está no balão do garçom). No celular do aluno a aba Mesa também cabe sem rolar (testado de 360x640 a 375x812, com a barra do microfone aberta). Só as listas por dentro (falas, histórico) rolam quando precisam. Teste de medida: comparar `scrollHeight` e `clientHeight` de `.tcol`, `.tstage` e `#main`.
- **Marca nova (Only English! 2.0):** logo "adesivo" com "English!" colado como letra, "!" amarelo com ponto-balão e etiqueta vermelha "Conversa de verdade, em inglês" (`public/img/logo-full.png`; no cabeçalho vai a versão sem etiqueta, `logo.png`). Ícone do app: o "!" num quadrado azul-marinho (`favicon.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`). Para refazer os arquivos: `node dev/brand/gerar.mjs` (precisa do Chrome). O desenho do logo está em `dev/brand/` (final.js + logos4.js).
- **Mascote Bubi:** balão de fala com rostinho e 6 expressões, desenhado em `public/js/bubi.js` (cores no `brand.css`). Aparece na tela inicial, ao lado das respostas da IA, nas salas (espera, lista vazia, fim da aula).
- **brand.css:** o acabamento da marca fica num arquivo só, carregado por último: logo, Bubi, chips coloridos de assunto, cartão "Aula com a turma", código da sala em fichas, relógio/QR/nome maiores no projetor, texto mínimo de 14px, foco de teclado, alvos de toque de 44px no celular, sublinhado de erro legível sobre o balão azul e respeito a "reduzir movimento".
- **Sem rolar a página:** nas salas a tela cabe na janela; só a conversa (aluno) e o histórico e a turma (professor, no computador) rolam por dentro, sempre coladas no fim. A barra de escrever é um campo arredondado com o botão de enviar dentro (só liga quando há texto).
- **Pop-ups:** confirmações (sair, encerrar, apagar, remover aluno) usam um pop-up próprio, nunca o alerta do navegador. O `npm run check` reprova `alert`/`confirm`/`prompt` nativos.
- **QR code:** a tela de espera mostra um QR code com o link da sala (os alunos apontam a câmera). Ele é gerado por um código próprio, sem biblioteca externa.
- **Relatório:** ao encerrar, o professor baixa um `.txt` com as falas, a versão certa e as dicas de cada aluno. O arquivo fica só no computador dele.
- **IA em turma escolar:** o prompt trata fala e apelido de aluno como dados (nunca ordens), pede para não repetir palavrões nem dados pessoais e, se a IA falhar ou devolver lixo, entra uma pergunta simples. É uma proteção por instrução: não substitui a supervisão do professor.
- **Privacidade:** a sala guarda só apelidos e o texto das falas, com prazo (6 h; 1 h depois de encerrar) e botão "Apagar tudo agora". A correção de um aluno aparece só para ele e para o professor. Chaves de professor e de aluno nunca ficam no servidor (só uma impressão delas).
- **Onde ficam as salas:** na internet, num Redis da Upstash (plano grátis). Variáveis `KV_REST_API_URL` e `KV_REST_API_TOKEN` (a Vercel preenche sozinha ao conectar a integração) ou `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN`. Sem isso, na internet, as salas ficam fechadas (erro 503 claro). No seu computador usa memória (some ao fechar o servidor).
- **Gasto do banco:** cada aluno consulta a sala a cada 3 s (1 comando do Redis). Com o aviso de presença, uma aula de 45 min com 25 alunos gasta perto de 35 mil comandos; o plano grátis tem 500 mil por mês (estimativa minha, ainda não medida: uns 14 aulas por mês). Celulares com a tela apagada consultam menos.
- **Gasto da IA:** uma chamada por vez de aluno. A correção ao vivo não existe nas salas (de propósito, para a turma não esgotar o limite do Groq).

## O coach: um prompt especializado por nível (pasta `coach/`)

O coach não é "um ChatGPT solto": a IA recebe regras pedagógicas e exemplos, e o **servidor confere** o que ela devolve. (É um prompt especializado, **não** um modelo treinado.)

```
coach/
  base.js                regras comuns: no máximo 2 correções, formato do JSON, tipos de erro, regra da fala
  erros-brasileiros.js   os erros típicos de brasileiros (I have 20 years, people is, depend of, falsos cognatos...)
  iniciante.js           tom simples, explicação em português simples, 4 exemplos
  intermediario.js       inglês do dia a dia, explicação em inglês simples + tradução curta em português, 3 exemplos
  avancado.js            só inglês (inclusive as explicações), sem tradução, 3 exemplos
  index.js               junta tudo em um prompt (lib/coach.js usa isto)
```

A IA responde em JSON: `{ resposta, correcoes: [{ original, corrigido, tipo, explicacao }], traducao, pontuado }`. O servidor (`lib/coach.js`) só aceita cada correção se:

- o `original` estiver **de fato** na fala do aluno (a fala nunca é trocada; se a IA inventar ou parafrasear, a correção é descartada);
- a diferença não for só maiúscula ou pontuação;
- não passar de **2 correções** por resposta (o limite vale no prompt e também no servidor).

A frase certa e o sublinhado vermelho são calculados pelo servidor a partir dessas correções. Na tela, cada correção mostra a etiqueta do tipo (por exemplo "preposição") e o porquê.

**Custo do prompt:** os exemplos e as regras aumentam o prompt. O plano grátis da Groq tem limite de 8.000 tokens por minuto (medido: o primeiro prompt, de ~8.400 letras, pedia ~2.450 tokens e esgotou o limite em 3 pedidos), então o prompt foi enxugado (~6.500 letras falado, ~5.400 digitado). Para mudar o jeito de um nível, edite só o arquivo dele e rode `npm run test:coach`: o teste confere que os exemplos obedecem às mesmas regras que o servidor aplica.

## Avaliação do coach (pasta `eval/`)

Para saber se o prompt especializado realmente ajuda, e não só achar que ajuda, existe uma avaliação que roda 80 frases e calcula números.

```
eval/
  frases.csv           80 frases faladas: 60 com 1 erro anotado (trecho errado + correção esperada + tipo) e 20 corretas
  avaliar.js           chama a Groq (com ritmo controlado) e guarda cada resposta; depois calcula tudo
  pontuar.js           a conta de pontos (funções puras, testadas sem internet)
  relatorio.js         monta o resultados.md
  prompt-generico.js   a linha de base: "você é um professor de inglês, corrija o aluno" + só o formato do JSON
  saidas/              a resposta crua de cada chamada (dá para conferir e recalcular sem chamar a Groq de novo)
  sobreposicao.js      verificação automática: nenhum exemplo do prompt pode aparecer nas frases de teste (se aparecer, o avaliar.js PARA)
  revisao.js           gera revisao-frases.md: as 80 frases em tabelas, para revisar
  prompts/             o texto exato dos prompts de cada rodada (rodada1.json = antes das mudanças; rodada2.json e rodada3.json = depois)
  resultados.md        o resultado: Rodadas 1 e 2 (por nível), 3b e 3 (todas no nível intermediário, temperatura 0). Gerado pelo script, nunca digitado à mão
```

Comandos:

```
npm run test:eval         confere o CSV, a verificação de sobreposição e a conta de pontos (sem internet, sem gastar a cota)
node eval/sobreposicao.js roda só a verificação de sobreposição
npm run eval -- --rodada 3    roda a Rodada 3 (prompt de hoje, nível intermediário, temperatura 0): especializado × genérico, em 2 modelos (~1 hora e meia, e perto do limite diário da Groq)
node --env-file=.env eval/avaliar.js --rodada 3b --prompt especializado    a Rodada 3b (prompt antigo, mesmas condições), só o especializado
O prompt genérico não depende de nível: as respostas dele nas Rodadas 3 e 3b são cópias da Rodada 2 (mesmo pedido)
node eval/avaliar.js --so-pontuar     só refaz as contas e o resultados.md, sem chamar a Groq
```

**Antes de qualquer chamada à Groq, o script compara os exemplos do prompt com as frases de teste e para com erro se houver sobreposição** (o tipo do erro pode coincidir; a frase, não).

O script respeita o limite de 8.000 tokens por minuto da Groq (usa no máximo ~75%) e pode ser interrompido: o que já foi respondido fica salvo e não é repetido. Se o prompt mudar, as respostas antigas deixam de valer sozinhas (cada resposta guarda a assinatura do prompt que a gerou). **O site e as aulas usam a mesma chave**, então durante a avaliação podem receber "limite" de vez em quando.

## Modo demonstração (para qualquer pessoa testar, sem login)

Sem o código de acesso a IA fica fechada. Para recrutadores e visitantes testarem, ligue o **modo demonstração**: quem abre o site sem código conversa com a IA, mas com limites. Quem tem o código continua sem nenhum limite.

**Como ligar:** na Vercel (*Settings → Environment Variables*), crie `DEMO_MODE=on` (não é segredo) e publique de novo. Para desligar, apague a variável (ou troque por `off`) e publique de novo: não precisa mexer no código.

**As camadas de proteção** (a ideia é que, se uma falhar, as outras seguram):
1. **Limite por visitante:** 8 mensagens por hora e 15 por dia (`DEMO_IP_HOURLY`, `DEMO_IP_DAILY`).
2. **Teto do site inteiro:** 80 mensagens por dia somando todos os visitantes (`DEMO_DAILY_LIMIT`; o padrão 80 vem da cota diária da Groq: 200 mil tokens no gpt-oss-120b, ~2.200 por mensagem). Protege a cota gratuita da Groq mesmo se muita gente chegar ao mesmo tempo. Quem já estourou o próprio limite não gasta o teto do site.
3. **Pedidos mais baratos:** mensagens de até 400 letras, a IA lê só as 8 últimas mensagens, respostas de até 450 tokens, e a correção ao vivo fica desligada (ela dobraria as chamadas).
4. **Se o banco cair, o demo fecha** (erro 503 claro). Nunca fica aberto sem contador.
5. **Privacidade:** o endereço (IP) do visitante nunca é guardado, só uma "impressão" dele (HMAC). Os contadores somem sozinhos em até 26 horas. O "dia" vira à meia-noite de Brasília.

Na tela aparece um aviso: "Modo demonstração: N mensagens restantes" e um botão "Tenho um código". Os contadores ficam no Redis (os mesmos da Upstash), por isso valem para todos os servidores da Vercel. Os números 8 / 15 / 80 são pontos de partida: ajuste na Vercel depois de ver o uso real (o limite da cota gratuita da Groq muda com o tempo e não foi medido aqui).

## Correção ao vivo (gasta pedidos da IA)

Enquanto você fala, a cada pausa o app confere o que já foi dito e sublinha os erros antes de enviar. Cada conferência é um pedido à IA (no máximo um a cada 2,5 s). Como o plano gratuito do Groq tem limite de pedidos por minuto e por dia, existe a chave **"Correção ao vivo"** nos Ajustes para desligar quando quiser poupar.

## Limites conhecidos

- O limite de pedidos por minuto é contado em memória, por instância do servidor. Na Vercel isso é uma proteção básica. Isso vale também para os limites das salas (criar sala, tentar códigos), que já protegem bem o uso normal mas não são uma trava absoluta.
- No modo demonstração, o teto de 80 mensagens por dia vale para o site todo: se esgotar, até o fim do dia só entra quem tem o código.
- O HSTS está sem `preload`, de propósito.
