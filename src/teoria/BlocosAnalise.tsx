// Blocos da teoria de análise de algoritmos (Fase 5): gráfico das funções de crescimento, Teorema Mestre com a
// árvore de recursão, medição empírica no navegador e corrida de ordenações.
import { useMemo, useRef, useState } from 'react';
import { Markdown } from '../components/Markdown';
import type { BlocoTeoria } from '../conteudo/teoria';
import { FUNCAO, FUNCOES_PADRAO, formatarDuracao, niveisRecursao, potencia, teoremaMestre } from '../analise/complexidade';
import { ajustarConstante, ALGORITMO_MEDIDO, CURVA, tamanhos, vetorAleatorio, type AlgoritmoMedido } from '../analise/medicao';
import { formatarValor, Grafico } from '../visualizacao/Grafico';
import { Corrida } from '../visualizacao/Corrida';
import type { DesenhoGrafico } from '../visualizacao/tipos';

type B<T extends BlocoTeoria['tipo']> = Extract<BlocoTeoria, { tipo: T }>;

// ---------------------------------------------------------------- funções de crescimento

const OPERACOES_POR_SEGUNDO = 1e8;

export function BlocoComplexidade({ bloco }: { bloco: B<'complexidade'> }) {
  const ids = bloco.funcoes.length ? bloco.funcoes : FUNCOES_PADRAO;
  const [ativas, setAtivas] = useState<string[]>(ids);
  const [nMax, setNMax] = useState(20);
  const [log, setLog] = useState(false);
  const [nTabela, setNTabela] = useState(1000);

  const grafico: DesenhoGrafico = useMemo(() => {
    const passo = Math.max(1, Math.round(nMax / 40));
    const ns: number[] = [];
    for (let n = 1; n <= nMax; n += passo) ns.push(n);
    if (ns.at(-1) !== nMax) ns.push(nMax);
    return {
      tipo: 'grafico', eixoX: 'n (tamanho da entrada)', eixoY: 'operações', logY: log,
      series: ids.filter((id) => ativas.includes(id)).map((id) => ({
        nome: FUNCAO.get(id)!.rotulo, cor: ids.indexOf(id), pontos: ns.map((n): [number, number] => [n, FUNCAO.get(id)!.f(n)]),
      })),
    };
  }, [ids, ativas, nMax, log]);

  return (
    <div className="bloco">
      <div className="bloco-titulo">📈 Como as funções crescem</div>
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <div className="analise-controles">
        <fieldset className="analise-funcoes">
          <legend className="sr-only">Funções</legend>
          {ids.map((id) => (
            <label key={id}>
              <input type="checkbox" checked={ativas.includes(id)}
                onChange={(e) => setAtivas((a) => (e.target.checked ? [...a, id] : a.filter((x) => x !== id)))} />
              {FUNCAO.get(id)!.rotulo}
            </label>
          ))}
        </fieldset>
        <label className="vis-campo">
          <span>n vai até {nMax}</span>
          <input type="range" min={5} max={100} value={nMax} onChange={(e) => setNMax(Number(e.target.value))} />
        </label>
        <label className="analise-check"><input type="checkbox" checked={log} onChange={(e) => setLog(e.target.checked)} /> escala logarítmica</label>
      </div>
      {grafico.series.length ? <Grafico d={grafico} /> : <p className="muted">Marque pelo menos uma função.</p>}
      <p className="muted" style={{ fontSize: 13 }}>
        {log ? 'Na escala log cada linha de grade é 10× a anterior: dá para ver todas juntas.' : 'Na escala normal, as que crescem rápido achatam as outras. Experimente a escala log.'}
      </p>
      <details className="analise-tabela">
        <summary>Quanto tempo isso dá? (a {formatarValor(OPERACOES_POR_SEGUNDO)} operações por segundo)</summary>
        <label className="vis-campo" style={{ margin: '8px 0' }}>
          <span>n =</span>
          <select value={nTabela} onChange={(e) => setNTabela(Number(e.target.value))}>
            {[10, 20, 50, 100, 1000, 1e4, 1e5, 1e6].map((n) => <option key={n} value={n}>{n.toLocaleString('pt-BR')}</option>)}
          </select>
        </label>
        <table className="vis-tabela">
          <thead><tr><th>Função</th><th>Operações</th><th>Tempo</th></tr></thead>
          <tbody>
            {ids.map((id) => {
              const ops = FUNCAO.get(id)!.f(nTabela);
              return (
                <tr key={id}>
                  <th>{FUNCAO.get(id)!.rotulo}</th>
                  <td>{Number.isFinite(ops) ? formatarValor(Math.round(ops)) : '∞'}</td>
                  <td>{formatarDuracao(ops / OPERACOES_POR_SEGUNDO)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </details>
    </div>
  );
}

// ---------------------------------------------------------------- Teorema Mestre

function ArvoreRecursao({ a, b, k }: { a: number; b: number; k: number }) {
  const n = 64;
  const niveis = niveisRecursao(a, b, k, n);
  const mostrados = niveis.slice(0, 4);
  const L = 520, alt = 42;
  return (
    <div className="rolagem-x">
      <svg viewBox={`0 0 ${L} ${mostrados.length * alt + 10}`} className="arvore-niveis" role="img"
        aria-label={`Árvore de recursão com n = ${n}: ${mostrados.map((x) => `nível ${x.nivel}, ${x.nos} nós de tamanho ${formatarValor(x.tamanho)}`).join('; ')}`}>
        {mostrados.map((nv, i) => {
          // Com mais de 16 nós, desenha 15 e deixa o lugar da 16ª caixa para o "…".
          const desenhar = nv.nos > 16 ? 15 : nv.nos;
          const largura = Math.min(64, (L - 150) / (nv.nos > 16 ? 16 : desenhar) - 4);
          return (
            <g key={i}>
              {Array.from({ length: desenhar }, (_, j) => {
                const x = (L - 150) / 2 - ((nv.nos > 16 ? 16 : desenhar) * (largura + 4)) / 2 + j * (largura + 4);
                return (
                  <g key={j}>
                    <rect x={x} y={i * alt + 4} width={largura} height={24} rx={4} className="arvore-no" />
                    {largura >= 26 && <text x={x + largura / 2} y={i * alt + 20} textAnchor="middle" className="arvore-texto">{formatarValor(nv.tamanho)}</text>}
                  </g>
                );
              })}
              {nv.nos > desenhar && <text x={(L - 150) / 2 + 7 * (largura + 4) + largura / 2} y={i * alt + 20} textAnchor="middle" className="arvore-texto">…</text>}
              <text x={L - 145} y={i * alt + 20} className="arvore-legenda">{formatarValor(nv.nos)} × custo {formatarValor(Math.round(nv.tamanho ** k * 100) / 100)} = {formatarValor(Math.round(nv.custo))}</text>
            </g>
          );
        })}
      </svg>
      <p className="muted" style={{ fontSize: 13, margin: '4px 0 0' }}>
        Com n = {n}: nível i tem {a}^i nós de tamanho n/{b}^i; os números à direita são o custo de cada nível (sem a constante).
        {niveis.length > mostrados.length && ` Há ${niveis.length} níveis ao todo (≈ log_${b} n + 1).`}
      </p>
    </div>
  );
}

export function BlocoTeoremaMestre({ bloco }: { bloco: B<'teorema-mestre'> }) {
  const [a, setA] = useState(String(bloco.a));
  const [b, setB] = useState(String(bloco.b));
  const [k, setK] = useState(String(bloco.k));
  const valores = [Number(a), Number(b), Number(k)] as const;
  let r: ReturnType<typeof teoremaMestre> | string;
  try {
    r = teoremaMestre(...valores);
  } catch (e) {
    r = (e as Error).message;
  }
  const campo = (rotulo: string, v: string, set: (x: string) => void, dica: string) => (
    <label className="vis-campo">
      <span>{rotulo}</span>
      <input type="number" value={v} min={0} step="any" onChange={(e) => set(e.target.value)} style={{ width: 70 }} title={dica} />
    </label>
  );
  return (
    <div className="bloco">
      <div className="bloco-titulo">🧮 Teorema Mestre</div>
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <div className="analise-controles">
        <span className="mestre-formula">T(n) = </span>
        {campo('a', a, setA, 'quantos subproblemas')}
        <span className="mestre-formula">·T(n /</span>
        {campo('b', b, setB, 'em quanto o tamanho é dividido')}
        <span className="mestre-formula">) + Θ(n^</span>
        {campo('k', k, setK, 'expoente do trabalho fora da recursão')}
        <span className="mestre-formula">)</span>
      </div>
      {typeof r === 'string' ? <p className="erro">{r}</p> : (
        <>
          <ol className="mestre-passos">
            {r.passos.map((p, i) => <li key={i}><Markdown texto={p} /></li>)}
          </ol>
          <p className="vis-explicacao" aria-live="polite">Resultado: <strong>T(n) = {r.resultado}</strong> (caso {r.caso}; c = log_{valores[1]} {valores[0]} ≈ {r.c.toFixed(2).replace('.', ',')}, k = {valores[2]}, folhas ≈ {potencia(r.c)}).</p>
          {valores[0] <= 64 && Number.isInteger(valores[0]) && <ArvoreRecursao a={valores[0]} b={valores[1]} k={valores[2]} />}
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- medição empírica

type Ponto = [number, number];
interface Resultado { alg: AlgoritmoMedido; tempo: Ponto[]; comparacoes: Ponto[] }

const espera = () => new Promise((r) => setTimeout(r, 0));

/** Mede um ponto: repete com entradas novas até somar 25 ms, e devolve a média (ms) e as comparações. */
async function medir(alg: AlgoritmoMedido, n: number): Promise<{ ms: number; comparacoes: number }> {
  let total = 0, reps = 0, comparacoes = 0;
  while (total < 25 && reps < 200) {
    const v = vetorAleatorio(n, 1000 + reps);
    const t0 = performance.now();
    const c = alg.rodar(v);
    total += performance.now() - t0;
    if (reps === 0) comparacoes = c;
    reps++;
    if (total < 25 && reps % 20 === 0) await espera();
  }
  return { ms: total / reps, comparacoes };
}

export function BlocoMedicao({ bloco }: { bloco: B<'medicao'> }) {
  const algs = bloco.algoritmos.map((id) => ALGORITMO_MEDIDO.get(id)).filter((a): a is AlgoritmoMedido => !!a);
  const limite = Math.min(...algs.map((a) => a.nMax));
  const opcoesN = [limite / 8, limite / 4, limite / 2, limite].map(Math.round);
  const [nMax, setNMax] = useState(opcoesN[2]!);
  const [medida, setMedida] = useState<'tempo' | 'comparacoes'>('tempo');
  const [resultados, setResultados] = useState<Resultado[]>([]);
  const [progresso, setProgresso] = useState<string | null>(null);
  const cancelar = useRef(false);

  const rodar = async () => {
    cancelar.current = false;
    const rs: Resultado[] = algs.map((alg) => ({ alg, tempo: [], comparacoes: [] }));
    setResultados([]);
    const ns = tamanhos(nMax);
    for (const n of ns) {
      for (const r of rs) {
        if (cancelar.current) { setProgresso(null); return; }
        setProgresso(`${r.alg.nome}, n = ${n.toLocaleString('pt-BR')}…`);
        await espera();
        const m = await medir(r.alg, n);
        r.tempo.push([n, Number(m.ms.toFixed(3))]);
        r.comparacoes.push([n, m.comparacoes]);
        setResultados(rs.map((x) => ({ ...x, tempo: [...x.tempo], comparacoes: [...x.comparacoes] })));
      }
    }
    setProgresso(null);
  };

  const grafico: DesenhoGrafico | null = resultados.length && resultados[0]!.tempo.length ? {
    tipo: 'grafico', eixoX: 'n', eixoY: medida === 'tempo' ? 'tempo (ms)' : 'comparações',
    series: resultados.flatMap((r, k) => {
      const pontos = medida === 'tempo' ? r.tempo : r.comparacoes;
      const f = CURVA[r.alg.curva].f;
      const c = ajustarConstante(pontos, f);
      return [
        { nome: r.alg.nome.replace(/ \(.*\)$/, ''), pontos, cor: k },
        { nome: `c·${CURVA[r.alg.curva].rotulo}`, pontos: pontos.map(([n]): Ponto => [n, Number((c * f(n)).toPrecision(4))]), estilo: 'tracejada' as const, cor: k },
      ];
    }),
  } : null;

  return (
    <div className="bloco">
      <div className="bloco-titulo">⏱️ Medição empírica</div>
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <div className="analise-controles">
        <label className="vis-campo">
          <span>n até</span>
          <select value={nMax} onChange={(e) => setNMax(Number(e.target.value))} disabled={progresso !== null}>
            {opcoesN.map((n) => <option key={n} value={n}>{n.toLocaleString('pt-BR')}</option>)}
          </select>
        </label>
        {progresso === null
          ? <button className="botao primario pequeno" onClick={rodar}>▶ Medir</button>
          : <button className="botao pequeno" onClick={() => { cancelar.current = true; }}>Parar</button>}
        <span role="radiogroup" aria-label="O que mostrar" className="analise-radios">
          <label><input type="radio" checked={medida === 'tempo'} onChange={() => setMedida('tempo')} /> tempo</label>
          <label><input type="radio" checked={medida === 'comparacoes'} onChange={() => setMedida('comparacoes')} /> comparações</label>
        </span>
      </div>
      <p className="muted" style={{ fontSize: 13, margin: '4px 0' }} aria-live="polite">
        {progresso ?? (resultados.length ? 'Linha cheia: o que foi medido. Tracejada: a curva teórica com a constante c que melhor se ajusta.' : `Vai rodar ${algs.map((a) => a.nome).join(', ')} para 8 tamanhos de entrada, com vetores aleatórios, aqui no seu navegador.`)}
      </p>
      {grafico && <Grafico d={grafico} />}
      {resultados.length > 0 && !progresso && medida === 'tempo' && (
        <p className="muted" style={{ fontSize: 13 }}>O tempo varia de uma execução para outra (o navegador faz outras coisas ao mesmo tempo); as comparações não variam. Por isso a análise conta operações.</p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- corrida

export function BlocoCorrida({ bloco }: { bloco: B<'corrida'> }) {
  return (
    <div className="bloco">
      <div className="bloco-titulo">🏁 Corrida de ordenação</div>
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <Corrida {...(bloco.a ? { a: bloco.a } : {})} {...(bloco.b ? { b: bloco.b } : {})} />
    </div>
  );
}
