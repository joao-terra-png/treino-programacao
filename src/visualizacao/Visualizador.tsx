// Player do motor de visualização: controles (tocar, pausar, passo a frente/atrás, reiniciar,
// velocidade), código com a linha atual, desenho, variáveis e a explicação do passo.
// É controlado: quem usa guarda o índice do passo (o fluxograma "eu sigo o fluxo" precisa travar o avanço).
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { realcar } from '../editor/realce';
import { lerConfig, mudarConfig, useConfig } from '../config';
import { tocarNota } from '../sons/sons';
import type { NotaPasso } from './sonorizar';

const VELOCIDADES = [0.5, 1, 2, 4] as const;

interface PropsControles {
  i: number;
  total: number;
  irPara: (n: number) => void;
  /** false trava o avanço (ex.: esperando o aluno escolher o caminho no fluxograma). */
  podeAvancar?: boolean;
  /** A nota de cada passo, tocada ao avançar sozinho (Tocar) com os sons ligados nas Configurações. */
  nota?: (i: number) => NotaPasso | null;
}

function tocarPasso(n: NotaPasso | null | undefined) {
  const c = lerConfig();
  // Só o mudo do player e a chave dos sons decidem: "reduzir movimento" não cala o som.
  if (n && c.sons && !c.visMudo) tocarNota(n.alturas, n.tipo, c.volume);
}

export function Controles({ i, total, irPara, podeAvancar = true, nota }: PropsControles) {
  const [tocando, setTocando] = useState(false);
  const [vel, setVel] = useState<number>(1);
  const { sons, visMudo } = useConfig();
  const fim = i >= total - 1;
  useEffect(() => {
    if (!tocando) return;
    if (fim || !podeAvancar) { setTocando(false); return; }
    const t = setTimeout(() => { irPara(i + 1); tocarPasso(nota?.(i + 1)); }, 900 / vel);
    return () => clearTimeout(t);
  }, [tocando, i, fim, vel, podeAvancar, irPara, nota]);

  return (
    <div className="vis-controles" role="toolbar" aria-label="Controles da visualização">
      <button className="botao pequeno" onClick={() => { setTocando(false); irPara(0); }} disabled={i === 0} title="Reiniciar (Home)">⟲ Reiniciar</button>
      <button className="botao pequeno" onClick={() => { setTocando(false); irPara(i - 1); }} disabled={i === 0} title="Passo anterior (←)">◀ Voltar</button>
      <button className="botao pequeno primario" onClick={() => (fim ? (irPara(0), setTocando(true)) : setTocando((t) => !t))}
        disabled={!podeAvancar && !tocando} title="Tocar ou pausar" style={{ minWidth: 92 }}>
        {tocando ? '⏸ Pausar' : fim ? '▶ De novo' : '▶ Tocar'}
      </button>
      <button className="botao pequeno" onClick={() => { setTocando(false); irPara(i + 1); }} disabled={fim || !podeAvancar} title="Próximo passo (→)">Avançar ▶</button>
      <label className="vis-vel">
        <span className="muted">Velocidade</span>
        <select value={vel} onChange={(e) => setVel(Number(e.target.value))}>
          {VELOCIDADES.map((v) => <option key={v} value={v}>{String(v).replace('.', ',')}×</option>)}
        </select>
      </label>
      {sons && nota && (
        <button className="botao pequeno" onClick={() => mudarConfig({ visMudo: !visMudo })} aria-pressed={!visMudo}
          title="Tocar uma nota a cada passo (a altura segue o valor destacado)">
          <span aria-hidden="true">{visMudo ? '🔇' : '🔊'}</span> Som dos passos
        </button>
      )}
      <input type="range" className="vis-posicao" min={0} max={Math.max(0, total - 1)} value={i}
        onChange={(e) => { setTocando(false); irPara(Number(e.target.value)); }} aria-label="Passo" />
      <span className="muted vis-contagem">Passo {i + 1} de {total}</span>
    </div>
  );
}

/** Teclado no player: ← → Home End (só com o foco dentro dele). */
export function useTeclasVisualizacao(i: number, total: number, irPara: (n: number) => void, podeAvancar = true) {
  return (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'ArrowRight' && podeAvancar) { e.preventDefault(); irPara(Math.min(total - 1, i + 1)); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); irPara(Math.max(0, i - 1)); }
    else if (e.key === 'Home') { e.preventDefault(); irPara(0); }
    else if (e.key === 'End' && podeAvancar) { e.preventDefault(); irPara(total - 1); }
  };
}

export interface OpcaoCodigo { id: string; rotulo: string; linhas: string[]; realce: string }

/** Código com a(s) linha(s) do passo destacada(s); abas para escolher a linguagem. */
export function PainelCodigo({ opcoes, destacadas, linguagem, aoEscolher }: {
  opcoes: OpcaoCodigo[];
  destacadas: number[];
  linguagem: string;
  aoEscolher?: (id: string) => void;
}) {
  const atual = opcoes.find((o) => o.id === linguagem) ?? opcoes[0]!;
  const html = useMemo(() => realcar(atual.linhas.join('\n'), atual.realce).split('\n'), [atual]);
  const pre = useRef<HTMLPreElement>(null);
  const primeira = destacadas[0];
  useEffect(() => {
    // Mantém a linha atual visível dentro do painel (sem rolar a página).
    const el = primeira !== undefined ? pre.current?.children[primeira] as HTMLElement | undefined : undefined;
    const p = pre.current;
    if (!el || !p) return;
    if (el.offsetTop < p.scrollTop || el.offsetTop + el.offsetHeight > p.scrollTop + p.clientHeight) {
      p.scrollTop = el.offsetTop - p.clientHeight / 3;
    }
  }, [primeira, atual]);
  return (
    <div className="vis-codigo">
      {opcoes.length > 1 && (
        <div className="seletor-linguagem" role="radiogroup" aria-label="Linguagem do código">
          {opcoes.map((o) => (
            <button key={o.id} role="radio" aria-checked={o.id === atual.id} onClick={() => aoEscolher?.(o.id)}>{o.rotulo}</button>
          ))}
        </div>
      )}
      <pre ref={pre} className="codigo vis-linhas">
        {html.map((h, k) => (
          <div key={k} className={destacadas.includes(k) ? 'vis-linha atual' : 'vis-linha'}>
            <span className="vis-num" aria-hidden="true">{k + 1}</span>
            <code dangerouslySetInnerHTML={{ __html: h || ' ' }} />
          </div>
        ))}
      </pre>
    </div>
  );
}

/** Tabela de variáveis; as que mudaram desde o passo anterior ficam marcadas. */
export function PainelVariaveis({ titulo = 'Variáveis', atual, anterior }: {
  titulo?: string;
  atual: Record<string, string | number | boolean>;
  anterior?: Record<string, string | number | boolean> | undefined;
}) {
  const nomes = Object.keys(atual);
  if (!nomes.length) return null;
  const texto = (v: string | number | boolean) => (typeof v === 'boolean' ? (v ? 'verdadeiro' : 'falso') : String(v));
  return (
    <div className="vis-variaveis">
      <div className="vis-subtitulo">{titulo}</div>
      <table>
        <tbody>
          {nomes.map((n) => {
            const mudou = anterior !== undefined && anterior[n] !== atual[n];
            return (
              <tr key={n} className={mudou ? 'mudou' : undefined}>
                <th scope="row">{n}</th>
                <td>{texto(atual[n]!)}{mudou && <span className="sr-only"> (mudou)</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function Contadores({ valores }: { valores: Record<string, number> | undefined }) {
  if (!valores || !Object.keys(valores).length) return null;
  return (
    <div className="vis-contadores">
      {Object.entries(valores).map(([k, v]) => <span key={k} className="etiqueta">{k}: <strong>{v}</strong></span>)}
    </div>
  );
}

export function Explicacao({ children }: { children: ReactNode }) {
  return <div className="vis-explicacao" aria-live="polite">{children}</div>;
}

/** Linguagem escolhida para o código das visualizações (lembrada entre as páginas). */
export function useLinguagemVis(padrao: string): [string, (l: string) => void] {
  const [l, setL] = useState(() => {
    try { return localStorage.getItem('visLinguagem') ?? padrao; } catch { return padrao; }
  });
  return [l, (n: string) => { setL(n); try { localStorage.setItem('visLinguagem', n); } catch { /* modo privado */ } }];
}
