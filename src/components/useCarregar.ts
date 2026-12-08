import { useEffect, useState } from 'react';

export type Carga<T> = { estado: 'carregando' } | { estado: 'ok'; valor: T } | { estado: 'erro'; mensagem: string };

/** Roda uma função assíncrona quando as dependências mudam (ex.: carregar conteúdo da rota). */
export function useCarregar<T>(f: () => Promise<T>, deps: unknown[]): Carga<T> {
  const [carga, setCarga] = useState<Carga<T>>({ estado: 'carregando' });
  useEffect(() => {
    let vivo = true;
    setCarga({ estado: 'carregando' });
    f().then(
      (valor) => { if (vivo) setCarga({ estado: 'ok', valor }); },
      (e: unknown) => { if (vivo) setCarga({ estado: 'erro', mensagem: e instanceof Error ? e.message : String(e) }); },
    );
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return carga;
}
