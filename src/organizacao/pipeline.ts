// Pipeline clássico de 5 estágios (IF, ID, EX, MEM, WB) a partir do rastro de execução: em que ciclo cada instrução
// passa por cada estágio, bolhas por dependência de dados (com ou sem forwarding) e por desvios (esperar, prever não
// tomado ou predição dinâmica de 1 e 2 bits). Modelo dos livros (Patterson & Hennessy, Harris & Harris):
// - o banco de registradores escreve na primeira metade do ciclo e lê na segunda (WB e ID no mesmo ciclo funciona);
// - todos os operandos são usados no EX (inclusive o dado do sw e as comparações do desvio);
// - com forwarding, o resultado da ULA serve à instrução seguinte; o de um load, só um ciclo depois (1 bolha);
// - desvios e saltos são resolvidos no fim do EX: errar a previsão descarta as 2 instruções buscadas (2 ciclos).
// Puro: usado pela página, pelos testes e pelo validador.
import type { Classe, Executada } from './rastro.ts';

export const ESTAGIOS = ['IF', 'ID', 'EX', 'MEM', 'WB'] as const;
export type Estagio = (typeof ESTAGIOS)[number];

export type Predicao = 'parar' | 'nao-tomado' | '1-bit' | '2-bits';
export const PREDICOES: Record<Predicao, string> = {
  parar: 'Sem predição (espera o desvio)',
  'nao-tomado': 'Prevê "não tomado"',
  '1-bit': 'Dinâmica de 1 bit',
  '2-bits': 'Dinâmica de 2 bits',
};

export interface OpcoesPipeline { forwarding: boolean; predicao: Predicao }
export const OPCOES_PADRAO: OpcoesPipeline = { forwarding: true, predicao: 'nao-tomado' };

export interface Celula { estagio: Estagio; /** Parada (a instrução repete o estágio esperando). */ parado?: boolean }

export interface LinhaPipeline {
  /** Índice na ordem de execução (as descartadas repetem o da instrução de controle que as causou). */
  indice: number;
  texto: string;
  pc: number;
  linha: number;
  /** Ciclo da primeira célula (1 = primeiro ciclo). */
  inicio: number;
  celulas: Celula[];
  /** Buscada no caminho errado e descartada (flush). */
  descartada?: boolean;
  /** Por que parou ("espera t0 do lw (instrução 3)"). */
  motivo?: string;
}

export interface Adiantamento { de: number; para: number; reg: number; caminho: 'EX/MEM → EX' | 'MEM/WB → EX' }

export interface ResultadoPipeline {
  linhas: LinhaPipeline[];
  instrucoes: number;
  ciclos: number;
  bolhasDados: number;
  /** Ciclos perdidos com desvios (esperando ou descartando). */
  bolhasControle: number;
  descartadas: number;
  previsoesErradas: number;
  adiantamentos: Adiantamento[];
}

const ABI = ['zero', 'ra', 'sp', 'gp', 'tp', 't0', 't1', 't2', 's0', 's1', 'a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7',
  's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 't3', 't4', 't5', 't6'];
export const nomeReg = (r: number) => ABI[r] ?? `x${r}`;

/** Instrução no caminho errado (para desenhar a linha descartada): o texto do endereço ou "—". */
export type LerInstrucao = (pc: number) => { texto: string; linha: number } | null;

export function simularPipeline(instrs: Executada[], o: OpcoesPipeline, ler: LerInstrucao = () => null): ResultadoPipeline {
  const linhas: LinhaPipeline[] = [];
  const adiantamentos: Adiantamento[] = [];
  const ex: number[] = [];
  const ultimoEscritor = new Map<number, number>();
  // Tabela de predição (por PC): 1 bit = 0/1; 2 bits = 0..3 (começa em 1, "fraco não tomado"); alvos dos saltos.
  const historia = new Map<number, number>();
  const alvos = new Map<number, number>();
  let bolhasDados = 0, bolhasControle = 0, descartadas = 0, previsoesErradas = 0;
  let idAnterior = 0; // ciclo em que a anterior entrou no ID
  let exAnterior = 0;
  let minimoIF = 1; // a próxima busca não pode acontecer antes (desvio)

  instrs.forEach((ins, i) => {
    const inicioIF = Math.max(i === 0 ? 1 : idAnterior, minimoIF);
    const inicioID = Math.max(inicioIF + 1, exAnterior);
    const semDados = Math.max(inicioID + 1, exAnterior + 1);
    let cicloEX = semDados;
    let motivo: string | undefined;
    for (const r of ins.le) {
      const j = ultimoEscritor.get(r);
      if (j === undefined) continue;
      const exJ = ex[j]!;
      const load = instrs[j]!.classe === 'load';
      const pronto = o.forwarding ? exJ + (load ? 2 : 1) : exJ + 3;
      if (pronto > cicloEX) {
        cicloEX = pronto;
        motivo = `espera ${nomeReg(r)} de "${instrs[j]!.texto}" (instrução ${j + 1})${o.forwarding ? ': o valor do load só sai no fim do MEM' : ': sem forwarding, só depois do WB'}`;
      }
    }
    // Forwarding: o operando é lido no ID antes de o produtor escrever no WB (EX + 2).
    if (o.forwarding) {
      for (const r of ins.le) {
        const j = ultimoEscritor.get(r);
        if (j === undefined) continue;
        const exJ = ex[j]!;
        if (cicloEX - 1 < exJ + 2) adiantamentos.push({ de: j, para: i, reg: r, caminho: cicloEX === exJ + 1 ? 'EX/MEM → EX' : 'MEM/WB → EX' });
      }
    }
    bolhasDados += cicloEX - semDados;
    const celulas: Celula[] = [];
    for (let c = inicioIF; c < inicioID; c++) celulas.push({ estagio: 'IF', ...(c > inicioIF ? { parado: true } : {}) });
    for (let c = inicioID; c < cicloEX; c++) celulas.push({ estagio: 'ID', ...(c > inicioID ? { parado: true } : {}) });
    celulas.push({ estagio: 'EX' }, { estagio: 'MEM' }, { estagio: 'WB' });
    linhas.push({ indice: i, texto: ins.texto, pc: ins.pc, linha: ins.linha, inicio: inicioIF, celulas, ...(motivo ? { motivo } : {}) });
    ex.push(cicloEX);
    if (ins.escreve !== null) ultimoEscritor.set(ins.escreve, i);

    // Desvios e saltos: o resultado sai no fim do EX.
    if (ins.classe === 'desvio' || ins.classe === 'salto') {
      const previsto = prever(ins, o.predicao, historia, alvos);
      const errou = o.predicao === 'parar' ? false : previsto !== (ins.tomado ? ins.proximo : ins.pc + 4);
      if (o.predicao === 'parar' || errou) {
        bolhasControle += 2;
        if (errou) {
          previsoesErradas++;
          // As 2 buscadas no caminho previsto: a primeira chega ao ID, a segunda só ao IF.
          const caminho = [previsto, previsto + 4];
          caminho.forEach((pc, k) => {
            const lida = ler(pc);
            const inicio = k === 0 ? inicioID : cicloEX;
            const cel: Celula[] = [];
            for (let c = inicio; c < cicloEX; c++) cel.push({ estagio: 'IF', ...(c > inicio ? { parado: true } : {}) });
            cel.push({ estagio: k === 0 ? 'ID' : 'IF' });
            linhas.push({ indice: i, texto: lida?.texto ?? '(fora do código)', pc, linha: lida?.linha ?? 0, inicio, celulas: cel, descartada: true });
            descartadas++;
          });
        }
        minimoIF = cicloEX + 1;
      }
      atualizar(ins, o.predicao, historia, alvos);
    }
    idAnterior = inicioID;
    exAnterior = cicloEX;
  });
  const n = instrs.length;
  return {
    linhas, instrucoes: n, ciclos: n ? ex[n - 1]! + 2 : 0, bolhasDados, bolhasControle, descartadas, previsoesErradas, adiantamentos,
  };
}

/** PC que o preditor manda buscar depois da instrução de controle. */
function prever(ins: Executada, p: Predicao, historia: Map<number, number>, alvos: Map<number, number>): number {
  const seguinte = ins.pc + 4;
  if (p === 'parar' || p === 'nao-tomado') return seguinte;
  const alvo = alvos.get(ins.pc);
  if (ins.classe === 'salto') return alvo ?? seguinte;
  const h = historia.get(ins.pc) ?? (p === '1-bit' ? 0 : 1);
  const tomar = p === '1-bit' ? h === 1 : h >= 2;
  return tomar && alvo !== undefined ? alvo : seguinte;
}

function atualizar(ins: Executada, p: Predicao, historia: Map<number, number>, alvos: Map<number, number>) {
  if (p === 'parar' || p === 'nao-tomado') return;
  if (ins.tomado) alvos.set(ins.pc, ins.proximo);
  if (ins.classe !== 'desvio') return;
  const h = historia.get(ins.pc) ?? (p === '1-bit' ? 0 : 1);
  historia.set(ins.pc, p === '1-bit' ? (ins.tomado ? 1 : 0) : Math.max(0, Math.min(3, h + (ins.tomado ? 1 : -1))));
}

/** Estágio de cada instrução (não descartada) num ciclo: [índice, estágio]. */
export function noCiclo(r: ResultadoPipeline, ciclo: number): { linha: LinhaPipeline; celula: Celula }[] {
  const out: { linha: LinhaPipeline; celula: Celula }[] = [];
  for (const l of r.linhas) {
    const c = l.celulas[ciclo - l.inicio];
    if (c) out.push({ linha: l, celula: c });
  }
  return out;
}

// ---------------------------------------------------------------- multiciclo (conceito)

/** Ciclos por classe no processador multiciclo do Harris & Harris (o do lab 10): lw 5, sw 4, tipo R/I 4, beq 3, jal 4. */
export const CICLOS_MULTICICLO: Record<Classe, number> = { load: 5, store: 4, alu: 4, mul: 4, desvio: 3, salto: 4, sistema: 4 };

export function ciclosMulticiclo(instrs: Executada[]): number {
  return instrs.reduce((s, i) => s + CICLOS_MULTICICLO[i.classe], 0);
}

/** Quantas instruções de cada classe (para o CPI do multiciclo e as calculadoras de desempenho). */
export function contarClasses(instrs: Executada[]): Record<Classe, number> {
  const c: Record<Classe, number> = { alu: 0, mul: 0, load: 0, store: 0, desvio: 0, salto: 0, sistema: 0 };
  for (const i of instrs) c[i.classe]++;
  return c;
}
