// Linguagens do realce (editor e código estático). Python usa a gramática Lezer oficial; C, C++ e C#
// usam o modo "clike" do @codemirror/legacy-modes (tokenizador simples, sem árvore sintática): não
// existe pacote oficial de C# para o CodeMirror 6, e o realce por tokens basta para colorir e indentar.
import { pythonLanguage } from '@codemirror/lang-python';
import { javascriptLanguage } from '@codemirror/lang-javascript';
import { htmlLanguage } from '@codemirror/lang-html';
import { cssLanguage } from '@codemirror/lang-css';
import { StreamLanguage, type Language } from '@codemirror/language';
import { c, clike, cpp } from '@codemirror/legacy-modes/mode/clike';
import { shell } from '@codemirror/legacy-modes/mode/shell';
import { sqlite } from '@codemirror/legacy-modes/mode/sql';
import { verilog } from '@codemirror/legacy-modes/mode/verilog';
import { INSTRUCOES, PSEUDO_INSTRUCOES, REGISTRADORES } from '../riscv/instrucoes';

const palavras = (s: string) => Object.fromEntries(s.split(' ').map((p) => [p, true]));

/** O pedaço do StringStream/estado do clike que o gancho de strings verbatim usa. */
interface Fluxo { next(): string | void; eat(c: string): string | void; eatWhile(r: RegExp): boolean }
interface EstadoClike { tokenize: ((s: Fluxo, st: EstadoClike) => string) | null }

/**
 * Mesmo C# do clike, com as palavras-chave novas (C# 7–12: nameof, when, with, is not/and/or…) e os
 * tipos da biblioteca que aparecem no conteúdo (List, Dictionary, Console…) coloridos como tipos.
 */
// defKeywords e typeFirstDefinitions existem no clike, mas faltam no .d.ts do pacote.
const csharpModo = clike({
  name: 'csharp',
  keywords: palavras(
    'abstract as async await base break case catch checked class const continue default delegate do else enum ' +
    'event explicit extern finally fixed for foreach goto if implicit in init interface internal is lock namespace ' +
    'new operator out override params private protected public readonly record ref required return sealed sizeof ' +
    'stackalloc static struct switch this throw try typeof unchecked unsafe using virtual void volatile while add ' +
    'alias ascending descending dynamic from get global group into join let orderby partial remove select set ' +
    'value var yield nameof when with not and or file scoped where',
  ),
  types: palavras(
    'bool byte char decimal double short int long object sbyte float string ushort uint ulong nint nuint ' +
    'Action Func Boolean Byte Char DateTime Decimal Double Guid Int16 Int32 Int64 Object Single String Task TimeSpan ' +
    'Console Math Convert Array List Dictionary HashSet SortedSet SortedDictionary Queue Stack LinkedList ' +
    'PriorityQueue IEnumerable IList ICollection IDictionary IComparable IComparer IEquatable Enumerable ' +
    'StringBuilder Exception ArgumentException ArgumentOutOfRangeException ArgumentNullException ' +
    'InvalidOperationException FormatException OverflowException DivideByZeroException NullReferenceException ' +
    'IndexOutOfRangeException KeyNotFoundException NotImplementedException KeyValuePair Tuple Random Environment',
  ),
  blockKeywords: palavras('catch class do else finally for foreach if struct switch try while'),
  defKeywords: palavras('class interface namespace record struct var enum'),
  typeFirstDefinitions: true,
  atoms: palavras('true false null'),
  hooks: {
    // Strings verbatim (@"c:\pasta") e atributos.
    '@': (stream: Fluxo, state: EstadoClike) => {
      if (stream.eat('"')) {
        state.tokenize = (s, st) => {
          let ch;
          while ((ch = s.next()) != null) {
            if (ch === '"' && !s.eat('"')) { st.tokenize = null; break; }
          }
          return 'string';
        };
        return state.tokenize(stream, state);
      }
      stream.eatWhile(/[\w$_]/);
      return 'meta';
    },
  },
} as Parameters<typeof clike>[0]);

export const csharpLanguage = StreamLanguage.define(csharpModo);
export const cLanguage = StreamLanguage.define(c);
export const cppLanguage = StreamLanguage.define(cpp);
/** Arduino: o realce do C++, numa linguagem própria para ter o autocomplete da API (src/arduino/api.ts). */
export const arduinoLanguage = StreamLanguage.define(cpp);
export const shellLanguage = StreamLanguage.define(shell);
export const sqlLanguage = StreamLanguage.define(sqlite);
/** Verilog/SystemVerilog: o modo do legacy-modes já tem as palavras do SystemVerilog (logic, always_ff…). */
export const verilogLanguage = StreamLanguage.define(verilog);

/** Nome da cerca de código (```csharp, ```cs, ```c…) ou do runner -> linguagem do realce. */
export const LINGUAGENS_REALCE: Record<string, Language> = {
  python: pythonLanguage,
  py: pythonLanguage,
  csharp: csharpLanguage,
  cs: csharpLanguage,
  'c#': csharpLanguage,
  c: cLanguage,
  h: cLanguage,
  cpp: cppLanguage,
  'c++': cppLanguage,
  arduino: arduinoLanguage,
  ino: arduinoLanguage,
  git: shellLanguage,
  sh: shellLanguage,
  bash: shellLanguage,
  shell: shellLanguage,
  sql: sqlLanguage,
  verilog: verilogLanguage,
  sv: verilogLanguage,
  systemverilog: verilogLanguage,
  v: verilogLanguage,
};

// Pseudocódigo (src/pseudo): palavras-chave sem diferenciar maiúsculas nem acentos.
const semAcento = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const PSEUDO_CHAVES = new Set((
  'algoritmo var inicio fimalgoritmo fim se entao senao fimse enquanto faca fimenquanto para de ate passo fimpara ' +
  'repita escolha caso outrocaso fimescolha leia escreva escreval e ou nao xou div mod funcao fimfuncao procedimento ' +
  'fimprocedimento retorne interrompa'
).split(' '));
const PSEUDO_TIPOS = new Set(['inteiro', 'real', 'caractere', 'caracter', 'literal', 'logico']);
const PSEUDO_PRONTAS = new Set(['abs', 'raizq', 'quad', 'exp', 'int', 'arredonda', 'compr', 'maiusc', 'minusc', 'copia', 'pos', 'numpcarac', 'caracpnum']);

interface FluxoPseudo { match(r: RegExp): RegExpMatchArray | null | boolean; skipToEnd(): void; next(): string | void; eatSpace(): boolean }

export const pseudoLanguage = StreamLanguage.define<Record<string, never>>({
  name: 'pseudocodigo',
  startState: () => ({}),
  token(stream: FluxoPseudo) {
    if (stream.eatSpace()) return null;
    if (stream.match(/^\/\//)) { stream.skipToEnd(); return 'comment'; }
    if (stream.match(/^"[^"]*"?/) || stream.match(/^'[^']*'?/)) return 'string';
    if (stream.match(/^\d+(\.\d+)?/)) return 'number';
    const m = stream.match(/^[\p{L}_][\p{L}\p{M}\p{N}_]*/u);
    if (m && typeof m !== 'boolean') {
      const p = semAcento(m[0]);
      if (p === 'verdadeiro' || p === 'falso') return 'atom';
      if (PSEUDO_TIPOS.has(p)) return 'type';
      if (PSEUDO_CHAVES.has(p)) return 'keyword';
      if (PSEUDO_PRONTAS.has(p)) return 'builtin';
      return 'variable';
    }
    if (stream.match(/^(<-|←|<->|->|<=|>=|<>|[-+*/^%=<>])/)) return 'operator';
    stream.next();
    return null;
  },
  languageData: { commentTokens: { line: '//' } },
});

LINGUAGENS_REALCE.pseudocodigo = pseudoLanguage;
LINGUAGENS_REALCE.pseudo = pseudoLanguage;
LINGUAGENS_REALCE.portugol = pseudoLanguage;

// Web (realce estático dos blocos ```html, ```css e ```javascript; o HTML colore o <style> e o <script> dentro dele).
LINGUAGENS_REALCE.javascript = javascriptLanguage;
LINGUAGENS_REALCE.js = javascriptLanguage;
LINGUAGENS_REALCE.html = htmlLanguage;
LINGUAGENS_REALCE.css = cssLanguage;

// Assembly RISC-V (simulador em src/riscv): instruções, registradores, diretivas, rótulos e comentários com #.
const RV_INSTRUCOES = new Set(INSTRUCOES.concat(PSEUDO_INSTRUCOES).map(([n]) => n));
const RV_REGISTRADORES = new Set([...REGISTRADORES.flatMap(([a, x]) => [a, x]), 'fp']);

export const riscvLanguage = StreamLanguage.define<Record<string, never>>({
  name: 'riscv',
  startState: () => ({}),
  token(stream: FluxoPseudo) {
    if (stream.eatSpace()) return null;
    if (stream.match(/^(#|\/\/)/)) { stream.skipToEnd(); return 'comment'; }
    if (stream.match(/^"(?:[^"\\]|\\.)*"?/) || stream.match(/^'(?:[^'\\]|\\.)'?/)) return 'string';
    if (stream.match(/^-?(0x[0-9a-f]+|0b[01]+|\d+)\b/i)) return 'number';
    if (stream.match(/^\.[a-z0-9_]+/i)) return 'meta';
    if (stream.match(/^%(hi|lo)\b/i)) return 'builtin';
    const m = stream.match(/^[A-Za-z_.$][\w.$]*/);
    if (m && typeof m !== 'boolean') {
      if (stream.match(/^\s*:/)) return 'def';
      const p = m[0].toLowerCase();
      if (RV_REGISTRADORES.has(p)) return 'variable-2';
      if (RV_INSTRUCOES.has(p)) return 'keyword';
      return 'variable';
    }
    stream.next();
    return null;
  },
  languageData: { commentTokens: { line: '#' } },
});

LINGUAGENS_REALCE.riscv = riscvLanguage;
LINGUAGENS_REALCE.asm = riscvLanguage;
LINGUAGENS_REALCE.s = riscvLanguage;
