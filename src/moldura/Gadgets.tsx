import { useId, useState } from 'react';
import { db, useConsulta } from '../dados/db';
import { atividadePorDia, sequencias } from '../dados/estatisticas';

/** Gadgets da área de trabalho (só na tela inicial em telas grandes): calendário com a sequência e o medidor. */
export function Gadgets({ resolvidos, total }: { resolvidos: number; total: number }) {
  const subs = useConsulta(() => db.submissoes.toArray(), []);
  const [agora] = useState(() => Date.now());
  const seq = subs ? sequencias(atividadePorDia(subs).keys(), agora).atual : 0;
  const hoje = new Date(agora);
  return (
    <aside className="gadgets" aria-label="Resumo">
      <div className="gadget-calendario">
        <div className="mes">{hoje.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</div>
        <div className="dia">{hoje.getDate()}</div>
        <div className="semana">{hoje.toLocaleDateString('pt-BR', { weekday: 'long' })}</div>
        <div className="seq">{seq === 0 ? 'Treine hoje para começar uma sequência' : `${seq} ${seq === 1 ? 'dia' : 'dias seguidos'} treinando`}</div>
      </div>
      <Medidor pct={total ? (100 * resolvidos) / total : 0} legenda={`${resolvidos} de ${total}`} />
    </aside>
  );
}

/** Mostrador com aro cromado: a porcentagem dos exercícios resolvidos. */
function Medidor({ pct, legenda }: { pct: number; legenda: string }) {
  const id = useId();
  const ang = -120 + (pct / 100) * 240;
  const rad = (a: number) => ((a - 90) * Math.PI) / 180;
  const ponto = (a: number, r: number) => [80 + r * Math.cos(rad(a)), 80 + r * Math.sin(rad(a))] as const;
  const [ax, ay] = ponto(-120, 48), [bx, by] = ponto(ang, 48), [px, py] = ponto(ang, 50);
  return (
    <svg className="gadget-medidor" viewBox="0 0 160 160" role="img" aria-label={`${Math.round(pct)}% dos exercícios resolvidos (${legenda})`}>
      <defs>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fbfdff" /><stop offset="0.5" stopColor="#9aa8b6" /><stop offset="1" stopColor="#eef3f8" /></linearGradient>
        <radialGradient id={`${id}f`} cx="0.5" cy="0.4" r="0.6"><stop offset="0" stopColor="#2a3644" /><stop offset="1" stopColor="#05080c" /></radialGradient>
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.5" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#5df06a" /><stop offset="1" stopColor="#20c0ff" /></linearGradient>
      </defs>
      <circle cx="80" cy="80" r="76" fill={`url(#${id}a)`} stroke="#5b6977" />
      <circle cx="80" cy="80" r="67" fill={`url(#${id}f)`} stroke="#000" />
      {Array.from({ length: 13 }, (_, i) => {
        const a = -120 + i * 20, [x1, y1] = ponto(a, 62), [x2, y2] = ponto(a, i % 3 ? 56 : 52);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#d6e6f5" strokeWidth={i % 3 ? 1.2 : 2.2} />;
      })}
      {pct > 0 && <path d={`M${ax} ${ay} A48 48 0 ${ang + 120 > 180 ? 1 : 0} 1 ${bx} ${by}`} fill="none" stroke={`url(#${id}c)`} strokeWidth="5" strokeLinecap="round" />}
      <line x1="80" y1="80" x2={px} y2={py} stroke="#ff4a3a" strokeWidth="3" strokeLinecap="round" />
      <circle cx="80" cy="80" r="6" fill="#dfe6ee" stroke="#6b7a89" />
      <text x="80" y="118" textAnchor="middle" fill="#fff" fontSize="20" fontWeight="600">{Math.round(pct)}%</text>
      <text x="80" y="133" textAnchor="middle" fill="#c9d8e8" fontSize="9.5">dos exercícios</text>
      <ellipse cx="80" cy="50" rx="52" ry="30" fill={`url(#${id}r)`} />
    </svg>
  );
}
