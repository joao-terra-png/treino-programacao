Projetos maiores (como o processador dos labs) são divididos em **módulos**, cada um num arquivo: o banco de
registradores, a ULA, a memória, o decodificador de 7 segmentos. O `top` só **instancia** os módulos e liga os
fios entre eles. Os exercícios deste tópico têm vários arquivos: as abas ficam em cima do editor, e os arquivos
marcados com **pronto** não podem ser mudados.

## Instanciar um módulo

```verilog
// dec7seg.sv
module dec7seg(
  input  logic [3:0] v,
  output logic [6:0] seg);
  // ...
endmodule
```

```verilog
// top.sv
dec7seg d0(.v(SW[3:0]), .seg(HEX0));   // uma instância chamada d0
dec7seg d1(.v(SW[7:4]), .seg(HEX1));   // outra, d1: é outro circuito igual
```

- Cada instância é uma **cópia** do circuito, com nome próprio (`d0`, `d1`).
- `.porta(sinal)` liga pelo nome; é mais seguro que pela ordem.
- Uma saída de uma instância pode ir para a entrada de outra por um fio declarado no `top` (`logic [3:0] s;`).

:::placa
Dois arquivos: o decodificador e o top. Troque de aba no editor e mude o que `HEX1` mostra.
```verilog
// ===== arquivo: top.sv =====
module top(
  input  logic [9:0] SW,
  output logic [9:0] LEDR,
  output logic [6:0] HEX0, HEX1);

  assign LEDR = SW;
  dec7seg d0(.v(SW[3:0]), .seg(HEX0));
  dec7seg d1(.v(SW[7:4]), .seg(HEX1));

endmodule

// ===== arquivo: dec7seg.sv =====
module dec7seg(
  input  logic [3:0] v,
  output logic [6:0] seg);
  always_comb begin
    case (v)              //   gfedcba
      4'h0: seg = 7'b1000000;  4'h1: seg = 7'b1111001;
      4'h2: seg = 7'b0100100;  4'h3: seg = 7'b0110000;
      4'h4: seg = 7'b0011001;  4'h5: seg = 7'b0010010;
      4'h6: seg = 7'b0000010;  4'h7: seg = 7'b1111000;
      4'h8: seg = 7'b0000000;  4'h9: seg = 7'b0010000;
      4'hA: seg = 7'b0001000;  4'hB: seg = 7'b0000011;
      4'hC: seg = 7'b1000110;  4'hD: seg = 7'b0100001;
      4'hE: seg = 7'b0000110;  default: seg = 7'b0001110;
    endcase
  end
endmodule
```
:::

## Parâmetros

Um módulo pode ter **parâmetros**, constantes escolhidas em cada instância:

```verilog
module contador #(parameter int N = 4, parameter int MAX = 9) (
  input  logic         clk, rst, en,
  output logic [N-1:0] q);
  // ...
endmodule

contador #(.N(6), .MAX(59)) segundos(.clk(CLOCK_50), .rst(!KEY[0]), .en(1'b1), .q(LEDR[5:0]));
```

O valor padrão (`N = 4`) vale quando a instância não diz nada. É assim que o banco de registradores do lab serve
para 32 registradores de 32 bits sem reescrever o código.

## Testbench

Um **testbench** é um módulo sem portas que instancia o circuito (o *DUT*, *device under test*), aplica entradas
ao longo do tempo e confere as saídas. Ele não vira hardware: usa `initial`, atrasos (`#1`) e `$display`.

```verilog
module tb_comparador;
  logic [3:0] a, b;
  logic menor, igual, maior;
  comparador dut(.a(a), .b(b), .menor(menor), .igual(igual), .maior(maior));
  initial begin
    a = 3; b = 5; #1;
    if (!menor) $display("ERRO: 3 < 5");
    $finish;
  end
endmodule
```

O simulador da placa **ignora** os testbenches na síntese (eles vão junto no projeto, mas o top continua sendo o
`top`). Para rodá-los, use o Icarus Verilog no seu computador: `iverilog -g2012 -o tb tb_comparador.sv
comparador.sv` e depois `vvp tb`. O **⇩ .zip do lab** já traz o comando no LEIAME.

:::quiz
O que acontece com duas instâncias `dec7seg d0(...)` e `dec7seg d1(...)`?
- [ ] O mesmo circuito é usado duas vezes, um de cada vez
- [x] São dois circuitos iguais, funcionando ao mesmo tempo
- [ ] É um erro: o módulo só pode ser usado uma vez
---
Instanciar é copiar o circuito. Os dois decodificadores existem lado a lado na FPGA.
:::

:::quiz
Num `contador #(.N(6)) c(...)`, quanto vale `MAX` se o módulo declara `parameter int MAX = 9`?
- [x] 9, o valor padrão
- [ ] 63, o maior número de 6 bits
- [ ] Não compila: faltou passar o `MAX`
---
O parâmetro que a instância não muda fica com o valor padrão.
:::
