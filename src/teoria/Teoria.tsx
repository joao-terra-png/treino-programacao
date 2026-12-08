import { Markdown } from '../components/Markdown';
import type { BlocoTeoria } from '../conteudo/teoria';
import { BlocoExecutar } from './BlocoExecutar';
import { BlocoLacuna } from './BlocoLacuna';
import { BlocoPreveja } from './BlocoPreveja';
import { BlocoQuiz } from './BlocoQuiz';

const ICONE = { 'erro-comum': '⚠️', comparacao: '⇄', nota: 'ℹ️' } as const;

/** Renderiza a teoria já lida (Markdown + blocos interativos). */
export function Teoria({ blocos }: { blocos: BlocoTeoria[] }) {
  return (
    <div className="teoria">
      {blocos.map((b, i) => {
        switch (b.tipo) {
          case 'markdown': return <Markdown key={i} texto={b.texto} />;
          case 'executar': return <BlocoExecutar key={i} bloco={b} />;
          case 'preveja': return <BlocoPreveja key={i} bloco={b} />;
          case 'quiz': return <BlocoQuiz key={i} bloco={b} />;
          case 'lacuna': return <BlocoLacuna key={i} bloco={b} />;
          case 'caixa':
            return (
              <aside key={i} className={`bloco caixa-${b.variante}`}>
                <div className="bloco-titulo"><span aria-hidden>{ICONE[b.variante]}</span> {b.titulo}</div>
                <Markdown texto={b.texto} />
              </aside>
            );
        }
      })}
    </div>
  );
}
