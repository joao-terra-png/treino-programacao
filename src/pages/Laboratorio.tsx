import { useEffect, useRef, useState } from 'react';
import { hostFor, LANG_LABEL, run, runtimeOf, type RuntimeId } from '../runners';
import type { Lang, LoadInfo, LoadProgress, RunResult } from '../runners/types';
import { EXEMPLOS } from './exemplos';

const LANGS: Lang[] = ['python', 'c', 'cpp', 'csharp', 'pseudocodigo', 'javascript', 'html', 'git', 'sql', 'riscv', 'arduino'];
const STATUS_TEXTO: Record<RunResult['status'], string> = {
  ok: 'Executou sem erros',
  compile_error: 'Erro de compilação',
  runtime_error: 'Erro em tempo de execução',
  timeout: 'Tempo limite excedido',
};
const mb = (b: number) => `${(b / 1048576).toFixed(1)} MB`;

interface Medicao {
  lang: Lang;
  load?: LoadInfo;
  primeira?: number;
  segunda?: number;
  status?: string;
  erro?: string;
}

/**
 * Página de protótipo (Fase 0): roda código nos runners e mede tamanho do download
 * e tempo da primeira execução. O editor de verdade (CodeMirror) chega nas próximas fases.
 */
export function Laboratorio() {
  const [lang, setLang] = useState<Lang>('python');
  const [codigo, setCodigo] = useState(EXEMPLOS.python[0]!.codigo);
  const [stdin, setStdin] = useState(EXEMPLOS.python[0]!.stdin);
  const [timeoutS, setTimeoutS] = useState(5);
  const [rodando, setRodando] = useState(false);
  const [resultado, setResultado] = useState<RunResult | null>(null);
  const [progresso, setProgresso] = useState<Partial<Record<RuntimeId, LoadProgress>>>({});
  const [cargas, setCargas] = useState<Partial<Record<RuntimeId, LoadInfo>>>({});
  const [medicoes, setMedicoes] = useState<Medicao[]>([]);
  const [medindo, setMedindo] = useState(false);
  const rodarRef = useRef<() => void>(() => {});

  useEffect(() => {
    const offs = (['python', 'clang', 'csharp'] as const).map((id) =>
      hostFor(id === 'clang' ? 'c' : id).onProgress((p) => setProgresso((old) => ({ ...old, [id]: p }))),
    );
    return () => offs.forEach((off) => off());
  }, []);

  const escolherExemplo = (l: Lang, i: number) => {
    const ex = EXEMPLOS[l][i]!;
    setLang(l);
    setCodigo(ex.codigo);
    setStdin(ex.stdin);
    setResultado(null);
  };

  const garantirCarga = async (l: Lang) => {
    const rt = runtimeOf(l);
    const info = await hostFor(l).load();
    setCargas((old) => (old[rt] ? old : { ...old, [rt]: info }));
    setProgresso((old) => ({ ...old, [rt]: undefined }));
    return info;
  };

  const rodar = async () => {
    if (rodando) return;
    setRodando(true);
    setResultado(null);
    try {
      await garantirCarga(lang);
      setResultado(await run(lang, codigo, stdin, timeoutS * 1000));
    } catch (e) {
      setResultado({ status: 'runtime_error', stdout: '', stderr: `Não foi possível carregar o runner: ${e instanceof Error ? e.message : e}`, timeMs: 0 });
    } finally {
      setRodando(false);
    }
  };
  rodarRef.current = rodar;

  // Ctrl+Enter roda (o atalho de submeter, Ctrl+Shift+Enter, chega com os exercícios).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.shiftKey) {
        e.preventDefault();
        rodarRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /** Carrega cada runtime e roda o primeiro exemplo duas vezes, medindo os tempos. */
  const medirTudo = async () => {
    setMedindo(true);
    const lista: Medicao[] = LANGS.map((l) => ({ lang: l }));
    setMedicoes([...lista]);
    for (const m of lista) {
      try {
        const ex = EXEMPLOS[m.lang][0]!;
        m.load = await garantirCarga(m.lang);
        setMedicoes([...lista]);
        let t0 = performance.now();
        const r1 = await run(m.lang, ex.codigo, ex.stdin, 30000);
        m.primeira = Math.round(performance.now() - t0);
        t0 = performance.now();
        await run(m.lang, ex.codigo, ex.stdin, 30000);
        m.segunda = Math.round(performance.now() - t0);
        m.status = r1.status;
      } catch (e) {
        m.erro = e instanceof Error ? e.message : String(e);
      }
      setMedicoes([...lista]);
    }
    setMedindo(false);
  };

  const rt = runtimeOf(lang);
  const prog = progresso[rt];

  return (
    <>
      <h1 style={{ marginTop: 0 }}>Laboratório dos runners</h1>
      <p className="muted">
        Protótipo da Fase 0: cada linguagem roda num Web Worker, carregado só quando você usa pela primeira vez.
        Depois disso fica no cache e funciona offline. <kbd>Ctrl</kbd>+<kbd>Enter</kbd> roda.
      </p>

      <div className="cartao" style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <select aria-label="Linguagem" value={lang} onChange={(e) => escolherExemplo(e.target.value as Lang, 0)}>
            {LANGS.map((l) => <option key={l} value={l}>{LANG_LABEL[l]}</option>)}
          </select>
          <select aria-label="Exemplo" onChange={(e) => escolherExemplo(lang, Number(e.target.value))} value="">
            <option value="" disabled>Exemplos…</option>
            {EXEMPLOS[lang].map((ex, i) => <option key={ex.nome} value={i}>{ex.nome}</option>)}
          </select>
          <label className="muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            Limite
            <input type="number" min={1} max={60} value={timeoutS} style={{ width: 64 }}
              onChange={(e) => setTimeoutS(Math.max(1, Number(e.target.value) || 1))} /> s
          </label>
          <button className="botao primario" onClick={rodar} disabled={rodando} style={{ marginLeft: 'auto' }}>
            {rodando ? 'Rodando…' : '▶ Rodar'}
          </button>
        </div>

        <textarea className="codigo" aria-label="Código" rows={16} spellCheck={false} value={codigo}
          onChange={(e) => setCodigo(e.target.value)} />
        <label>
          <span className="muted">Entrada (stdin)</span>
          <textarea className="codigo" aria-label="Entrada" rows={3} spellCheck={false} value={stdin}
            onChange={(e) => setStdin(e.target.value)} />
        </label>

        {prog && (
          <div>
            <div className="muted" style={{ fontSize: 14 }}>{prog.message}</div>
            <progress value={prog.fraction ?? undefined} max={1} />
          </div>
        )}

        {resultado && <Resultado r={resultado} />}
        {cargas[rt] && (
          <div className="muted" style={{ fontSize: 13 }}>
            Runtime carregado em {(cargas[rt]!.loadMs / 1000).toFixed(1)} s · {mb(cargas[rt]!.decodedBytes)} (descomprimido)
          </div>
        )}
      </div>

      <h2>Medição</h2>
      <p className="muted">
        Carrega os três runtimes e roda o primeiro exemplo de cada linguagem duas vezes. Para medir a primeira visita
        de verdade, use uma janela anônima (sem cache).
      </p>
      <button className="botao" onClick={medirTudo} disabled={medindo || rodando}>{medindo ? 'Medindo…' : 'Medir tudo'}</button>
      {medicoes.length > 0 && (
        <div style={{ overflowX: 'auto', marginTop: 12 }}>
          <table>
            <thead>
              <tr><th>Linguagem</th><th>Runtime (descomprimido)</th><th>Carga</th><th>1ª execução</th><th>2ª execução</th><th>Status</th></tr>
            </thead>
            <tbody>
              {medicoes.map((m) => (
                <tr key={m.lang}>
                  <td>{LANG_LABEL[m.lang]}</td>
                  <td>{m.load ? mb(m.load.decodedBytes) : '…'}</td>
                  <td>{m.load ? `${(m.load.loadMs / 1000).toFixed(1)} s` : '…'}</td>
                  <td>{m.primeira != null ? `${m.primeira} ms` : '…'}</td>
                  <td>{m.segunda != null ? `${m.segunda} ms` : '…'}</td>
                  <td className={m.erro ? 'erro' : m.status === 'ok' ? 'ok' : ''}>{m.erro ?? m.status ?? '…'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted" style={{ fontSize: 13 }}>
            Runtimes que já estavam carregados mostram os números da primeira carga. A carga já reflete o cache,
            se houver. O download comprimido é bem menor (ver README): Python ≈ 6 MB, C/C++ ≈ 20 MB, C# ≈ 13 MB.
          </p>
        </div>
      )}
    </>
  );
}

function Resultado({ r }: { r: RunResult }) {
  const cor = r.status === 'ok' ? 'ok' : r.status === 'timeout' ? 'aviso' : 'erro';
  return (
    <div className={r.tabelas ? 'tabelas-sql' : undefined} style={{ display: 'grid', gap: 8 }}>
      <div>
        <strong className={cor}>{STATUS_TEXTO[r.status]}</strong>
        <span className="muted" style={{ fontSize: 14 }}>
          {r.compileMs != null && ` · compilação ${r.compileMs} ms`}
          {r.status !== 'compile_error' && ` · execução ${r.timeMs} ms`}
        </span>
      </div>
      <pre className="saida" aria-label="Saída">{r.stdout || <span className="muted">(sem saída)</span>}</pre>
      {r.truncated && <div className="aviso">A saída passou de 1 MB e foi cortada.</div>}
      {r.stderr && <pre className="saida erro" aria-label="Erros">{r.stderr}</pre>}
      {r.diagnostics && r.diagnostics.length > 0 && (
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 14 }}>
          {r.diagnostics.map((d, i) => (
            <li key={i} className={d.severity === 'error' ? 'erro' : 'aviso'}>
              linha {d.line}, coluna {d.col}: {d.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
