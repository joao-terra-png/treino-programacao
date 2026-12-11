Os circuitos até aqui não têm memória: a saída depende só das entradas de agora. Contadores, registradores e
máquinas de estados precisam **lembrar**, e para isso usam flip-flops que mudam só na **borda do clock**. Na
DE0-CV o clock é o `CLOCK_50`: 50 milhões de bordas de subida por segundo.

## `always_ff` e a atribuição `<=`

```verilog
logic [9:0] cnt;

always_ff @(posedge CLOCK_50) begin
  cnt <= cnt + 1'b1;     // a cada borda de subida, soma 1
end
```

- `@(posedge CLOCK_50)`: o bloco "acontece" na borda de subida do clock. Tudo que é atribuído nele vira
  flip-flop.
- Use **`<=`** (atribuição **não bloqueante**): todos os registradores leem os valores **de antes** da borda e
  mudam juntos depois dela. É como o hardware funciona.
- Num `always_ff`, um `if` sem `else` **não** é erro: o registrador simplesmente guarda o valor.

:::erro-comum `=` dentro do `always_ff`
Com `=`, a segunda linha já vê o valor novo da primeira, e a ordem das linhas passa a importar. Em
`a <= b; b <= a;` os dois trocam de valor; com `=` os dois terminam iguais. Regra dos labs: `<=` no
`always_ff`, `=` no `always_comb`.
:::

## Reset

Os botões da placa são ativos em 0: `KEY[0] == 0` quer dizer **apertado**. Um reset **síncrono** só tem efeito na
borda do clock:

```verilog
always_ff @(posedge CLOCK_50) begin
  if (!KEY[0]) cnt <= '0;        // '0 = todos os bits em 0, do tamanho certo
  else         cnt <= cnt + 1'b1;
end
```

Os labs às vezes usam reset **assíncrono** (`always_ff @(posedge CLOCK_50 or negedge KEY[0])`), que zera na hora
em que o botão é apertado. Nos exercícios daqui use o síncrono: a correção aplica as entradas e depois conta os
ciclos, então os dois dão o mesmo resultado, mas o síncrono é mais simples de raciocinar.

No simulador todos os registradores começam em 0, como se a placa tivesse acabado de ser gravada.

## Divisor de clock e `` `ifdef SIM ``

A 50 MHz, um contador nos LEDs muda rápido demais para ver. A solução é contar ciclos até um valor grande e só
então dar um passo. Para o simulador não precisar de 50 milhões de ciclos por passo, os labs usam uma macro:

```verilog
`ifdef SIM
  localparam int DIV = 10;            // no simulador (e na correção)
`else
  localparam int DIV = 50_000_000;    // na placa: 1 passo por segundo
`endif
```

O simulador sintetiza com `SIM` definido; o Quartus, não.

:::placa
Um contador lento nos LEDs. Ligue a SW0 para contar, aperte KEY0 para zerar. Abra o painel de ondas para ver o
`div` e o `cnt` ciclo a ciclo.
```verilog
module top(
  input  logic       CLOCK_50,
  input  logic [3:0] KEY,
  input  logic [9:0] SW,
  output logic [9:0] LEDR);

`ifdef SIM
  localparam int DIV = 50_000;
`else
  localparam int DIV = 10_000_000;
`endif

  logic [23:0] div;
  logic [9:0]  cnt;

  always_ff @(posedge CLOCK_50) begin
    if (!KEY[0]) begin
      div <= '0;
      cnt <= '0;
    end else if (SW[0]) begin
      if (div == DIV - 1) begin
        div <= '0;
        cnt <= cnt + 1'b1;
      end else
        div <= div + 1'b1;
    end
  end

  assign LEDR = cnt;

endmodule
```
:::

:::quiz
Com `a` = 1 e `b` = 2 antes da borda, quanto valem depois de `always_ff @(posedge CLOCK_50) begin a <= b; b <= a; end`?
- [x] `a` = 2 e `b` = 1
- [ ] `a` = 2 e `b` = 2
- [ ] `a` = 1 e `b` = 1
---
Com `<=` os dois leem os valores de antes da borda e mudam juntos: trocam de valor.
:::

:::quiz
Quantos ciclos de clock leva um passo do contador acima com `DIV = 10`?
- [ ] 9
- [x] 10
- [ ] 11
---
`div` vai de 0 a 9 (10 valores); quando está em 9, a próxima borda zera o `div` e soma 1 no `cnt`.
:::
