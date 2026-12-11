// Blocos da teoria de AOC: simulador RISC-V, decodificador, conversores, mapa de Karnaugh, circuito e máquina de
// estados. Um pedaço só (lazy), baixado nas páginas que têm algum deles.
import { Markdown } from '../components/Markdown';
import type { BlocoTeoria } from '../conteudo/teoria';
import { Simulador } from '../riscv/Simulador';
import { Decodificador } from '../riscv/Decodificador';
import { lerFuncao } from '../digital/booleana';
import { MapaKarnaugh, type Valor } from '../digital/MapaKarnaugh';
import { EditorCircuito } from '../digital/EditorCircuito';
import { EditorFsm } from '../digital/EditorFsm';
import { ConversorBases, ConversorBytes, ConversorIeee754 } from '../digital/Conversores';

type BlocoAoc = Extract<BlocoTeoria, { tipo: 'riscv' | 'decodificador' | 'karnaugh' | 'circuito' | 'fsm' | 'bases' | 'ieee754' | 'bytes' }>;

const TITULO: Record<BlocoAoc['tipo'], string> = {
  riscv: '▶ Experimente no simulador', decodificador: '⌗ Decodificador de instruções', karnaugh: '▦ Mapa de Karnaugh',
  circuito: '⎍ Monte o circuito', fsm: '◎ Máquina de estados', bases: '⇄ Conversor de bases', ieee754: '⇄ IEEE 754 (float)',
  bytes: '⇄ Bytes na memória',
};

function valoresDe(nomes: string[], funcao: string): Valor[] | undefined {
  if (!funcao) return undefined;
  const f = lerFuncao(funcao, nomes);
  return Array.from({ length: 1 << nomes.length }, (_, m) => (f.uns.includes(m) ? 1 : f.dcs.includes(m) ? 'X' : 0));
}

function Conteudo({ b }: { b: BlocoAoc }) {
  switch (b.tipo) {
    case 'riscv': return <Simulador codigoInicial={b.codigo} entradaInicial={b.entrada} compacto />;
    case 'decodificador': return <Decodificador inicial={b.inicial} />;
    case 'karnaugh': return <MapaKarnaugh nomes={b.nomes} inicial={valoresDe(b.nomes, b.funcao)} />;
    case 'circuito': return <EditorCircuito inicial={b.circuito} tabela />;
    case 'fsm': return <EditorFsm inicial={b.fsm} />;
    case 'bases': return <ConversorBases inicial={b.valor} />;
    case 'ieee754': return <ConversorIeee754 inicial={b.valor} />;
    case 'bytes': return <ConversorBytes inicial={b.valor} />;
  }
}

export function BlocoAoc({ bloco }: { bloco: BlocoAoc }) {
  return (
    <div className="bloco">
      <div className="bloco-titulo">{TITULO[bloco.tipo]}</div>
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <Conteudo b={bloco} />
    </div>
  );
}
