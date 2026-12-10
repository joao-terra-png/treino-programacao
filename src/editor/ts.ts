// Camada 2 do autocomplete (JavaScript e <script> do HTML): sugestões com tipos e documentação, informação
// ao passar o mouse e erros de sintaxe enquanto digita, tudo pelo TypeScript num worker (ts.worker.ts).
// Sem rede na primeira vez, o worker falha e o editor segue só com a camada 1 (palavras e trechos).
import { Facet, type Extension } from '@codemirror/state';
import { hoverTooltip, type EditorView } from '@codemirror/view';
import { linter, type Diagnostic as DiagnosticoCM } from '@codemirror/lint';
import { javascriptLanguage, localCompletionSource } from '@codemirror/lang-javascript';
import type { Completion, CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import type { DetalheTs, ErroTs, InfoTs, PedidoTs, RespostaTs, SugestaoTs } from './ts-protocolo';
import { scriptsDoHtml } from '../runners/web-nucleo';

type SemId<T> = T extends unknown ? Omit<T, 'id'> : never;

let worker: Worker | null = null;
let indisponivel = false;
let proximo = 1;
const esperando = new Map<number, (r: RespostaTs) => void>();

function pedir<T>(p: SemId<PedidoTs>): Promise<T | null> {
  if (indisponivel) return Promise.resolve(null);
  if (!worker) {
    worker = new Worker(new URL('./ts.worker.ts', import.meta.url), { type: 'module', name: 'typescript' });
    worker.addEventListener('message', (e: MessageEvent<RespostaTs>) => { esperando.get(e.data.id)?.(e.data); esperando.delete(e.data.id); });
  }
  const id = proximo++;
  return new Promise((resolve) => {
    esperando.set(id, (r) => {
      if (!r.ok) { indisponivel = true; console.warn('Autocomplete do TypeScript indisponível:', r.erro); }
      resolve(r.ok ? (r.valor as T) : null);
    });
    worker!.postMessage({ ...p, id });
  });
}

/** Como o editor usa o TypeScript: documento HTML ou JS puro, e os módulos prontos do exercício. */
export const modoTs = Facet.define<{ html: boolean; modulos: Record<string, string> }, { html: boolean; modulos: Record<string, string> }>({
  combine: (v) => v[0] ?? { html: false, modulos: {} },
});

const docDe = (view: { state: EditorView['state'] }) => {
  const m = view.state.facet(modoTs);
  return { codigo: view.state.doc.toString(), html: m.html, modulos: m.modulos };
};

/** No HTML, só dentro de um <script>. */
function dentroDoJs(state: EditorView['state'], pos: number): boolean {
  if (!state.facet(modoTs).html) return true;
  return scriptsDoHtml(state.doc.toString()).some((s) => pos >= s.ini && pos <= s.fim);
}

const TIPO: Record<string, string> = {
  keyword: 'keyword', class: 'class', 'local class': 'class', interface: 'interface', type: 'type', enum: 'enum',
  'enum member': 'enum', var: 'variable', 'local var': 'variable', let: 'variable', const: 'constant', parameter: 'variable',
  function: 'function', 'local function': 'function', method: 'method', getter: 'property', setter: 'property', property: 'property',
  module: 'namespace', 'external module name': 'namespace', alias: 'variable', 'primitive type': 'type', string: 'text',
};

function caixaInfo(d: DetalheTs): HTMLElement {
  const div = document.createElement('div');
  div.className = 'cm-info-ts';
  const code = document.createElement('code');
  code.textContent = d.assinatura;
  div.append(code);
  if (d.doc) { const p = document.createElement('p'); p.textContent = d.doc; div.append(p); }
  return div;
}

async function completarTs(ctx: CompletionContext): Promise<CompletionResult | null> {
  if (!dentroDoJs(ctx.state, ctx.pos)) return null;
  const palavra = ctx.matchBefore(/[\w$]*/);
  const depoisDoPonto = ctx.state.sliceDoc((palavra?.from ?? ctx.pos) - 1, palavra?.from ?? ctx.pos) === '.';
  if (!ctx.explicit && !depoisDoPonto && (!palavra || palavra.from === palavra.to)) return null;
  const doc = docDe(ctx);
  const lista = await pedir<SugestaoTs[]>({ tipo: 'completar', pos: ctx.pos, ...doc });
  if (ctx.aborted) return null;
  // Worker indisponível (offline na primeira vez): as palavras do próprio arquivo, como na camada 1.
  if (!lista) return localCompletionSource(ctx);
  const opcoes: Completion[] = lista.map((s) => ({
    label: s.nome,
    type: TIPO[s.tipo] ?? 'variable',
    boost: Math.max(-99, 30 - Number(s.ordem.replace(/\D/g, '').slice(0, 2) || 30)),
    info: async () => {
      const d = await pedir<DetalheTs>({ tipo: 'detalhe', pos: ctx.pos, nome: s.nome, ...doc });
      return d ? caixaInfo(d) : null;
    },
  }));
  return { from: palavra?.from ?? ctx.pos, options: opcoes, validFor: /^[\w$]*$/ };
}

const infoAoPassar = hoverTooltip(async (view, pos) => {
  if (!dentroDoJs(view.state, pos)) return null;
  const q = await pedir<InfoTs>({ tipo: 'info', pos, ...docDe(view) });
  if (!q || !q.assinatura) return null;
  return { pos: q.ini, end: q.fim, above: true, create: () => ({ dom: caixaInfo(q) }) };
});

const errosAoDigitar = linter(async (view) => {
  const erros = await pedir<ErroTs[]>({ tipo: 'erros', ...docDe(view) });
  const tam = view.state.doc.length;
  return (erros ?? []).map((e): DiagnosticoCM => ({
    from: Math.min(e.ini, tam), to: Math.min(Math.max(e.fim, e.ini + 1), tam),
    severity: e.aviso ? 'warning' : 'error', message: e.mensagem, source: 'TypeScript',
  }));
}, { delay: 700 });

/** Extensões da camada 2 (o realce e a camada 1 vêm do javascript()/html() do CodeMirror). */
export function camada2(html: boolean, modulos: Record<string, string> = {}): Extension {
  return [modoTs.of({ html, modulos }), javascriptLanguage.data.of({ autocomplete: completarTs }), infoAoPassar, errosAoDigitar];
}
