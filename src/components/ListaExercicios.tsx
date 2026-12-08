import { Link } from 'react-router-dom';
import type { Exercicio } from '../conteudo/schema';
import type { ProgressoExercicio } from '../dados/progresso';
import { PontoDificuldade } from './Dificuldade';

/** Exercícios de um tópico como "pílulas" clicáveis, com a situação de cada um. */
export function ListaExercicios({ base, exercicios, progresso }: {
  base: string;
  exercicios: Exercicio[];
  progresso: Map<string, ProgressoExercicio>;
}) {
  return (
    <ul className="lista-ex">
      {exercicios.map((e, i) => {
        const p = progresso.get(e.id);
        return (
          <li key={e.id}>
            <Link to={`${base}/${e.id}`} className={p?.resolvido ? 'resolvido' : ''}>
              <PontoDificuldade d={e.dificuldade} />
              <span>{i + 1}. {e.titulo}</span>
              {p?.resolvido ? <span className="ok" aria-label="resolvido">✓</span> : p?.tentativas ? <span className="muted" aria-label="tentado">•</span> : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
