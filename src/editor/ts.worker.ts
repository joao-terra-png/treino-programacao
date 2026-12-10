/// <reference lib="webworker" />
// Autocomplete da camada 2: um LanguageService do TypeScript com o arquivo do aluno e os tipos do navegador
// (lib.es2022 + lib.dom). O compilador (~9 MB, ~1,5 MB comprimido) e os .d.ts vêm do jsDelivr com versão fixa
// e ficam no cache do service worker (decisão 1): não entram no precache e só baixam quando um editor de
// JavaScript/HTML abre. Erros de digitação de propriedades não são marcados (checkJs desligado): no DOM, o
// TypeScript reclamaria de coisas certas para quem aprende (ex.: `.value` de um querySelector).
import type * as TS from 'typescript';
import { TS_BASE, type PedidoTs, type RespostaTs } from './ts-protocolo';
import { jsDoHtml } from '../runners/web-nucleo';
import { TIPOS_EXPRESS } from './tipos-express';

declare const self: DedicatedWorkerGlobalScope & { ts?: typeof TS };

const ARQUIVO = '/aluno.js';
const EXPRESS = '/express.d.ts';
const LIBS = ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'];
const arquivos = new Map<string, { texto: string; versao: number }>();

async function baixar(nome: string): Promise<string> {
  const r = await fetch(TS_BASE + nome);
  if (!r.ok) throw new Error(`${nome}: HTTP ${r.status}`);
  return r.text();
}

/** Baixa uma lib e as que ela cita (/// <reference lib="...">). */
async function carregarLib(nome: string, vistas: Set<string>): Promise<void> {
  if (vistas.has(nome)) return;
  vistas.add(nome);
  const texto = await baixar(nome);
  arquivos.set(`/${nome}`, { texto, versao: 1 });
  const refs = [...texto.matchAll(/\/\/\/\s*<reference lib="([^"]+)"/g)].map((m) => `lib.${m[1]!.toLowerCase()}.d.ts`);
  await Promise.all(refs.map((r) => carregarLib(r, vistas)));
}

async function iniciar(): Promise<TS.LanguageService> {
  const vistas = new Set<string>();
  const [fonte, mensagens] = await Promise.all([
    baixar('typescript.js'),
    baixar('pt-br/diagnosticMessages.generated.json').catch(() => null),
    ...LIBS.map((l) => carregarLib(l, vistas)),
  ]);
  (0, eval)(fonte); // define o global "ts"
  const ts = self.ts!;
  // Mensagens de erro em português (o tsc faz o mesmo com --locale pt-br).
  const localizar = (ts as unknown as { setLocalizedDiagnosticMessages?: (m: unknown) => void }).setLocalizedDiagnosticMessages;
  if (mensagens && localizar) localizar(JSON.parse(mensagens));
  const opcoes: TS.CompilerOptions = {
    allowJs: true, checkJs: false, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, moduleDetection: ts.ModuleDetectionKind.Force, lib: LIBS,
  };
  const host: TS.LanguageServiceHost = {
    getCompilationSettings: () => opcoes,
    getScriptFileNames: () => [...arquivos.keys()].filter((f) => !f.startsWith('/lib.')),
    getScriptVersion: (f) => String(arquivos.get(f)?.versao ?? 0),
    getScriptSnapshot: (f) => { const a = arquivos.get(f); return a ? ts.ScriptSnapshot.fromString(a.texto) : undefined; },
    getCurrentDirectory: () => '/',
    getDefaultLibFileName: () => '/lib.es2022.d.ts',
    fileExists: (f) => arquivos.has(f),
    readFile: (f) => arquivos.get(f)?.texto,
  };
  return ts.createLanguageService(host, ts.createDocumentRegistry());
}

let servico: Promise<TS.LanguageService> | null = null;

function atualizar(nome: string, texto: string) {
  const a = arquivos.get(nome);
  if (a?.texto === texto) return;
  arquivos.set(nome, { texto, versao: (a?.versao ?? 0) + 1 });
}

const texto = (partes?: TS.SymbolDisplayPart[]) => (partes ?? []).map((p) => p.text).join('');

self.addEventListener('message', async (e: MessageEvent<PedidoTs>) => {
  const p = e.data;
  const responder = (r: RespostaTs) => self.postMessage(r);
  try {
    const ls = await (servico ??= iniciar());
    const ts = self.ts!;
    atualizar(ARQUIVO, p.html ? jsDoHtml(p.codigo) : p.codigo);
    atualizar(EXPRESS, TIPOS_EXPRESS);
    // Módulos prontos do exercício viram arquivos de verdade: import { x } from './util.js' completa x.
    for (const f of arquivos.keys()) if (f !== ARQUIVO && f !== EXPRESS && !f.startsWith('/lib.') && !(`.${f}` in p.modulos)) arquivos.delete(f);
    for (const [nome, cod] of Object.entries(p.modulos)) atualizar(nome.slice(1), cod);
    if (p.tipo === 'completar') {
      const r = ls.getCompletionsAtPosition(ARQUIVO, p.pos, { includeCompletionsWithInsertText: true });
      responder({ id: p.id, ok: true, valor: (r?.entries ?? []).map((x) => ({ nome: x.name, tipo: x.kind, ordem: x.sortText })) });
    } else if (p.tipo === 'detalhe') {
      const d = ls.getCompletionEntryDetails(ARQUIVO, p.pos, p.nome, undefined, undefined, undefined, undefined);
      responder({ id: p.id, ok: true, valor: d ? { assinatura: texto(d.displayParts), doc: texto(d.documentation) } : null });
    } else if (p.tipo === 'info') {
      const q = ls.getQuickInfoAtPosition(ARQUIVO, p.pos);
      responder({
        id: p.id, ok: true,
        valor: q ? { assinatura: texto(q.displayParts), doc: texto(q.documentation), ini: q.textSpan.start, fim: q.textSpan.start + q.textSpan.length } : null,
      });
    } else {
      const ds = [...ls.getSyntacticDiagnostics(ARQUIVO), ...ls.getSemanticDiagnostics(ARQUIVO)];
      responder({
        id: p.id, ok: true,
        valor: ds.filter((d) => d.start !== undefined).map((d) => ({
          ini: d.start!, fim: d.start! + (d.length ?? 1),
          mensagem: ts.flattenDiagnosticMessageText(d.messageText, '\n'), aviso: d.category !== ts.DiagnosticCategory.Error,
        })),
      });
    }
  } catch (err) {
    servico = null;
    responder({ id: p.id, ok: false, erro: err instanceof Error ? err.message : String(err) });
  }
});
