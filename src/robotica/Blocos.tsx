// Blocos da teoria de robótica: :::robo (o sketch na arena, com replay) e :::pid (sliders dos ganhos e o gráfico do
// erro, recalculados na hora: o controlador roda em TypeScript, src/robotica/pid.ts, sem compilar nada).
import { useMemo, useRef, useState } from 'react';
import { Markdown } from '../components/Markdown';
import { Editor } from '../editor/Editor';
import type { BlocoTeoria } from '../conteudo/teoria';
import type { Diagnostic } from '../runners/types';
import { ArenaSvg } from './ArenaSvg';
import { ARENA_PID } from './exemplos';
import { simularPid, type Ganhos } from './pid';
import { SimuladorRobo, lerArenaSegura } from './SimuladorRobo';

type Bloco = Extract<BlocoTeoria, { tipo: 'robo' | 'pid' }>;

export function BlocoRobotica({ bloco }: { bloco: Bloco }) {
  return bloco.tipo === 'robo' ? <BlocoRobo bloco={bloco} /> : <BlocoPid bloco={bloco} />;
}

function BlocoRobo({ bloco }: { bloco: Extract<Bloco, { tipo: 'robo' }> }) {
  const codigo = useRef(bloco.codigo);
  const [pedido, setPedido] = useState(0);
  const [diag, setDiag] = useState<Diagnostic[]>([]);
  return (
    <div className="bloco robo-bloco">
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <Editor valorInicial={bloco.codigo} linguagem="arduino" rotulo="Sketch do robô" aoMudar={(c) => { codigo.current = c; }}
        aoRodar={() => setPedido((p) => p + 1)} diagnosticos={diag} alturaMax="420px" />
      <div className="linha" style={{ margin: '8px 0' }}>
        <button className="botao" onClick={() => setPedido((p) => p + 1)}>▶ Rodar na arena</button>
      </div>
      <SimuladorRobo codigo={() => codigo.current} arena={bloco.arena} pedidoRodar={pedido} aoResultado={(r) => setDiag(r?.diagnostics ?? [])} />
    </div>
  );
}

const CONTROLES: { chave: keyof Ganhos; nome: string; max: number; passo: number }[] = [
  { chave: 'kp', nome: 'Kp', max: 300, passo: 5 },
  { chave: 'ki', nome: 'Ki', max: 100, passo: 1 },
  { chave: 'kd', nome: 'Kd', max: 20, passo: 0.5 },
  { chave: 'base', nome: 'Base', max: 255, passo: 5 },
];

function BlocoPid({ bloco }: { bloco: Extract<Bloco, { tipo: 'pid' }> }) {
  const [g, setG] = useState<Ganhos>(bloco.ganhos);
  const { arena } = useMemo(() => lerArenaSegura(bloco.arena || ARENA_PID), [bloco.arena]);
  const r = useMemo(() => (arena ? simularPid(arena, g) : null), [arena, g]);
  const [quadro, setQuadro] = useState<number | null>(null);
  if (!arena || !r) return <p className="ard-erro">Arena inválida no bloco de PID.</p>;
  const ultimo = r.rastro.quadros.length - 1;
  const q = Math.min(quadro ?? ultimo, ultimo);
  const T = arena.tempo, W = 600, H = 120;
  const x = (t: number) => (t / T) * W, y = (e: number) => H / 2 - (e / 2) * (H / 2 - 4);
  const pontos = r.erros.filter((_, i) => i % 2 === 0).map((p) => `${x(p.t).toFixed(1)},${y(p.e).toFixed(1)}`).join(' ');
  const tq = r.rastro.quadros[q]?.t ?? 0;
  return (
    <div className="bloco robo-bloco robo-pid">
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <div className="robo-ganhos">
        {CONTROLES.map((c) => (
          <label key={c.chave}>
            <span>{c.nome} <output>{String(g[c.chave]).replace('.', ',')}</output></span>
            <input type="range" min={0} max={c.max} step={c.passo} value={g[c.chave]}
              onChange={(e) => { setG({ ...g, [c.chave]: Number(e.target.value) }); setQuadro(null); }} />
          </label>
        ))}
        <button className="botao pequeno" onClick={() => { setG(bloco.ganhos); setQuadro(null); }}>Voltar aos valores do texto</button>
      </div>
      <ArenaSvg arena={arena} rastro={r.rastro} quadro={q} rotulo={`Pista com o percurso do robô para Kp ${g.kp}, Ki ${g.ki} e Kd ${g.kd}`} />
      <input type="range" min={0} max={ultimo} value={q} aria-label="Instante mostrado" onChange={(e) => setQuadro(Number(e.target.value))} className="robo-instante" />
      <figure className="robo-grafico">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Erro ao longo de ${T} s; erro médio ${r.erroMedio.toFixed(2)}`}>
          <line className="zero" x1={0} x2={W} y1={H / 2} y2={H / 2} />
          <polyline className="erro" points={pontos} />
          <line className="agora" x1={x(tq)} x2={x(tq)} y1={0} y2={H} />
        </svg>
        <figcaption className="muted">
          Erro (posição da linha, −2 a 2) ao longo de {T} s. Erro médio {r.erroMedio.toFixed(2).replace('.', ',')};
          {' '}{Math.round(r.rastro.naLinha ?? 0)}% do caminho na linha{r.rastro.batidas.length ? `; ${r.rastro.batidas.length} batida(s)` : ''}.
        </figcaption>
      </figure>
    </div>
  );
}
