// Entrada de grafo: o aluno desenha (toque no fundo cria vértice, dois vértices criam aresta, toque na aresta apaga)
// ou digita "A-B:4 B-C:1". Toda mudança passa por lerGrafo, então desenho e texto seguem as mesmas regras.
import { useState } from 'react';
import { GrafoView } from './DesenhoArvore';
import { grafoComoTexto, lerGrafo, LETRAS, type EntradaDef, type GrafoEntrada } from './tipos';

type DefGrafo = Extract<EntradaDef, { tipo: 'grafo' }>;

export function EditorGrafo({ def, valor, aoAplicar }: { def: DefGrafo; valor: GrafoEntrada; aoAplicar: (g: GrafoEntrada) => void }) {
  const [g, setG] = useState(valor);
  const [texto, setTexto] = useState(grafoComoTexto(valor, def.pesos));
  const [peso, setPeso] = useState('1');
  const [sel, setSel] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const posicoes = (x: GrafoEntrada) => new Map(x.rotulos.map((r, k) => [r, x.pos[k]!]));
  const aplicarTexto = (t: string, pos: Map<string, [number, number]>) => {
    const r = lerGrafo(t, def, pos);
    if (typeof r === 'string') { setErro(r); return; }
    setErro(null); setG(r); setTexto(grafoComoTexto(r, def.pesos)); setSel(null); aoAplicar(r);
  };
  const atual = grafoComoTexto(g, def.pesos);

  const novoVertice = (x: number, y: number) => {
    if (sel !== null) { setSel(null); return; }
    const livre = [...LETRAS].find((l) => !g.rotulos.includes(l));
    if (!livre) { setErro('no máximo 10 vértices (A a J)'); return; }
    aplicarTexto(`${atual} ${livre}`, new Map([...posicoes(g), [livre, [x, y]]]));
  };
  const tocarVertice = (k: number) => {
    if (sel === null) { setSel(k); return; }
    if (sel === k) { setSel(null); return; }
    const w = def.pesos ? `:${peso.trim() || '1'}` : '';
    aplicarTexto(`${atual} ${g.rotulos[sel]}-${g.rotulos[k]}${w}`, posicoes(g));
  };
  const apagarAresta = (k: number) => {
    const resto = { ...g, arestas: g.arestas.filter((_, j) => j !== k) };
    aplicarTexto(grafoComoTexto(resto, def.pesos), posicoes(g));
  };
  const apagarVertice = () => {
    if (sel === null) return;
    const rotulo = g.rotulos[sel]!;
    const partes = grafoComoTexto(g, def.pesos).split(' ').filter((p) => !new RegExp(`(^|-)${rotulo}($|[-:])`).test(p));
    aplicarTexto(partes.join(' ') || (rotulo === 'A' ? 'B' : 'A'), posicoes(g));
  };

  return (
    <div className="grafo-editor">
      <GrafoView
        d={{ tipo: 'grafo', dirigido: !!def.dirigido, pesos: !!def.pesos, vertices: g.rotulos.map((r, k) => ({ id: k, rotulo: r, x: g.pos[k]![0], y: g.pos[k]![1] })),
          arestas: g.arestas.map(([de, para, w]) => ({ de, para, peso: w })) }}
        aoClicarFundo={novoVertice} aoClicarVertice={tocarVertice} aoClicarAresta={apagarAresta} selecionado={sel} />
      <p className="muted" style={{ fontSize: 13, margin: 0 }}>
        {sel === null
          ? 'Toque no fundo para criar um vértice, em dois vértices para ligá-los e numa aresta para apagá-la. A origem é o vértice A.'
          : `${g.rotulos[sel]} selecionado: toque em outro vértice para criar a aresta${def.dirigido ? ` ${g.rotulos[sel]} → ?` : ''}.`}
      </p>
      <div className="linha">
        {def.pesos && (
          <label className="vis-campo">
            <span>Peso da nova aresta</span>
            <input value={peso} onChange={(e) => setPeso(e.target.value)} style={{ width: 60 }} inputMode="numeric" />
          </label>
        )}
        {sel !== null && <button type="button" className="botao pequeno" onClick={apagarVertice}>Apagar o vértice {g.rotulos[sel]}</button>}
        <button type="button" className="botao pequeno" onClick={() => aplicarTexto(def.padrao, new Map())}>Exemplo</button>
      </div>
      <form className="linha" onSubmit={(e) => { e.preventDefault(); aplicarTexto(texto, posicoes(g)); }}>
        <label className="vis-campo" style={{ flex: 1, minWidth: 200 }}>
          <span>Arestas {def.pesos ? '(A-B:peso)' : '(A-B)'}{def.dirigido ? ', de → para' : ''}</span>
          <input value={texto} onChange={(e) => setTexto(e.target.value)} spellCheck={false} />
        </label>
        <button className="botao pequeno" type="submit">Usar este texto</button>
      </form>
      {erro && <span className="erro" role="alert">{erro}</span>}
    </div>
  );
}
