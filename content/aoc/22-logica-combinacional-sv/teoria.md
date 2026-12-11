Com `assign` dá para escrever qualquer circuito combinacional, mas uma tabela grande (como a do display de 7
segmentos) fica ilegível numa expressão só. Para isso existe o bloco **`always_comb`**: dentro dele você usa `if`
e `case` como num programa, e o Yosys transforma tudo em portas e multiplexadores.

## `always_comb`, `if` e `case`

```verilog
logic [3:0] y;

always_comb begin
  if (SW[9]) y = SW[7:4];   // SW9 = 1: a entrada de cima
  else       y = SW[3:0];   // SW9 = 0: a de baixo
end

assign LEDR[3:0] = y;
```

- Dentro do `always_comb` a atribuição é com `=` (atribuição **bloqueante**: vale a partir da linha seguinte).
- O que é atribuído dentro do bloco é declarado como `logic` antes, fora dele.
- O bloco descreve **um circuito**, não passos no tempo: quando uma entrada muda, a saída muda junto.

O `case` compara um valor com várias constantes, como o `switch` de C, mas **sem** `break` (só um ramo roda):

```verilog
always_comb begin
  case (SW[1:0])
    2'd0: y = SW[5:2];
    2'd1: y = ~SW[5:2];
    2'd2: y = 4'b0000;
    default: y = 4'b1111;   // todos os outros valores
  endcase
end
```

:::erro-comum Latch sem querer
Se algum caminho do `always_comb` **não** atribui a saída (um `if` sem `else`, um `case` sem `default`), o circuito
precisa "lembrar" o valor anterior: isso vira um *latch*, que não é combinacional. O Yosys avisa, e o
`always_comb` existe justamente para pegar esse erro. Regra prática: comece o bloco com um valor padrão
(`y = 4'b0;`) ou cubra todos os casos.
:::

## O display de 7 segmentos

Cada display tem 7 segmentos, `a` a `g`, ligados aos bits 0 a 6 da porta `HEX0` (e assim por diante). Na DE0-CV
eles são **ativos em 0**: o bit 0 acende o segmento.

```
   ─a─
  f   b
   ─g─
  e   c
   ─d─
```

Para mostrar um dígito, liste os segmentos acesos (`gfedcba`) e inverta. O "0" acende tudo menos o `g`:
`gfedcba = 0111111`, então `HEX0 = 7'b1000000`.

:::placa
Um decodificador incompleto: só mostra 0, 1 e 2. Complete o `case` com os outros dígitos (3 a F) e mexa nas
chaves SW3–SW0. A tabela dos segmentos acesos está no exercício "Decodificador de 7 segmentos".
```verilog
module top(
  input  logic [9:0] SW,
  output logic [9:0] LEDR,
  output logic [6:0] HEX0);

  assign LEDR = SW;

  always_comb begin
    case (SW[3:0])           //   gfedcba
      4'h0: HEX0 = 7'b1000000;
      4'h1: HEX0 = 7'b1111001;
      4'h2: HEX0 = 7'b0100100;
      default: HEX0 = 7'b0111111;  // só o traço do meio
    endcase
  end

endmodule
```
:::

## Funções

Quando o mesmo decodificador é usado em vários displays, escreva-o uma vez como **função**:

```verilog
function automatic logic [6:0] seg7(input logic [3:0] v);
  case (v)
    4'h0: seg7 = 7'b1000000;
    // ...
    default: seg7 = 7'b1111111;
  endcase
endfunction

assign HEX0 = seg7(SW[3:0]);
assign HEX1 = seg7(SW[7:4]);
```

O resultado é atribuído ao **nome da função** (`seg7 = ...`). O simulador, como o Yosys dos labs, não aceita
`return` dentro de função. No próximo tópico de hierarquia o decodificador vira um **módulo** próprio, em outro
arquivo.

:::quiz
Este bloco é combinacional?
```verilog
always_comb begin
  if (SW[0]) LEDR[0] = SW[1];
end
```
- [ ] Sim, porque está num `always_comb`
- [x] Não: quando `SW[0] = 0` o LED precisa guardar o valor anterior (latch)
- [ ] Sim, porque não tem clock
---
Falta o `else`. Sem ele, o circuito tem memória. Corrija com `else LEDR[0] = 1'b0;` ou com um valor padrão no
começo do bloco.
:::

:::quiz
Qual valor de `HEX0` mostra o dígito "1" (segmentos `b` e `c` acesos)?
- [ ] `7'b0000110`
- [x] `7'b1111001`
- [ ] `7'b0110000`
---
Acesos `gfedcba = 0000110`; invertendo (ativo em 0), `1111001`.
:::
