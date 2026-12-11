// O computador da placa (Linha de Código, domínio público): o processador RV32I de ciclo único, uma memória de
// 64 KB com o programa (riscv.hex, gerado pelo montador do site) e a E/S mapeada dos labs:
//   0x104  LEDs   (sw)      0x108  displays HEX5..HEX0, um dígito hexa por 4 bits (sw)
//   0x110  KEY    (lw, ativos em 0)          0x120  chaves SW (lw)
// O programa começa em 0x0 e o .data em 0x200, como no simulador RISC-V do site.
//
// shortcut: a memória é lida de forma assíncrona (no mesmo ciclo), o que o simulador aceita mas a FPGA não
// (as memórias da Cyclone V leem na borda do clock). Para gravar na placa de verdade, use o processador
// multiciclo do lab 10.
module top(
  input  logic       CLOCK_50,
  input  logic [3:0] KEY,
  input  logic [9:0] SW,
  output logic [9:0] LEDR,
  output logic [6:0] HEX0, HEX1, HEX2, HEX3, HEX4, HEX5);

  localparam logic [31:0] FIM = 32'h00000200;   // o fim do código; o site troca pelo do programa

  logic [31:0] pc, instr, endereco, leitura, escrita, valor;
  logic [3:0]  bytes;
  logic        parado;

  riscv #(.FIM(FIM)) cpu(.clk(CLOCK_50), .pc(pc), .instr(instr), .endereco(endereco), .leitura(leitura),
                         .escrita(escrita), .valor(valor), .bytes(bytes), .parado(parado));

  // ---------------- memória: 16 K palavras de 32 bits ----------------
  logic [31:0] mem [0:16383];
  initial $readmemh("riscv.hex", mem);

  logic [31:0] palavra;
  assign instr   = mem[pc[15:2]];
  assign palavra = mem[endereco[15:2]];

  // ---------------- E/S mapeada: 0x100 a 0x1FF ----------------
  logic es;
  assign es = endereco[31:8] == 24'h000001;

  logic [9:0]  leds;
  logic [23:0] hex;

  always_comb begin
    if (!es)                        leitura = palavra;
    else if (endereco == 32'h110)   leitura = {28'b0, KEY};
    else if (endereco == 32'h120)   leitura = {22'b0, SW};
    else                            leitura = 32'd0;
  end

  always_ff @(posedge CLOCK_50) begin
    if (bytes != 4'b0000) begin
      if (!es)
        mem[endereco[15:2]] <= {bytes[3] ? escrita[31:24] : palavra[31:24],
                                bytes[2] ? escrita[23:16] : palavra[23:16],
                                bytes[1] ? escrita[15:8]  : palavra[15:8],
                                bytes[0] ? escrita[7:0]   : palavra[7:0]};
      else if (endereco == 32'h104) leds <= valor[9:0];
      else if (endereco == 32'h108) hex  <= valor[23:0];
    end
  end

  assign LEDR = leds;
  dec7seg d0(.v(hex[3:0]),   .seg(HEX0));
  dec7seg d1(.v(hex[7:4]),   .seg(HEX1));
  dec7seg d2(.v(hex[11:8]),  .seg(HEX2));
  dec7seg d3(.v(hex[15:12]), .seg(HEX3));
  dec7seg d4(.v(hex[19:16]), .seg(HEX4));
  dec7seg d5(.v(hex[23:20]), .seg(HEX5));

endmodule
