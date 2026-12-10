import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { indice, totalDaTrilha } from '../conteudo/indice-conteudo';
import { trilhaDisponivel } from '../conteudo/indice';
import { ORDEM_DE_ESTUDO as ORDEM, TRILHAS } from '../trilhas';
import { resolvidosNaTrilha } from '../moldura/progresso';
import { Sigla } from '../moldura/visual';

// Cada trilha é uma linha de metrô; as estações são os tópicos (nos problemas gerais, cada problema).
// "de": a linha nasce no fim de outra, sugerindo a ordem de estudo. "fileira": altura no mapa.
const LINHAS = [
  { id: 'problemas', fileira: 0, de: 'python' },
  { id: 'csharp', fileira: 1, de: 'python' },
  { id: 'python', fileira: 2, de: 'logica' },
  { id: 'logica', fileira: 3 },
  { id: 'c', fileira: 4, de: 'logica' },
  { id: 'aed', fileira: 5, de: 'c' },
  { id: 'web', fileira: 6, de: 'logica' },
  { id: 'git', fileira: 7, de: 'logica' },
] as { id: string; fileira: number; de?: string }[];

const G = 15, DY = 52, X0 = 24, Y0 = 22;

interface Estacao { rota: string; titulo: string; completa: boolean }

function estacoes(trilha: string, resolvidos: Set<string>): Estacao[] {
  if (trilha === 'problemas') return indice.problemas.map(([id, titulo]) => ({ rota: `/problemas/${id}`, titulo, completa: resolvidos.has(id) }));
  return (indice.trilhas[trilha]?.topicos ?? []).map((tp) => ({
    rota: `/trilha/${trilha}/${tp.id}`, titulo: tp.titulo,
    completa: tp.exercicios.length > 0 && tp.exercicios.every(([id]) => resolvidos.has(id)),
  }));
}

/** Índice da estação onde o aluno parou (pela rota do "Continuar de onde parei"). */
function estacaoAtual(rota: string | undefined, trilha: string, lista: Estacao[]): number {
  if (!rota) return -1;
  return lista.findIndex((e) => rota === e.rota || rota.startsWith(`${e.rota}/`) || (trilha === 'problemas' && rota === e.rota));
}

export function MapaLinhas({ resolvidos, ultimaRota }: { resolvidos: Set<string>; ultimaRota: string | undefined }) {
  const linhas = LINHAS.filter((l) => trilhaDisponivel(l.id)).sort((a, b) => ORDEM.indexOf(a.id) - ORDEM.indexOf(b.id));
  const fim: Record<string, { x: number; y: number }> = {};
  const filhos: Record<string, typeof linhas> = {};
  for (const l of linhas) if (l.de) (filhos[l.de] ??= []).push(l);
  // Quem vai mais longe sai por dentro, para os ramos não se cruzarem.
  const pai = (id: string) => LINHAS.find((l) => l.id === id)!;
  for (const k in filhos) filhos[k]!.sort((a, b) => Math.abs(b.fileira - pai(k).fileira) - Math.abs(a.fileira - pai(k).fileira));

  let largura = 0;
  const desenho = linhas.map((l) => {
    const y = Y0 + l.fileira * DY;
    const lista = estacoes(l.id, resolvidos);
    let sx = X0, cam: string;
    const p = l.de ? fim[l.de] : undefined;
    if (p && l.de) {
      const irmaos = filhos[l.de]!.filter((x) => Math.sign(x.fileira - pai(l.de!).fileira) === Math.sign(l.fileira - pai(l.de!).fileira));
      const px = p.x + 11 + irmaos.indexOf(l) * 12;
      sx = px + Math.abs(y - p.y);
      cam = `M${p.x} ${p.y} H${px} L${sx} ${y}`;
    } else cam = `M${sx} ${y}`;
    const ex = sx + Math.max(0, lista.length - 1) * G;
    cam += ` H${ex}`;
    fim[l.id] = { x: ex, y };
    largura = Math.max(largura, ex + 16);
    const atual = estacaoAtual(ultimaRota, l.id, lista);
    return { l, y, sx, cam, lista, atual };
  });
  const altura = Y0 + 6 * DY - 8;
  const aqui = desenho.find((d) => d.atual >= 0);

  return (
    <div className="mapa" style={{ maxWidth: largura * 1.15 }}>
      <svg viewBox={`0 0 ${largura} ${altura}`} role="group" aria-label="Mapa das trilhas">
        {desenho.map(({ l, cam }) => (
          <g key={l.id} style={{ '--c': `var(--linha-${l.id})` } as CSSProperties} aria-hidden="true">
            <path d={cam} className="tubo-borda" /><path d={cam} className="tubo" /><path d={cam} className="tubo-brilho" />
          </g>
        ))}
        {desenho.map(({ l, y, sx, lista, atual }) => (
          <g key={l.id} style={{ '--c': `var(--linha-${l.id})` } as CSSProperties}>
            {lista.map((e, k) => {
              const r = k === atual ? 8 : k === lista.length - 1 ? 6.5 : 5;
              return (
                <Link key={e.rota} to={e.rota} tabIndex={-1} className={`estacao${e.completa ? ' completa' : ''}${k === atual ? ' atual' : ''}`}>
                  <title>{`${e.titulo}${e.completa ? ' (completo)' : ''}`}</title>
                  <circle cx={sx + k * G} cy={y} r={r} />
                  <ellipse cx={sx + k * G} cy={y - r * 0.4} rx={r * 0.6} ry={r * 0.35} className="estacao-brilho" />
                </Link>
              );
            })}
            <Link to={l.id === 'problemas' ? '/problemas' : `/trilha/${l.id}`} className="rotulo-linha">
              <text x={sx - 8} y={y + 28}>
                {TRILHAS.find((t) => t.id === l.id)?.curto}
                <tspan dx="7" className="rotulo-conta">{resolvidosNaTrilha(resolvidos, l.id)} de {totalDaTrilha(l.id)}</tspan>
              </text>
            </Link>
          </g>
        ))}
      </svg>
      {aqui && ultimaRota && (
        <Link to={ultimaRota} className={`balao-aqui${aqui.sx + aqui.atual * G < largura * 0.3 ? ' para-direita' : ''}`} style={{ left: `${((aqui.sx + aqui.atual * G) / largura) * 100}%`, top: `${((aqui.y - 14) / altura) * 100}%` }}>
          <b>Você parou aqui</b>{aqui.lista[aqui.atual]!.titulo}
        </Link>
      )}
    </div>
  );
}

/** No celular: as linhas em lista, com a barra de progresso de cada uma. */
export function ListaLinhas({ resolvidos }: { resolvidos: Set<string> }) {
  return (
    <ul className="lista-linhas">
      {ORDEM.filter((id) => trilhaDisponivel(id)).map((id) => {
        const t = TRILHAS.find((x) => x.id === id)!;
        const feitos = resolvidosNaTrilha(resolvidos, id), total = totalDaTrilha(id);
        return (
          <li key={id}>
            <Link to={id === 'problemas' ? '/problemas' : `/trilha/${id}`}>
              <Sigla trilha={id} grande />
              <span className="lista-linhas-texto"><b>{t.titulo}</b>
                <span className="barra-prog" role="progressbar" aria-valuenow={feitos} aria-valuemax={total} aria-label={`${feitos} de ${total}`}><i style={{ width: `${total ? (100 * feitos) / total : 0}%` }} /></span>
              </span>
              <small>{feitos} de {total}</small>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
