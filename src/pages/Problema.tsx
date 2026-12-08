import { Link, useParams } from 'react-router-dom';
import { carregarProblemas } from '../conteudo/carregar';
import { TAGS, type Exercicio } from '../conteudo/schema';
import { useCarregar } from '../components/useCarregar';
import { prepararExercicio, TelaExercicio } from '../exercicio/TelaExercicio';
import { TRILHA_PROBLEMAS } from '../dados/rotas';

/** Problema geral: #/problemas/:id (resolvido na linguagem que o aluno escolher). */
export function Problema() {
  const { id = '' } = useParams();
  const carga = useCarregar(async () => {
    const problemas = await carregarProblemas();
    const indice = problemas.findIndex((p) => p.id === id);
    if (indice < 0) throw new Error(`Problema "${id}" não encontrado.`);
    return { problemas, indice, ...(await prepararExercicio(problemas[indice]!)) };
  }, [id]);

  if (carga.estado === 'carregando') return <p className="muted">Carregando…</p>;
  if (carga.estado === 'erro') return <p className="erro" style={{ whiteSpace: 'pre-wrap' }}>{carga.mensagem}</p>;
  const { problemas, indice, lang, rascunho } = carga.valor;
  const ex = problemas[indice]!;
  const tag = ex.tags[0]!;
  return (
    <TelaExercicio key={ex.id} ex={ex} lang={lang} rascunho={rascunho} contexto={{
      // Nas estatísticas, a primeira tag faz o papel do tópico.
      local: { trilha: TRILHA_PROBLEMAS, topico: tag, exercicioId: ex.id, titulo: ex.titulo },
      migalhas: <><Link to="/problemas">Problemas gerais</Link> › <span>Problema {indice + 1} de {problemas.length}</span></>,
      rotaDe: (e: Exercicio) => `/problemas/${e.id}`,
      anterior: problemas[indice - 1],
      proximo: problemas[indice + 1],
      descricao: `Problemas gerais · ${TAGS[tag]}`,
      voltar: { rota: '/problemas', texto: 'Voltar aos problemas' },
    }} />
  );
}
