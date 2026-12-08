import { Link, useParams } from 'react-router-dom';
import { carregarExercicios, carregarTrilha } from '../conteudo/carregar';
import { useCarregar } from '../components/useCarregar';
import { ListaExercicios } from '../components/ListaExercicios';
import { db, useConsulta } from '../dados/db';

/** Tópicos da trilha, cada um com a teoria e os exercícios (2 cliques da tela inicial até um exercício). */
export function Trilha() {
  const { trilha: id = '' } = useParams();
  const carga = useCarregar(async () => {
    const trilha = await carregarTrilha(id);
    const exercicios = await Promise.all(trilha.topicos.map((t) => carregarExercicios(id, t)));
    return { trilha, exercicios };
  }, [id]);
  const progresso = useConsulta(async () => new Map((await db.progresso.where('trilha').equals(id).toArray()).map((p) => [p.exercicioId, p])), [id]);
  const teoriasVistas = useConsulta(async () => new Set((await db.teoria.where('trilha').equals(id).toArray()).map((t) => t.topico)), [id]);

  if (carga.estado === 'carregando') return <p className="muted">Carregando…</p>;
  if (carga.estado === 'erro') return <p className="erro" style={{ whiteSpace: 'pre-wrap' }}>{carga.mensagem}</p>;
  const { trilha, exercicios } = carga.valor;
  const mapa = progresso ?? new Map();
  const total = exercicios.flat().length;
  const resolvidos = exercicios.flat().filter((e) => mapa.get(e.id)?.resolvido).length;

  return (
    <>
      <nav className="migalhas"><Link to="/">Início</Link> ›</nav>
      <h1 style={{ margin: '4px 0' }}>{trilha.titulo}</h1>
      <p className="muted" style={{ marginTop: 0 }}>{trilha.descricao}</p>
      <div style={{ maxWidth: 360, marginBottom: 20 }}>
        <div className="muted" style={{ fontSize: 14 }}>{resolvidos} de {total} exercícios resolvidos</div>
        <div className="barra"><span style={{ width: `${total ? (100 * resolvidos) / total : 0}%` }} /></div>
      </div>
      <ol className="topicos">
        {trilha.topicos.map((t, i) => {
          const exs = exercicios[i] ?? [];
          const feitos = exs.filter((e) => mapa.get(e.id)?.resolvido).length;
          return (
            <li key={t.id} className="cartao">
              <div className="linha">
                <h2 style={{ fontSize: 18, margin: 0 }}>
                  <Link to={`/trilha/${trilha.id}/${t.id}`} style={{ color: 'inherit' }}>{i + 1}. {t.titulo}</Link>
                </h2>
                <span className="espaco" />
                <span className="muted" style={{ fontSize: 14 }}>{feitos}/{exs.length}</span>
              </div>
              <p className="muted" style={{ margin: '4px 0 8px', fontSize: 15 }}>{t.resumo}</p>
              <Link className="botao pequeno" to={`/trilha/${trilha.id}/${t.id}`}>
                {teoriasVistas?.has(t.id) ? '📖 Rever a teoria' : '📖 Teoria'}
              </Link>
              <ListaExercicios base={`/trilha/${trilha.id}/${t.id}`} exercicios={exs} progresso={mapa} />
            </li>
          );
        })}
      </ol>
    </>
  );
}
