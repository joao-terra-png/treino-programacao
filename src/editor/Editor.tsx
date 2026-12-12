// Editor de código (CodeMirror 6). Tema, fonte, tamanho, altura da linha, tab e quebra de linha vêm das
// Configurações (src/config.ts) e mudam ao vivo; o autocomplete fica em completar.ts.
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { basicSetup } from 'codemirror';
import { Compartment, EditorState, Prec, type Extension, type Text } from '@codemirror/state';
import { EditorView, keymap, tooltips } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';
import { indentUnit, LanguageSupport, syntaxHighlighting } from '@codemirror/language';
import { lintGutter, setDiagnostics, type Diagnostic as DiagnosticoCM } from '@codemirror/lint';
import { python } from '@codemirror/lang-python';
import { javascript } from '@codemirror/lang-javascript';
import { html } from '@codemirror/lang-html';
import { camada2 } from './ts';
import { classHighlighter } from '@lezer/highlight';
import { cLanguage, arduinoLanguage, cppLanguage, csharpLanguage, pseudoLanguage, riscvLanguage, shellLanguage, sqlLanguage, verilogLanguage } from './linguagens';
import { completar } from './completar';
import { useConfig, type Config } from '../config';
import type { Diagnostic, Lang } from '../runners/types';

export interface EditorHandle {
  definir(codigo: string): void;
  codigo(): string;
  focar(): void;
}

interface Props {
  valorInicial: string;
  linguagem: Lang;
  rotulo: string;
  aoMudar?: (codigo: string) => void;
  /** Ctrl+Enter */
  aoRodar?: () => void;
  /** Ctrl+Shift+Enter */
  aoEnviar?: () => void;
  diagnosticos?: Diagnostic[];
  /** JavaScript/HTML: módulos prontos que o código importa (o autocomplete conhece os nomes). */
  modulos?: Record<string, string>;
  alturaMin?: string;
  alturaMax?: string;
  /** Arquivo pronto de um exercício com vários arquivos: dá para ler e copiar, não para editar. */
  somenteLeitura?: boolean;
  ref?: Ref<EditorHandle>;
}

/** Realce, indentação e autocomplete por linguagem (C, C++ e C# pelo modo clike: ver linguagens.ts). */
function linguagemExt(l: Lang, modulos?: Record<string, string>): Extension[] {
  switch (l) {
    case 'python': return [python()];
    case 'csharp': return [new LanguageSupport(csharpLanguage), completar(l)];
    case 'c': return [new LanguageSupport(cLanguage), completar(l)];
    case 'cpp': return [new LanguageSupport(cppLanguage), completar(l)];
    case 'arduino': return [new LanguageSupport(arduinoLanguage), completar(l)];
    case 'pseudocodigo': return [new LanguageSupport(pseudoLanguage), completar(l)];
    // Camada 2 (TypeScript num worker); dentro do HTML, o CSS do <style> e as tags completam pelo lang-html.
    case 'javascript': return [javascript(), camada2(false, modulos)];
    case 'html': return [html(), camada2(true, modulos)];
    case 'git': return [new LanguageSupport(shellLanguage)];
    case 'sql': return [new LanguageSupport(sqlLanguage), completar(l)];
    case 'riscv': return [new LanguageSupport(riscvLanguage), completar(l)];
    case 'verilog': return [new LanguageSupport(verilogLanguage), completar(l)];
    case 'digital': case 'circuito': return [];
  }
}

/** O que muda com as Configurações sem recriar o editor (fonte e tamanhos vêm de variáveis CSS). */
function preferencias(c: Config, l: Lang): Extension[] {
  // O pseudocódigo indenta com 3, como no VisuAlg.
  const n = l === 'pseudocodigo' ? 3 : c.editorTab;
  return [indentUnit.of(' '.repeat(n)), EditorState.tabSize.of(n), c.editorQuebra ? EditorView.lineWrapping : []];
}

// Cores e fontes só por tokens (src/styles/tokens.css): o editor acompanha o tema do site ou o tema de código
// escolhido (--cod-padrao e --cod-margem só existem nos temas de código; sem eles, as cores do site).
const tema = EditorView.theme({
  '&': { backgroundColor: 'var(--cor-codigo-fundo)', color: 'var(--cod-padrao, var(--cor-texto))', fontSize: 'var(--editor-tamanho, 14px)' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'var(--fonte-codigo)', lineHeight: 'var(--editor-altura-linha, 1.55)' },
  '.cm-content': { caretColor: 'var(--cod-padrao, var(--cor-texto))' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--cod-padrao, var(--cor-texto))' },
  '.cm-gutters': { backgroundColor: 'var(--cor-codigo-fundo)', color: 'var(--cod-margem, var(--cor-texto-2))', borderRight: '1px solid var(--cor-borda)' },
  // A linha ativa fica por cima da camada da seleção: com fundo opaco, a seleção "sumia" na linha do cursor
  // enquanto o aluno arrastava (o bug da seleção relatado na Fase 8). Translúcida, a seleção aparece por baixo.
  '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--cod-linha-ativa) 50%, transparent)' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--cod-linha-ativa)', color: 'var(--cod-padrao, var(--cor-texto))' },
  // Sem foco, a seleção do editor fica mais clara (senão parecem duas seleções na página ao selecionar outro texto).
  '.cm-selectionBackground': { backgroundColor: 'color-mix(in srgb, var(--cod-selecao) 55%, transparent) !important' },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground': { backgroundColor: 'var(--cod-selecao) !important' },
  '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': { backgroundColor: 'var(--cod-selecao)', outline: 'none' },
  '.cm-tooltip': { backgroundColor: 'var(--cor-superficie)', color: 'var(--cor-texto)', border: '1px solid var(--cor-borda)', borderRadius: '6px' },
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': { backgroundColor: 'var(--cor-primaria)', color: 'var(--cor-primaria-texto)' },
  '.cm-panels': { backgroundColor: 'var(--cor-superficie-2)', color: 'var(--cor-texto)' },
  '.cm-textfield': { backgroundColor: 'var(--cor-superficie)', border: '1px solid var(--cor-borda)' },
  '.cm-button': { backgroundImage: 'none', backgroundColor: 'var(--cor-superficie)', border: '1px solid var(--cor-borda)' },
  '.cm-lintRange-error': { backgroundImage: 'none', textDecoration: 'underline wavy var(--cor-erro)', textUnderlineOffset: '3px' },
  '.cm-lintRange-warning': { backgroundImage: 'none', textDecoration: 'underline wavy var(--cor-aviso)', textUnderlineOffset: '3px' },
  '.cm-diagnostic-error': { borderLeftColor: 'var(--cor-erro)' },
  '.cm-diagnostic-warning': { borderLeftColor: 'var(--cor-aviso)' },
});

/** Linha/coluna (começando em 1) dos runners -> intervalo no documento. */
export function paraIntervalo(doc: Text, d: Diagnostic): { from: number; to: number } {
  const limitar = (n: number) => Math.min(Math.max(n, 1), doc.lines);
  const linha = doc.line(limitar(d.line));
  let from: number;
  let to: number;
  if (d.col > 1 || d.endCol) {
    from = Math.min(linha.from + d.col - 1, linha.to);
    if (d.endCol) {
      const fim = doc.line(limitar(d.endLine ?? d.line));
      to = Math.min(fim.from + d.endCol - 1, fim.to);
    } else {
      to = linha.to;
    }
  } else {
    // Só a linha (ex.: exceção em tempo de execução): sublinha a linha toda, sem a indentação.
    from = linha.from + (linha.text.length - linha.text.trimStart().length);
    to = linha.to;
  }
  if (to <= from) {
    // Erro no fim da linha (ex.: faltou fechar parêntese): marca pelo menos um caractere.
    if (from < doc.length) {
      to = from + 1;
    } else {
      from = Math.max(0, doc.length - 1);
      to = doc.length;
    }
  }
  return { from, to };
}

export function Editor({ valorInicial, linguagem, rotulo, aoMudar, aoRodar, aoEnviar, diagnosticos, modulos, alturaMin = '120px', alturaMax, somenteLeitura, ref }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  // Callbacks em refs: o editor é criado uma vez e sempre chama a versão mais nova.
  const cb = useRef({ aoMudar, aoRodar, aoEnviar });
  cb.current = { aoMudar, aoRodar, aoEnviar };
  const temDiagnosticos = useRef(false);
  const config = useConfig();
  const ajustes = useRef(new Compartment());

  useEffect(() => {
    const atalhos = Prec.highest(keymap.of([
      { key: 'Mod-Enter', run: () => { cb.current.aoRodar?.(); return !!cb.current.aoRodar; } },
      { key: 'Mod-Shift-Enter', run: () => { cb.current.aoEnviar?.(); return !!cb.current.aoEnviar; } },
    ]));
    const v = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: valorInicial,
        extensions: [
          basicSetup,
          atalhos,
          keymap.of([indentWithTab]),
          linguagemExt(linguagem, modulos),
          ajustes.current.of(preferencias(config, linguagem)),
          syntaxHighlighting(classHighlighter),
          // Sugestões e erros no body: dentro do .editor (overflow: hidden) a lista era cortada na última linha.
          tooltips({ parent: document.body }),
          lintGutter(),
          tema,
          somenteLeitura ? EditorState.readOnly.of(true) : [],
          EditorView.theme({
            '.cm-content, .cm-gutter': { minHeight: alturaMin },
            ...(alturaMax ? { '.cm-scroller': { maxHeight: alturaMax } } : {}),
          }),
          EditorView.contentAttributes.of({ 'aria-label': rotulo }),
          EditorView.updateListener.of((u) => {
            if (!u.docChanged) return;
            cb.current.aoMudar?.(u.state.doc.toString());
            // Erro antigo sumiria só na próxima execução; tirar ao editar evita sublinhado "fantasma".
            if (temDiagnosticos.current) {
              temDiagnosticos.current = false;
              setTimeout(() => v.dispatch(setDiagnostics(v.state, [])));
            }
          }),
        ],
      }),
    });
    view.current = v;
    return () => { v.destroy(); view.current = null; };
    // O editor é criado uma vez por montagem; para trocar o código use a ref (definir).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { editorTab, editorQuebra, editorTamanho, editorAlturaLinha, editorFonte } = config;
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    v.dispatch({ effects: ajustes.current.reconfigure(preferencias(config, linguagem)) });
    // Fonte e tamanhos mudam por CSS: o CodeMirror precisa medir de novo as linhas.
    v.requestMeasure();
    void document.fonts?.ready.then(() => view.current?.requestMeasure());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorTab, editorQuebra, editorTamanho, editorAlturaLinha, editorFonte]);

  useEffect(() => {
    const v = view.current;
    if (!v) return;
    const ds: DiagnosticoCM[] = (diagnosticos ?? []).map((d) => ({ ...paraIntervalo(v.state.doc, d), severity: d.severity, message: d.message }));
    temDiagnosticos.current = ds.length > 0;
    v.dispatch(setDiagnostics(v.state, ds));
  }, [diagnosticos]);

  useImperativeHandle(ref, () => ({
    definir(codigo) {
      const v = view.current;
      if (v) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: codigo } });
    },
    codigo: () => view.current?.state.doc.toString() ?? '',
    focar: () => view.current?.focus(),
  }), []);

  return <div className="editor" ref={host} />;
}
