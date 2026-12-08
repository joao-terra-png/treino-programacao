import type { RunResult } from '../runners/types';

const STATUS: Record<RunResult['status'], { texto: string; classe: string }> = {
  ok: { texto: 'Executou sem erros', classe: 'ok' },
  compile_error: { texto: 'Erro de sintaxe', classe: 'erro' },
  runtime_error: { texto: 'Erro durante a execução', classe: 'erro' },
  timeout: { texto: 'Tempo limite excedido', classe: 'aviso' },
};

/** Saída de uma execução livre (blocos da teoria, "testar com minha entrada"). */
export function SaidaExecucao({ r }: { r: RunResult }) {
  const s = STATUS[r.status];
  return (
    <div style={{ marginTop: 8 }} aria-live="polite">
      <div style={{ fontSize: 13 }}>
        <strong className={s.classe}>{s.texto}</strong> <span className="muted">· {r.timeMs} ms</span>
      </div>
      <pre className="saida" style={{ marginTop: 4 }}>
        {r.stdout}
        {r.stderr && <span className="erro">{r.stdout && !r.stdout.endsWith('\n') ? '\n' : ''}{r.stderr}</span>}
        {!r.stdout && !r.stderr && <span className="muted">(nenhuma saída)</span>}
      </pre>
      {r.truncated && <p className="aviso" style={{ fontSize: 13 }}>A saída passou de 1 MB e foi cortada.</p>}
    </div>
  );
}
