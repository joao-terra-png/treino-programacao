import type { CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { carregarExercicios, carregarTrilha } from '../conteudo/carregar';
import { useCarregar } from '../components/useCarregar';
import { ListaExercicios } from '../components/ListaExercicios';
import { db, useConsulta } from '../dados/db';
import { Icone, Sigla } from '../moldura/visual';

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
    <div className="trilha" style={{ '--c': `var(--linha-${trilha.id})` } as CSSProperties}>
      <nav className="migalhas"><Link to="/">Início</Link> ›</nav>
      <header className="trilha-cabeca">
        <Sigla trilha={trilha.id} grande />
        <div>
          <h1 className="instrucao">{trilha.titulo}</h1>
          <p className="muted">{trilha.descricao}</p>
        </div>
      </header>
      {trilha.id === 'aoc' && (
        <p className="linha">
          <Link className="botao" to="/riscv"><Icone nome="trilha-aoc" tamanho={16} />Simulador RISC-V</Link>
          <Link className="botao" to="/processador"><Icone nome="trilha-aoc" tamanho={16} />Processador e memória: datapath, pipeline e cache</Link>
        </p>
      )}
      {trilha.id === 'eletronica' && (
        <p className="linha" style={{ flexWrap: 'wrap', gap: 8 }}>
          <Link className="botao" to="/circuitos"><Icone nome="trilha-eletronica" tamanho={16} />Simulador de circuitos</Link>
          <Link className="botao" to="/arduino"><Icone nome="trilha-eletronica" tamanho={16} />Arduino</Link>
          <Link className="botao" to="/robotica"><Icone nome="trilha-eletronica" tamanho={16} />Robótica</Link>
        </p>
      )}
      {trilha.id === 'git' && (
        <p><Link className="botao" to="/git"><Icone nome="trilha-git" tamanho={16} />Guia de Git: terminal livre e cola de comandos</Link></p>
      )}
      <div className="trilha-progresso">
        <span className="barra-prog" role="progressbar" aria-valuenow={resolvidos} aria-valuemax={total} aria-label="Exercícios resolvidos"><i style={{ width: `${total ? (100 * resolvidos) / total : 0}%` }} /></span>
        <span className="muted">{resolvidos} de {total} exercícios resolvidos</span>
      </div>
      <ol className="estacoes">
        {trilha.topicos.map((t, i) => {
          const exs = exercicios[i] ?? [];
          const feitos = exs.filter((e) => mapa.get(e.id)?.resolvido).length;
          const completo = t.guia ? !!teoriasVistas?.has(t.id) : exs.length > 0 && feitos === exs.length;
          return (
            <li key={t.id} className={`estacao-item${completo ? ' completa' : ''}`}>
              <div className="linha">
                <h2>
                  <Link to={`/trilha/${trilha.id}/${t.id}`}>{t.titulo}</Link>
                </h2>
                <span className="espaco" />
                <span className="muted" style={{ fontSize: 14 }}>{t.guia ? (completo ? 'guia lido' : 'guia') : completo ? 'completo' : `${feitos} de ${exs.length}`}</span>
              </div>
              <p className="muted">{t.resumo}</p>
              <Link className="botao pequeno" to={`/trilha/${trilha.id}/${t.id}`}>
                <Icone nome="teoria" tamanho={16} />{t.guia ? 'Ler o guia' : teoriasVistas?.has(t.id) ? 'Rever a teoria' : 'Teoria'}
              </Link>
              <ListaExercicios base={`/trilha/${trilha.id}/${t.id}`} exercicios={exs} progresso={mapa} />
            </li>
          );
        })}
      </ol>
    </div>
  );
}
