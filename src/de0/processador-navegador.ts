// O botão "Processador da placa" do simulador RISC-V: carregado só no clique (os .sv ficam fora do pedaço do simulador).
import top from './soc/top.sv?raw';
import riscvSv from './soc/riscv.sv?raw';
import dec7seg from './soc/dec7seg.sv?raw';
import { linkDoProjeto } from './link';
import { projetoDoProcessador, type ProgramaMontado } from './processador';

export { avisosDoProcessador } from './processador';

export function linkDoProcessador(p: ProgramaMontado, fonte: string): Promise<string> {
  return linkDoProjeto('Programa RISC-V no processador da placa', projetoDoProcessador({ top, riscv: riscvSv, dec7seg }, p, fonte));
}
