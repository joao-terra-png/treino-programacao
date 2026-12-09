// Gráfico de linhas/barras do motor (operações × n, tempo medido × curva teórica, custo por operação).
// Regras: uma escala só no eixo y, cores das séries por tokens (--serie-1…6, em ordem fixa), legenda com 2+
// séries e o nome escrito no fim de cada linha (até 4), grade discreta e dica com os valores ao apontar.
import { useRef, useState, type PointerEvent } from 'react';
import type { DesenhoGrafico } from './tipos';

const L = 560, A = 280;
const M = { esq: 56, dir: 96, topo: 14, base: 40 };

const fmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const fmtCurto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
export const formatarValor = (v: number) => (Math.abs(v) >= 100000 ? fmtCurto.format(v) : fmt.format(v));

/** Marcas "redondas" (1, 2, 5 × 10^k) entre min e max. */
export function marcas(min: number, max: number, quantas = 5): number[] {
  if (max <= min) return [min];
  const bruto = (max - min) / quantas;
  const p = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 5, 10].map((k) => k * p).find((k) => k >= bruto) ?? 10 * p;
  const r: number[] = [];
  for (let v = Math.ceil(min / passo) * passo; v <= max + passo * 1e-9; v += passo) r.push(Number(v.toPrecision(12)));
  return r;
}

export function Grafico({ d, altura = A }: { d: DesenhoGrafico; altura?: number }) {
  const svg = useRef<SVGSVGElement>(null);
  const [foco, setFoco] = useState<number | null>(null);
  const pontos = d.series.flatMap((s) => s.pontos);
  const xs = [...new Set(pontos.map((p) => p[0]))].sort((a, b) => a - b);
  const barras = d.series.some((s) => s.estilo === 'barras');
  const xMin = barras ? Math.min(...xs) - 0.5 : Math.min(...xs);
  const xMax = barras ? Math.max(...xs) + 0.5 : Math.max(...xs);
  const ysValidos = pontos.map((p) => p[1]).filter((y) => Number.isFinite(y) && (!d.logY || y > 0));
  const yMaxBruto = Math.max(1e-9, ...ysValidos);
  const yMinLog = Math.max(1e-9, Math.min(...ysValidos.filter((y) => y > 0), 1));
  const H = altura - M.topo - M.base;
  const W = L - M.esq - M.dir;

  const lo = d.logY ? Math.floor(Math.log10(yMinLog)) : 0;
  const hi = d.logY ? Math.max(lo + 1, Math.ceil(Math.log10(yMaxBruto))) : 0;
  const ticksY = d.logY ? Array.from({ length: hi - lo + 1 }, (_, k) => 10 ** (lo + k)) : marcas(0, yMaxBruto);
  const yMax = d.logY ? 10 ** hi : Math.max(yMaxBruto, ticksY.at(-1) ?? yMaxBruto);
  const px = (x: number) => M.esq + (xMax === xMin ? W / 2 : ((x - xMin) / (xMax - xMin)) * W);
  const py = (y: number) => {
    if (d.logY) {
      const v = Math.log10(Math.max(y, 10 ** lo));
      return M.topo + H - ((v - lo) / (hi - lo)) * H;
    }
    return M.topo + H - (Math.min(y, yMax) / yMax) * H;
  };
  const ticksX = barras && xs.length <= 16 ? xs : marcas(xMin, xMax, 6).filter((x) => x >= xMin && x <= xMax);
  const nBarras = d.series.filter((s) => s.estilo === 'barras').length;
  const larguraBarra = barras ? Math.max(2, (W / Math.max(1, xs.length)) * 0.7 / Math.max(1, nBarras)) : 0;
  const rotularLinhas = d.series.length <= 4;

  const mover = (e: PointerEvent<SVGSVGElement>) => {
    const m = svg.current?.getScreenCTM();
    if (!m || !xs.length) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    let melhor = xs[0]!;
    for (const x of xs) if (Math.abs(px(x) - p.x) < Math.abs(px(melhor) - p.x)) melhor = x;
    setFoco(melhor);
  };

  // Rótulos no fim das linhas: empurra para não se sobreporem.
  const fins = d.series.map((s, k) => {
    const ult = s.pontos.at(-1);
    return { k, y: ult ? py(ult[1]) : 0, nome: s.nome };
  }).sort((a, b) => a.y - b.y);
  for (let i = 1; i < fins.length; i++) if (fins[i]!.y - fins[i - 1]!.y < 13) fins[i]!.y = fins[i - 1]!.y + 13;

  return (
    <div className="grafico">
      {d.series.length >= 2 && (
        <ul className="grafico-legenda">
          {d.series.map((s, k) => (
            <li key={s.nome}><span className={`grafico-amostra${s.estilo === 'tracejada' ? ' tracejada' : ''}`} style={{ ['--cor' as string]: `var(--serie-${((d.series[k]!.cor ?? k) % 6) + 1})` }} />{s.nome}</li>
          ))}
        </ul>
      )}
      <svg ref={svg} viewBox={`0 0 ${L} ${altura}`} className="grafico-svg" role="img"
        aria-label={`${d.titulo ?? 'Gráfico'}: ${d.eixoY} em função de ${d.eixoX}`}
        onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setFoco(null)}>
        {ticksY.map((t) => (
          <g key={t}>
            <line x1={M.esq} x2={M.esq + W} y1={py(t)} y2={py(t)} className="grafico-grade" />
            <text x={M.esq - 6} y={py(t) + 4} textAnchor="end" className="grafico-marca">{formatarValor(t)}</text>
          </g>
        ))}
        {ticksX.map((t) => (
          <text key={t} x={px(t)} y={M.topo + H + 16} textAnchor="middle" className="grafico-marca">{formatarValor(t)}</text>
        ))}
        <line x1={M.esq} x2={M.esq + W} y1={M.topo + H} y2={M.topo + H} className="grafico-eixo" />
        <text x={M.esq + W / 2} y={altura - 4} textAnchor="middle" className="grafico-titulo-eixo">{d.eixoX}</text>
        <text x={12} y={M.topo + H / 2} textAnchor="middle" className="grafico-titulo-eixo" transform={`rotate(-90 12 ${M.topo + H / 2})`}>{d.eixoY}{d.logY ? ' (escala log)' : ''}</text>

        {d.series.map((s, k) => {
          const cor = `var(--serie-${((d.series[k]!.cor ?? k) % 6) + 1})`;
          if (s.estilo === 'barras') {
            const ib = d.series.slice(0, k).filter((x) => x.estilo === 'barras').length;
            return (
              <g key={s.nome} style={{ fill: cor }}>
                {s.pontos.map(([x, y]) => {
                  const x0 = px(x) - (larguraBarra * nBarras) / 2 + ib * larguraBarra;
                  const y0 = py(y);
                  return <rect key={x} x={x0 + 1} y={y0} width={Math.max(1, larguraBarra - 2)} height={Math.max(0, M.topo + H - y0)} rx={Math.min(3, larguraBarra / 3)} />;
                })}
              </g>
            );
          }
          const validos = s.pontos.filter(([, y]) => Number.isFinite(y) && (!d.logY || y > 0));
          const caminho = validos.map(([x, y], i) => `${i ? 'L' : 'M'}${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(' ');
          return (
            <g key={s.nome}>
              <path d={caminho} className={`grafico-linha${s.estilo === 'tracejada' ? ' tracejada' : ''}`} style={{ stroke: cor }} />
              {validos.length <= 24 && s.estilo !== 'tracejada' && validos.map(([x, y]) => <circle key={x} cx={px(x)} cy={py(y)} r={3.5} className="grafico-ponto" style={{ fill: cor }} />)}
            </g>
          );
        })}
        {rotularLinhas && !barras && fins.map((f) => (
          <text key={f.k} x={M.esq + W + 6} y={f.y + 4} className="grafico-rotulo">{f.nome}</text>
        ))}
        {foco !== null && (
          <line x1={px(foco)} x2={px(foco)} y1={M.topo} y2={M.topo + H} className="grafico-mira" />
        )}
      </svg>
      {foco !== null && (
        <div className="grafico-dica" role="status">
          <strong>{d.eixoX} = {formatarValor(foco)}</strong>
          {d.series.map((s, k) => {
            const p = s.pontos.find((q) => q[0] === foco);
            return p ? <div key={s.nome}><span className="grafico-amostra" style={{ ['--cor' as string]: `var(--serie-${((d.series[k]!.cor ?? k) % 6) + 1})` }} />{s.nome}: {formatarValor(p[1])}</div> : null;
          })}
        </div>
      )}
    </div>
  );
}
