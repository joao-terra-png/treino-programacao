No tópico de máquinas de estados você desenhou diagramas e tabelas de transição. Em SystemVerilog a máquina vira
três partes: um **tipo** com os estados, um **registrador** que guarda o estado atual e uma **lógica** que calcula o
próximo estado e as saídas.

## `enum` e `typedef`

```verilog
typedef enum logic [1:0] { VERDE, AMARELO, VERMELHO } estado_t;
estado_t estado, prox;
```

- `enum` dá **nomes** aos valores: `VERDE` = 0, `AMARELO` = 1, `VERMELHO` = 2. Dá também para escolher os valores
  (`{ G0 = 2'b00, G1 = 2'b01, G2 = 2'b11 }`).
- `typedef` cria o tipo `estado_t`, usado como `logic [1:0]` com nomes. No painel de ondas do simulador o estado
  aparece pelo nome.
- Como os registradores começam em 0, o **primeiro** estado da lista é o estado inicial no simulador. Na placa,
  use um reset.

## O modelo de dois blocos

```verilog
// 1. próximo estado (combinacional)
always_comb begin
  case (estado)
    INICIO:  prox = SW[0] ? UM : INICIO;
    UM:      prox = SW[0] ? UM : UM_ZERO;
    // ...
    default: prox = INICIO;
  endcase
end

// 2. registrador de estado (sequencial)
always_ff @(posedge CLOCK_50) begin
  if (!KEY[0]) estado <= INICIO;
  else         estado <= prox;
end

// 3. saídas (Moore: dependem só do estado)
assign LEDR[0] = (estado == ACHOU);
```

Separar o `always_comb` do `always_ff` deixa a tabela de transição visível no código, e cada linha do `case` é uma
linha da tabela. Máquinas pequenas também podem ser escritas num bloco só (o semáforo abaixo faz isso).

:::placa
Um semáforo: VERDE por 3 passos, AMARELO por 1, VERMELHO por 2 (um passo a cada 50 mil ciclos no simulador).
Abra o painel de ondas e veja o `estado` mudar de nome.
```verilog
module top(
  input  logic       CLOCK_50,
  input  logic [3:0] KEY,
  output logic [9:0] LEDR);

`ifdef SIM
  localparam int DIV = 50_000;
`else
  localparam int DIV = 25_000_000;
`endif

  typedef enum logic [1:0] { VERDE, AMARELO, VERMELHO } estado_t;
  estado_t     estado;
  logic [24:0] div;
  logic [1:0]  t;

  always_ff @(posedge CLOCK_50) begin
    if (!KEY[0]) begin
      estado <= VERDE; t <= '0; div <= '0;
    end else if (div == DIV - 1) begin
      div <= '0;
      t <= t + 1'b1;
      case (estado)
        VERDE:    if (t == 2'd2) begin estado <= AMARELO;  t <= '0; end
        AMARELO:  begin estado <= VERMELHO; t <= '0; end
        default:  if (t == 2'd1) begin estado <= VERDE;    t <= '0; end
      endcase
    end else
      div <= div + 1'b1;
  end

  assign LEDR = {7'b0, estado == VERMELHO, estado == AMARELO, estado == VERDE};

endmodule
```
:::

## Detectar a borda de um botão

Um botão fica apertado por milhões de ciclos. Para fazer "um toque, uma ação", guarde o valor do ciclo anterior e
compare: a borda de apertar é "antes solto, agora apertado".

```verilog
logic antes;
always_ff @(posedge CLOCK_50) begin
  antes <= KEY[1];
  if (antes && !KEY[1]) cnt <= cnt + 1'b1;
end
```

Na placa real o botão ainda **trepida** (liga e desliga várias vezes em microssegundos); os labs resolvem isso
lendo o botão com o clock já dividido. No simulador os botões não trepidam.

:::erro-comum `case` sem `default`
Com 3 estados em 2 bits, o valor `2'b11` não tem nome. Sem `default`, o `always_comb` não atribui `prox` nesse
caso e vira latch. Ponha um `default` que volte a um estado conhecido.
:::

:::quiz
Num `typedef enum logic [1:0] { A, B, C } t;`, qual é o valor de `C`?
- [ ] 3
- [x] 2
- [ ] 1
---
Sem valores explícitos, o `enum` numera a partir de 0, na ordem: A = 0, B = 1, C = 2.
:::
