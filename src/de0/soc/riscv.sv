// Processador RISC-V RV32I de ciclo único (Linha de Código, domínio público).
// Uma instrução por ciclo de clock: busca, decodifica, executa, acessa a memória e escreve o registrador no mesmo
// ciclo. Não tem a extensão M (mul, div, rem). Ecall com a7 = 10 ou 93 para o processador; as outras ecalls (as de
// console do simulador do site) são ignoradas, porque a placa não tem console.
//
// Os dois primeiros ciclos depois de ligar são a "partida": põem sp = 0x10000 e gp = 0x200, como o simulador do
// site, e só então o PC começa a andar a partir de 0.
module riscv #(parameter logic [31:0] FIM = 32'h200) (   // FIM: o endereço logo depois da última instrução
  input  logic        clk,
  output logic [31:0] pc,
  input  logic [31:0] instr,      // a palavra no endereço pc
  output logic [31:0] endereco,   // endereço do load/store (em bytes)
  input  logic [31:0] leitura,    // a palavra alinhada que contém o endereço
  output logic [31:0] escrita,    // o dado do store, repetido nas posições dos bytes
  output logic [31:0] valor,      // o registrador rs2 inteiro (para a E/S, que usa a palavra toda)
  output logic [3:0]  bytes,      // quais bytes da palavra o store escreve (0 = não escreve)
  output logic        parado);

  // ---------------- campos da instrução ----------------
  logic [6:0] opcode;
  logic [4:0] rd, rs1, rs2;
  logic [2:0] f3;
  assign opcode = instr[6:0];
  assign rd     = instr[11:7];
  assign f3     = instr[14:12];
  assign rs1    = instr[19:15];
  assign rs2    = instr[24:20];

  logic [31:0] imm_i, imm_s, imm_b, imm_u, imm_j;
  assign imm_i = {{20{instr[31]}}, instr[31:20]};
  assign imm_s = {{20{instr[31]}}, instr[31:25], instr[11:7]};
  assign imm_b = {{19{instr[31]}}, instr[31], instr[7], instr[30:25], instr[11:8], 1'b0};
  assign imm_u = {instr[31:12], 12'b0};
  assign imm_j = {{11{instr[31]}}, instr[31], instr[19:12], instr[20], instr[30:21], 1'b0};

  // ---------------- banco de registradores ----------------
  logic [31:0] x [0:31];
  logic [31:0] a, b;
  assign a = (rs1 == 5'd0) ? 32'd0 : x[rs1];
  assign b = (rs2 == 5'd0) ? 32'd0 : x[rs2];

  // ---------------- ULA ----------------
  function automatic logic [31:0] ula(input logic [31:0] p, input logic [31:0] q, input logic [2:0] op, input logic alt);
    case (op)
      3'd0: ula = alt ? p - q : p + q;
      3'd1: ula = p << q[4:0];
      3'd2: ula = {31'b0, $signed(p) < $signed(q)};
      3'd3: ula = {31'b0, p < q};
      3'd4: ula = p ^ q;
      3'd5: ula = alt ? $unsigned($signed(p) >>> q[4:0]) : p >> q[4:0];
      3'd6: ula = p | q;
      default: ula = p & q;
    endcase
  endfunction

  // ---------------- controle (tudo combinacional) ----------------
  logic        escreve;     // escreve em rd
  logic [31:0] resultado;   // o que vai para rd
  logic [31:0] prox;        // o próximo pc
  logic        ilegal, sair;
  logic [3:0]  bytes_i;     // os bytes do store, antes de saber se a instrução roda
  logic [31:0] deslocada;   // a palavra lida, com o byte pedido nos bits de baixo
  assign deslocada = leitura >> {endereco[1:0], 3'b000};

  always_comb begin
    escreve   = 1'b0;
    resultado = 32'd0;
    prox      = pc + 32'd4;
    endereco  = a + imm_i;
    escrita   = 32'd0;
    bytes_i   = 4'b0000;
    ilegal    = 1'b0;
    sair      = 1'b0;
    case (opcode)
      7'h37: begin escreve = 1'b1; resultado = imm_u; end                       // lui
      7'h17: begin escreve = 1'b1; resultado = pc + imm_u; end                  // auipc
      7'h6f: begin escreve = 1'b1; resultado = pc + 32'd4; prox = pc + imm_j; end   // jal
      7'h67: begin escreve = 1'b1; resultado = pc + 32'd4; prox = (a + imm_i) & ~32'd1; end   // jalr
      7'h63: begin                                                              // desvios
        case (f3)
          3'd0: if (a == b) prox = pc + imm_b;
          3'd1: if (a != b) prox = pc + imm_b;
          3'd4: if ($signed(a) <  $signed(b)) prox = pc + imm_b;
          3'd5: if ($signed(a) >= $signed(b)) prox = pc + imm_b;
          3'd6: if (a <  b) prox = pc + imm_b;
          3'd7: if (a >= b) prox = pc + imm_b;
          default: ilegal = 1'b1;
        endcase
      end
      7'h03: begin                                                              // loads
        escreve = 1'b1;
        case (f3)
          3'd0: resultado = {{24{deslocada[7]}}, deslocada[7:0]};    // lb
          3'd1: resultado = {{16{deslocada[15]}}, deslocada[15:0]};  // lh
          3'd2: resultado = leitura;                                 // lw
          3'd4: resultado = {24'b0, deslocada[7:0]};                 // lbu
          3'd5: resultado = {16'b0, deslocada[15:0]};                // lhu
          default: begin escreve = 1'b0; ilegal = 1'b1; end
        endcase
      end
      7'h23: begin                                                              // stores
        endereco = a + imm_s;
        case (f3)
          3'd0: begin escrita = {4{b[7:0]}};  bytes_i = 4'b0001 << endereco[1:0]; end            // sb
          3'd1: begin escrita = {2{b[15:0]}}; bytes_i = endereco[1] ? 4'b1100 : 4'b0011; end     // sh
          3'd2: begin escrita = b;            bytes_i = 4'b1111; end                             // sw
          default: ilegal = 1'b1;
        endcase
      end
      7'h13: begin escreve = 1'b1; resultado = ula(a, imm_i, f3, f3 == 3'd5 && instr[30]); end   // addi, slli…
      7'h33: begin                                                              // add, sub, sll…
        if (instr[31:25] == 7'h00 || instr[31:25] == 7'h20) begin
          escreve = 1'b1;
          resultado = ula(a, b, f3, instr[30]);
        end else
          ilegal = 1'b1;                                                        // mul, div… (extensão M)
      end
      7'h0f: begin end                                                                // fence: nada a fazer
      7'h73: begin
        if (instr == 32'h00000073) sair = (x[17] == 32'd10) || (x[17] == 32'd93);   // ecall de saída
        else if (instr != 32'h00100073) ilegal = 1'b1;                              // ebreak é ignorado
      end
      default: ilegal = 1'b1;
    endcase
  end

  assign valor = b;

  // ---------------- estado: partida, pc, registradores ----------------
  logic [1:0] partida;    // 0 e 1: escrevendo sp e gp; 2: rodando
  logic       rodando;
  assign rodando = partida == 2'd2 && !parado && pc != FIM;
  assign bytes   = rodando ? bytes_i : 4'b0000;   // a memória só é escrita por uma instrução que roda

  always_ff @(posedge clk) begin
    if (partida == 2'd0) begin
      x[2] <= 32'h0001_0000;   // sp: a pilha começa no topo da memória e desce
      partida <= 2'd1;
    end else if (partida == 2'd1) begin
      x[3] <= 32'h0000_0200;   // gp: o começo do .data
      partida <= 2'd2;
    end else if (!parado) begin
      if (pc == FIM || ilegal || sair) parado <= 1'b1;
      else begin
        if (escreve && rd != 5'd0) x[rd] <= resultado;
        pc <= prox;
      end
    end
  end

endmodule
