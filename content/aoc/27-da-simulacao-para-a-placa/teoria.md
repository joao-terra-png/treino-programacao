Este guia leva o circuito do simulador para a **DE0-CV de verdade**, no laboratório ou com uma placa emprestada.
Todo exercício de SystemVerilog tem o botão **⇩ .zip do lab**: ele baixa uma pasta pronta para o Quartus, com os
seus arquivos, o projeto e os pinos da placa.

## O que vem no .zip

| arquivo | para que serve |
|---|---|
| `top.sv` e os outros `.sv` | o seu circuito, como está no editor |
| `*.hex` | o conteúdo das memórias (`$readmemh`); fica na mesma pasta |
| `project.qpf` | o projeto do Quartus (abra este) |
| `project.qsf` | a configuração: o top `top`, a lista de arquivos e os **pinos** da DE0-CV |
| `LEIAME.md` | os passos abaixo, e o comando do testbench quando há um |

Os pinos vêm do `DE0_CV.qsf` do repositório dos labs da disciplina: `SW`, `KEY`, `LEDR`, `HEX0`–`HEX5`,
`CLOCK_50` e o VGA têm os mesmos nomes no simulador e na placa. É por isso que o módulo principal se chama sempre
`top` e as portas usam esses nomes.

## Gravar com o Quartus

1. Descompacte num caminho **sem espaços nem acentos** (o Quartus se perde com eles): `C:\labs\meu-circuito`.
2. **File → Open Project…** e escolha o `project.qpf`.
3. **Processing → Start Compilation** (Ctrl+L). Leva um ou dois minutos. Avisos amarelos são normais; os erros
   ficam em vermelho na aba *Messages*, com o arquivo e a linha.
4. Ligue a placa pelo cabo USB (o *USB-Blaster* está embutido nela) e abra **Tools → Programmer**.
5. Em **Hardware Setup…** escolha *USB-Blaster*. Confira que a lista tem `output_files/project.sof` com a caixa
   *Program/Configure* marcada e clique em **Start**. A barra chega a 100% e o circuito já está rodando.

:::erro-comum "No hardware" no Programmer
O Windows precisa do driver do USB-Blaster (vem com o Quartus, na pasta `drivers`). No laboratório ele já está
instalado; no seu PC, instale-o pelo Gerenciador de Dispositivos apontando para essa pasta.
:::

## Pelo Makefile dos labs

O repositório da disciplina tem um `Makefile` que faz tudo pela linha de comando (compilar, gravar). Copie a pasta
do .zip para dentro de `labs/`, confira `BOARD = DE0_CV` e rode `make -f ../Makefile` de dentro dela. O
`TOP_LEVEL_ENTITY` dos labs também é `top`.

## Simulador × placa

| no simulador | na placa |
|---|---|
| `SIM` está definido: os divisores de clock usam valores pequenos | `SIM` não existe: vale o valor de verdade |
| registradores começam em 0 | também (o Quartus grava 0), mas use reset para não depender disso |
| não há atrasos de verdade | circuitos muito longos entre dois flip-flops podem não caber em 20 ns |
| os botões não trepidam | os botões trepidam: detectar borda num clock rápido conta várias vezes |
| testbenches ficam de fora | o `project.qsf` também os deixa de fora |

Se algo funciona no simulador e falha na placa, os suspeitos são, nessa ordem: um divisor de clock com o valor de
simulação, trepidação de botão e uma saída esquecida (no Quartus ela fica com valor indefinido).

## Testbench no seu PC

Os testbenches (`tb_*.sv`) rodam com o **Icarus Verilog**, livre e pequeno:

```
iverilog -g2012 -o sim tb_comparador.sv comparador.sv
vvp sim
```

Para ver as ondas, ponha no `initial` do testbench `$dumpfile("tb.vcd"); $dumpvars(0, tb_comparador);` e abra o
`tb.vcd` na aba *Ondas* do simulador DE0-CV (ou no GTKWave).

## VGA

A DE0-CV tem uma saída **VGA** com 4 bits por cor (`VGA_R`, `VGA_G`, `VGA_B`) e os sincronismos `VGA_HS` e
`VGA_VS`. Um monitor 640×480 a 60 Hz espera um pixel a cada 40 ns (25 MHz, metade do `CLOCK_50`): o circuito
varre as linhas da esquerda para a direita e de cima para baixo e, a cada pixel, põe a cor nas saídas. Fora da área
visível as cores ficam em 0 e os pulsos de sincronismo dizem ao monitor onde começa cada linha e cada quadro.

O simulador desenha a tela VGA na aba da placa. O exemplo abaixo mostra faixas com as 8 cores; as chaves SW2–SW0 apagam
o vermelho, o verde e o azul.

:::placa
VGA 640×480: faixas de cor. Mexa em SW0, SW1 e SW2.
```verilog
module top(
  input  logic       CLOCK_50,
  input  logic [9:0] SW,
  output logic [3:0] VGA_R, VGA_G, VGA_B,
  output logic       VGA_HS, VGA_VS,
  output logic [9:0] LEDR);

  // clock de pixel de 25 MHz
  logic px = 1'b0;
  always_ff @(posedge CLOCK_50) px <= ~px;

  // 800 colunas por linha (640 visíveis), 525 linhas por quadro (480 visíveis)
  logic [9:0] h, v;
  always_ff @(posedge px) begin
    if (h == 10'd799) begin
      h <= '0;
      v <= (v == 10'd524) ? 10'd0 : v + 1'b1;
    end else
      h <= h + 1'b1;
  end

  logic [2:0] faixa;
  assign faixa = h[8:6];          // faixas de 64 pixels: as 8 cores, depois repete

  logic visivel;
  assign visivel = (h < 10'd640) && (v < 10'd480);

  always_ff @(posedge px) begin
    VGA_HS <= ~((h >= 10'd656) && (h < 10'd752));
    VGA_VS <= ~((v >= 10'd490) && (v < 10'd492));
    VGA_R  <= (visivel && faixa[2] && !SW[0]) ? 4'hF : 4'h0;
    VGA_G  <= (visivel && faixa[1] && !SW[1]) ? 4'hF : 4'h0;
    VGA_B  <= (visivel && faixa[0] && !SW[2]) ? 4'hF : 4'h0;
  end

  assign LEDR = SW;

endmodule
```
:::

O simulador DE0-CV tem um exemplo de VGA mais completo (xadrez, degradê e um quadrado que quica), em
**Exemplos → VGA**.
