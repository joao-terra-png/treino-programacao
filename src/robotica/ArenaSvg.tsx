// Desenho da arena em SVG (y para cima, como na física): fita, paredes, caixas, objetos, chegada, vaga e o robô num
// quadro do replay, com o rastro até ali, as batidas e os sensores acesos. O editor de arena desenha por cima (children).
import type { ReactNode, Ref } from 'react';
import type { Arena } from './arena';
import { ROBO, type Quadro, type Rastro } from './mundo';
import '../styles/arduino.css';
import '../styles/robotica.css';

interface Props {
  arena: Arena;
  rastro?: Rastro | null;
  /** Índice do quadro mostrado (o robô na posição inicial quando não há rastro). */
  quadro?: number;
  rotulo: string;
  children?: ReactNode;
  svgRef?: Ref<SVGSVGElement>;
  onPointerDown?: (e: React.PointerEvent<SVGSVGElement>) => void;
  onPointerMove?: (e: React.PointerEvent<SVGSVGElement>) => void;
  className?: string;
}

const graus = (rad: number) => (rad * 180) / Math.PI;

export function Robo({ q }: { q: Pick<Quadro, 'x' | 'y' | 'ang' | 'linha' | 'dist'> }) {
  const meia = ROBO.bitola / 2;
  return (
    <g transform={`translate(${q.x} ${q.y}) rotate(${graus(q.ang)})`}>
      {q.dist < 400 && <line className="raio" x1={ROBO.raio} y1={0} x2={ROBO.raio + q.dist} y2={0} />}
      <rect className="roda" x={-ROBO.roda / 2} y={meia - 1} width={ROBO.roda} height={2} rx={0.6} />
      <rect className="roda" x={-ROBO.roda / 2} y={-meia - 1} width={ROBO.roda} height={2} rx={0.6} />
      <circle className="robo-corpo" r={ROBO.raio} />
      <path className="robo-frente" d={`M ${ROBO.raio - 3} -2 L ${ROBO.raio - 0.8} 0 L ${ROBO.raio - 3} 2`} />
      {q.linha.map((v, i) => (
        <circle key={i} className={v > 500 ? 'sensor aceso' : 'sensor'} cx={ROBO.sensorFrente} cy={(2 - i) * ROBO.sensorPasso} r={0.7} />
      ))}
    </g>
  );
}

export function ArenaSvg({ arena, rastro, quadro = 0, rotulo, children, svgRef, onPointerDown, onPointerMove, className }: Props) {
  const { largura: L, altura: A } = arena;
  const qs = rastro?.quadros ?? [];
  const q = qs[Math.min(quadro, qs.length - 1)];
  const t = q?.t ?? 0;
  const coletados = new Set(rastro?.coletas.filter((c) => c.t <= t).map((c) => c.i));
  const passo = L > 400 || A > 400 ? 50 : 10;
  const inicio = { x: arena.inicio.x, y: arena.inicio.y, ang: (arena.inicio.ang * Math.PI) / 180, linha: [0, 0, 0, 0, 0], dist: 999 };
  return (
    <svg ref={svgRef} className={`arena ${className ?? ''}`} viewBox={`-2 -2 ${L + 4} ${A + 4}`} role="img" aria-label={rotulo}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove}>
      <g transform={`translate(0 ${A}) scale(1 -1)`}>
        <rect className="chao" width={L} height={A} />
        <g className="grade">
          {Array.from({ length: Math.floor(L / passo) - 1 }, (_, i) => <line key={`x${i}`} x1={(i + 1) * passo} x2={(i + 1) * passo} y1={0} y2={A} />)}
          {Array.from({ length: Math.floor(A / passo) - 1 }, (_, i) => <line key={`y${i}`} y1={(i + 1) * passo} y2={(i + 1) * passo} x1={0} x2={L} />)}
        </g>
        {arena.vaga && <rect className="vaga" x={arena.vaga.x} y={arena.vaga.y} width={arena.vaga.w} height={arena.vaga.h} />}
        {arena.chegada && <circle className="chegada" cx={arena.chegada.x} cy={arena.chegada.y} r={arena.chegada.r} />}
        {arena.linhas.map((l, i) => <polyline key={i} className="fita" points={l.map((p) => `${p.x},${p.y}`).join(' ')} />)}
        {arena.caixas.map((c, i) => <rect key={i} className="caixa" x={c.x} y={c.y} width={c.w} height={c.h} />)}
        {arena.paredes.map(([a, b], i) => <line key={i} className="parede" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />)}
        <rect className="borda" width={L} height={A} />
        {arena.objetos.map((o, i) => !coletados.has(i) && <circle key={i} className="objeto" cx={o.x} cy={o.y} r={2} />)}
        {qs.length > 1 && <polyline className="rastro" points={qs.slice(0, quadro + 1).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} />}
        {rastro?.batidas.filter((b) => b.t <= t).map((b, i) => <circle key={i} className="batida" cx={b.x} cy={b.y} r={1.6} />)}
        <Robo q={q ?? inicio} />
        {children}
      </g>
    </svg>
  );
}
