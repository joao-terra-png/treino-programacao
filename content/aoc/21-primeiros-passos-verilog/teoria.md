Até aqui você descreveu circuitos com portas desenhadas e expressões. Nos labs, o circuito é **escrito** numa
linguagem de descrição de hardware (HDL): **SystemVerilog**, a versão moderna do Verilog. O código não "roda"
linha por linha como um programa: ele **descreve fios e portas** que existem todos ao mesmo tempo. O Quartus (no
laboratório) ou o Yosys (no simulador) transformam a descrição num circuito.

## Módulos e portas

Tudo fica dentro de um **módulo**, com uma lista de **portas** (as entradas e saídas). Nos labs, o módulo
principal se chama `top` e as portas têm os nomes dos pinos da placa DE0-CV:

| porta | o que é |
|---|---|
| `SW[9:0]` | as 10 chaves (1 = para cima) |
| `KEY[3:0]` | os 4 botões, **ativos em 0** (apertado = 0) |
| `LEDR[9:0]` | os 10 LEDs vermelhos (1 = aceso) |
| `HEX0` … `HEX5` | os 6 displays de 7 segmentos, **ativos em 0** |
| `CLOCK_50` | o clock de 50 MHz |

```verilog
module top(
  input  logic [9:0] SW,     // 10 fios de entrada: SW[9] ... SW[0]
  output logic [9:0] LEDR);  // 10 fios de saída

  assign LEDR = SW;          // cada LED ligado à sua chave

endmodule
```

- `logic [9:0]` é um **barramento** de 10 bits, numerados de 9 (o mais significativo) a 0.
- `assign` liga uma saída a uma expressão **para sempre**: se a chave muda, o LED muda junto. Não é uma
  atribuição que acontece uma vez, é um fio.
- Uma porta que o top não declara simplesmente não existe na placa (o simulador não a desenha).

:::placa
Rode na placa e mexa nas chaves (clique nelas, ou use as teclas 0–9). Depois troque o `assign` por
`assign LEDR = ~SW;` e rode de novo.
```verilog
module top(
  input  logic [9:0] SW,
  output logic [9:0] LEDR);

  assign LEDR = SW;

endmodule
```
:::

## Bits, faixas e operadores

Um bit é `SW[3]`; uma faixa é `SW[3:0]` (4 bits). Os operadores são os de C, mas bit a bit:

| operador | significado | exemplo |
|---|---|---|
| `~` | NÃO (inverte cada bit) | `~SW[0]` |
| `&` `\|` `^` | E, OU, OU exclusivo | `SW[0] & SW[1]` |
| `+` `-` | soma e subtração (sem sinal) | `SW[3:0] + SW[7:4]` |
| `{a, b}` | **concatenação**: junta bits | `{SW[0], SW[1]}` tem 2 bits |
| `{4{x}}` | repetição | `{4{SW[0]}}` = 4 cópias |
| `==` `!=` `<` | comparação (dá 1 bit) | `SW[3:0] == 4'd9` |

Constantes têm tamanho e base: `4'b1010` (4 bits, binário), `8'hFF` (8 bits, hexa), `10'd5` (10 bits, decimal).

:::placa
Cada LED mostra uma porta lógica das chaves SW1 e SW0. Confira a tabela-verdade mexendo nas duas chaves.
```verilog
module top(
  input  logic [9:0] SW,
  output logic [9:0] LEDR);

  assign LEDR[0] = SW[0] & SW[1];   // E
  assign LEDR[1] = SW[0] | SW[1];   // OU
  assign LEDR[2] = SW[0] ^ SW[1];   // OU exclusivo
  assign LEDR[3] = ~(SW[0] & SW[1]);// NÃO-E (NAND)
  assign LEDR[9:4] = 6'b0;          // o resto apagado

endmodule
```
:::

:::erro-comum Esquecer de ligar uma saída
Uma saída sem `assign` fica com valor indefinido no Quartus (e 0 no simulador). Se o LED "não faz nada", confira
se você ligou **todos** os bits: `assign LEDR[9:4] = 0;` apaga os que sobram.
:::

:::erro-comum Tamanhos diferentes
`assign LEDR = SW[3:0];` liga 4 bits a 10: os 6 de cima viram 0 (o Yosys completa com zeros). Na soma,
`SW[3:0] + SW[7:4]` tem 4 bits nos operandos, mas o resultado cabe em 5: atribuindo a `LEDR[4:0]`, o "vai um"
aparece no LEDR4.
:::

:::quiz
Qual o valor de `{SW[1:0], 2'b00}` quando `SW[1:0] = 2'b11`?
- [ ] `4'b0011`
- [x] `4'b1100`
- [ ] `2'b11`
- [ ] `4'b1111`
---
A concatenação põe o primeiro item à esquerda (bits mais significativos): `11` seguido de `00`. É o mesmo que
deslocar 2 bits para a esquerda.
:::

:::quiz
Num módulo com `assign LEDR[0] = SW[0];` e depois `assign LEDR[0] = SW[1];`, o que acontece?
- [ ] O LED segue SW1, porque a última linha vence
- [ ] O LED segue SW0, porque a primeira linha vence
- [x] É um erro: dois fios ligados à mesma saída
---
Em hardware não há "ordem": as duas linhas existem ao mesmo tempo, como dois fios soldados no mesmo LED. O
Yosys acusa *multiple drivers*.
:::

## Como os exercícios são corrigidos

O simulador da DE0-CV roda **vetores de teste**: põe as chaves numa posição, espera alguns ciclos de clock (nos
circuitos sem clock, nenhum) e confere os LEDs e os displays. Use **Rodar na placa** para experimentar à mão,
**Testar** para os vetores do enunciado e **Enviar** para todos (inclusive os ocultos). **⇩ .zip do lab** baixa a
pasta com o projeto do Quartus para gravar na placa de verdade.
