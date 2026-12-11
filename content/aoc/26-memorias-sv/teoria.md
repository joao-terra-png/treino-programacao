O processador dos labs tem duas memórias: a de **instruções** (preenchida com o programa) e a de **dados**. Em
SystemVerilog uma memória é um **vetor de registradores**, e o conteúdo inicial vem de um arquivo `.hex`.

## Declarar uma memória

```verilog
logic [7:0] mem [0:15];   // 16 posições de 8 bits
```

- O `[7:0]` antes do nome é a **largura** de cada posição; o `[0:15]` depois é a quantidade de posições.
- Ler é indexar: `mem[SW[3:0]]`. Uma leitura num `assign` é **combinacional** (o dado aparece na hora).
- Escrever é num `always_ff`: `if (escrever) mem[end] <= dado;`.

```verilog
always_ff @(posedge CLOCK_50)
  if (!KEY[1]) regs[SW[9:8]] <= SW[7:0];   // escrita na borda do clock

assign LEDR[7:0] = regs[SW[9:8]];           // leitura a qualquer momento
```

Esse é o formato do **banco de registradores** do processador: duas leituras combinacionais (`rs1`, `rs2`) e uma
escrita síncrona (`rd`).

## `$readmemh`

```verilog
logic [31:0] rom [0:255];
initial $readmemh("riscv.hex", rom);
```

O arquivo tem um número em **hexadecimal** por linha (sem `0x`), o primeiro vai para a posição 0. Linhas que
faltam ficam com 0. É exatamente assim que o lab 10 carrega o programa no processador: o montador gera o
`riscv.hex` e a memória de instruções o lê.

O `initial` só vale para dar o conteúdo inicial: o Quartus grava esses valores junto com o circuito na FPGA. Fora
disso, `initial` não vira hardware.

:::placa
Uma ROM de 8 posições escrita num `.hex`. Mude os valores do `dados.hex` e rode de novo; as chaves SW2–SW0
escolhem a posição.
```verilog
// ===== arquivo: top.sv =====
module top(
  input  logic [9:0] SW,
  output logic [9:0] LEDR);

  logic [9:0] rom [0:7];
  initial $readmemh("dados.hex", rom);

  assign LEDR = rom[SW[2:0]];

endmodule

// ===== arquivo: dados.hex =====
001
003
007
00f
01f
03f
07f
0ff
```
:::

:::erro-comum Endereço maior que a memória
Com `logic [7:0] mem [0:15]` e índice de 5 bits, as posições 16 a 31 não existem: a leitura dá um valor qualquer
(0 no simulador). Use um índice do tamanho certo (`SW[3:0]`).
:::

:::quiz
Quantos bits tem, no total, `logic [31:0] mem [0:255]`?
- [ ] 256
- [ ] 288
- [x] 8192
---
256 posições de 32 bits: 256 × 32 = 8192 bits (1 KB), a memória do lab 10.
:::
