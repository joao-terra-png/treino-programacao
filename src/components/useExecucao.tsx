import { useCallback, useEffect, useRef, useState } from 'react';
import { hostFor, run } from '../runners';
import type { Lang, LoadProgress, RunResult } from '../runners/types';

/**
 * Executa código mostrando o carregamento do runtime (o Python baixa ~6 MB na primeira vez).
 * `erroCarga` fica preenchido se o runtime não carregar (ex.: offline na primeira visita).
 */
export function useExecucao(lang: Lang) {
  const [rodando, setRodando] = useState(false);
  const [carregando, setCarregando] = useState<LoadProgress | null>(null);
  const [erroCarga, setErroCarga] = useState<string | null>(null);

  // Só mostra o progresso no componente que pediu a execução (a teoria tem vários blocos).
  const esperando = useRef(false);
  useEffect(() => hostFor(lang).onProgress((p) => { if (esperando.current) setCarregando(p); }), [lang]);

  /** Garante o runtime carregado; false se falhou (a mensagem fica em erroCarga). */
  const preparar = useCallback(async (): Promise<boolean> => {
    setErroCarga(null);
    const host = hostFor(lang);
    if (!host.loaded) setCarregando({ message: 'Carregando…' });
    esperando.current = true;
    try {
      await host.load();
      return true;
    } catch (e) {
      setErroCarga(`Não foi possível carregar o runtime: ${e instanceof Error ? e.message : String(e)}. Confira a conexão e tente de novo.`);
      return false;
    } finally {
      esperando.current = false;
      setCarregando(null);
    }
  }, [lang]);

  const executar = useCallback(async (codigo: string, stdin: string, timeoutMs: number, modulos?: Record<string, string>): Promise<RunResult | null> => {
    setRodando(true);
    try {
      if (!(await preparar())) return null;
      return await run(lang, codigo, stdin, timeoutMs, modulos);
    } finally {
      setRodando(false);
    }
  }, [lang, preparar]);

  return { rodando, carregando, erroCarga, preparar, executar };
}

export function Carregando({ progresso }: { progresso: LoadProgress }) {
  return (
    <div className="muted" role="status" style={{ fontSize: 14, marginTop: 8 }}>
      {progresso.message}
      <progress {...(progresso.fraction !== undefined ? { value: progresso.fraction } : {})} />
    </div>
  );
}
