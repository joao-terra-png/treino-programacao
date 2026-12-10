import { describe, expect, it } from 'vitest';
import { jsDoHtml, montarDocumento, protegerLacos, resultadoDoIframe, scriptsDoHtml, trocarImports, type ResultadoIframe } from './web-nucleo';
import { explicarErroJs } from './js-nucleo';
import { vereditoDaVerificacao } from '../conteudo/correcao-dom';

describe('protegerLacos', () => {
  it('põe a guarda (com a linha) nas condições de while e for(;;)', () => {
    expect(protegerLacos('let i = 0;\nwhile (i < 3) i++;')).toBe('let i = 0;\nwhile (__guarda(2) && (i < 3)) i++;');
    expect(protegerLacos('for (let i = 0; i < n; i++) {}', 10)).toBe('for (let i = 0;__guarda(10) && ( i < n); i++) {}');
    expect(protegerLacos('for (;;) {}')).toBe('for (;__guarda(1);) {}');
  });

  it('não mexe em for…of, em métodos chamados while nem em strings e comentários', () => {
    const js = 'for (const x of xs) {}\nobj.while(1);\nconst s = "while (true)"; // while (true)\n`for (;;) ${a}`;';
    expect(protegerLacos(js)).toBe(js);
  });

  it('do…while também é protegido', () => {
    expect(protegerLacos('do { x++; } while (x < 5);')).toBe('do { x++; } while (__guarda(1) && (x < 5));');
  });
});

describe('scripts do HTML', () => {
  const html = '<p>oi</p>\n<script>\nconst a = 1;\n</script>\n<script src="x.js"></script>\n<script type="module">import x from "./x.js";</script>';

  it('acha scripts clássicos e de módulo, sem os com src', () => {
    const s = scriptsDoHtml(html).map((p) => html.slice(p.ini, p.fim));
    expect(s).toEqual(['\nconst a = 1;\n', 'import x from "./x.js";']);
  });

  it('um <script> sem fechamento vai até o fim (o aluno ainda está digitando)', () => {
    const h = '<body>\n<script>\ndocument.querySele';
    expect(scriptsDoHtml(h).map((p) => h.slice(p.ini, p.fim))).toEqual(['\ndocument.querySele']);
  });

  it('jsDoHtml mantém o tamanho e as quebras de linha', () => {
    const js = jsDoHtml(html);
    expect(js.length).toBe(html.length);
    expect(js.split('\n').length).toBe(html.split('\n').length);
    expect(js.slice(html.indexOf('const'), html.indexOf('const') + 12)).toBe('const a = 1;');
    expect(js).not.toContain('<p>');
  });
});

describe('montarDocumento', () => {
  it('o harness fica na linha do DOCTYPE (as linhas do aluno não mudam)', () => {
    const html = '<!DOCTYPE html>\n<html>\n<body>\n<script>\nwhile (x) {}\n</script>';
    const doc = montarDocumento(html, { canal: 'c' });
    expect(doc.split('\n').length).toBe(html.split('\n').length);
    expect(doc.split('\n')[4]).toBe('while (__guarda(5) && (x)) {}');
  });

  it('troca os imports dos módulos prontos por URLs data:, também entre módulos', () => {
    const modulos = { './a.js': "export const A = 'a';", './b.js': "import { A } from './a.js'; export const B = A;" };
    const doc = montarDocumento('<script type="module">import { B } from "./b.js";</script>', { canal: 'c', modulos });
    const url = /from "(data:[^"]+)"/.exec(doc)![1]!;
    const b = decodeURIComponent(url.slice(url.indexOf(',') + 1));
    expect(b).toMatch(/^import \{ A \} from 'data:text\/javascript/);
    expect(url).not.toContain("'");
  });

  it('trocarImports só mexe nos nomes do mapa', () => {
    expect(trocarImports("import x from './x.js'; import('./y.js'); import z from 'z';", { './x.js': 'U', './y.js': 'V' }))
      .toBe("import x from 'U'; import('V'); import z from 'z';");
  });
});

describe('resultado do iframe', () => {
  const r = (mais: Partial<ResultadoIframe>): ResultadoIframe => ({ status: 'ok', console: [], erros: [], timeMs: 5, ...mais });

  it('separa a saída e explica os erros com a linha', () => {
    const res = resultadoDoIframe(
      r({ console: [{ nivel: 'log', texto: 'oi' }, { nivel: 'warn', texto: 'cuidado' }], erros: [{ mensagem: 'x is not defined', linha: 7 }] }),
      explicarErroJs,
    );
    expect(res.status).toBe('runtime_error');
    expect(res.stdout).toBe('oi\n');
    expect(res.stderr).toContain('x is not defined (linha 7)');
    expect(res.stderr).toContain('→ "x" não existe aqui');
    expect(res.diagnostics).toEqual([{ line: 7, col: 1, severity: 'error', message: 'x is not defined' }]);
  });

  it('veredito das verificações', () => {
    expect(vereditoDaVerificacao(r({ fim: { ok: true } })).veredito).toBe('aceito');
    expect(vereditoDaVerificacao(r({ fim: { ok: false, mensagem: 'O título diz "x".' } }))).toEqual({ veredito: 'resposta_errada', mensagem: 'O título diz "x".' });
    expect(vereditoDaVerificacao(r({ status: 'navegou' })).veredito).toBe('runtime_error');
    expect(vereditoDaVerificacao(r({})).veredito).toBe('timeout');
    expect(vereditoDaVerificacao(r({ fim: { ok: false, mensagem: 'm' }, erros: [{ mensagem: 'boom', linha: 3 }] })).mensagem).toBe('boom (linha 3)\nm');
  });
});

describe('explicarErroJs', () => {
  it.each([
    ["Cannot read properties of null (reading 'textContent')", 'null'],
    ['Assignment to constant variable.', 'const'],
    ['soma is not a function', 'função'],
    ['Unexpected end of input', 'fecha'],
  ])('%s', (m, trecho) => {
    expect(explicarErroJs(m)).toContain(trecho);
  });

  it('mensagem desconhecida não ganha explicação', () => {
    expect(explicarErroJs('algo estranho')).toBeNull();
  });
});
