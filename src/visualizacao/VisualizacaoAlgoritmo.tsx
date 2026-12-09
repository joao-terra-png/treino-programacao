// Visualização de um algoritmo do registro: campo de entrada (com geradores de vetor), player, desenho,
// código nas 4 linguagens, variáveis, contadores e explicação de cada passo.
import { useMemo, useState } from 'react';
import { Desenho } from './Desenho';
import { EditorGrafo } from './EditorGrafo';
import { notaDoPasso } from './sonorizar';
import { Contadores, Controles, Explicacao, PainelCodigo, PainelVariaveis, useLinguagemVis, useTeclasVisualizacao, type OpcaoCodigo } from './Visualizador';
import {
  entradaPadrao, gerarVetor, lerRotulos, lerVetor, linhasDoPasso, LINGUAGENS_VIS, ROTULO_VIS, todosOsPassos,
  type Entrada, type TipoVetor, type Visualizacao,
} from './tipos';

export { lerEntradaTexto } from './tipos';

const TIPOS_VETOR: [TipoVetor, string][] = [['aleatoria', 'Aleatória'], ['ordenada', 'Ordenada'], ['invertida', 'Invertida'], ['quase', 'Quase ordenada']];

export function CamposEntrada({ vis, valor, aoAplicar }: { vis: Visualizacao; valor: Entrada; aoAplicar: (e: Entrada) => void }) {
  if (vis.entrada.tipo === 'grafo') return <EditorGrafo def={vis.entrada} valor={valor.grafo!} aoAplicar={(grafo) => aoAplicar({ grafo })} />;
  return <CamposSimples vis={vis} valor={valor} aoAplicar={aoAplicar} />;
}

function CamposSimples({ vis, valor, aoAplicar }: { vis: Visualizacao; valor: Entrada; aoAplicar: (e: Entrada) => void }) {
  const def = vis.entrada as Exclude<Visualizacao['entrada'], { tipo: 'nenhuma' | 'grafo' }>;
  const [texto, setTexto] = useState(def.tipo === 'vetor' ? (valor.vetor ?? []).join(' ') : def.tipo === 'texto' ? (valor.texto ?? '') : (valor.numeros ?? []).join(' '));
  const [extra, setExtra] = useState(String(valor.extra ?? ''));
  const [nums, setNums] = useState((valor.numeros ?? []).map(String));
  const [erro, setErro] = useState<string | null>(null);

  const aplicar = (e?: React.FormEvent) => {
    e?.preventDefault();
    setErro(null);
    if (def.tipo === 'vetor') {
      const v = lerVetor(texto, def);
      if (typeof v === 'string') { setErro(v); return; }
      const x = Number(extra);
      if (def.extra && (!/^-?\d+$/.test(extra.trim()))) { setErro(`${def.extra.rotulo}: digite um número inteiro`); return; }
      aoAplicar({ vetor: v, ...(def.extra ? { extra: x } : {}), ...(def.escolha ? { escolha: valor.escolha ?? 0 } : {}) });
    } else if (def.tipo === 'texto') {
      if (!texto.trim()) { setErro('digite alguma coisa'); return; }
      if (texto.length > def.max) { setErro(`no máximo ${def.max} caracteres`); return; }
      aoAplicar({ texto });
    } else {
      const ns: number[] = [];
      for (let k = 0; k < def.campos.length; k++) {
        const c = def.campos[k]!;
        const n = Number(nums[k]);
        if (!Number.isInteger(n) || n < c.min || n > c.max) { setErro(`${c.rotulo}: use um inteiro de ${c.min} a ${c.max}`); return; }
        ns.push(n);
      }
      aoAplicar({ numeros: ns });
    }
  };

  const gerar = (tipo: TipoVetor) => {
    if (def.tipo !== 'vetor') return;
    const n = Math.min(def.tamanhoMax, Math.max(def.tamanhoMin, (lerVetor(texto, def) as number[]).length || def.padrao.length));
    const v = gerarVetor(tipo, Number.isFinite(n) ? n : def.padrao.length, def.min, def.max);
    setTexto(v.join(' '));
    setErro(null);
    aoAplicar({ vetor: v, ...(def.extra ? { extra: Number(extra) || def.extra.padrao } : {}), ...(def.escolha ? { escolha: valor.escolha ?? 0 } : {}) });
  };

  return (
    <form className="vis-entrada" onSubmit={aplicar}>
      {def.tipo === 'numeros' ? def.campos.map((c, k) => (
        <label key={c.rotulo} className="vis-campo">
          <span>{c.rotulo}</span>
          <input type="number" min={c.min} max={c.max} value={nums[k] ?? ''} style={{ width: 70 }}
            onChange={(e) => setNums((a) => a.map((x, j) => (j === k ? e.target.value : x)))} />
        </label>
      )) : (
        <label className="vis-campo" style={{ flex: 1, minWidth: 180 }}>
          <span>{def.tipo === 'vetor' ? 'Vetor' : def.rotulo}</span>
          <input value={texto} onChange={(e) => setTexto(e.target.value)} spellCheck={false}
            aria-describedby={def.tipo === 'texto' ? `ajuda-${vis.id}` : undefined} />
        </label>
      )}
      {def.tipo === 'vetor' && def.extra && (
        <label className="vis-campo">
          <span>{def.extra.rotulo}</span>
          <input value={extra} onChange={(e) => setExtra(e.target.value)} style={{ width: 70 }} inputMode="numeric" />
        </label>
      )}
      {def.tipo === 'vetor' && def.escolha && (
        <label className="vis-campo">
          <span>{def.escolha.rotulo}</span>
          <select value={valor.escolha ?? 0} onChange={(e) => aoAplicar({ ...valor, escolha: Number(e.target.value) })}>
            {def.escolha.opcoes.map((o, k) => <option key={o} value={k}>{o}</option>)}
          </select>
        </label>
      )}
      <button className="botao pequeno" type="submit">Usar esta entrada</button>
      {def.tipo === 'vetor' && (
        <span className="vis-geradores">
          {TIPOS_VETOR.map(([t, r]) => <button key={t} type="button" className="botao pequeno" onClick={() => gerar(t)}>{r}</button>)}
        </span>
      )}
      {def.tipo === 'texto' && <span id={`ajuda-${vis.id}`} className="muted" style={{ fontSize: 13 }}>{def.ajuda}</span>}
      {erro && <span className="erro" role="alert" style={{ width: '100%' }}>{erro}</span>}
    </form>
  );
}

export function VisualizacaoAlgoritmo({ vis, entradaInicial }: { vis: Visualizacao; entradaInicial?: Entrada }) {
  const [entrada, setEntrada] = useState<Entrada>(entradaInicial ?? entradaPadrao(vis));
  const passos = useMemo(() => todosOsPassos(vis, entrada), [vis, entrada]);
  const [i, setI] = useState(0);
  const [linguagem, setLinguagem] = useLinguagemVis('pseudocodigo');
  const codigos = useMemo(() => LINGUAGENS_VIS.flatMap((l) => {
    const c = vis.codigos[l];
    return c === undefined ? [] : [{ l, c: lerRotulos(c) }];
  }), [vis]);
  const opcoes: OpcaoCodigo[] = codigos.map(({ l, c }) => ({ id: l, rotulo: ROTULO_VIS[l], linhas: c.linhas, realce: l }));
  const atual = passos[Math.min(i, passos.length - 1)]!;
  const anterior = i > 0 ? passos[i - 1] : undefined;
  const cod = codigos.find((c) => c.l === linguagem) ?? codigos[0]!;
  const irPara = (n: number) => setI(Math.max(0, Math.min(passos.length - 1, n)));
  const teclas = useTeclasVisualizacao(i, passos.length, irPara);

  return (
    <div className="vis" tabIndex={0} onKeyDown={teclas} aria-label={`Visualização: ${vis.titulo}`}>
      {vis.entrada.tipo !== 'nenhuma' && <CamposEntrada vis={vis} valor={entrada} aoAplicar={(e) => { setEntrada(e); setI(0); }} />}
      <Controles i={i} total={passos.length} irPara={irPara} nota={(k) => notaDoPasso(passos[k])} />
      <Explicacao>{atual.explicacao}</Explicacao>
      <div className="vis-principal">
        <div className="vis-area">
          {atual.desenhos.map((d, k) => <Desenho key={k} d={d} />)}
          <Contadores valores={atual.contadores} />
        </div>
        <div className="vis-lado">
          <PainelCodigo opcoes={opcoes} destacadas={linhasDoPasso(cod.c, atual.linha)} linguagem={cod.l} aoEscolher={setLinguagem} />
          {atual.variaveis && <PainelVariaveis atual={atual.variaveis} anterior={anterior?.variaveis} />}
          {passos.some((p) => p.saida !== undefined) && (
            <div>
              <div className="vis-subtitulo">Saída</div>
              <pre className="saida vis-saida" aria-live="polite">{atual.saida ?? ''}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
