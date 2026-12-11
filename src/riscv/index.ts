// Ferramentas do RISC-V no navegador e nos testes: o Vite entrega os arquivos de vendor/ como texto (?raw).
import rvasm from './vendor/rvasm.js?raw';
import rvdis from './vendor/rvdis.js?raw';
import { criarFerramentas } from './montador.ts';

export const riscv = criarFerramentas({ rvasm, rvdis });
