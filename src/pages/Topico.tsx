import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { acharTopico, carregarExercicios, carregarTeoria } from '../conteudo/carregar';
import { useCarregar } from '../components/useCarregar';
import { ListaExercicios } from '../components/ListaExercicios';
import { Teoria } from '../teoria/Teoria';
import { PainelTopico } from '../teoria/PainelTopico';
import { db, registrarLugar, registrarTeoriaVista, useConsulta } from '../dados/db';

/** Teoria do tópico (com os blocos interativos), os exercícios no fim e, ao lado, "Nesta página" e as notas. */
export function Topico() {
  const { trilha: trilhaId = '', topico: topicoId = '' } = useParams();
  const carga = useCarregar(async () => {
    const { trilha, topico } = await acharTopico(trilhaId, topicoId);
    const [blocos, exercicios] = await Promise.all([carregarTeoria(trilha, topico), carregarExercicios(trilhaId, topico)]);
    return { trilha, topico, blocos, exercicios };
  }, [trilhaId, topicoId]);
  const progresso = useConsulta(
    async () => new Map((await db.progresso.where('[trilha+topico]').equals([trilhaId, topicoId]).toArray()).map((p) => [p.exercicioId, p])),
    [trilhaId, topicoId],
  );
  const texto = useRef<HTMLDivElement>(null);

  const titulo = carga.estado === 'ok' ? carga.valor.topico.titulo : null;
  useEffect(() => {
    if (carga.estado !== 'ok') return;
    const { trilha, topico } = carga.valor;
    void registrarTeoriaVista(trilha.id, topico.id);
    void registrarLugar({ rota: `/trilha/${trilha.id}/${topico.id}`, titulo: `Teoria: ${topico.titulo}`, contexto: trilha.titulo });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [titulo]);

  if (carga.estado === 'carregando') return <p className="muted">Carregando…</p>;
  if (carga.estado === 'erro') return <p className="erro" style={{ whiteSpace: 'pre-wrap' }}>{carga.mensagem}</p>;
  const { trilha, topico, blocos, exercicios } = carga.valor;
  const anterior = trilha.topicos[topico.ordem - 1];
  const proximo = trilha.topicos[topico.ordem + 1];
  const base = `/trilha/${trilha.id}/${topico.id}`;

  return (
    <article className="topico">
      <div className="topico-grade">
        <div className="topico-texto" ref={texto}>
          <nav className="migalhas"><Link to="/">Início</Link> › <Link to={`/trilha/${trilha.id}`}>{trilha.titulo}</Link> ›</nav>
          <div className="linha" style={{ margin: '4px 0 16px' }}>
            <h1 style={{ margin: 0 }}>{topico.ordem + 1}. {topico.titulo}</h1>
            <span className="espaco" />
            {exercicios.length > 0 && (
              <a className="botao pequeno" href="#exercicios" onClick={(e) => { e.preventDefault(); document.getElementById('exercicios')?.scrollIntoView({ behavior: 'smooth' }); }}>
                Ir para os exercícios ↓
              </a>
            )}
          </div>
          <Teoria blocos={blocos} />
          {/* Os guias "rode no seu PC" são só leitura: sem a seção de exercícios. */}
          {exercicios.length > 0 && (
            <section id="exercicios" className="cartao" style={{ marginTop: 32, maxWidth: 820 }}>
              <h2 style={{ marginTop: 0, fontSize: 20 }}>Exercícios</h2>
              <ListaExercicios base={base} exercicios={exercicios} progresso={progresso ?? new Map()} />
            </section>
          )}
          <nav className="linha" style={{ marginTop: 20, maxWidth: 820 }}>
            {anterior && <Link className="botao" to={`/trilha/${trilha.id}/${anterior.id}`}>← {anterior.titulo}</Link>}
            <span className="espaco" />
            {proximo && <Link className="botao" to={`/trilha/${trilha.id}/${proximo.id}`}>{proximo.titulo} →</Link>}
          </nav>
        </div>
        <PainelTopico trilha={trilha.id} topico={topico.id} raiz={texto} />
      </div>
    </article>
  );
}
