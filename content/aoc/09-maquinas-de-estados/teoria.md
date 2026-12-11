Uma **máquina de estados finitos** (FSM) descreve um circuito sequencial pelo comportamento: em que **estado**
ele está, para qual estado vai com cada entrada e qual saída produz. Semáforos, controladores de elevador, o
controle de um processador multiciclo e o reconhecimento de uma senha são máquinas de estados.

## As partes

- um conjunto finito de **estados** (um deles é o **inicial**, marcado com a seta que vem do nada);
- as **entradas** possíveis (aqui, bits como `0` e `1`);
- as **transições**: do estado X, com a entrada e, vai para Y;
- as **saídas**.

Desenhamos um **diagrama** (estados são círculos, transições são setas com a entrada) ou uma **tabela de
transição** (uma linha por estado, uma coluna por entrada). São a mesma informação: no editor abaixo, mudar a
tabela muda o diagrama.

## Moore e Mealy

- Na máquina de **Moore**, a saída depende só do **estado** (escrita dentro do círculo).
- Na de **Mealy**, a saída depende do estado **e da entrada**: fica na seta, como `1/0` ("com entrada 1, sai 0").

Mealy costuma precisar de menos estados e reage na hora; Moore tem a saída mais estável (só muda junto com o
estado, no clock).

:::fsm
Um **detector de "11"** (Moore): a saída é 1 quando as duas últimas entradas foram 1. Digite uma sequência em
"Simular" e acompanhe os estados; arraste os círculos; mude a tabela.
```fsm
moore
entradas 0 1
estado A 0 @ 70,130
estado B 0 @ 200,130
estado C 1 @ 330,130
inicio A
A 0 -> A
A 1 -> B
B 0 -> A
B 1 -> C
C 0 -> A
C 1 -> C
```
:::

Os estados guardam **o que importa do passado**: aqui, `A` = "a última entrada não foi 1", `B` = "vi um 1", `C` =
"vi dois ou mais 1 seguidos". Projetar uma FSM é decidir o que cada estado precisa lembrar.

:::fsm
O mesmo detector como **Mealy**: a saída sai na transição. Bastam dois estados.
```fsm
mealy
entradas 0 1
estado A @ 100,130
estado B @ 300,130
inicio A
A 0 -> A / 0
A 1 -> B / 0
B 0 -> A / 0
B 1 -> B / 1
```
:::

:::quiz
Uma máquina deve dizer se a quantidade de 1 recebidos até agora é par. Quantos estados ela precisa, no mínimo?
- [ ] 1
- [x] 2
- [ ] 3
- [ ] Um por entrada recebida
---
Ela só precisa lembrar "par" ou "ímpar": cada 1 troca de estado e cada 0 mantém. Não importa quantos chegaram.
:::

## Da máquina ao circuito

Para virar hardware, cada estado recebe um código em bits (com 3 estados, 2 bits), guardado num registrador de
flip-flops. A tabela de transição vira uma tabela-verdade: `(estado atual, entrada) → próximo estado`, simplificada
com mapas de Karnaugh como no tópico 6. A saída é outra função combinacional. No próximo bloco da AOC (Verilog),
você escreve a FSM direto em SystemVerilog com `always_ff` e `case`.

:::nota Como a correção compara máquinas
Nos exercícios, sua máquina não precisa ter os mesmos nomes nem o mesmo número de estados da solução: a correção
testa o **comportamento** (as saídas para todas as sequências de entradas) e, se errar, mostra a menor sequência
em que as saídas diferem.
:::
