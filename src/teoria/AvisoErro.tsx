import type { ReactNode } from 'react';

/**
 * Aviso de resposta errada nos blocos da teoria. De propósito não diz qual é a resposta nem o que
 * está errado: o aluno pensa de novo ou pede para revelar (botão "Revelar resposta" do bloco).
 */
export function AvisoErro({ children }: { children: ReactNode }) {
  return (
    <div className="retorno errado">
      <strong>Ainda não.</strong> {children} Se travar, use “Revelar resposta”.
    </div>
  );
}
