# Revisão das 80 frases da avaliação

**Este arquivo é para você conferir.** As frases e as correções esperadas foram escritas por uma IA (Claude), e a nota do coach depende de elas estarem certas.

Para cada linha, pergunte:
1. A frase tem **mesmo** esse erro, e é um erro que brasileiros cometem?
2. A coluna "como fica certo" está correta? Falta alguma **outra correção boa** que deveria ser aceita? (Se faltar, a IA é marcada como errada sem merecer.)
3. As frases corretas estão mesmo corretas e naturais?

Se achar algo, me diga o id (por exemplo "f46: aceitar também X"). Eu ajusto o `eval/frases.csv` e refaço a conta.

## 60 frases com um erro

| id | nível | frase (o erro em **negrito**) | como fica certo (alternativas separadas por " \| ") | tipo | padrão está na lista do prompt? |
| --- | --- | --- | --- | --- | --- |
| f01 | intermediário | when i was young i **am playing** soccer every day | when i was young i played soccer every day | tempo verbal | não |
| f02 | iniciante | my mother **is teacher** at a small school | my mother is a teacher at a small school | artigo | sim |
| f03 | intermediário | i bought three books **in the library** near my house | i bought three books in the bookstore near my house \| i bought three books at the bookstore near my house | falso cognato | não |
| f05 | intermediário | i have a meeting **in friday morning** | i have a meeting on friday morning | preposição | sim |
| f06 | intermediário | i **pretend to buy** a new car next month | i plan to buy a new car next month \| i intend to buy a new car next month | falso cognato | sim |
| f07 | avançado | we **discussed about** the new project yesterday | we discussed the new project yesterday | preposição | não |
| f08 | avançado | i need to **resume this long article** for my class | i need to summarize this long article for my class \| i need to sum up this long article for my class | falso cognato | não |
| f09 | iniciante | my brother **has ten years** | my brother is ten years old | tradução literal | sim |
| f10 | intermediário | it **depends of** the weather tomorrow | it depends on the weather tomorrow | preposição | sim |
| f11 | iniciante | i like to **listen music** when i study | i like to listen to music when i study | preposição | sim |
| f13 | avançado | i **am totally agree** with that proposal | i totally agree with that proposal | tradução literal | sim |
| f14 | intermediário | if i **will have** time tomorrow i will call you | if i have time tomorrow i will call you | tempo verbal | não |
| f15 | intermediário | i **make my homework** every night after dinner | i do my homework every night after dinner | tradução literal | não |
| f16 | iniciante | i have **two sister** and one brother | i have two sisters and one brother | plural | não |
| f17 | iniciante | i **am agree** with my teacher | i agree with my teacher | tradução literal | sim |
| f19 | iniciante | after work i **go to home** by bus | after work i go home by bus | preposição | sim |
| f21 | iniciante | i **have a doubt** about this word | i have a question about this word | tradução literal | sim |
| f22 | iniciante | i **didn't went** to school yesterday | i didn't go to school yesterday | tempo verbal | não |
| f23 | iniciante | the **people at my school is** very kind | the people at my school are very kind | concordância | sim |
| f24 | intermediário | **he have** a lot of friends in this city | he has a lot of friends in this city | concordância | sim |
| f25 | iniciante | she speaks **very well english** | she speaks english very well | ordem das palavras | sim |
| f26 | intermediário | the **children plays** in the garden every afternoon | the children play in the garden every afternoon | concordância | não |
| f27 | intermediário | i go to university **by the bus** | i go to university by bus | artigo | não |
| f29 | iniciante | i **love very much this song** | i love this song very much | ordem das palavras | sim |
| f30 | iniciante | i want to **be engineer** like my father | i want to be an engineer like my father | artigo | sim |
| f31 | iniciante | **is raining** and i don't have an umbrella | it is raining and i don't have an umbrella \| it's raining and i don't have an umbrella | tradução literal | sim |
| f32 | iniciante | my birthday is **in december twelfth** | my birthday is on december twelfth | preposição | sim |
| f34 | intermediário | **there is many people** waiting outside | there are many people waiting outside | concordância | não |
| f36 | intermediário | i like **the football more than the basketball** | i like football more than basketball | artigo | não |
| f37 | avançado | i will **assist the conference** on saturday | i will attend the conference on saturday \| i will go to the conference on saturday | falso cognato | não |
| f38 | intermediário | i **live in this city since** 2015 | i have lived in this city since 2015 | tempo verbal | sim |
| f41 | intermediário | i am **very exciting** about the trip | i am very excited about the trip | vocabulário | não |
| f43 | intermediário | he is **a person very nice** | he is a very nice person | ordem das palavras | não |
| f44 | intermediário | we need more **furnitures** for the new apartment | we need more furniture for the new apartment | plural | não |
| f45 | intermediário | she is **married with** a doctor | she is married to a doctor | preposição | não |
| f46 | intermediário | i invited **all my parents** to my wedding | i invited all my relatives to my wedding \| i invited all my family to my wedding | falso cognato | não |
| f47 | intermediário | i **lost the last bus** and i walked home | i missed the last bus and i walked home | tradução literal | sim |
| f48 | avançado | we **are friends since** we were children | we have been friends since we were children | tempo verbal | sim |
| f49 | iniciante | my **brother have** two cats | my brother has two cats | concordância | sim |
| f50 | avançado | i **am waiting for you since one hour** | i have been waiting for you for one hour \| i have been waiting for you for an hour | tempo verbal | sim |
| f51 | intermediário | the film was **very bored** and i fell asleep | the film was very boring and i fell asleep | vocabulário | não |
| f54 | iniciante | she is **looking the menu** at the restaurant | she is looking at the menu at the restaurant | preposição | sim |
| f55 | iniciante | **he don't speak** english very well | he doesn't speak english very well | concordância | sim |
| f57 | intermediário | i **am working** here for three years | i have been working here for three years | tempo verbal | sim |
| f58 | intermediário | i **have thirty years** and i work in a bank | i am thirty years old and i work in a bank | tradução literal | sim |
| f60 | intermediário | my sister **pretends to study** medicine next year | my sister plans to study medicine next year \| my sister intends to study medicine next year | falso cognato | sim |
| f61 | iniciante | please **say me the truth** | please tell me the truth | vocabulário | não |
| f64 | iniciante | **she don't like** coffee in the morning | she doesn't like coffee in the morning | concordância | sim |
| f65 | iniciante | yesterday i **go** to the park with my dog | yesterday i went to the park with my dog | tempo verbal | sim |
| f66 | intermediário | **is very cold today** in my city | it is very cold today in my city \| it's very cold today in my city | tradução literal | sim |
| f68 | avançado | he gave me **many advices** about my career | he gave me a lot of advice about my career \| he gave me some advice about my career \| he gave me much advice about my career | plural | sim |
| f69 | intermediário | i need more **informations** about the course | i need more information about the course | plural | sim |
| f70 | iniciante | last night i **watch** a movie with my sister | last night i watched a movie with my sister | tempo verbal | sim |
| f71 | iniciante | my sister **is nurse** in a big hospital | my sister is a nurse in a big hospital | artigo | sim |
| f72 | intermediário | **always i drink** coffee in the morning | i always drink coffee in the morning | ordem das palavras | não |
| f74 | intermediário | the **people at this restaurant is** very rude | the people at this restaurant are very rude | concordância | sim |
| f75 | iniciante | i **did a mistake** in the test yesterday | i made a mistake in the test yesterday | vocabulário | não |
| f77 | avançado | in japan the **costume** of taking off your shoes is normal | in japan the custom of taking off your shoes is normal | falso cognato | não |
| f78 | iniciante | **where you live** now | where do you live now | ordem das palavras | não |
| f80 | iniciante | please **look the board** and copy the sentences | please look at the board and copy the sentences | preposição | sim |

## 20 frases corretas (servem para medir falso alarme)

| id | nível | frase (já está correta) | usa, certo, um padrão da lista? |
| --- | --- | --- | --- |
| f04 | intermediário | i would like to travel to canada next year if i save enough money | não |
| f12 | intermediário | when i was a child i used to play soccer every afternoon | não |
| f18 | iniciante | my favorite color is blue and my cat is white | não |
| f20 | avançado | despite the delay we managed to finish the report before the deadline | não |
| f28 | avançado | the more i practice the more confident i become | não |
| f33 | intermediário | my sister is a teacher and my brother is an engineer | sim |
| f35 | iniciante | i am twenty years old and i live in recife | sim |
| f39 | iniciante | people are very friendly in my neighborhood | sim |
| f40 | iniciante | yesterday i went to the market and bought some fruit | sim |
| f42 | intermediário | i agree with you about the new schedule | sim |
| f52 | avançado | she suggested that we postpone the meeting until next week | não |
| f53 | intermediário | i have been living here for three years | sim |
| f56 | intermediário | he told me that he had never been to brazil before | não |
| f59 | iniciante | she doesn't like coffee but she loves tea | sim |
| f62 | iniciante | i go home at six and then i cook dinner | sim |
| f63 | intermediário | it depends on the weather and on my mood | sim |
| f67 | iniciante | we have english class on tuesday and thursday | sim |
| f73 | intermediário | if i have time tomorrow i will call you | não |
| f76 | intermediário | i missed the last train and i took a taxi | sim |
| f79 | avançado | i actually enjoyed the movie more than i expected | sim |
