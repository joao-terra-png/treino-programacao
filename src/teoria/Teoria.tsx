import { lazy, Suspense } from 'react';
import { Markdown } from '../components/Markdown';
import type { BlocoTeoria } from '../conteudo/teoria';
import { BlocoExecutar } from './BlocoExecutar';
import { BlocoLacuna } from './BlocoLacuna';
import { BlocoPreveja } from './BlocoPreveja';
import { BlocoQuiz } from './BlocoQuiz';
import { BlocoPassoAPasso, BlocoTabelaVerdade, BlocoTesteDeMesa, BlocoVisualizar } from './BlocosLogica';
import { BlocoComplexidade, BlocoCorrida, BlocoMedicao, BlocoTeoremaMestre } from './BlocosAnalise';

// O terminal de Git traz o isomorphic-git: só baixa nas páginas que têm um.
const BlocoTerminal = lazy(() => import('./BlocoTerminal').then((m) => ({ default: m.BlocoTerminal })));

// Simulador RISC-V e editores de lógica digital: só nas páginas da trilha de AOC que os usam.
const BlocoAoc = lazy(() => import('./BlocosAoc').then((m) => ({ default: m.BlocoAoc })));
// Caminho de dados, pipeline, cache e desempenho (AOC parte 3).
const BlocoOrganizacao = lazy(() => import('../organizacao/Blocos').then((m) => ({ default: m.BlocoOrganizacao })));
// Eletrônica: simulador de circuitos, código de cores, protoboard e calculadora do LED.
const BlocoEletronica = lazy(() => import('../eletronica/Blocos').then((m) => ({ default: m.BlocoEletronica })));
// Arduino: o sketch na placa simulada (traz o clang só ao rodar e os componentes da Wokwi).
const BlocoArduino = lazy(() => import('../arduino/Blocos').then((m) => ({ default: m.BlocoArduino })));
// Robô: o sketch na arena com replay (robo) e o controlador PID que roda na página (pid).
const BlocoRobotica = lazy(() => import('../robotica/Blocos').then((m) => ({ default: m.BlocoRobotica })));
// Verilog na placa do simulador DE0-CV (iframe).
const BlocoPlaca = lazy(() => import('./BlocoPlaca').then((m) => ({ default: m.BlocoPlaca })));

const ICONE = { 'erro-comum': '⚠️', comparacao: '⇄', nota: 'ℹ️' } as const;

/** Renderiza a teoria já lida (Markdown + blocos interativos). */
export function Teoria({ blocos }: { blocos: BlocoTeoria[] }) {
  return (
    <div className="teoria">
      {blocos.map((b, i) => {
        switch (b.tipo) {
          case 'markdown': return <Markdown key={i} texto={b.texto} />;
          case 'executar': return <BlocoExecutar key={i} bloco={b} />;
          case 'preveja': return <BlocoPreveja key={i} bloco={b} />;
          case 'quiz': return <BlocoQuiz key={i} bloco={b} />;
          case 'lacuna': return <BlocoLacuna key={i} bloco={b} />;
          case 'visualizar': return <BlocoVisualizar key={i} bloco={b} />;
          case 'passo-a-passo': return <BlocoPassoAPasso key={i} bloco={b} />;
          case 'teste-de-mesa': return <BlocoTesteDeMesa key={i} bloco={b} />;
          case 'tabela-verdade': return <BlocoTabelaVerdade key={i} bloco={b} />;
          case 'complexidade': return <BlocoComplexidade key={i} bloco={b} />;
          case 'teorema-mestre': return <BlocoTeoremaMestre key={i} bloco={b} />;
          case 'medicao': return <BlocoMedicao key={i} bloco={b} />;
          case 'corrida': return <BlocoCorrida key={i} bloco={b} />;
          case 'terminal': return <Suspense key={i} fallback={<p className="muted">Carregando o terminal…</p>}><BlocoTerminal bloco={b} /></Suspense>;
          case 'riscv': case 'decodificador': case 'karnaugh': case 'circuito': case 'fsm': case 'bases': case 'ieee754': case 'bytes':
            return <Suspense key={i} fallback={<p className="muted">Carregando…</p>}><BlocoAoc bloco={b} /></Suspense>;
          case 'placa': return <Suspense key={i} fallback={<p className="muted">Carregando…</p>}><BlocoPlaca bloco={b} /></Suspense>;
          case 'datapath': case 'pipeline': case 'cache': case 'desempenho':
            return <Suspense key={i} fallback={<p className="muted">Carregando…</p>}><BlocoOrganizacao bloco={b} /></Suspense>;
          case 'eletrico': case 'cores-resistor': case 'protoboard': case 'led':
            return <Suspense key={i} fallback={<p className="muted">Carregando…</p>}><BlocoEletronica bloco={b} /></Suspense>;
          case 'arduino': return <Suspense key={i} fallback={<p className="muted">Carregando…</p>}><BlocoArduino bloco={b} /></Suspense>;
          case 'robo': case 'pid': return <Suspense key={i} fallback={<p className="muted">Carregando…</p>}><BlocoRobotica bloco={b} /></Suspense>;
          case 'caixa':
            return (
              <aside key={i} className={`bloco caixa-${b.variante}`}>
                <div className="bloco-titulo"><span aria-hidden>{ICONE[b.variante]}</span> {b.titulo}</div>
                <Markdown texto={b.texto} />
              </aside>
            );
        }
      })}
    </div>
  );
}
