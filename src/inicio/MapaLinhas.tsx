import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { indice, totalDaTrilha } from '../conteudo/indice-conteudo';
import { trilhaDisponivel } from '../conteudo/indice';
import { ORDEM_DE_ESTUDO as ORDEM, TRILHAS } from '../trilhas';
import { resolvidosNaTrilha } from '../moldura/progresso';
import { Sigla } from '../moldura/visual';
import { layoutMapa } from './layout-mapa';

// Cada trilha é uma linha de metrô; as estações são os tópicos (nos problemas gerais, cada problema).
// "de": a linha nasce no fim de outra, sugerindo a ordem de estudo. A ordem aqui é a das irmãs no mapa.
// Estão todas as linhas previstas; as que ainda não têm conteúdo ficam de fora (e as filhas sobem para a avó).
const LINHAS: { id: string; de?: string }[] = [
  { id: 'logica' },
  { id: 'python', de: 'logica' }, { id: 'csharp', de: 'python' }, { id: 'problemas', de: 'python' },
  { id: 'c', de: 'logica' }, { id: 'aed', de: 'c' }, { id: 'aoc', de: 'c' }, { id: 'eletronica', de: 'aoc' },
  { id: 'web', de: 'logica' }, { id: 'git', de: 'logica' },
];

const G = 15, DY = 40, X0 = 20, Y0 = 20;

/** A mãe disponível mais próxima (pula as linhas que ainda não têm conteúdo). */
function mae(id: string | undefined): string | undefined {
  let d = LINHAS.find((l) => l.id === id)?.de;
  while (d && !trilhaDisponivel(d)) d = LINHAS.find((l) => l.id === d)?.de;
  return d;
}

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
  const listas = new Map(LINHAS.filter((l) => trilhaDisponivel(l.id)).map((l) => [l.id, estacoes(l.id, resolvidos)]));
  const { linhas, baldeacoes } = layoutMapa([...listas].map(([id, lista]) => ({ id, de: mae(id), estacoes: lista.length })), G);
  const Y = (fileira: number) => Y0 + fileira * DY;
  const desenho = linhas.map((p) => {
    const lista = listas.get(p.id)!, curto = TRILHAS.find((t) => t.id === p.id)?.curto ?? p.id;
    return { ...p, y: Y(p.fileira), sx: X0 + p.x0, ex: X0 + p.x1, lista, curto, atual: estacaoAtual(ultimaRota, p.id, lista) };
  });
  // O rótulo fica depois da última estação, na fileira da própria linha: nunca encosta em outra.
  const largura = Math.max(...desenho.map((d) => d.ex + 18 + d.curto.length * 9 + 70));
  const altura = Y(linhas.length - 1) + Y0;
  const aqui = desenho.find((d) => d.atual >= 0);

  return (
    <div className="mapa" style={{ maxWidth: largura * 1.15 }}>
      <svg viewBox={`0 0 ${largura} ${altura}`} role="group" aria-label="Mapa das trilhas">
        {desenho.map((d) => {
          const cam = `M${d.sx} ${d.y} H${d.ex}`;
          return (
            <g key={d.id} style={{ '--c': `var(--linha-${d.id})` } as CSSProperties} aria-hidden="true">
              <path d={cam} className="tubo-borda" /><path d={cam} className="tubo" /><path d={cam} className="tubo-brilho" />
            </g>
          );
        })}
        {baldeacoes.map((b) => (
          <rect key={b.x + '-' + b.f0} x={X0 + b.x - 6} y={Y(b.f0) - 6} width={12} height={Y(b.f1) - Y(b.f0) + 12} rx={6} className="baldeacao" aria-hidden="true" />
        ))}
        {desenho.map(({ id, y, sx, ex, lista, atual, curto }) => (
          <g key={id} style={{ '--c': `var(--linha-${id})` } as CSSProperties}>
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
            <Link to={id === 'problemas' ? '/problemas' : `/trilha/${id}`} className="rotulo-linha">
              <text x={ex + 16} y={y + 5}>
                {curto}
                <tspan dx="7" className="rotulo-conta">{resolvidosNaTrilha(resolvidos, id)} de {totalDaTrilha(id)}</tspan>
              </text>
            </Link>
          </g>
        ))}
      </svg>
      {aqui && ultimaRota && (
        <Link to={ultimaRota} className={`balao-aqui${aqui.sx + aqui.atual * G < largura * 0.3 ? ' para-direita' : ''}`} style={{ left: `${((aqui.sx + aqui.atual * G) / largura) * 100}%`, top: `${((aqui.y - 12) / altura) * 100}%` }}>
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
