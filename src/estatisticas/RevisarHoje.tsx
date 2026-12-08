import { Link } from 'react-router-dom';
import type { ItemRevisao } from '../dados/estatisticas';
import { rotaDoExercicio } from '../dados/rotas';
import { haQuanto } from './formato';

/** Lista do "Revisar hoje" (tela inicial e estatísticas). Leve: entra no pedaço principal. */
export function RevisarHoje({ itens, agora, limite }: { itens: ItemRevisao[]; agora: number; limite?: number }) {
  if (!itens.length) {
    return <p className="muted" style={{ margin: 0 }}>Nada para revisar hoje. Os exercícios que você errou e os que já está na hora de refazer aparecem aqui.</p>;
  }
  const mostrados = limite ? itens.slice(0, limite) : itens;
  return (
    <>
      <ul className="lista-simples">
        {mostrados.map((i) => (
          <li key={i.exercicioId}>
            <Link to={rotaDoExercicio(i)}>{i.titulo}</Link>
            <span className="muted">
              {i.motivo === 'pendente'
                ? `ainda não resolvido · tentou ${haQuanto(i.desde, agora)}`
                : haQuanto(i.desde, agora) === 'hoje' ? 'hora de refazer' : `hora de refazer (venceu ${haQuanto(i.desde, agora)})`}
            </span>
          </li>
        ))}
      </ul>
      {limite && itens.length > limite && (
        <p style={{ margin: '8px 0 0', fontSize: 14 }}><Link to="/estatisticas">Ver todos ({itens.length})</Link></p>
      )}
    </>
  );
}
