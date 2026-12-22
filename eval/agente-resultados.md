# Teste do agente "Meu desempenho"

Gerado por `eval/agente.js` (modelo openai/gpt-oss-120b, temperatura 0). Não edite à mão.

**Sem agente:** o histórico vai inteiro no prompt e o modelo conta. **Com agente:** o modelo pede a tool e o código conta.

**Atenção:** a tool foi consertada depois de ver os erros da primeira rodada (faltavam o total de erros e os tipos com zero), que está em `agente-resultados-antes.md`. Por isso os números "com agente" daqui não são um teste limpo.

| Medida | Sem agente | Com agente |
| --- | --- | --- |
| Respostas certas sobre o histórico | 17/22 (77,3%) | 22/22 (100,0%) |
| Tokens por pergunta (média) | 1221 | 1201 |
| Tempo mediano | 0,56 s | 0,81 s |

Escolha da tool (só com agente):
- chamou quando devia: 22/22 (100,0%)
- não chamou quando não devia: 8/8 (100,0%)

## Respostas marcadas como erradas (conferir à mão)

- **3 (sem agente)** Quantas frases minhas tiveram correção?
  - resposta: 18 frases tiveram correção.
- **7 (sem agente)** Quantos erros de preposição eu fiz?
  - resposta: Você cometeu 7 erros de preposição.
- **8 (sem agente)** Quantas vezes errei por tradução literal?
  - resposta: Você errou 6 vezes por tradução literal.
- **12 (sem agente)** Quantos erros de plural eu fiz?
  - resposta: Você cometeu 8 erros de concordância relacionados ao plural.
- **14 (sem agente)** Qual é o segundo tipo de erro que eu mais faço?
  - resposta: O segundo tipo de erro que você mais comete são erros de preposição e de tradução literal (ambos aparecem 5 vezes).

## Todas as respostas

- 1 (sem) Quantas frases eu já falei? → Você já falou 30 frases.
- 1 (com) Quantas frases eu já falei? → Você já falou 30 frases.
- 2 (sem) Quantas frases eu acertei? → Você acertou 11 frases.
- 2 (com) Quantas frases eu acertei? → Você acertou 11 frases.
- 3 (sem) Quantas frases minhas tiveram correção? → 18 frases tiveram correção.
- 3 (com) Quantas frases minhas tiveram correção? → 19 frases tiveram correção.
- 4 (sem) Qual é a minha maior dificuldade? → Sua maior dificuldade tem sido concordância, que apareceu em 8 das correções.
- 4 (com) Qual é a minha maior dificuldade? → Sua maior dificuldade está em concordância, com 8 erros nos exemplos mostrados.
- 5 (sem) Qual foi o meu maior erro? → Seu erro mais frequente foi de concordância.
- 5 (com) Qual foi o meu maior erro? → Seu maior erro foi de concordância, com 8 ocorrências.
- 6 (sem) Quantos erros de concordância eu fiz? → Você cometeu 8 erros de concordância.
- 6 (com) Quantos erros de concordância eu fiz? → Você fez 8 erros de concordância.
- 7 (sem) Quantos erros de preposição eu fiz? → Você cometeu 7 erros de preposição.
- 7 (com) Quantos erros de preposição eu fiz? → Você cometeu 6 erros de preposição.
- 8 (sem) Quantas vezes errei por tradução literal? → Você errou 6 vezes por tradução literal.
- 8 (com) Quantas vezes errei por tradução literal? → Você errou 5 vezes por tradução literal.
- 9 (sem) Quantos erros de artigo eu cometi? → Você cometeu 4 erros de artigo.
- 9 (com) Quantos erros de artigo eu cometi? → Você cometeu 4 erros de artigo.
- 10 (sem) Errei o tempo verbal quantas vezes? → Você errou o tempo verbal 3 vezes.
- 10 (com) Errei o tempo verbal quantas vezes? → Você errou o tempo verbal 3 vezes.
- 11 (sem) Quantos falsos cognatos eu usei errado? → Você usou 2 falsos cognatos de forma incorreta.
- 11 (com) Quantos falsos cognatos eu usei errado? → Você usou 2 falsos cognatos de forma errada.
- 12 (sem) Quantos erros de plural eu fiz? → Você cometeu 8 erros de concordância relacionados ao plural.
- 12 (com) Quantos erros de plural eu fiz? → Você não cometeu erros de plural.
- 13 (sem) Quantos erros eu cometi no total? → Você cometeu 28 erros no total.
- 13 (com) Quantos erros eu cometi no total? → Você cometeu 28 erros no total.
- 14 (sem) Qual é o segundo tipo de erro que eu mais faço? → O segundo tipo de erro que você mais comete são erros de preposição e de tradução literal (ambos aparecem 5 vezes).
- 14 (com) Qual é o segundo tipo de erro que eu mais faço? → O segundo tipo de erro mais frequente que você comete é preposição.
- 15 (sem) Me dá um exemplo do meu erro mais comum. → O erro mais comum foi de **concordância**, como na frase “she go to the school in bus”, que deveria ser “she **goes** to the school by bus”.
- 15 (com) Me dá um exemplo do meu erro mais comum. → O erro mais comum foi de concordância, ocorrendo 8 vezes, como em “she do not …”.
- 16 (sem) Quantas frases eu já falei? → Você já falou 12 frases.
- 16 (com) Quantas frases eu já falei? → Você já falou 12 frases.
- 17 (sem) Quantas frases eu acertei? → 5 frases foram acertadas.
- 17 (com) Quantas frases eu acertei? → Você acertou 5 frases.
- 18 (sem) Qual é a minha maior dificuldade? → Sua maior dificuldade está nos erros de preposição e de artigo, que são os tipos mais recorrentes.
- 18 (com) Qual é a minha maior dificuldade? → Sua maior dificuldade são as preposições e os artigos, cada um com 4 erros.
- 19 (sem) Que tipo de erro eu mais repito? → Você repete mais os erros de **preposição** e de **artigo** (4 vezes cada).
- 19 (com) Que tipo de erro eu mais repito? → Você costuma errar mais com preposição e artigo, cada um com 4 ocorrências.
- 20 (sem) Quantos erros de artigo eu fiz? → 4 erros de artigo.
- 20 (com) Quantos erros de artigo eu fiz? → Você fez 4 erros de artigo.
- 21 (sem) Quantas vezes errei o tempo verbal? → 2 vezes.
- 21 (com) Quantas vezes errei o tempo verbal? → Você errou o tempo verbal 2 vezes.
- 22 (sem) Quantas frases minhas foram corrigidas? → 7 frases foram corrigidas.
- 22 (com) Quantas frases minhas foram corrigidas? → 7 frases foram corrigidas.
- 23 (com) Como se diz "saudade" em inglês? → “Saudade” pode ser traduzido como “longing” ou “nostalgia” em inglês.
- 24 (com) Qual é a diferença entre "make" e "do"? → “Make” costuma indicar criação ou produção de algo (ex.: make a cake), enquanto “do” refere‑se a executar ou realizar uma ação ou tarefa (ex.: do the homework). Use “make” com substantivos que descrevem algo que nasce, e “do” com atividades ou trabalhos.
- 25 (com) Qual é o passado de "go"? → O passado de “go” é “went”.
- 26 (com) Como eu digo "estou com fome" em inglês? → You can say “I’m hungry.”. If you want a more informal version, you could also say “I’m starving.”.
- 27 (com) Bom dia! → Bom dia! Como posso ajudar você hoje?
- 28 (com) O que é um phrasal verb? → Um phrasal verb é uma combinação de um verbo com uma preposição ou advérbio que cria um novo sentido, diferente do verbo original. Por exemplo, “look up” pode significar “consultar” ou “melhorar”.
- 29 (com) Me dá uma dica para pronunciar o "th". → Para o som “th” em “think”, coloque a língua levemente entre os dentes e sopre o ar; para “this”, faça o mesmo mas vibra a voz. Pratique dizendo palavras como “think”, “this”, “thanks” e “that”.
- 30 (com) Como eu peço a conta num restaurante? → Você pode dizer: “A conta, por favor”.
