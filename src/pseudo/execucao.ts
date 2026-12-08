// Execução do pseudocódigo. O interpretador é um gerador: cada comando executado vira um "evento"
// (linha, nó do fluxograma, o que aconteceu). O runner só consome os eventos; o passo a passo,
// o fluxograma e o teste de mesa usam os eventos com o retrato das variáveis.
import { analisar, ErroPseudo, normalizar, type Cmd, type Declaracao, type Expr, type Funcao, type Programa, type Tipo } from './sintaxe.ts';

export type Valor =
  | { t: 'inteiro'; v: number }
  | { t: 'real'; v: number }
  | { t: 'caractere'; v: string }
  | { t: 'logico'; v: boolean };

export interface VarRetrato { nome: string; tipo: Tipo; valor: string }
export interface Quadro { nome: string; vars: VarRetrato[] }

interface BaseEvento {
  linha: number;
  /** Nó do fluxograma (id do comando; ":ini"/":inc" no "para", ":cN" nos casos do "escolha"). */
  no: string;
  /** Função em que o evento aconteceu ("" = programa principal). */
  funcao: string;
  /** Só quando rastreando: pilha de chamadas com as variáveis e a saída até aqui. */
  quadros?: Quadro[];
  saida?: string;
}
export type Evento = BaseEvento & (
  | { tipo: 'inicio' }
  | { tipo: 'fim' }
  | { tipo: 'atrib'; variavel: string; valor: string; texto: string }
  | { tipo: 'leia'; variavel: string; valor: string }
  | { tipo: 'escreva'; texto: string }
  | { tipo: 'condicao'; comando: 'se' | 'enquanto' | 'para' | 'repita' | 'escolha'; texto: string; resultado: boolean }
  | { tipo: 'chamada'; nome: string; args: string }
  | { tipo: 'retorno'; nome: string; valor?: string }
);

/** Omit que respeita cada variante da união. */
type SemRetrato<T> = T extends unknown ? Omit<T, 'quadros' | 'saida' | 'funcao'> : never;

/** O programa passou do número máximo de passos (laço infinito, no validador). */
export class ErroLimite extends Error {}

// ---------------------------------------------------------------- formatação

export function formatar(x: Valor): string {
  switch (x.t) {
    case 'inteiro': return String(x.v);
    case 'real': return Number.isInteger(x.v) ? x.v.toFixed(1) : String(x.v);
    case 'caractere': return x.v;
    case 'logico': return x.v ? 'verdadeiro' : 'falso';
  }
}

/** Como o valor aparece no painel de variáveis (textos entre aspas). */
export function mostrar(x: Valor): string {
  return x.t === 'caractere' ? `"${x.v}"` : formatar(x);
}

const NOME_TIPO: Record<Tipo, string> = { inteiro: 'inteiro', real: 'real', caractere: 'caractere', logico: 'lógico' };

function padrao(t: Tipo): Valor {
  switch (t) {
    case 'inteiro': return { t, v: 0 };
    case 'real': return { t, v: 0 };
    case 'caractere': return { t, v: '' };
    case 'logico': return { t, v: false };
  }
}

// ---------------------------------------------------------------- entrada

class Entrada {
  private pos = 0;
  private readonly s: string;
  constructor(s: string) { this.s = s.replace(/\r\n?/g, '\n'); }

  /** Próximo valor separado por espaços ou quebras de linha. */
  token(): string | null {
    while (this.pos < this.s.length && /\s/.test(this.s[this.pos]!)) this.pos++;
    if (this.pos >= this.s.length) return null;
    const ini = this.pos;
    while (this.pos < this.s.length && !/\s/.test(this.s[this.pos]!)) this.pos++;
    return this.s.slice(ini, this.pos);
  }

  /** O resto da linha atual (ou a próxima linha, se o resto estiver vazio). */
  linha(): string | null {
    if (this.pos >= this.s.length) return null;
    let fim = this.s.indexOf('\n', this.pos);
    if (fim < 0) fim = this.s.length;
    let resto = this.s.slice(this.pos, fim);
    if (!resto.trim()) {
      if (fim >= this.s.length) return null;
      this.pos = fim + 1;
      fim = this.s.indexOf('\n', this.pos);
      if (fim < 0) fim = this.s.length;
      resto = this.s.slice(this.pos, fim);
    }
    this.pos = Math.min(fim + 1, this.s.length);
    return resto.trim();
  }
}

// ---------------------------------------------------------------- interpretador

interface Frame { nome: string; rotulo: string; decls: Declaracao[]; vars: Map<string, Valor> }

class Retorno { readonly valor: Valor | null; constructor(v: Valor | null) { this.valor = v; } }
class Interrupcao {}

export interface OpcoesExecucao {
  entrada?: string;
  /** Guarda o retrato das variáveis e da saída em cada evento (passo a passo). */
  rastrear?: boolean;
  /** Para com ErroLimite depois de tantos comandos (o worker usa timeout; o validador, isto). */
  limitePassos?: number;
  aoEscrever?: (texto: string) => void;
}

class Interpretador {
  private readonly prog: Programa;
  private readonly entrada: Entrada;
  private readonly rastrear: boolean;
  private readonly limite: number;
  private readonly aoEscrever: ((t: string) => void) | undefined;
  private passos = 0;
  saida = '';
  private pilha: Frame[] = [];

  constructor(prog: Programa, o: OpcoesExecucao) {
    this.prog = prog;
    this.entrada = new Entrada(o.entrada ?? '');
    this.rastrear = !!o.rastrear;
    this.limite = o.limitePassos ?? Infinity;
    this.aoEscrever = o.aoEscrever;
  }

  private get frame(): Frame { return this.pilha[this.pilha.length - 1]!; }

  private erro(e: { linha: number; col: number }, msg: string): never {
    throw new ErroPseudo('execucao', e.linha, e.col, msg);
  }

  private nomeOriginal(n: string): string { return this.prog.nomes.get(n) ?? n; }

  private ev(e: SemRetrato<Evento>): Evento {
    if (++this.passos > this.limite) throw new ErroLimite('limite de passos');
    const r = { ...e, funcao: this.pilha.length > 1 ? this.frame.nome : '' } as Evento;
    if (this.rastrear) {
      r.quadros = this.pilha.map((f) => ({
        nome: f.rotulo,
        vars: f.decls.map((d) => ({ nome: this.nomeOriginal(d.nome), tipo: d.tipo, valor: mostrar(f.vars.get(d.nome)!) })),
      }));
      r.saida = this.saida;
    }
    return r;
  }

  private buscar(nome: string): { frame: Frame; v: Valor } {
    const f = this.frame.vars.has(nome) ? this.frame : this.pilha[0]!;
    return { frame: f, v: f.vars.get(nome)! };
  }

  private tipoDe(nome: string): Tipo {
    return this.buscar(nome).v.t;
  }

  /** Converte o valor para o tipo da variável (inteiro -> real é automático; o resto é erro). */
  private converter(destino: Tipo, x: Valor, onde: { linha: number; col: number }, oque: string): Valor {
    if (x.t === destino) return x;
    if (destino === 'real' && x.t === 'inteiro') return { t: 'real', v: x.v };
    if (destino === 'inteiro' && x.t === 'real') {
      this.erro(onde, `${oque} é inteiro e não pode guardar o real ${formatar(x)} (use int(...) para descartar a parte fracionária, ou div para dividir inteiros)`);
    }
    this.erro(onde, `${oque} é do tipo ${NOME_TIPO[destino]} e recebeu um valor do tipo ${NOME_TIPO[x.t]} (${mostrar(x)})`);
  }

  private guardar(nome: string, x: Valor, onde: { linha: number; col: number }): Valor {
    const { frame, v } = this.buscar(nome);
    const conv = this.converter(v.t, x, onde, `a variável "${this.nomeOriginal(nome)}"`);
    frame.vars.set(nome, conv);
    return conv;
  }

  private escrever(t: string) {
    this.saida += t;
    this.aoEscrever?.(t);
  }

  // -------- expressões

  private num(x: Valor, e: Expr, op: string): number {
    if (x.t !== 'inteiro' && x.t !== 'real') this.erro(e, `"${op}" precisa de números, mas "${e.fonte}" é ${NOME_TIPO[x.t]} (${mostrar(x)})`);
    return x.v;
  }
  private log(x: Valor, e: Expr, op: string): boolean {
    if (x.t !== 'logico') this.erro(e, `"${op}" precisa de valores lógicos (verdadeiro/falso), mas "${e.fonte}" é ${NOME_TIPO[x.t]} (${mostrar(x)})`);
    return x.v;
  }
  private inteiro(v: number, e: Expr): Valor {
    if (!Number.isSafeInteger(v)) this.erro(e, `o resultado de "${e.fonte}" ficou grande demais para um inteiro`);
    return { t: 'inteiro', v };
  }
  private real(v: number, e: Expr): Valor {
    if (!Number.isFinite(v)) this.erro(e, `o resultado de "${e.fonte}" não é um número finito`);
    return { t: 'real', v };
  }

  *avaliar(e: Expr): Generator<Evento, Valor> {
    switch (e.k) {
      case 'num': return e.inteiro ? { t: 'inteiro', v: e.v } : { t: 'real', v: e.v };
      case 'texto': return { t: 'caractere', v: e.v };
      case 'logico': return { t: 'logico', v: e.v };
      case 'var': return this.buscar(e.nome).v;
      case 'un': {
        const a = yield* this.avaliar(e.a);
        if (e.op === 'nao') return { t: 'logico', v: !this.log(a, e.a, 'nao') };
        const n = this.num(a, e.a, e.op);
        return e.op === '-' ? (a.t === 'inteiro' ? { t: 'inteiro', v: -n } : { t: 'real', v: -n }) : a;
      }
      case 'bin': {
        const a = yield* this.avaliar(e.a);
        // "e" e "ou" param no primeiro operando que já decide o resultado.
        if (e.op === 'e' && !this.log(a, e.a, 'e')) return { t: 'logico', v: false };
        if (e.op === 'ou' && this.log(a, e.a, 'ou')) return { t: 'logico', v: true };
        const b = yield* this.avaliar(e.b);
        return this.binaria(e, a, b);
      }
      case 'chamada': {
        const args: Valor[] = [];
        for (const x of e.args) args.push(yield* this.avaliar(x));
        const f = this.prog.funcoes.get(e.nome);
        if (f) return (yield* this.chamar(f, args, e))!;
        return this.embutida(e, args);
      }
    }
  }

  private binaria(e: Expr & { k: 'bin' }, a: Valor, b: Valor): Valor {
    const op = e.op;
    switch (op) {
      case 'e': case 'ou': case 'xou': case '->': case '<->': {
        const x = this.log(a, e.a, op), y = this.log(b, e.b, op);
        const v = op === 'e' ? x && y : op === 'ou' ? x || y : op === 'xou' ? x !== y : op === '->' ? !x || y : x === y;
        return { t: 'logico', v };
      }
      case '=': case '<>': case '<': case '>': case '<=': case '>=': {
        let x: number | string | boolean, y: number | string | boolean;
        const numA = a.t === 'inteiro' || a.t === 'real', numB = b.t === 'inteiro' || b.t === 'real';
        if (numA && numB) { x = a.v; y = b.v; }
        else if (a.t === b.t) {
          if (a.t === 'logico' && op !== '=' && op !== '<>') this.erro(e, `valores lógicos só podem ser comparados com = e <>`);
          x = a.v; y = b.v;
        } else this.erro(e, `não dá para comparar ${NOME_TIPO[a.t]} (${mostrar(a)}) com ${NOME_TIPO[b.t]} (${mostrar(b)})`);
        const v = op === '=' ? x === y : op === '<>' ? x !== y : op === '<' ? x < y : op === '>' ? x > y : op === '<=' ? x <= y : x >= y;
        return { t: 'logico', v };
      }
      case '+':
        if (a.t === 'caractere' && b.t === 'caractere') return { t: 'caractere', v: a.v + b.v };
        if (a.t === 'caractere' || b.t === 'caractere') {
          this.erro(e, `"+" junta dois textos ou soma dois números; aqui há ${NOME_TIPO[a.t]} e ${NOME_TIPO[b.t]} (use numpcarac(...) para transformar o número em texto)`);
        }
        return this.aritmetica(e, a, b);
      case '-': case '*': return this.aritmetica(e, a, b);
      case '/': {
        const x = this.num(a, e.a, op), y = this.num(b, e.b, op);
        if (y === 0) this.erro(e.b, `divisão por zero em "${e.fonte}"`);
        return this.real(x / y, e);
      }
      case 'div': case 'mod': case '%': {
        const x = this.num(a, e.a, op), y = this.num(b, e.b, op);
        if (a.t !== 'inteiro' || b.t !== 'inteiro') this.erro(e, `"${op}" só funciona com inteiros (em "${e.fonte}")`);
        if (y === 0) this.erro(e.b, `divisão por zero em "${e.fonte}"`);
        return { t: 'inteiro', v: op === 'div' ? Math.trunc(x / y) : x % y };
      }
      case '^': {
        const x = this.num(a, e.a, op), y = this.num(b, e.b, op);
        if (a.t === 'inteiro' && b.t === 'inteiro' && y >= 0) return this.inteiro(x ** y, e);
        return this.real(x ** y, e);
      }
    }
    this.erro(e, `operador desconhecido "${op}"`);
  }

  private aritmetica(e: Expr & { k: 'bin' }, a: Valor, b: Valor): Valor {
    const x = this.num(a, e.a, e.op), y = this.num(b, e.b, e.op);
    const v = e.op === '+' ? x + y : e.op === '-' ? x - y : x * y;
    return a.t === 'inteiro' && b.t === 'inteiro' ? this.inteiro(v, e) : this.real(v, e);
  }

  private embutida(e: Expr & { k: 'chamada' }, args: Valor[]): Valor {
    const [a, b, c] = args as [Valor, Valor, Valor];
    const arg = (i: number) => e.args[i]!;
    const nome = e.fonte.split('(')[0]!;
    const texto = (x: Valor, i: number): string => {
      if (x.t !== 'caractere') this.erro(arg(i), `${nome} precisa de um texto, mas recebeu ${NOME_TIPO[x.t]} (${mostrar(x)})`);
      return x.v;
    };
    const inteiro = (x: Valor, i: number): number => {
      if (x.t !== 'inteiro') this.erro(arg(i), `${nome} precisa de um inteiro, mas recebeu ${NOME_TIPO[x.t]} (${mostrar(x)})`);
      return x.v;
    };
    switch (e.nome) {
      case 'abs': { const n = this.num(a, arg(0), nome); return a.t === 'inteiro' ? { t: 'inteiro', v: Math.abs(n) } : { t: 'real', v: Math.abs(n) }; }
      case 'quad': { const n = this.num(a, arg(0), nome); return a.t === 'inteiro' ? this.inteiro(n * n, e) : this.real(n * n, e); }
      case 'raizq': {
        const n = this.num(a, arg(0), nome);
        if (n < 0) this.erro(e, `raiz quadrada de número negativo (${formatar(a)})`);
        return { t: 'real', v: Math.sqrt(n) };
      }
      case 'exp': {
        const x = this.num(a, arg(0), nome), y = this.num(b, arg(1), nome);
        return a.t === 'inteiro' && b.t === 'inteiro' && y >= 0 ? this.inteiro(x ** y, e) : this.real(x ** y, e);
      }
      case 'int': return this.inteiro(Math.trunc(this.num(a, arg(0), nome)), e);
      case 'arredonda': { const n = this.num(a, arg(0), nome); return this.inteiro(Math.sign(n) * Math.round(Math.abs(n)), e); }
      case 'compr': return { t: 'inteiro', v: [...texto(a, 0)].length };
      case 'maiusc': return { t: 'caractere', v: texto(a, 0).toUpperCase() };
      case 'minusc': return { t: 'caractere', v: texto(a, 0).toLowerCase() };
      case 'copia': {
        const s = [...texto(a, 0)], ini = inteiro(b, 1), n = inteiro(c, 2);
        if (ini < 1 || n < 0) this.erro(e, `copia(texto, início, quantidade): o início começa em 1 e a quantidade não pode ser negativa`);
        return { t: 'caractere', v: s.slice(ini - 1, ini - 1 + n).join('') };
      }
      case 'pos': return { t: 'inteiro', v: texto(b, 1).indexOf(texto(a, 0)) + 1 };
      case 'numpcarac': return { t: 'caractere', v: formatar({ t: a.t === 'real' ? 'real' : 'inteiro', v: this.num(a, arg(0), nome) } as Valor) };
      case 'caracpnum': {
        const s = texto(a, 0).trim().replace(',', '.');
        if (/^[+-]?\d+$/.test(s)) return this.inteiro(Number(s), e);
        if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return { t: 'real', v: Number(s) };
        this.erro(e, `"${texto(a, 0)}" não é um número`);
      }
    }
    this.erro(e, `função desconhecida "${nome}"`);
  }

  // -------- chamadas

  *chamar(f: Funcao, args: Valor[], onde: { linha: number; col: number; fonte?: string }): Generator<Evento, Valor | null> {
    if (this.pilha.length > 250) this.erro(onde, `chamadas demais uma dentro da outra (${f.original} chamou a si mesma sem parar?): a pilha estourou`);
    const vars = new Map<string, Valor>();
    f.params.forEach((p, i) => vars.set(p.nome, this.converter(p.tipo, args[i]!, onde, `o parâmetro "${this.nomeOriginal(p.nome)}" de ${f.original}`)));
    for (const d of f.locais) vars.set(d.nome, padrao(d.tipo));
    const texto = f.params.map((p) => mostrar(vars.get(p.nome)!)).join(', ');
    this.pilha.push({ nome: f.original, rotulo: `${f.original}(${texto})`, decls: [...f.params, ...f.locais], vars });
    yield this.ev({ tipo: 'chamada', linha: f.linha, no: `f:${f.nome}`, nome: f.original, args: texto });
    let valor: Valor | null = null;
    try {
      yield* this.bloco(f.corpo);
      if (f.retorno) this.erro({ linha: f.linhaFim, col: 1 }, `a função "${f.original}" terminou sem "retorne"`);
    } catch (r) {
      if (!(r instanceof Retorno)) throw r;
      valor = r.valor && f.retorno ? this.converter(f.retorno, r.valor, onde, `o resultado de ${f.original}`) : null;
    }
    yield this.ev({ tipo: 'retorno', linha: f.linhaFim, no: `f:${f.nome}:fim`, nome: f.original, ...(valor ? { valor: mostrar(valor) } : {}) });
    this.pilha.pop();
    return valor;
  }

  // -------- comandos

  *bloco(cs: Cmd[]): Generator<Evento, void> {
    for (const c of cs) yield* this.comando(c);
  }

  private *condicao(c: Cmd, e: Expr, comando: 'se' | 'enquanto' | 'repita', no = String(c.id), linha = c.linha): Generator<Evento, boolean> {
    const v = yield* this.avaliar(e);
    if (v.t !== 'logico') this.erro(e, `a condição "${e.fonte}" precisa dar verdadeiro ou falso, mas deu ${NOME_TIPO[v.t]} (${mostrar(v)})`);
    yield this.ev({ tipo: 'condicao', linha, no, comando, texto: e.fonte, resultado: v.v });
    return v.v;
  }

  *comando(c: Cmd): Generator<Evento, void> {
    const no = String(c.id);
    switch (c.k) {
      case 'atrib': {
        const x = yield* this.avaliar(c.expr);
        const v = this.guardar(c.alvo, x, c);
        yield this.ev({ tipo: 'atrib', linha: c.linha, no, variavel: this.nomeOriginal(c.alvo), valor: mostrar(v), texto: c.fonte });
        return;
      }
      case 'leia':
        for (const a of c.alvos) {
          const t = this.tipoDe(a.nome);
          const nome = this.nomeOriginal(a.nome);
          let x: Valor;
          if (t === 'caractere') {
            const s = this.entrada.linha();
            if (s === null) this.erro(a, `a entrada acabou: não havia mais nada para ler em "${nome}"`);
            x = { t, v: s };
          } else {
            const s = this.entrada.token();
            if (s === null) this.erro(a, `a entrada acabou: não havia mais nada para ler em "${nome}"`);
            const n = s.replace(',', '.');
            if (t === 'inteiro') {
              if (!/^[+-]?\d+$/.test(n)) this.erro(a, `"${nome}" é inteiro, mas a entrada tinha "${s}"`);
              x = { t, v: Number(n) };
            } else if (t === 'real') {
              if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(n)) this.erro(a, `"${nome}" é real, mas a entrada tinha "${s}"`);
              x = { t, v: Number(n) };
            } else {
              const l = normalizar(s);
              if (!['verdadeiro', 'falso', 'v', 'f'].includes(l)) this.erro(a, `"${nome}" é lógico, mas a entrada tinha "${s}" (use verdadeiro ou falso)`);
              x = { t: 'logico', v: l.startsWith('v') };
            }
          }
          this.guardar(a.nome, x, a);
          yield this.ev({ tipo: 'leia', linha: c.linha, no, variavel: nome, valor: mostrar(x) });
        }
        return;
      case 'escreva': {
        let texto = '';
        for (const a of c.args) {
          const x = yield* this.avaliar(a.expr);
          let s: string;
          if (a.casas) {
            const casas = this.num(yield* this.avaliar(a.casas), a.casas, ':');
            s = this.num(x, a.expr, ':').toFixed(Math.max(0, Math.min(20, casas)));
          } else s = formatar(x);
          if (a.largura) s = s.padStart(this.num(yield* this.avaliar(a.largura), a.largura, ':'));
          texto += s;
        }
        if (c.quebra) texto += '\n';
        this.escrever(texto);
        yield this.ev({ tipo: 'escreva', linha: c.linha, no, texto });
        return;
      }
      case 'se':
        if (yield* this.condicao(c, c.cond, 'se')) yield* this.bloco(c.entao);
        else if (c.senao) yield* this.bloco(c.senao);
        return;
      case 'escolha': {
        const x = yield* this.avaliar(c.expr);
        for (let k = 0; k < c.casos.length; k++) {
          const caso = c.casos[k]!;
          let bate = false;
          for (const ve of caso.valores) {
            const y = yield* this.avaliar(ve);
            const r = this.binaria({ ...ve, k: 'bin', op: '=', a: c.expr, b: ve, fonte: `${c.expr.fonte} = ${ve.fonte}` }, x, y);
            if (r.v) { bate = true; break; }
          }
          yield this.ev({ tipo: 'condicao', linha: caso.linha, no: `${no}:c${k}`, comando: 'escolha', texto: `${c.expr.fonte} = ${caso.valores.map((v) => v.fonte).join(' ou ')}`, resultado: bate });
          if (bate) { yield* this.bloco(caso.corpo); return; }
        }
        if (c.outro) yield* this.bloco(c.outro);
        return;
      }
      case 'enquanto':
        while (yield* this.condicao(c, c.cond, 'enquanto')) {
          try { yield* this.bloco(c.corpo); } catch (i) { if (i instanceof Interrupcao) return; throw i; }
        }
        return;
      case 'repita':
        for (;;) {
          try { yield* this.bloco(c.corpo); } catch (i) { if (i instanceof Interrupcao) return; throw i; }
          if (yield* this.condicao(c, c.cond, 'repita', `${no}:ate`, c.linhaAte)) return;
        }
      case 'para': {
        const de = yield* this.avaliar(c.de);
        const ate = yield* this.avaliar(c.ate);
        const passo = c.passo ? yield* this.avaliar(c.passo) : { t: 'inteiro', v: 1 } as Valor;
        for (const [x, e] of [[de, c.de], [ate, c.ate], [passo, c.passo ?? c.de]] as const) {
          if (x.t !== 'inteiro') this.erro(e, `os limites e o passo do "para" precisam ser inteiros ("${e.fonte}" é ${NOME_TIPO[x.t]})`);
        }
        const p = passo.v as number;
        if (p === 0) this.erro(c.passo ?? c, 'o passo do "para" não pode ser zero');
        const nome = this.nomeOriginal(c.var);
        this.guardar(c.var, de, c);
        yield this.ev({ tipo: 'atrib', linha: c.linha, no: `${no}:ini`, variavel: nome, valor: formatar(de), texto: `${nome} <- ${c.de.fonte}` });
        for (;;) {
          const i = (this.buscar(c.var).v as { v: number }).v;
          const continua = p > 0 ? i <= (ate.v as number) : i >= (ate.v as number);
          yield this.ev({ tipo: 'condicao', linha: c.linha, no, comando: 'para', texto: `${nome} ${p > 0 ? '<=' : '>='} ${c.ate.fonte}`, resultado: continua });
          if (!continua) return;
          try { yield* this.bloco(c.corpo); } catch (x) { if (x instanceof Interrupcao) return; throw x; }
          const novo = (this.buscar(c.var).v as { v: number }).v + p;
          this.guardar(c.var, { t: 'inteiro', v: novo }, c);
          yield this.ev({ tipo: 'atrib', linha: c.linhaFim, no: `${no}:inc`, variavel: nome, valor: String(novo), texto: `${nome} <- ${nome} + ${p}` });
        }
      }
      case 'retorne': {
        const v = c.expr ? yield* this.avaliar(c.expr) : null;
        throw new Retorno(v);
      }
      case 'chamada': {
        const f = this.prog.funcoes.get(c.nome)!;
        const args: Valor[] = [];
        for (const a of c.args) args.push(yield* this.avaliar(a));
        yield* this.chamar(f, args, c);
        return;
      }
      case 'interrompa':
        throw new Interrupcao();
    }
  }

  *executar(): Generator<Evento, void> {
    const vars = new Map<string, Valor>();
    for (const d of this.prog.globais) vars.set(d.nome, padrao(d.tipo));
    this.pilha = [{ nome: '', rotulo: 'programa principal', decls: this.prog.globais, vars }];
    yield this.ev({ tipo: 'inicio', linha: this.prog.linhaInicio, no: 'inicio' });
    yield* this.bloco(this.prog.corpo);
    yield this.ev({ tipo: 'fim', linha: this.prog.linhaFim, no: 'fim' });
  }
}

/** Gerador de eventos (para o passo a passo e o teste de mesa). Lança ErroPseudo na sintaxe. */
export function eventos(prog: Programa, o: OpcoesExecucao = {}): { gerador: Generator<Evento, void>; saida: () => string } {
  const it = new Interpretador(prog, o);
  return { gerador: it.executar(), saida: () => it.saida };
}

export interface Rastro {
  eventos: Evento[];
  /** Erro de sintaxe ou de execução (o rastro vai até onde o programa chegou). */
  erro?: { tipo: 'sintaxe' | 'execucao' | 'limite'; linha: number; coluna: number; mensagem: string };
  saida: string;
  programa?: Programa;
}

/** Executa guardando cada passo (até `limite` passos). */
export function rastrear(fonte: string, entrada = '', limite = 3000): Rastro {
  let prog: Programa;
  try {
    prog = analisar(fonte);
  } catch (e) {
    if (e instanceof ErroPseudo) return { eventos: [], saida: '', erro: { tipo: 'sintaxe', linha: e.linha, coluna: e.coluna, mensagem: e.message } };
    throw e;
  }
  const lista: Evento[] = [];
  const { gerador, saida } = eventos(prog, { entrada, rastrear: true, limitePassos: limite });
  try {
    for (const ev of gerador) lista.push(ev);
  } catch (e) {
    if (e instanceof ErroLimite) {
      return { eventos: lista, saida: saida(), programa: prog, erro: { tipo: 'limite', linha: lista.at(-1)?.linha ?? 1, coluna: 1, mensagem: `o programa passou de ${limite} passos (laço infinito?)` } };
    }
    if (e instanceof ErroPseudo) return { eventos: lista, saida: saida(), programa: prog, erro: { tipo: 'execucao', linha: e.linha, coluna: e.coluna, mensagem: e.message } };
    if (e instanceof RangeError) {
      return { eventos: lista, saida: saida(), programa: prog, erro: { tipo: 'execucao', linha: lista.at(-1)?.linha ?? 1, coluna: 1, mensagem: 'chamadas demais uma dentro da outra: a pilha estourou' } };
    }
    throw e;
  }
  return { eventos: lista, saida: saida(), programa: prog };
}
