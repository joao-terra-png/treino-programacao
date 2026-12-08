import { Link, useSearchParams } from 'react-router-dom';
import { carregarProblemas } from '../conteudo/carregar';
import { DIFICULDADES, TAGS, type Dificuldade as D, type Tag } from '../conteudo/schema';
import { useCarregar } from '../components/useCarregar';
import { Dificuldade } from '../components/Dificuldade';
import { db, useConsulta } from '../dados/db';
import { TRILHA_PROBLEMAS } from '../dados/rotas';

const SITUACOES = { todos: 'Todos', pendentes: 'Não resolvidos', resolvidos: 'Resolvidos' } as const;
type Situacao = keyof typeof SITUACOES;

/** Lista dos problemas gerais com filtros por tag, dificuldade e situação (guardados na URL). */
export function Problemas() {
  const carga = useCarregar(() => carregarProblemas(), []);
  const progresso = useConsulta(async () => new Map((await db.progresso.where('trilha').equals(TRILHA_PROBLEMAS).toArray()).map((p) => [p.exercicioId, p])), []);
  const [params, setParams] = useSearchParams();
  const tag = params.get('tag') as Tag | null;
  const dif = params.get('dificuldade') as D | null;
  const situacao = (params.get('situacao') ?? 'todos') as Situacao;
  const filtrar = (chave: string, valor: string | null) => {
    const p = new URLSearchParams(params);
    if (valor) p.set(chave, valor); else p.delete(chave);
    setParams(p, { replace: true });
  };

  if (carga.estado === 'carregando') return <p className="muted">Carregando…</p>;
  if (carga.estado === 'erro') return <p className="erro" style={{ whiteSpace: 'pre-wrap' }}>{carga.mensagem}</p>;
  const problemas = carga.valor;
  const mapa = progresso ?? new Map();
  const resolvidos = problemas.filter((p) => mapa.get(p.id)?.resolvido).length;
  const visiveis = problemas.filter((p) => {
    const r = !!mapa.get(p.id)?.resolvido;
    return (!tag || p.tags.includes(tag)) && (!dif || p.dificuldade === dif)
      && (situacao === 'todos' || (situacao === 'resolvidos') === r);
  });
  const contagem = (t: Tag) => problemas.filter((p) => p.tags.includes(t)).length;

  return (
    <>
      <nav className="migalhas"><Link to="/">Início</Link> ›</nav>
      <h1 style={{ margin: '4px 0' }}>Problemas gerais</h1>
      <p className="muted" style={{ marginTop: 0 }}>
        Problemas de entrada e saída padrão, sem linguagem fixa: resolva em Python, C#, C ou C++.
      </p>
      <div style={{ maxWidth: 360, marginBottom: 16 }}>
        <div className="muted" style={{ fontSize: 14 }}>{resolvidos} de {problemas.length} problemas resolvidos</div>
        <div className="barra"><span style={{ width: `${problemas.length ? (100 * resolvidos) / problemas.length : 0}%` }} /></div>
      </div>

      <div className="filtros" role="group" aria-label="Filtrar por assunto">
        <button className="filtro" aria-pressed={!tag} onClick={() => filtrar('tag', null)}>Todos ({problemas.length})</button>
        {(Object.keys(TAGS) as Tag[]).filter((t) => contagem(t) > 0).map((t) => (
          <button key={t} className="filtro" aria-pressed={tag === t} onClick={() => filtrar('tag', tag === t ? null : t)}>
            {TAGS[t]} ({contagem(t)})
          </button>
        ))}
      </div>
      <div className="linha" style={{ margin: '10px 0 16px' }}>
        <label className="muted" style={{ fontSize: 14 }}>
          Dificuldade{' '}
          <select value={dif ?? ''} onChange={(e) => filtrar('dificuldade', e.target.value || null)}>
            <option value="">todas</option>
            {DIFICULDADES.map((d) => <option key={d} value={d}>{{ facil: 'fácil', medio: 'médio', dificil: 'difícil' }[d]}</option>)}
          </select>
        </label>
        <label className="muted" style={{ fontSize: 14 }}>
          Situação{' '}
          <select value={situacao} onChange={(e) => filtrar('situacao', e.target.value === 'todos' ? null : e.target.value)}>
            {(Object.keys(SITUACOES) as Situacao[]).map((s) => <option key={s} value={s}>{SITUACOES[s]}</option>)}
          </select>
        </label>
      </div>

      {visiveis.length === 0 && <p className="muted">Nenhum problema com esses filtros.</p>}
      <ul className="lista-problemas">
        {visiveis.map((p) => {
          const pr = mapa.get(p.id);
          return (
            <li key={p.id}>
              <Link to={`/problemas/${p.id}`} className={`cartao cartao-link${pr?.resolvido ? ' resolvido' : ''}`}>
                <span className="situacao" aria-label={pr?.resolvido ? 'resolvido' : pr?.tentativas ? 'tentado' : 'não tentado'}>
                  {pr?.resolvido ? <span className="ok">✓</span> : pr?.tentativas ? <span className="muted">•</span> : ''}
                </span>
                <span className="titulo">{p.titulo}</span>
                <span className="tags">{p.tags.map((t) => <span key={t} className="etiqueta">{TAGS[t]}</span>)}</span>
                <Dificuldade d={p.dificuldade} />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
