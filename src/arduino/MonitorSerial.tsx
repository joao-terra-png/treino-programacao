// Monitor serial (texto + caixa para mandar) e plotter (os números de cada linha, como o Serial Plotter da IDE:
// "23 45" são duas séries; "temp:23 umid:45" dá nomes a elas).
import { useEffect, useMemo, useRef, useState } from 'react';

export function MonitorSerial({ texto, aoEnviar, aoLimpar, rotulo = 'Monitor serial' }: {
  texto: string; aoEnviar?: (t: string) => void; aoLimpar: () => void; rotulo?: string;
}) {
  const [aba, setAba] = useState<'monitor' | 'plotter'>('monitor');
  const [linha, setLinha] = useState('');
  const [fimDeLinha, setFimDeLinha] = useState(true);
  const caixa = useRef<HTMLPreElement>(null);
  useEffect(() => { const c = caixa.current; if (c) c.scrollTop = c.scrollHeight; }, [texto, aba]);
  const enviar = () => { aoEnviar?.(linha + (fimDeLinha ? '\n' : '')); setLinha(''); };
  return (
    <section className="ard-serial" aria-label={rotulo}>
      <div className="ard-abas" role="tablist">
        <button role="tab" aria-selected={aba === 'monitor'} onClick={() => setAba('monitor')}>{rotulo}</button>
        <button role="tab" aria-selected={aba === 'plotter'} onClick={() => setAba('plotter')}>Plotter</button>
        <span className="espaco" />
        <button className="botao pequeno" onClick={aoLimpar}>Limpar</button>
      </div>
      {aba === 'monitor'
        ? <pre ref={caixa} className="saida ard-saida" aria-live="polite" tabIndex={0}>{texto.replace(/\r\n/g, '\n') || <span className="muted">(nada na serial ainda)</span>}</pre>
        : <Plotter texto={texto} />}
      {aoEnviar && (
        <form className="linha ard-enviar" onSubmit={(e) => { e.preventDefault(); enviar(); }}>
          <input value={linha} onChange={(e) => setLinha(e.target.value)} placeholder="Mandar para o Arduino (Serial.read)" aria-label="Texto para mandar pela serial" />
          <label className="muted" title="Acrescenta \n no fim, como o 'Nova linha' da IDE"><input type="checkbox" checked={fimDeLinha} onChange={(e) => setFimDeLinha(e.target.checked)} /> nova linha</label>
          <button className="botao pequeno" type="submit">Enviar</button>
        </form>
      )}
    </section>
  );
}

interface Serie { nome: string; pontos: number[] }

/** Lê as linhas completas da serial como pontos (as últimas `max`). Exportada para os testes. */
export function lerPlotter(texto: string, max = 300): Serie[] {
  const linhas = texto.split(/\r?\n/).slice(0, -1).slice(-max);
  const series: Serie[] = [];
  linhas.forEach((l, i) => {
    const partes = l.trim().split(/[\s,;\t]+/).filter(Boolean);
    let k = 0;
    for (const p of partes) {
      const m = /^(?:([^:]+):)?(-?\d+(?:\.\d+)?)$/.exec(p);
      if (!m) continue;
      const s = (series[k] ??= { nome: m[1] ?? `série ${k + 1}`, pontos: [] });
      if (m[1]) s.nome = m[1];
      while (s.pontos.length < i) s.pontos.push(NaN);
      s.pontos.push(Number(m[2]));
      k++;
    }
  });
  return series.slice(0, 6);
}

function Plotter({ texto }: { texto: string }) {
  const series = useMemo(() => lerPlotter(texto), [texto]);
  const todos = series.flatMap((s) => s.pontos.filter((v) => !Number.isNaN(v)));
  if (!todos.length) return <p className="muted ard-plotter-vazio">Escreva números com Serial.println (vários por linha, separados por espaço) para desenhar.</p>;
  const n = Math.max(...series.map((s) => s.pontos.length));
  let min = Math.min(...todos), max = Math.max(...todos);
  if (min === max) { min -= 1; max += 1; }
  const L = 600, A = 200, x = (i: number) => (n > 1 ? (i / (n - 1)) * L : L / 2), y = (v: number) => A - ((v - min) / (max - min)) * A;
  return (
    <figure className="ard-plotter">
      <svg viewBox={`-40 -8 ${L + 48} ${A + 16}`} role="img" aria-label={`Gráfico de ${series.map((s) => s.nome).join(', ')}`}>
        <text x={-6} y={4} textAnchor="end">{arredondar(max)}</text>
        <text x={-6} y={A} textAnchor="end">{arredondar(min)}</text>
        <line x1={0} x2={L} y1={A} y2={A} className="ard-eixo" />
        {series.map((s, k) => (
          <polyline key={k} fill="none" stroke={`var(--serie-${k + 1})`} strokeWidth={2} vectorEffect="non-scaling-stroke"
            points={s.pontos.map((v, i) => (Number.isNaN(v) ? '' : `${x(i)},${y(v)}`)).join(' ')} />
        ))}
      </svg>
      {series.length > 1 && (
        <figcaption className="ard-legenda">
          {series.map((s, k) => <span key={k}><i style={{ background: `var(--serie-${k + 1})` }} /> {s.nome}: {arredondar(s.pontos.at(-1) ?? NaN)}</span>)}
        </figcaption>
      )}
    </figure>
  );
}

const arredondar = (v: number) => (Number.isNaN(v) ? '–' : Math.abs(v) >= 100 ? v.toFixed(0) : String(Math.round(v * 100) / 100));
