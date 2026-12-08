import { useState } from 'react';

type Tema = 'sistema' | 'claro' | 'escuro';

function lerTema(): Tema {
  try {
    const t = localStorage.getItem('tema');
    return t === 'claro' || t === 'escuro' ? t : 'sistema';
  } catch {
    return 'sistema';
  }
}

/** Escolha de tema (o tema Aero entra na Fase 7). Salvo no localStorage. */
export function SeletorTema() {
  const [tema, setTema] = useState<Tema>(lerTema);
  const mudar = (t: Tema) => {
    setTema(t);
    try {
      if (t === 'sistema') localStorage.removeItem('tema');
      else localStorage.setItem('tema', t);
    } catch { /* modo privado: só não lembra */ }
    if (t === 'sistema') delete document.documentElement.dataset.tema;
    else document.documentElement.dataset.tema = t;
  };
  return (
    <select aria-label="Tema" value={tema} onChange={(e) => mudar(e.target.value as Tema)}>
      <option value="sistema" title="Segue o tema do sistema">Automático</option>
      <option value="claro">Claro</option>
      <option value="escuro">Escuro</option>
    </select>
  );
}
