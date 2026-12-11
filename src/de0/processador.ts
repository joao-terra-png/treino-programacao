// "Rodar no processador da placa": o programa montado pelo simulador RISC-V do site vira um projeto do simulador
// DE0-CV com o processador RV32I do site (src/de0/soc/*.sv), a memória (riscv.hex) e a E/S dos labs. Puro (sem DOM):
// a página passa os .sv como texto (?raw) e o validador os lê do disco.

export interface FontesSoc { top: string; riscv: string; dec7seg: string }
export interface ProgramaMontado { mem: Uint8Array; fimTexto: number; fimDados: number }

const hex8 = (v: number) => (v >>> 0).toString(16).padStart(8, '0');

/** A memória como no $readmemh: uma palavra (little-endian) por linha, até a última que não é zero. */
export function hexDaMemoria(mem: Uint8Array): string {
  const palavras: string[] = [];
  let ultima = 0;
  for (let a = 0; a + 3 < mem.length; a += 4) {
    const w = (mem[a]! | (mem[a + 1]! << 8) | (mem[a + 2]! << 16) | (mem[a + 3]! << 24)) >>> 0;
    palavras.push(hex8(w));
    if (w) ultima = palavras.length;
  }
  return palavras.slice(0, Math.max(ultima, 1)).join('\n') + '\n';
}

/** O que o processador da placa não faz igual ao simulador do site (vazio = roda igual). */
export function avisosDoProcessador(p: ProgramaMontado): string[] {
  let m = false, ecall = false;
  for (let a = 0; a < p.fimTexto; a += 4) {
    const w = (p.mem[a]! | (p.mem[a + 1]! << 8) | (p.mem[a + 2]! << 16) | (p.mem[a + 3]! << 24)) >>> 0;
    if ((w & 0x7f) === 0x33 && w >>> 25 === 1) m = true;
    if (w === 0x73) ecall = true;
  }
  const avisos: string[] = [];
  if (m) avisos.push('O processador da placa não tem a extensão M: mul, div e rem param o programa (instrução inválida).');
  if (ecall) avisos.push('A placa não tem console: as ecalls de imprimir e de ler são ignoradas (só a7 = 10 e 93 param o programa). Use os LEDs e os displays.');
  return avisos;
}

/** Os arquivos do projeto (o nome do .asm não é riscv.asm para o simulador não montar de novo com o montador dele). */
export function projetoDoProcessador(f: FontesSoc, p: ProgramaMontado, fonte: string): Record<string, string> {
  const top = f.top.replace(/(localparam logic \[31:0\] FIM = )32'h[0-9a-fA-F]+;/, `$132'h${hex8(p.fimTexto)};`);
  if (top === f.top && p.fimTexto !== 0x200) throw new Error('top.sv do processador sem a linha do FIM');
  return {
    'top.sv': top,
    'riscv.sv': f.riscv,
    'dec7seg.sv': f.dec7seg,
    'riscv.hex': hexDaMemoria(p.mem),
    'programa.asm': fonte.endsWith('\n') ? fonte : `${fonte}\n`,
  };
}
