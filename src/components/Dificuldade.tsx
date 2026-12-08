import type { Dificuldade as D } from '../conteudo/schema';

const TEXTO: Record<D, string> = { facil: 'fácil', medio: 'médio', dificil: 'difícil' };

export function Dificuldade({ d }: { d: D }) {
  return <span className={`dif dif-${d}`}>{TEXTO[d]}</span>;
}

/** Ponto colorido (para listas compactas). */
export function PontoDificuldade({ d }: { d: D }) {
  return <span className={`dif-${d}`} title={TEXTO[d]} aria-label={TEXTO[d]}>●</span>;
}
