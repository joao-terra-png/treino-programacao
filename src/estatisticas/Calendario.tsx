import { useEffect, useRef, useState } from 'react';
import { gradeCalendario, type CelulaCalendario } from '../dados/estatisticas';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const CELULA = 11;
const PASSO = 14; // célula + 3 px de espaço
const ESQ = 28; // coluna dos dias da semana
const TOPO = 16; // linha dos meses

/** Nível de cor (0 = nada; 1..4 = um só matiz, do claro ao escuro). */
function nivel(n: number): number {
  if (n === 0) return 0;
  if (n === 1) return 1;
  if (n <= 3) return 2;
  if (n <= 6) return 3;
  return 4;
}

function descrever(c: CelulaCalendario): string {
  const [a, m, d] = c.dia.split('-');
  const quando = `${d}/${m}/${a}`;
  return c.quantidade === 0 ? `${quando}: nenhum envio` : `${quando}: ${c.quantidade} ${c.quantidade === 1 ? 'envio' : 'envios'}`;
}

/** Calendário de atividade estilo GitHub (53 semanas), com o dia sob o cursor descrito abaixo. */
export function Calendario({ atividade, agora }: { atividade: Map<string, number>; agora: number }) {
  const grade = gradeCalendario(atividade, agora);
  const [foco, setFoco] = useState<CelulaCalendario | null>(null);
  const rolagem = useRef<HTMLDivElement>(null);
  // No celular o calendário não cabe: começa mostrando as semanas mais recentes.
  useEffect(() => { rolagem.current?.scrollTo({ left: rolagem.current.scrollWidth }); }, []);

  const rotulosMes: { x: number; texto: string }[] = [];
  grade.forEach((semana, i) => {
    const primeiro = semana.find((c) => c.dia.endsWith('-01'));
    if (primeiro) rotulosMes.push({ x: ESQ + i * PASSO, texto: MESES[Number(primeiro.dia.slice(5, 7)) - 1]! });
  });
  const largura = ESQ + grade.length * PASSO;
  const altura = TOPO + 7 * PASSO;

  return (
    <div>
      <div ref={rolagem} className="calendario" onMouseLeave={() => setFoco(null)}>
        <svg width={largura} height={altura} role="img" aria-label="Envios por dia nas últimas 53 semanas">
          {rotulosMes.map((r) => <text key={r.x} x={r.x} y={10} className="cal-rotulo">{r.texto}</text>)}
          {[['seg', 1], ['qua', 3], ['sex', 5]].map(([t, d]) => (
            <text key={t} x={0} y={TOPO + (d as number) * PASSO + 9} className="cal-rotulo">{t}</text>
          ))}
          {grade.map((semana, i) => semana.map((c, d) => c.futuro ? null : (
            <rect key={c.dia} x={ESQ + i * PASSO} y={TOPO + d * PASSO} width={CELULA} height={CELULA} rx={2}
              className={`cal-celula n${nivel(c.quantidade)}${foco?.dia === c.dia ? ' foco' : ''}`}
              onMouseEnter={() => setFoco(c)} onClick={() => setFoco(c)}>
              <title>{descrever(c)}</title>
            </rect>
          )))}
        </svg>
      </div>
      <div className="linha" style={{ fontSize: 13, marginTop: 4 }}>
        <span className="muted" aria-live="polite">{foco ? descrever(foco) : 'Passe o mouse (ou toque) num dia para ver os envios.'}</span>
        <span className="espaco" />
        <span className="muted">menos</span>
        {[0, 1, 2, 3, 4].map((n) => (
          <svg key={n} width={CELULA} height={CELULA} aria-hidden="true"><rect width={CELULA} height={CELULA} rx={2} className={`cal-celula n${n}`} /></svg>
        ))}
        <span className="muted">mais</span>
      </div>
    </div>
  );
}
