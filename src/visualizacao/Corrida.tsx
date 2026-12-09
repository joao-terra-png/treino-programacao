// Modo "corrida": dois algoritmos de ordenação lado a lado com a mesma entrada e o mesmo relógio
// (o passo i de cada um). Quem termina primeiro fica parado no estado final; os contadores mostram o trabalho real.
import { useMemo, useState } from 'react';
import { Desenho } from './Desenho';
import { Contadores, Controles, useTeclasVisualizacao } from './Visualizador';
import { CamposEntrada } from './VisualizacaoAlgoritmo';
import { CORREDORES, VISUALIZACAO } from './registro';
import { todosOsPassos, type Entrada, type Passo } from './tipos';


function Pista({ id, aoTrocar, passos, i, outro }: { id: string; aoTrocar: (id: string) => void; passos: Passo[]; i: number; outro: string }) {
  const p = passos[Math.min(i, passos.length - 1)]!;
  const terminou = i >= passos.length - 1;
  const barras = p.desenhos.find((d) => d.tipo === 'vetor');
  return (
    <section className="cartao corrida-pista" aria-label={VISUALIZACAO.get(id)?.titulo}>
      <select value={id} onChange={(e) => aoTrocar(e.target.value)} aria-label="Algoritmo">
        {CORREDORES.map((c) => <option key={c} value={c} disabled={c === outro}>{VISUALIZACAO.get(c)!.titulo}</option>)}
      </select>
      {barras && <Desenho d={barras} />}
      <Contadores valores={p.contadores} />
      <p className="corrida-estado" aria-live="polite">
        {terminou ? <strong className="ok-texto">Terminou em {passos.length} passos.</strong> : <span className="muted">{p.explicacao}</span>}
      </p>
    </section>
  );
}

export function Corrida({ a: a0 = 'insertion-sort', b: b0 = 'merge-sort', entradaInicial }: { a?: string; b?: string; entradaInicial?: Entrada }) {
  const [a, setA] = useState(CORREDORES.includes(a0) ? a0 : 'insertion-sort');
  const [b, setB] = useState(CORREDORES.includes(b0) && b0 !== a0 ? b0 : 'merge-sort');
  const base = VISUALIZACAO.get('bubble-sort')!;
  const [entrada, setEntrada] = useState<Entrada>(entradaInicial ?? { vetor: [29, 10, 14, 37, 13, 5, 21, 8, 33, 2, 17, 40] });
  const [i, setI] = useState(0);
  const pa = useMemo(() => todosOsPassos(VISUALIZACAO.get(a)!, { ...entrada, escolha: 1 }), [a, entrada]);
  const pb = useMemo(() => todosOsPassos(VISUALIZACAO.get(b)!, { ...entrada, escolha: 1 }), [b, entrada]);
  const total = Math.max(pa.length, pb.length);
  const irPara = (n: number) => setI(Math.max(0, Math.min(total - 1, n)));
  const teclas = useTeclasVisualizacao(i, total, irPara);
  const fim = i >= total - 1;
  const ca = pa.at(-1)!.contadores?.['comparações'] ?? 0, cb = pb.at(-1)!.contadores?.['comparações'] ?? 0;

  return (
    <div className="vis" tabIndex={0} onKeyDown={teclas} aria-label="Corrida de algoritmos de ordenação">
      <CamposEntrada vis={base} valor={entrada} aoAplicar={(e) => { setEntrada(e); setI(0); }} />
      <Controles i={i} total={total} irPara={irPara} />
      <div className="corrida">
        <Pista id={a} aoTrocar={(x) => { setA(x); setI(0); }} passos={pa} i={i} outro={b} />
        <Pista id={b} aoTrocar={(x) => { setB(x); setI(0); }} passos={pb} i={i} outro={a} />
      </div>
      {fim && (
        <p className="vis-explicacao">
          Placar com {entrada.vetor?.length} elementos: {VISUALIZACAO.get(a)!.titulo} fez {ca} comparações e {VISUALIZACAO.get(b)!.titulo} fez {cb}.
          {' '}Os passos medem o que o desenho mostra; o que conta para a complexidade são os contadores. Experimente entradas maiores,
          ordenadas e invertidas.
        </p>
      )}
    </div>
  );
}
