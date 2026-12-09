import type { CSSProperties } from 'react';
import { TRILHAS } from '../trilhas';

/** Ícone brilhante de public/icones (decorativo: o texto ao lado sempre diz o que é). */
export function Icone({ nome, tamanho = 20, className }: { nome: string; tamanho?: number; className?: string }) {
  return <img className={`icone${className ? ` ${className}` : ''}`} src={`${import.meta.env.BASE_URL}icones/${nome}.webp`} width={tamanho} height={tamanho} alt="" draggable={false} />;
}

/** Azulejo com a sigla e a cor da linha. `grande` na barra de tarefas. */
export function Sigla({ trilha, grande }: { trilha: string; grande?: boolean }) {
  const t = TRILHAS.find((x) => x.id === trilha);
  return (
    <span className={`sigla${grande ? ' grande' : ''}`} style={{ '--c': `var(--linha-${trilha})` } as CSSProperties} aria-hidden="true">
      {t?.sigla ?? '?'}
    </span>
  );
}

/** Logo: a linha com duas estações, desenhada (o PNG fica para o ícone do app). */
export function Logo({ tamanho = 22 }: { tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho * 0.75} viewBox="0 0 30 22" aria-hidden="true">
      <path d="M3 17h8l8-12h8" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="4" cy="17" r="3" fill="#bff5e6" />
      <circle cx="26" cy="5" r="3" fill="#bff5e6" />
    </svg>
  );
}
