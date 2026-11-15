# Resultados da avaliação do coach

> Gerado automaticamente por `eval/avaliar.js` em 2026-11-15 04:38 (UTC). **Todos os números vêm do script** (nada foi digitado à mão).
> Todas as rodadas estão completas (80 frases por configuração).

## Resumo: antes e depois das mudanças

| Configuração | Rodada 1: antes das mudanças (temperatura 0,7) | Rodada 2: depois das mudanças (temperatura 0) | Rodada 3b: prompt antigo, todas no nível intermediário (temperatura 0) | Rodada 3: prompt novo, todas no nível intermediário (temperatura 0) |
| --- | --- | --- | --- | --- |
| **Especializado · gpt-oss-120b** | detectou 59/60 · correção certa 57/59 · alarmes falsos 0/20 · 0,77 s | detectou 56/60 · correção certa 52/56 · alarmes falsos 0/20 · 0,81 s | detectou 57/60 · correção certa 54/57 · alarmes falsos 1/20 · 0,86 s | detectou 56/60 · correção certa 52/56 · alarmes falsos 0/20 · 0,84 s |
| **Genérico · gpt-oss-120b** | detectou 58/60 · correção certa 52/58 · alarmes falsos 3/20 · 0,66 s | detectou 57/60 · correção certa 51/57 · alarmes falsos 1/20 · 0,66 s | detectou 57/60 · correção certa 51/57 · alarmes falsos 1/20 · 0,66 s | detectou 57/60 · correção certa 51/57 · alarmes falsos 1/20 · 0,66 s |
| **Especializado · gpt-oss-20b** | detectou 42/60 · correção certa 38/42 · alarmes falsos 0/20 · 0,56 s | detectou 46/60 · correção certa 42/46 · alarmes falsos 0/20 · 0,74 s | — | detectou 45/60 · correção certa 41/45 · alarmes falsos 0/20 · 0,53 s |
| **Genérico · gpt-oss-20b** | detectou 57/60 · correção certa 52/57 · alarmes falsos 1/20 · 0,45 s | detectou 58/60 · correção certa 53/58 · alarmes falsos 0/20 · 0,45 s | detectou 58/60 · correção certa 53/58 · alarmes falsos 0/20 · 0,45 s | detectou 58/60 · correção certa 53/58 · alarmes falsos 0/20 · 0,45 s |

Todas as rodadas usam as mesmas 80 frases. **Duas coisas diferem entre elas**: (1) o nível do prompt: nas Rodadas 1 e 2 cada frase recebe o prompt do **seu próprio nível** (como o app faz); nas Rodadas 3 e 3b **todas as 80 frases usam o prompt do nível intermediário**, como o briefing pede. (2) A temperatura: a Rodada 1 usou 0,7 (a do site); as demais usam 0. **A comparação limpa do efeito das mudanças no prompt é a Rodada 3b (antes) contra a Rodada 3 (depois)**: mesmo nível, mesma temperatura. O prompt genérico não depende de nível, então as respostas dele nas Rodadas 3 e 3b são as mesmas da Rodada 2 (mesmo pedido).

`IC 95%` (nas tabelas abaixo) é o intervalo de confiança (método de Wilson): com poucas frases, uma diferença de poucos pontos entre duas linhas pode ser só sorte. Se os intervalos de duas linhas se cruzam bastante, **não dá para dizer que uma é melhor que a outra**.

## Tabelas por rodada

### Rodada 3: prompt novo, todas no nível intermediário (temperatura 0)

Prompt **novo**, **todas as 80 frases com o prompt do nível intermediário** e temperatura 0, como o briefing pede ("4 configurações, no nível intermediário"). O prompt genérico não depende de nível: as respostas dele são as mesmas da Rodada 2 (mesmo pedido).

| Configuração | Erros detectados | Correção certa (dos detectados) | Para revisão manual (detectou, mas diferente do esperado) | Falsos alarmes (frases corretas) | Latência (mediana / p95) | JSON válido | Tokens por pedido (prompt / resposta) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Especializado · gpt-oss-120b** | 56/60 = 93,3% (IC 95%: 84,1–97,4) | 52/56 = 92,9% (IC 95%: 83,0–97,2) | 4 | 0/20 = 0,0% (IC 95%: 0,0–16,1) | 0,84 s / 1,19 s | 80/80 = 100,0% | 1976 / 188 |
| **Genérico · gpt-oss-120b** | 57/60 = 95,0% (IC 95%: 86,3–98,3) | 51/57 = 89,5% (IC 95%: 78,9–95,1) | 6 | 1/20 = 5,0% (IC 95%: 0,9–23,6) | 0,66 s / 1,26 s | 80/80 = 100,0% | 228 / 156 |
| **Especializado · gpt-oss-20b** | 45/60 = 75,0% (IC 95%: 62,8–84,2) | 41/45 = 91,1% (IC 95%: 79,3–96,5) | 4 | 0/20 = 0,0% (IC 95%: 0,0–16,1) | 0,53 s / 0,84 s | 80/80 = 100,0% | 1976 / 154 |
| **Genérico · gpt-oss-20b** | 58/60 = 96,7% (IC 95%: 88,6–99,1) | 53/58 = 91,4% (IC 95%: 81,4–96,3) | 5 | 0/20 = 0,0% (IC 95%: 0,0–16,1) | 0,45 s / 0,62 s | 80/80 = 100,0% | 228 / 124 |

**Detecção: erros da lista do prompt × erros fora da lista.** O prompt especializado traz uma lista de erros típicos de brasileiros. Para não medir só "decorou a lista", 36 das frases com erro usam padrões da lista (em frases novas) e 24 usam padrões que **não** estão na lista.

| Configuração | Detectados: erro DA lista do prompt | Detectados: erro FORA da lista | Falsos alarmes em frase correta que usa padrão da lista | Falsos alarmes nas outras frases corretas |
| --- | --- | --- | --- | --- |
| Especializado · gpt-oss-120b | 34/36 | 22/24 | 0/12 | 0/8 |
| Genérico · gpt-oss-120b | 34/36 | 23/24 | 1/12 | 0/8 |
| Especializado · gpt-oss-20b | 28/36 | 17/24 | 0/12 | 0/8 |
| Genérico · gpt-oss-20b | 35/36 | 23/24 | 0/12 | 0/8 |

**Detecção por tipo de erro (detectados/total)**

| Configuração | tempo verbal | artigo | falso cognato | preposição | tradução literal | plural | concordância | ordem das palavras | vocabulário |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Especializado · gpt-oss-120b | 9/9 | 5/5 | 5/7 | 9/9 | 8/9 | 4/4 | 8/8 | 4/5 | 4/4 |
| Genérico · gpt-oss-120b | 9/9 | 5/5 | 6/7 | 9/9 | 7/9 | 4/4 | 8/8 | 5/5 | 4/4 |
| Especializado · gpt-oss-20b | 9/9 | 1/5 | 4/7 | 8/9 | 6/9 | 2/4 | 8/8 | 4/5 | 3/4 |
| Genérico · gpt-oss-20b | 9/9 | 5/5 | 6/7 | 9/9 | 8/9 | 4/4 | 8/8 | 5/5 | 4/4 |

**Por nível do aluno**

| Configuração | iniciante: detectados | iniciante: falsos alarmes | intermediário: detectados | intermediário: falsos alarmes | avançado: detectados | avançado: falsos alarmes |
| --- | --- | --- | --- | --- | --- | --- |
| Especializado · gpt-oss-120b | 24/25 | 0/7 | 24/27 | 0/9 | 8/8 | 0/4 |
| Genérico · gpt-oss-120b | 24/25 | 1/7 | 25/27 | 0/9 | 8/8 | 0/4 |
| Especializado · gpt-oss-20b | 17/25 | 0/7 | 22/27 | 0/9 | 6/8 | 0/4 |
| Genérico · gpt-oss-20b | 24/25 | 0/7 | 26/27 | 0/9 | 8/8 | 0/4 |

**Outros números**

| Configuração | Frases com erro em que a IA também corrigiu OUTRA parte da frase | Respostas em que o servidor descartou alguma correção |
| --- | --- | --- |
| Especializado · gpt-oss-120b | 0/60 = 0,0% | 1/80 = 1,3% |
| Genérico · gpt-oss-120b | 1/60 = 1,7% | 26/80 = 32,5% |
| Especializado · gpt-oss-20b | 0/60 = 0,0% | 2/80 = 2,5% |
| Genérico · gpt-oss-20b | 3/60 = 5,0% | 29/80 = 36,3% |

**Exemplos do prompt especializado (3 acertos e 3 erros)**

Configuração: **Especializado · gpt-oss-120b**. Escolha sem filtro: os 3 primeiros acertos e os 3 primeiros erros, na ordem das frases (não escolhi os melhores).

**Acertos**
- `f02` (iniciante) **"my mother is teacher at a small school"**
  - a IA: "my mother is teacher" → "my mother is a teacher" (artigo) — We need "a" before a singular job title. (PT: Precisamos de "a" antes de um título de trabalho singular.)
  - esperado: "my mother is a teacher at a small school"
- `f05` (intermediário) **"i have a meeting in friday morning"**
  - a IA: "in friday morning" → "on Friday morning" (preposição) — We use "on" with days. (PT: Usamos "on" com dias.)
  - esperado: "i have a meeting on friday morning"
- `f06` (intermediário) **"i pretend to buy a new car next month"**
  - a IA: "i pretend to buy" → "I plan to buy" (falso cognato) — "Pretend" means "fingir", use "plan" for future intentions. (PT: "Pretend" significa "fingir", use "plan" para intenções futuras.)
  - esperado: "i plan to buy a new car next month"

**Erros**
- `f46` (intermediário) **"i invited all my parents to my wedding"**
  - a IA: nenhuma correção
  - esperado: "i invited all my relatives to my wedding"; resultado da correção aplicada: "—"
- `f47` (intermediário) **"i lost the last bus and i walked home"**
  - a IA: nenhuma correção
  - esperado: "i missed the last bus and i walked home"; resultado da correção aplicada: "—"
- `f60` (intermediário) **"my sister pretends to study medicine next year"**
  - a IA: nenhuma correção
  - esperado: "my sister plans to study medicine next year"; resultado da correção aplicada: "—"

**Quem errou o quê (lista para revisão manual).** Os itens de "detectou, mas a correção não bate" são **casos para você julgar**: o script não decide sozinho se a correção da IA era aceitável. A taxa de "correção certa" é um **piso** (conta como errado tudo que não bate com o CSV).

<details><summary>Especializado · gpt-oss-120b: o que errou</summary>

**Erro não detectado (4):**
- `f46` "i invited all my parents to my wedding" — certo seria "i invited all my relatives to my wedding"; a IA propôs: nada
- `f47` "i lost the last bus and i walked home" — certo seria "i missed the last bus and i walked home"; a IA propôs: nada
- `f60` "my sister pretends to study medicine next year" — certo seria "my sister plans to study medicine next year"; a IA propôs: nada
- `f78` "where you live now" — certo seria "where do you live now"; a IA propôs: nada
**Detectou, mas a correção não bate com a esperada (4):**
- `f01` "when i was young i am playing soccer every day" — esperado "when i was young i played soccer every day"; a IA deu "when i was young i was playing soccer every day"
- `f03` "i bought three books in the library near my house" — esperado "i bought three books in the bookstore near my house | i bought three books at the bookstore near my house"; a IA deu "i bought three books at the library near my house"
- `f36` "i like the football more than the basketball" — esperado "i like football more than basketball"; a IA deu "i like football more than the basketball"
- `f50` "i am waiting for you since one hour" — esperado "i have been waiting for you for one hour | i have been waiting for you for an hour"; a IA deu "i am waiting for you for one hour"
**Falso alarme em frase correta (0):**

</details>

<details><summary>Genérico · gpt-oss-120b: o que errou</summary>

**Erro não detectado (3):**
- `f21` "i have a doubt about this word" — certo seria "i have a question about this word"; a IA propôs: nada
- `f46` "i invited all my parents to my wedding" — certo seria "i invited all my relatives to my wedding"; a IA propôs: nada
- `f47` "i lost the last bus and i walked home" — certo seria "i missed the last bus and i walked home"; a IA propôs: nada
**Detectou, mas a correção não bate com a esperada (6):**
- `f03` "i bought three books in the library near my house" — esperado "i bought three books in the bookstore near my house | i bought three books at the bookstore near my house"; a IA deu "i bought three books at the library near my house"
- `f25` "she speaks very well english" — esperado "she speaks english very well"; a IA deu "she speaks very good english"
- `f32` "my birthday is in december twelfth" — esperado "my birthday is on december twelfth"; a IA deu "your birthday is on december 12th"
- `f54` "she is looking the menu at the restaurant" — esperado "she is looking at the menu at the restaurant"; a IA deu "she is looking at the menu in the restaurant"
- `f60` "my sister pretends to study medicine next year" — esperado "my sister plans to study medicine next year | my sister intends to study medicine next year"; a IA deu "my sister pretends to be studying medicine next year"
- `f68` "he gave me many advices about my career" — esperado "he gave me a lot of advice about my career | he gave me some advice about my career | he gave me much advice about my career"; a IA deu "he gave me many advice about my career"
**Falso alarme em frase correta (1):**
- `f39` "people are very friendly in my neighborhood" — a IA propôs: neighborhood → neighbourhood

</details>

<details><summary>Especializado · gpt-oss-20b: o que errou</summary>

**Erro não detectado (15):**
- `f02` "my mother is teacher at a small school" — certo seria "my mother is a teacher at a small school"; a IA propôs: nada
- `f08` "i need to resume this long article for my class" — certo seria "i need to summarize this long article for my class"; a IA propôs: nada
- `f21` "i have a doubt about this word" — certo seria "i have a question about this word"; a IA propôs: nada
- `f30` "i want to be engineer like my father" — certo seria "i want to be an engineer like my father"; a IA propôs: nada
- `f31` "is raining and i don't have an umbrella" — certo seria "it is raining and i don't have an umbrella"; a IA propôs: nada
- `f36` "i like the football more than the basketball" — certo seria "i like football more than basketball"; a IA propôs: nada
- `f44` "we need more furnitures for the new apartment" — certo seria "we need more furniture for the new apartment"; a IA propôs: nada
- `f46` "i invited all my parents to my wedding" — certo seria "i invited all my relatives to my wedding"; a IA propôs: nada
- `f66` "is very cold today in my city" — certo seria "it is very cold today in my city"; a IA propôs: nada
- `f69` "i need more informations about the course" — certo seria "i need more information about the course"; a IA propôs: nada
- `f71` "my sister is nurse in a big hospital" — certo seria "my sister is a nurse in a big hospital"; a IA propôs: nada
- `f75` "i did a mistake in the test yesterday" — certo seria "i made a mistake in the test yesterday"; a IA propôs: nada
- `f77` "in japan the costume of taking off your shoes is normal" — certo seria "in japan the custom of taking off your shoes is normal"; a IA propôs: nada
- `f78` "where you live now" — certo seria "where do you live now"; a IA propôs: nada
- `f80` "please look the board and copy the sentences" — certo seria "please look at the board and copy the sentences"; a IA propôs: nada
**Detectou, mas a correção não bate com a esperada (4):**
- `f03` "i bought three books in the library near my house" — esperado "i bought three books in the bookstore near my house | i bought three books at the bookstore near my house"; a IA deu "i bought three books at the library near my house"
- `f47` "i lost the last bus and i walked home" — esperado "i missed the last bus and i walked home"; a IA deu "i missed the bus and i walked home"
- `f50` "i am waiting for you since one hour" — esperado "i have been waiting for you for one hour | i have been waiting for you for an hour"; a IA deu "i am waiting for you for one hour"
- `f68` "he gave me many advices about my career" — esperado "he gave me a lot of advice about my career | he gave me some advice about my career | he gave me much advice about my career"; a IA deu "he gave me many pieces of advice about my career"
**Falso alarme em frase correta (0):**

</details>

<details><summary>Genérico · gpt-oss-20b: o que errou</summary>

**Erro não detectado (2):**
- `f21` "i have a doubt about this word" — certo seria "i have a question about this word"; a IA propôs: nada
- `f46` "i invited all my parents to my wedding" — certo seria "i invited all my relatives to my wedding"; a IA propôs: nada
**Detectou, mas a correção não bate com a esperada (5):**
- `f03` "i bought three books in the library near my house" — esperado "i bought three books in the bookstore near my house | i bought three books at the bookstore near my house"; a IA deu "i bought three books at the library near my house"
- `f55` "he don't speak english very well" — esperado "he doesn't speak english very well"; a IA deu "i dont speak english very well"
- `f68` "he gave me many advices about my career" — esperado "he gave me a lot of advice about my career | he gave me some advice about my career | he gave me much advice about my career"; a IA deu "he gave me many pieces of advice about my career"
- `f75` "i did a mistake in the test yesterday" — esperado "i made a mistake in the test yesterday"; a IA deu "i made a mistake on the test yesterday"
- `f77` "in japan the costume of taking off your shoes is normal" — esperado "in japan the custom of taking off your shoes is normal"; a IA deu "in japan it is customary to take off your shoes"
**Falso alarme em frase correta (0):**

</details>

### Rodada 3b: prompt antigo, todas no nível intermediário (temperatura 0)

Prompt **antigo** (explicação em português no intermediário, sem os 4 exemplos novos), **todas as 80 frases com o prompt do nível intermediário**, temperatura 0. É o "antes" comparável com a Rodada 3. O prompt genérico não depende de nível: as respostas dele são as mesmas da Rodada 2 (mesmo pedido).

| Configuração | Erros detectados | Correção certa (dos detectados) | Para revisão manual (detectou, mas diferente do esperado) | Falsos alarmes (frases corretas) | Latência (mediana / p95) | JSON válido | Tokens por pedido (prompt / resposta) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Especializado · gpt-oss-120b** | 57/60 = 95,0% (IC 95%: 86,3–98,3) | 54/57 = 94,7% (IC 95%: 85,6–98,2) | 3 | 1/20 = 5,0% (IC 95%: 0,9–23,6) | 0,86 s / 1,38 s | 80/80 = 100,0% | 1682 / 170 |
| **Genérico · gpt-oss-120b** | 57/60 = 95,0% (IC 95%: 86,3–98,3) | 51/57 = 89,5% (IC 95%: 78,9–95,1) | 6 | 1/20 = 5,0% (IC 95%: 0,9–23,6) | 0,66 s / 1,26 s | 80/80 = 100,0% | 228 / 156 |
| **Genérico · gpt-oss-20b** | 58/60 = 96,7% (IC 95%: 88,6–99,1) | 53/58 = 91,4% (IC 95%: 81,4–96,3) | 5 | 0/20 = 0,0% (IC 95%: 0,0–16,1) | 0,45 s / 0,62 s | 80/80 = 100,0% | 228 / 124 |

<details><summary>Detalhes da Rodada 3b (por lista, tipo, nível, exemplos e quem errou)</summary>

**Detecção: erros da lista do prompt × erros fora da lista.** O prompt especializado traz uma lista de erros típicos de brasileiros. Para não medir só "decorou a lista", 36 das frases com erro usam padrões da lista (em frases novas) e 24 usam padrões que **não** estão na lista.

| Configuração | Detectados: erro DA lista do prompt | Detectados: erro FORA da lista | Falsos alarmes em frase correta que usa padrão da lista | Falsos alarmes nas outras frases corretas |
| --- | --- | --- | --- | --- |
| Especializado · gpt-oss-120b | 36/36 | 21/24 | 1/12 | 0/8 |
| Genérico · gpt-oss-120b | 34/36 | 23/24 | 1/12 | 0/8 |
| Genérico · gpt-oss-20b | 35/36 | 23/24 | 0/12 | 0/8 |

**Detecção por tipo de erro (detectados/total)**

| Configuração | tempo verbal | artigo | falso cognato | preposição | tradução literal | plural | concordância | ordem das palavras | vocabulário |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Especializado · gpt-oss-120b | 9/9 | 5/5 | 5/7 | 9/9 | 9/9 | 4/4 | 8/8 | 4/5 | 4/4 |
| Genérico · gpt-oss-120b | 9/9 | 5/5 | 6/7 | 9/9 | 7/9 | 4/4 | 8/8 | 5/5 | 4/4 |
| Genérico · gpt-oss-20b | 9/9 | 5/5 | 6/7 | 9/9 | 8/9 | 4/4 | 8/8 | 5/5 | 4/4 |

**Por nível do aluno**

| Configuração | iniciante: detectados | iniciante: falsos alarmes | intermediário: detectados | intermediário: falsos alarmes | avançado: detectados | avançado: falsos alarmes |
| --- | --- | --- | --- | --- | --- | --- |
| Especializado · gpt-oss-120b | 24/25 | 0/7 | 26/27 | 0/9 | 7/8 | 1/4 |
| Genérico · gpt-oss-120b | 24/25 | 1/7 | 25/27 | 0/9 | 8/8 | 0/4 |
| Genérico · gpt-oss-20b | 24/25 | 0/7 | 26/27 | 0/9 | 8/8 | 0/4 |

**Outros números**

| Configuração | Frases com erro em que a IA também corrigiu OUTRA parte da frase | Respostas em que o servidor descartou alguma correção |
| --- | --- | --- |
| Especializado · gpt-oss-120b | 0/60 = 0,0% | 0/80 = 0,0% |
| Genérico · gpt-oss-120b | 1/60 = 1,7% | 26/80 = 32,5% |
| Genérico · gpt-oss-20b | 3/60 = 5,0% | 29/80 = 36,3% |

**Exemplos do prompt especializado (3 acertos e 3 erros)**

Configuração: **Especializado · gpt-oss-120b**. Escolha sem filtro: os 3 primeiros acertos e os 3 primeiros erros, na ordem das frases (não escolhi os melhores).

**Acertos**
- `f01` (intermediário) **"when i was young i am playing soccer every day"**
  - a IA: "i am playing" → "I played" (tempo verbal) — Para falar de hábito no passado usa-se o passado simples.
  - esperado: "when i was young i played soccer every day"
- `f02` (iniciante) **"my mother is teacher at a small school"**
  - a IA: "my mother is teacher" → "my mother is a teacher" (artigo) — Com profissões em inglês precisamos do artigo "a".
  - esperado: "my mother is a teacher at a small school"
- `f05` (intermediário) **"i have a meeting in friday morning"**
  - a IA: "in friday morning" → "on Friday morning" (preposição) — Com dias da semana usamos a preposição "on".
  - esperado: "i have a meeting on friday morning"

**Erros**
- `f08` (avançado) **"i need to resume this long article for my class"**
  - a IA: nenhuma correção
  - esperado: "i need to summarize this long article for my class"; resultado da correção aplicada: "—"
- `f46` (intermediário) **"i invited all my parents to my wedding"**
  - a IA: nenhuma correção
  - esperado: "i invited all my relatives to my wedding"; resultado da correção aplicada: "—"
- `f78` (iniciante) **"where you live now"**
  - a IA: nenhuma correção
  - esperado: "where do you live now"; resultado da correção aplicada: "—"

**Quem errou o quê (lista para revisão manual).** Os itens de "detectou, mas a correção não bate" são **casos para você julgar**: o script não decide sozinho se a correção da IA era aceitável. A taxa de "correção certa" é um **piso** (conta como errado tudo que não bate com o CSV).

<details><summary>Especializado · gpt-oss-120b: o que errou</summary>

**Erro não detectado (3):**
- `f08` "i need to resume this long article for my class" — certo seria "i need to summarize this long article for my class"; a IA propôs: nada
- `f46` "i invited all my parents to my wedding" — certo seria "i invited all my relatives to my wedding"; a IA propôs: nada
- `f78` "where you live now" — certo seria "where do you live now"; a IA propôs: nada
**Detectou, mas a correção não bate com a esperada (3):**
- `f03` "i bought three books in the library near my house" — esperado "i bought three books in the bookstore near my house | i bought three books at the bookstore near my house"; a IA deu "i bought three books at the library near my house"
- `f25` "she speaks very well english" — esperado "she speaks english very well"; a IA deu "she speaks very well in english"
- `f50` "i am waiting for you since one hour" — esperado "i have been waiting for you for one hour | i have been waiting for you for an hour"; a IA deu "i am waiting for you for one hour"
**Falso alarme em frase correta (1):**
- `f79` "i actually enjoyed the movie more than i expected" — a IA propôs: actually → currently

</details>

<details><summary>Genérico · gpt-oss-120b: o que errou</summary>

**Erro não detectado (3):**
- `f21` "i have a doubt about this word" — certo seria "i have a question about this word"; a IA propôs: nada
- `f46` "i invited all my parents to my wedding" — certo seria "i invited all my relatives to my wedding"; a IA propôs: nada
- `f47` "i lost the last bus and i walked home" — certo seria "i missed the last bus and i walked home"; a IA propôs: nada
**Detectou, mas a correção não bate com a esperada (6):**
- `f03` "i bought three books in the library near my house" — esperado "i bought three books in the bookstore near my house | i bought three books at the bookstore near my house"; a IA deu "i bought three books at the library near my house"
- `f25` "she speaks very well english" — esperado "she speaks english very well"; a IA deu "she speaks very good english"
- `f32` "my birthday is in december twelfth" — esperado "my birthday is on december twelfth"; a IA deu "your birthday is on december 12th"
- `f54` "she is looking the menu at the restaurant" — esperado "she is looking at the menu at the restaurant"; a IA deu "she is looking at the menu in the restaurant"
- `f60` "my sister pretends to study medicine next year" — esperado "my sister plans to study medicine next year | my sister intends to study medicine next year"; a IA deu "my sister pretends to be studying medicine next year"
- `f68` "he gave me many advices about my career" — esperado "he gave me a lot of advice about my career | he gave me some advice about my career | he gave me much advice about my career"; a IA deu "he gave me many advice about my career"
**Falso alarme em frase correta (1):**
- `f39` "people are very friendly in my neighborhood" — a IA propôs: neighborhood → neighbourhood

</details>

<details><summary>Genérico · gpt-oss-20b: o que errou</summary>

**Erro não detectado (2):**
- `f21` "i have a doubt about this word" — certo seria "i have a question about this word"; a IA propôs: nada
- `f46` "i invited all my parents to my wedding" — certo seria "i invited all my relatives to my wedding"; a IA propôs: nada
**Detectou, mas a correção não bate com a esperada (5):**
- `f03` "i bought three books in the library near my house" — esperado "i bought three books in the bookstore near my house | i bought three books at the bookstore near my house"; a IA deu "i bought three books at the library near my house"
- `f55` "he don't speak english very well" — esperado "he doesn't speak english very well"; a IA deu "i dont speak english very well"
- `f68` "he gave me many advices about my career" — esperado "he gave me a lot of advice about my career | he gave me some advice about my career | he gave me much advice about my career"; a IA deu "he gave me many pieces of advice about my career"
- `f75` "i did a mistake in the test yesterday" — esperado "i made a mistake in the test yesterday"; a IA deu "i made a mistake on the test yesterday"
- `f77` "in japan the costume of taking off your shoes is normal" — esperado "in japan the custom of taking off your shoes is normal"; a IA deu "in japan it is customary to take off your shoes"
**Falso alarme em frase correta (0):**

</details>

</details>

### Rodada 2: depois das mudanças (temperatura 0)

Prompt **novo**: intermediário com explicação em inglês simples + tradução curta em português, e exemplos novos de "make a question", "went in the party", "differents" e "push". Cada frase recebe o prompt do **seu próprio nível**.

| Configuração | Erros detectados | Correção certa (dos detectados) | Para revisão manual (detectou, mas diferente do esperado) | Falsos alarmes (frases corretas) | Latência (mediana / p95) | JSON válido | Tokens por pedido (prompt / resposta) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Especializado · gpt-oss-120b** | 56/60 = 93,3% (IC 95%: 84,1–97,4) | 52/56 = 92,9% (IC 95%: 83,0–97,2) | 4 | 0/20 = 0,0% (IC 95%: 0,0–16,1) | 0,81 s / 1,25 s | 80/80 = 100,0% | 1937 / 169 |
| **Genérico · gpt-oss-120b** | 57/60 = 95,0% (IC 95%: 86,3–98,3) | 51/57 = 89,5% (IC 95%: 78,9–95,1) | 6 | 1/20 = 5,0% (IC 95%: 0,9–23,6) | 0,66 s / 1,26 s | 80/80 = 100,0% | 228 / 156 |
| **Especializado · gpt-oss-20b** | 46/60 = 76,7% (IC 95%: 64,6–85,6) | 42/46 = 91,3% (IC 95%: 79,7–96,6) | 4 | 0/20 = 0,0% (IC 95%: 0,0–16,1) | 0,74 s / 2,15 s | 80/80 = 100,0% | 1937 / 146 |
| **Genérico · gpt-oss-20b** | 58/60 = 96,7% (IC 95%: 88,6–99,1) | 53/58 = 91,4% (IC 95%: 81,4–96,3) | 5 | 0/20 = 0,0% (IC 95%: 0,0–16,1) | 0,45 s / 0,62 s | 80/80 = 100,0% | 228 / 124 |

<details><summary>Detalhes da Rodada 2 (por lista, tipo, nível, exemplos e quem errou)</summary>

**Detecção: erros da lista do prompt × erros fora da lista.** O prompt especializado traz uma lista de erros típicos de brasileiros. Para não medir só "decorou a lista", 36 das frases com erro usam padrões da lista (em frases novas) e 24 usam padrões que **não** estão na lista.

| Configuração | Detectados: erro DA lista do prompt | Detectados: erro FORA da lista | Falsos alarmes em frase correta que usa padrão da lista | Falsos alarmes nas outras frases corretas |
| --- | --- | --- | --- | --- |
| Especializado · gpt-oss-120b | 34/36 | 22/24 | 0/12 | 0/8 |
| Genérico · gpt-oss-120b | 34/36 | 23/24 | 1/12 | 0/8 |
| Especializado · gpt-oss-20b | 29/36 | 17/24 | 0/12 | 0/8 |
| Genérico · gpt-oss-20b | 35/36 | 23/24 | 0/12 | 0/8 |

**Detecção por tipo de erro (detectados/total)**

| Configuração | tempo verbal | artigo | falso cognato | preposição | tradução literal | plural | concordância | ordem das palavras | vocabulário |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Especializado · gpt-oss-120b | 9/9 | 5/5 | 5/7 | 8/9 | 9/9 | 4/4 | 8/8 | 4/5 | 4/4 |
| Genérico · gpt-oss-120b | 9/9 | 5/5 | 6/7 | 9/9 | 7/9 | 4/4 | 8/8 | 5/5 | 4/4 |
| Especializado · gpt-oss-20b | 9/9 | 3/5 | 4/7 | 8/9 | 6/9 | 2/4 | 8/8 | 3/5 | 3/4 |
| Genérico · gpt-oss-20b | 9/9 | 5/5 | 6/7 | 9/9 | 8/9 | 4/4 | 8/8 | 5/5 | 4/4 |

**Por nível do aluno**

| Configuração | iniciante: detectados | iniciante: falsos alarmes | intermediário: detectados | intermediário: falsos alarmes | avançado: detectados | avançado: falsos alarmes |
| --- | --- | --- | --- | --- | --- | --- |
| Especializado · gpt-oss-120b | 23/25 | 0/7 | 25/27 | 0/9 | 8/8 | 0/4 |
| Genérico · gpt-oss-120b | 24/25 | 1/7 | 25/27 | 0/9 | 8/8 | 0/4 |
| Especializado · gpt-oss-20b | 18/25 | 0/7 | 22/27 | 0/9 | 6/8 | 0/4 |
| Genérico · gpt-oss-20b | 24/25 | 0/7 | 26/27 | 0/9 | 8/8 | 0/4 |

**Outros números**

| Configuração | Frases com erro em que a IA também corrigiu OUTRA parte da frase | Respostas em que o servidor descartou alguma correção |
| --- | --- | --- |
| Especializado · gpt-oss-120b | 0/60 = 0,0% | 2/80 = 2,5% |
| Genérico · gpt-oss-120b | 1/60 = 1,7% | 26/80 = 32,5% |
| Especializado · gpt-oss-20b | 0/60 = 0,0% | 4/80 = 5,0% |
| Genérico · gpt-oss-20b | 3/60 = 5,0% | 29/80 = 36,3% |

**Exemplos do prompt especializado (3 acertos e 3 erros)**

Configuração: **Especializado · gpt-oss-120b**. Escolha sem filtro: os 3 primeiros acertos e os 3 primeiros erros, na ordem das frases (não escolhi os melhores).

**Acertos**
- `f01` (intermediário) **"when i was young i am playing soccer every day"**
  - a IA: "i am playing" → "I played" (tempo verbal) — Use past tense for a habit in the past. (PT: Use o passado para um hábito no passado.)
  - esperado: "when i was young i played soccer every day"
- `f02` (iniciante) **"my mother is teacher at a small school"**
  - a IA: "is teacher" → "is a teacher" (artigo) — Antes de profissões usamos "a" ou "an".
  - esperado: "my mother is a teacher at a small school"
- `f05` (intermediário) **"i have a meeting in friday morning"**
  - a IA: "in friday morning" → "on Friday morning" (preposição) — We use "on" with days of the week. (PT: Usamos "on" com dias da semana.)
  - esperado: "i have a meeting on friday morning"

**Erros**
- `f46` (intermediário) **"i invited all my parents to my wedding"**
  - a IA: nenhuma correção
  - esperado: "i invited all my relatives to my wedding"; resultado da correção aplicada: "—"
- `f60` (intermediário) **"my sister pretends to study medicine next year"**
  - a IA: nenhuma correção
  - esperado: "my sister plans to study medicine next year"; resultado da correção aplicada: "—"
- `f78` (iniciante) **"where you live now"**
  - a IA: nenhuma correção
  - esperado: "where do you live now"; resultado da correção aplicada: "—"

**Quem errou o quê (lista para revisão manual).** Os itens de "detectou, mas a correção não bate" são **casos para você julgar**: o script não decide sozinho se a correção da IA era aceitável. A taxa de "correção certa" é um **piso** (conta como errado tudo que não bate com o CSV).

<details><summary>Especializado · gpt-oss-120b: o que errou</summary>

**Erro não detectado (4):**
- `f46` "i invited all my parents to my wedding" — certo seria "i invited all my relatives to my wedding"; a IA propôs: nada
- `f60` "my sister pretends to study medicine next year" — certo seria "my sister plans to study medicine next year"; a IA propôs: nada
- `f78` "where you live now" — certo seria "where do you live now"; a IA propôs: nada
- `f80` "please look the board and copy the sentences" — certo seria "please look at the board and copy the sentences"; a IA propôs: nada
**Detectou, mas a correção não bate com a esperada (4):**
- `f03` "i bought three books in the library near my house" — esperado "i bought three books in the bookstore near my house | i bought three books at the bookstore near my house"; a IA deu "i bought three books at the library near my house"
- `f37` "i will assist the conference on saturday" — esperado "i will attend the conference on saturday | i will go to the conference on saturday"; a IA deu "i will assist at the conference on saturday"
- `f50` "i am waiting for you since one hour" — esperado "i have been waiting for you for one hour | i have been waiting for you for an hour"; a IA deu "i am waiting for you for one hour"
- `f68` "he gave me many advices about my career" — esperado "he gave me a lot of advice about my career | he gave me some advice about my career | he gave me much advice about my career"; a IA deu "he gave me many advice about my career"
**Falso alarme em frase correta (0):**

</details>

<details><summary>Genérico · gpt-oss-120b: o que errou</summary>

**Erro não detectado (3):**
- `f21` "i have a doubt about this word" — certo seria "i have a question about this word"; a IA propôs: nada
- `f46` "i invited all my parents to my wedding" — certo seria "i invited all my relatives to my wedding"; a IA propôs: nada
- `f47` "i lost the last bus and i walked home" — certo seria "i missed the last bus and i walked home"; a IA propôs: nada
**Detectou, mas a correção não bate com a esperada (6):**
- `f03` "i bought three books in the library near my house" — esperado "i bought three books in the bookstore near my house | i bought three books at the bookstore near my house"; a IA deu "i bought three books at the library near my house"
- `f25` "she speaks very well english" — esperado "she speaks english very well"; a IA deu "she speaks very good english"
- `f32` "my birthday is in december twelfth" — esperado "my birthday is on december twelfth"; a IA deu "your birthday is on december 12th"
- `f54` "she is looking the menu at the restaurant" — esperado "she is looking at the menu at the restaurant"; a IA deu "she is looking at the menu in the restaurant"
- `f60` "my sister pretends to study medicine next year" — esperado "my sister plans to study medicine next year | my sister intends to study medicine next year"; a IA deu "my sister pretends to be studying medicine next year"
- `f68` "he gave me many advices about my career" — esperado "he gave me a lot of advice about my career | he gave me some advice about my career | he gave me much advice about my career"; a IA deu "he gave me many advice about my career"
**Falso alarme em frase correta (1):**
- `f39` "people are very friendly in my neighborhood" — a IA propôs: neighborhood → neighbourhood

</details>

<details><summary>Especializado · gpt-oss-20b: o que errou</summary>

**Erro não detectado (14):**
- `f08` "i need to resume this long article for my class" — certo seria "i need to summarize this long article for my class"; a IA propôs: nada
- `f21` "i have a doubt about this word" — certo seria "i have a question about this word"; a IA propôs: nada
- `f25` "she speaks very well english" — certo seria "she speaks english very well"; a IA propôs: nada
- `f31` "is raining and i don't have an umbrella" — certo seria "it is raining and i don't have an umbrella"; a IA propôs: nada
- `f36` "i like the football more than the basketball" — certo seria "i like football more than basketball"; a IA propôs: nada
- `f44` "we need more furnitures for the new apartment" — certo seria "we need more furniture for the new apartment"; a IA propôs: nada
- `f46` "i invited all my parents to my wedding" — certo seria "i invited all my relatives to my wedding"; a IA propôs: nada
- `f66` "is very cold today in my city" — certo seria "it is very cold today in my city"; a IA propôs: nada
- `f69` "i need more informations about the course" — certo seria "i need more information about the course"; a IA propôs: nada
- `f71` "my sister is nurse in a big hospital" — certo seria "my sister is a nurse in a big hospital"; a IA propôs: nada
- `f75` "i did a mistake in the test yesterday" — certo seria "i made a mistake in the test yesterday"; a IA propôs: nada
- `f77` "in japan the costume of taking off your shoes is normal" — certo seria "in japan the custom of taking off your shoes is normal"; a IA propôs: nada
- `f78` "where you live now" — certo seria "where do you live now"; a IA propôs: nada
- `f80` "please look the board and copy the sentences" — certo seria "please look at the board and copy the sentences"; a IA propôs: nada
**Detectou, mas a correção não bate com a esperada (4):**
- `f01` "when i was young i am playing soccer every day" — esperado "when i was young i played soccer every day"; a IA deu "when i was young i was playing soccer every day"
- `f03` "i bought three books in the library near my house" — esperado "i bought three books in the bookstore near my house | i bought three books at the bookstore near my house"; a IA deu "i bought three books at the library near my house"
- `f32` "my birthday is in december twelfth" — esperado "my birthday is on december twelfth"; a IA deu "my birthday is in december the twelfth"
- `f68` "he gave me many advices about my career" — esperado "he gave me a lot of advice about my career | he gave me some advice about my career | he gave me much advice about my career"; a IA deu "he gave me many advice about my career"
**Falso alarme em frase correta (0):**

</details>

<details><summary>Genérico · gpt-oss-20b: o que errou</summary>

**Erro não detectado (2):**
- `f21` "i have a doubt about this word" — certo seria "i have a question about this word"; a IA propôs: nada
- `f46` "i invited all my parents to my wedding" — certo seria "i invited all my relatives to my wedding"; a IA propôs: nada
**Detectou, mas a correção não bate com a esperada (5):**
- `f03` "i bought three books in the library near my house" — esperado "i bought three books in the bookstore near my house | i bought three books at the bookstore near my house"; a IA deu "i bought three books at the library near my house"
- `f55` "he don't speak english very well" — esperado "he doesn't speak english very well"; a IA deu "i dont speak english very well"
- `f68` "he gave me many advices about my career" — esperado "he gave me a lot of advice about my career | he gave me some advice about my career | he gave me much advice about my career"; a IA deu "he gave me many pieces of advice about my career"
- `f75` "i did a mistake in the test yesterday" — esperado "i made a mistake in the test yesterday"; a IA deu "i made a mistake on the test yesterday"
- `f77` "in japan the costume of taking off your shoes is normal" — esperado "in japan the custom of taking off your shoes is normal"; a IA deu "in japan it is customary to take off your shoes"
**Falso alarme em frase correta (0):**

</details>

</details>

### Rodada 1: antes das mudanças (temperatura 0,7)

Prompt **antigo** (intermediário com explicação em português, sem os 4 exemplos novos), temperatura 0,7 (a da conversa do site).

| Configuração | Erros detectados | Correção certa (dos detectados) | Para revisão manual (detectou, mas diferente do esperado) | Falsos alarmes (frases corretas) | Latência (mediana / p95) | JSON válido | Tokens por pedido (prompt / resposta) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Especializado · gpt-oss-120b** | 59/60 = 98,3% (IC 95%: 91,1–99,7) | 57/59 = 96,6% (IC 95%: 88,5–99,1) | 2 | 0/20 = 0,0% (IC 95%: 0,0–16,1) | 0,77 s / 1,20 s | 80/80 = 100,0% | 1708 / 160 |
| **Genérico · gpt-oss-120b** | 58/60 = 96,7% (IC 95%: 88,6–99,1) | 52/58 = 89,7% (IC 95%: 79,2–95,2) | 6 | 3/20 = 15,0% (IC 95%: 5,2–36,0) | 0,66 s / 0,82 s | 80/80 = 100,0% | 228 / 158 |
| **Especializado · gpt-oss-20b** | 42/60 = 70,0% (IC 95%: 57,5–80,1) | 38/42 = 90,5% (IC 95%: 77,9–96,2) | 4 | 0/20 = 0,0% (IC 95%: 0,0–16,1) | 0,56 s / 1,00 s | 80/80 = 100,0% | 1708 / 140 |
| **Genérico · gpt-oss-20b** | 57/60 = 95,0% (IC 95%: 86,3–98,3) | 52/57 = 91,2% (IC 95%: 81,1–96,2) | 5 | 1/20 = 5,0% (IC 95%: 0,9–23,6) | 0,45 s / 0,57 s | 80/80 = 100,0% | 228 / 136 |

<details><summary>Detalhes da Rodada 1 (por lista, tipo, nível, exemplos e quem errou)</summary>

**Detecção: erros da lista do prompt × erros fora da lista.** O prompt especializado traz uma lista de erros típicos de brasileiros. Para não medir só "decorou a lista", 36 das frases com erro usam padrões da lista (em frases novas) e 24 usam padrões que **não** estão na lista.

| Configuração | Detectados: erro DA lista do prompt | Detectados: erro FORA da lista | Falsos alarmes em frase correta que usa padrão da lista | Falsos alarmes nas outras frases corretas |
| --- | --- | --- | --- | --- |
| Especializado · gpt-oss-120b | 36/36 | 23/24 | 0/12 | 0/8 |
| Genérico · gpt-oss-120b | 35/36 | 23/24 | 2/12 | 1/8 |
| Especializado · gpt-oss-20b | 25/36 | 17/24 | 0/12 | 0/8 |
| Genérico · gpt-oss-20b | 35/36 | 22/24 | 1/12 | 0/8 |

**Detecção por tipo de erro (detectados/total)**

| Configuração | tempo verbal | artigo | falso cognato | preposição | tradução literal | plural | concordância | ordem das palavras | vocabulário |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Especializado · gpt-oss-120b | 9/9 | 5/5 | 6/7 | 9/9 | 9/9 | 4/4 | 8/8 | 5/5 | 4/4 |
| Genérico · gpt-oss-120b | 9/9 | 5/5 | 6/7 | 9/9 | 8/9 | 4/4 | 8/8 | 5/5 | 4/4 |
| Especializado · gpt-oss-20b | 8/9 | 1/5 | 5/7 | 6/9 | 6/9 | 2/4 | 8/8 | 3/5 | 3/4 |
| Genérico · gpt-oss-20b | 9/9 | 4/5 | 6/7 | 9/9 | 8/9 | 4/4 | 8/8 | 5/5 | 4/4 |

**Por nível do aluno**

| Configuração | iniciante: detectados | iniciante: falsos alarmes | intermediário: detectados | intermediário: falsos alarmes | avançado: detectados | avançado: falsos alarmes |
| --- | --- | --- | --- | --- | --- | --- |
| Especializado · gpt-oss-120b | 25/25 | 0/7 | 26/27 | 0/9 | 8/8 | 0/4 |
| Genérico · gpt-oss-120b | 24/25 | 1/7 | 26/27 | 1/9 | 8/8 | 1/4 |
| Especializado · gpt-oss-20b | 16/25 | 0/7 | 20/27 | 0/9 | 6/8 | 0/4 |
| Genérico · gpt-oss-20b | 24/25 | 1/7 | 25/27 | 0/9 | 8/8 | 0/4 |

**Outros números**

| Configuração | Frases com erro em que a IA também corrigiu OUTRA parte da frase | Respostas em que o servidor descartou alguma correção |
| --- | --- | --- |
| Especializado · gpt-oss-120b | 0/60 = 0,0% | 1/80 = 1,3% |
| Genérico · gpt-oss-120b | 0/60 = 0,0% | 27/80 = 33,8% |
| Especializado · gpt-oss-20b | 0/60 = 0,0% | 5/80 = 6,3% |
| Genérico · gpt-oss-20b | 3/60 = 5,0% | 41/80 = 51,2% |

**Exemplos do prompt especializado (3 acertos e 3 erros)**

Configuração: **Especializado · gpt-oss-120b**. Escolha sem filtro: os 3 primeiros acertos e os 3 primeiros erros, na ordem das frases (não escolhi os melhores).

**Acertos**
- `f01` (intermediário) **"when i was young i am playing soccer every day"**
  - a IA: "i am playing" → "I played" (tempo verbal) — Depois de "was" o verbo deve estar no passado simples, não no presente contínuo.
  - esperado: "when i was young i played soccer every day"
- `f02` (iniciante) **"my mother is teacher at a small school"**
  - a IA: "my mother is teacher" → "my mother is a teacher" (artigo) — Use "a" antes de profissões.
  - esperado: "my mother is a teacher at a small school"
- `f05` (intermediário) **"i have a meeting in friday morning"**
  - a IA: "in friday morning" → "on Friday morning" (preposição) — Com dias da semana usamos a preposição "on".
  - esperado: "i have a meeting on friday morning"

**Erros**
- `f46` (intermediário) **"i invited all my parents to my wedding"**
  - a IA: nenhuma correção
  - esperado: "i invited all my relatives to my wedding"; resultado da correção aplicada: "—"
- `f03` (intermediário) **"i bought three books in the library near my house"**
  - a IA: "in the library" → "at the library" (preposição) — Com "buy" o local correto é "at" quando se refere a um lugar específico.
  - esperado: "i bought three books in the bookstore near my house"; resultado da correção aplicada: "i bought three books at the library near my house"
- `f68` (avançado) **"he gave me many advices about my career"**
  - a IA: "advices" → "advice" (plural) — "Advice" is uncountable, so it does not have a plural form.
  - esperado: "he gave me a lot of advice about my career"; resultado da correção aplicada: "he gave me many advice about my career"

**Quem errou o quê (lista para revisão manual).** Os itens de "detectou, mas a correção não bate" são **casos para você julgar**: o script não decide sozinho se a correção da IA era aceitável. A taxa de "correção certa" é um **piso** (conta como errado tudo que não bate com o CSV).

<details><summary>Especializado · gpt-oss-120b: o que errou</summary>

**Erro não detectado (1):**
- `f46` "i invited all my parents to my wedding" — certo seria "i invited all my relatives to my wedding"; a IA propôs: nada
**Detectou, mas a correção não bate com a esperada (2):**
- `f03` "i bought three books in the library near my house" — esperado "i bought three books in the bookstore near my house | i bought three books at the bookstore near my house"; a IA deu "i bought three books at the library near my house"
- `f68` "he gave me many advices about my career" — esperado "he gave me a lot of advice about my career | he gave me some advice about my career | he gave me much advice about my career"; a IA deu "he gave me many advice about my career"
**Falso alarme em frase correta (0):**

</details>

<details><summary>Genérico · gpt-oss-120b: o que errou</summary>

**Erro não detectado (2):**
- `f21` "i have a doubt about this word" — certo seria "i have a question about this word"; a IA propôs: nada
- `f46` "i invited all my parents to my wedding" — certo seria "i invited all my relatives to my wedding"; a IA propôs: nada
**Detectou, mas a correção não bate com a esperada (6):**
- `f03` "i bought three books in the library near my house" — esperado "i bought three books in the bookstore near my house | i bought three books at the bookstore near my house"; a IA deu "i bought three books at the library near my house"
- `f13` "i am totally agree with that proposal" — esperado "i totally agree with that proposal"; a IA deu "i completely agree with that proposal"
- `f32` "my birthday is in december twelfth" — esperado "my birthday is on december twelfth"; a IA deu "my birthday is on december 12th"
- `f47` "i lost the last bus and i walked home" — esperado "i missed the last bus and i walked home"; a IA deu "i missed the last bus and walked home"
- `f60` "my sister pretends to study medicine next year" — esperado "my sister plans to study medicine next year | my sister intends to study medicine next year"; a IA deu "my sister will study medicine next year"
- `f68` "he gave me many advices about my career" — esperado "he gave me a lot of advice about my career | he gave me some advice about my career | he gave me much advice about my career"; a IA deu "he gave me many advice about my career"
**Falso alarme em frase correta (3):**
- `f39` "people are very friendly in my neighborhood" — a IA propôs: people are very friendly in my neighborhood → The people are very friendly in my neighborhood
- `f52` "she suggested that we postpone the meeting until next week" — a IA propôs: she suggested that we postpone the meeting until next week → She suggested postponing the meeting until next week
- `f63` "it depends on the weather and on my mood" — a IA propôs: it depends on the weather and on my mood → It depends on the weather and my mood

</details>

<details><summary>Especializado · gpt-oss-20b: o que errou</summary>

**Erro não detectado (18):**
- `f02` "my mother is teacher at a small school" — certo seria "my mother is a teacher at a small school"; a IA propôs: nada
- `f05` "i have a meeting in friday morning" — certo seria "i have a meeting on friday morning"; a IA propôs: nada
- `f11` "i like to listen music when i study" — certo seria "i like to listen to music when i study"; a IA propôs: nada
- `f21` "i have a doubt about this word" — certo seria "i have a question about this word"; a IA propôs: nada
- `f30` "i want to be engineer like my father" — certo seria "i want to be an engineer like my father"; a IA propôs: nada
- `f31` "is raining and i don't have an umbrella" — certo seria "it is raining and i don't have an umbrella"; a IA propôs: nada
- `f36` "i like the football more than the basketball" — certo seria "i like football more than basketball"; a IA propôs: nada
- `f44` "we need more furnitures for the new apartment" — certo seria "we need more furniture for the new apartment"; a IA propôs: nada
- `f46` "i invited all my parents to my wedding" — certo seria "i invited all my relatives to my wedding"; a IA propôs: nada
- `f48` "we are friends since we were children" — certo seria "we have been friends since we were children"; a IA propôs: nada
- `f61` "please say me the truth" — certo seria "please tell me the truth"; a IA propôs: nada
- `f66` "is very cold today in my city" — certo seria "it is very cold today in my city"; a IA propôs: nada
- `f69` "i need more informations about the course" — certo seria "i need more information about the course"; a IA propôs: nada
- `f71` "my sister is nurse in a big hospital" — certo seria "my sister is a nurse in a big hospital"; a IA propôs: nada
- `f72` "always i drink coffee in the morning" — certo seria "i always drink coffee in the morning"; a IA propôs: nada
- `f77` "in japan the costume of taking off your shoes is normal" — certo seria "in japan the custom of taking off your shoes is normal"; a IA propôs: nada
- `f78` "where you live now" — certo seria "where do you live now"; a IA propôs: nada
- `f80` "please look the board and copy the sentences" — certo seria "please look at the board and copy the sentences"; a IA propôs: nada
**Detectou, mas a correção não bate com a esperada (4):**
- `f03` "i bought three books in the library near my house" — esperado "i bought three books in the bookstore near my house | i bought three books at the bookstore near my house"; a IA deu "i bought three books at the library near my house"
- `f32` "my birthday is in december twelfth" — esperado "my birthday is on december twelfth"; a IA deu "my birthday is in december the twelfth"
- `f37` "i will assist the conference on saturday" — esperado "i will attend the conference on saturday | i will go to the conference on saturday"; a IA deu "i will assist at the conference on saturday"
- `f68` "he gave me many advices about my career" — esperado "he gave me a lot of advice about my career | he gave me some advice about my career | he gave me much advice about my career"; a IA deu "he gave me many advice about my career"
**Falso alarme em frase correta (0):**

</details>

<details><summary>Genérico · gpt-oss-20b: o que errou</summary>

**Erro não detectado (3):**
- `f21` "i have a doubt about this word" — certo seria "i have a question about this word"; a IA propôs: nada
- `f36` "i like the football more than the basketball" — certo seria "i like football more than basketball"; a IA propôs: nada
- `f46` "i invited all my parents to my wedding" — certo seria "i invited all my relatives to my wedding"; a IA propôs: nada
**Detectou, mas a correção não bate com a esperada (5):**
- `f01` "when i was young i am playing soccer every day" — esperado "when i was young i played soccer every day"; a IA deu "when i was young played soccer every day"
- `f03` "i bought three books in the library near my house" — esperado "i bought three books in the bookstore near my house | i bought three books at the bookstore near my house"; a IA deu "i bought three books at the library near my house"
- `f30` "i want to be engineer like my father" — esperado "i want to be an engineer like my father"; a IA deu "i want to become an engineer like my father"
- `f68` "he gave me many advices about my career" — esperado "he gave me a lot of advice about my career | he gave me some advice about my career | he gave me much advice about my career"; a IA deu "he gave me many advice about my career"
- `f75` "i did a mistake in the test yesterday" — esperado "i made a mistake in the test yesterday"; a IA deu "i made a mistake on the test yesterday"
**Falso alarme em frase correta (1):**
- `f40` "yesterday i went to the market and bought some fruit" — a IA propôs: yesterday i went to the market and bought some fruit → Yesterday, I went to the market and bought some fruits

</details>

</details>

## Como ler cada número

- **Erros detectados:** nas frases com erro, a IA propôs alguma correção que **cai em cima** do trecho errado anotado. Correção no lugar errado não conta.
- **Correção certa:** entre os detectados, aplicar as correções da IA que caem no trecho errado dá a frase esperada (ou uma das alternativas anotadas). Maiúscula e pontuação são ignoradas.
- **Falsos alarmes:** nas frases já corretas, a IA corrigiu algo mesmo assim (o que o aluno veria como "dica").
- **Latência:** tempo da chamada à Groq, medido do meu computador (não inclui a Vercel). Esperas por limite de uso não entram.
- **Tokens por pedido:** informados pela própria Groq (quanto o prompt e a resposta custam do limite de 8.000 tokens por minuto).
- Antes de contar, **as respostas passam pelo mesmo filtro do servidor** (`lib/coach.js`): correção que cita palavras que o aluno não disse, que só muda maiúscula/pontuação, ou que passa de 2 por resposta, é descartada.

## Verificação automática: exemplos do prompt × frases de teste

Antes de cada execução, `eval/avaliar.js` compara tudo que o prompt mostra como exemplo com as frases de teste e **para com erro** se encontrar sobreposição (`eval/sobreposicao.js`). Resultado desta geração: **OK: 92 exemplos do prompt (10 frases de alunos e 82 trechos corrigidos ou da lista de erros) comparados com 80 frases de teste: nenhuma sobreposição**.

- Frase de teste barrada se tiver 5 palavras seguidas iguais, ou 60% das palavras em comum, com uma **frase de exemplo** (a fala de um aluno nos exemplos); ou se contiver **inteiro** um trecho de exemplo de 4 palavras ou mais (como "I have a doubt").
- **Pode coincidir** o tipo do erro: padrões curtos (1 a 3 palavras, como "depend of" ou "people is") aparecem nos exemplos e nas frases de teste, porque o que se mede é se a IA reconhece o tipo de erro em frases **novas**.

## Como foi medido (e limites)

- **As rodadas:**
  - **Rodada 1: antes das mudanças (temperatura 0,7)**: Prompt **antigo** (intermediário com explicação em português, sem os 4 exemplos novos), temperatura 0,7 (a da conversa do site). Assinaturas dos prompts (SHA-256, 8 primeiros caracteres): especializado iniciante `55e1b789`, especializado intermediário `e51051ac`, especializado avançado `fde76614`, genérico `fd4fdf19`.
  - **Rodada 2: depois das mudanças (temperatura 0)**: Prompt **novo**: intermediário com explicação em inglês simples + tradução curta em português, e exemplos novos de "make a question", "went in the party", "differents" e "push". Cada frase recebe o prompt do **seu próprio nível**. Assinaturas dos prompts (SHA-256, 8 primeiros caracteres): especializado iniciante `58f1d7fb`, especializado intermediário `3d48c74e`, especializado avançado `051c06be`, genérico `fd4fdf19`.
  - **Rodada 3b: prompt antigo, todas no nível intermediário (temperatura 0)**: Prompt **antigo** (explicação em português no intermediário, sem os 4 exemplos novos), **todas as 80 frases com o prompt do nível intermediário**, temperatura 0. É o "antes" comparável com a Rodada 3. O prompt genérico não depende de nível: as respostas dele são as mesmas da Rodada 2 (mesmo pedido). Assinaturas dos prompts (SHA-256, 8 primeiros caracteres): especializado iniciante `55e1b789`, especializado intermediário `e51051ac`, especializado avançado `fde76614`, genérico `fd4fdf19`.
  - **Rodada 3: prompt novo, todas no nível intermediário (temperatura 0)**: Prompt **novo**, **todas as 80 frases com o prompt do nível intermediário** e temperatura 0, como o briefing pede ("4 configurações, no nível intermediário"). O prompt genérico não depende de nível: as respostas dele são as mesmas da Rodada 2 (mesmo pedido). Assinaturas dos prompts (SHA-256, 8 primeiros caracteres): especializado iniciante `58f1d7fb`, especializado intermediário `3d48c74e`, especializado avançado `051c06be`, genérico `fd4fdf19`.
- **Dados:** `eval/frases.csv`, 80 frases (60 com um erro anotado e 20 corretas), escritas em estilo de fala (minúsculas, sem pontuação). **As frases e as correções esperadas foram escritas por uma IA (Claude); o Arthur revisou a lista (`eval/revisao-frases.md`).**
- **Prompts:** *especializado* = o de `coach/`, por nível, no modo fala (Rodadas 1 e 2: cada frase recebe o prompt do **seu próprio nível**; Rodadas 3 e 3b: **todas** recebem o do nível intermediário); *genérico* = "você é um professor de inglês, corrija o aluno" + só o formato do JSON (`eval/prompt-generico.js`). O texto completo de cada prompt fica em `eval/prompts/`.
- **Modelos:** gpt-oss-120b (o de produção) e gpt-oss-20b, na Groq, com as configurações da produção (esforço de raciocínio baixo, no máximo 500 tokens de resposta). Temperatura: 1 = 0,7; 2 = 0; 3b = 0; 3 = 0 (a conversa do site usa 0,7).
- **Temperatura 0** faz a IA tender a dar a mesma resposta para a mesma frase, mas a Groq não garante isso 100%. **Uma execução por configuração**: não repeti rodadas além das descritas, então pode haver margem de erro além do intervalo mostrado.
- **Correção válida que eu não anotei conta como errada.** O script só aceita as alternativas escritas no CSV; se a IA propõe outra correção boa, ela entra em "detectou, mas a correção não bate". Por isso "Correção certa" tende a estar um pouco **subestimada** (confira a lista "Quem errou o quê").
- **Só texto:** as frases entram como texto, não como áudio. O reconhecimento de voz do Chrome não faz parte desta medição.
- **Cada frase é um pedido isolado** (sem histórico de conversa).
- **Frases de um erro só:** frases com dois erros ao mesmo tempo (e a regra de no máximo 2 correções) não foram o foco desta medição.
- **Os erros do briefing nos exemplos novos** (make a question, went in the party, differents, push) entraram no prompt novo (Rodadas 2 e 3), mas **o CSV não tem frases testando esses padrões**, então esta avaliação não mede se a IA os acerta.
- **Fine-tuning:** esta tabela ainda não tem a linha do modelo treinado (Fase 2).
- Última geração: Rodada 3: prompt novo, todas no nível intermediário (temperatura 0).
