// #/carreira/:chamado/atender: o problema do chamado na tela de exercício comum. O `local` é o mesmo da página do
// problema (#/problemas/:id), então rascunho, submissões, progresso e estatísticas são os mesmos nos dois modos.
import { Link, useParams } from 'react-router-dom';
import { carregarChamados, carregarProblemas } from '../conteudo/carregar';
import { useCarregar } from '../components/useCarregar';
import { prepararExercicio, TelaExercicio } from '../exercicio/TelaExercicio';
import { TRILHA_PROBLEMAS } from '../dados/rotas';
import type { Exercicio } from '../conteudo/schema';

export function AtenderChamado() {
  const { chamado: id = '' } = useParams();
  const carga = useCarregar(async () => {
    const [chamados, problemas] = await Promise.all([carregarChamados(), carregarProblemas()]);
    const chamado = chamados.find((c) => c.id === id);
    const ex = problemas.find((p) => p.id === chamado?.problema);
    if (!chamado || !ex) throw new Error(`Chamado "${id}" não encontrado.`);
    return { chamado, chamados, ex, ...(await prepararExercicio(ex)) };
  }, [id]);

  if (carga.estado === 'carregando') return <p className="muted">Carregando…</p>;
  if (carga.estado === 'erro') return <p className="erro" style={{ whiteSpace: 'pre-wrap' }}>{carga.mensagem}</p>;
  const { chamado, chamados, ex, lang, rascunho } = carga.valor;
  return (
    <TelaExercicio key={ex.id} ex={ex} lang={lang} rascunho={rascunho} contexto={{
      local: { trilha: TRILHA_PROBLEMAS, topico: ex.tags[0]!, exercicioId: ex.id, titulo: ex.titulo },
      migalhas: <><Link to="/carreira">Caixa de entrada</Link> › <Link to={`/carreira/${chamado.id}`}>{chamado.assunto}</Link></>,
      rotaDe: (e: Exercicio) => `/carreira/${chamados.find((c) => c.problema === e.id)?.id ?? chamado.id}/atender`,
      descricao: `Modo Carreira: chamado de ${chamado.empresa}`,
      voltar: { rota: '/carreira', texto: 'Voltar à caixa de entrada' },
    }} />
  );
}
