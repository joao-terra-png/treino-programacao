// Pseudocódigo do Treino (estilo VisuAlg/Portugol): análise léxica, sintática e checagens estáticas.
// Sem dependências: roda no navegador (runner, passo a passo, fluxograma) e no validador do Node.
// Palavras-chave e nomes não diferenciam maiúsculas nem acentos ("então" = "ENTAO").

export type Tipo = 'inteiro' | 'real' | 'caractere' | 'logico';

export class ErroPseudo extends Error {
  readonly linha: number;
  readonly coluna: number;
  readonly tipo: 'sintaxe' | 'execucao';
  constructor(tipo: 'sintaxe' | 'execucao', linha: number, coluna: number, mensagem: string) {
    super(mensagem);
    this.tipo = tipo;
    this.linha = linha;
    this.coluna = coluna;
  }
}

// ---------------------------------------------------------------- léxico

type TipoToken = 'nome' | 'numero' | 'texto' | 'op' | 'fim';
export interface Token { t: TipoToken; v: string; linha: number; col: number; ini: number; fim: number; inteiro?: boolean }

/** Minúsculas e sem acentos: a forma usada para comparar palavras-chave e nomes. */
export function normalizar(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

const OPERADORES = ['<->', '<-', '<=', '>=', '<>', '->', ':=', '!=', '==', '←', '+', '-', '*', '/', '^', '%', '=', '<', '>', '(', ')', ',', ':', ';'];

export function tokenizar(fonte: string): Token[] {
  const toks: Token[] = [];
  let i = 0, linha = 1, iniLinha = 0;
  const erro = (msg: string): never => { throw new ErroPseudo('sintaxe', linha, i - iniLinha + 1, msg); };
  while (i < fonte.length) {
    const c = fonte[i]!;
    if (c === '\n') { i++; linha++; iniLinha = i; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && fonte[i + 1] === '/') { while (i < fonte.length && fonte[i] !== '\n') i++; continue; }
    const col = i - iniLinha + 1;
    if (/[\p{L}_]/u.test(c)) {
      const m = /^[\p{L}\p{M}_][\p{L}\p{M}\p{N}_]*/u.exec(fonte.slice(i))!;
      toks.push({ t: 'nome', v: m[0], linha, col, ini: i, fim: i + m[0].length });
      i += m[0].length;
      continue;
    }
    if (/\d/.test(c)) {
      const m = /^\d+(\.\d+)?/.exec(fonte.slice(i))!;
      if (/^[\p{L}_]/u.test(fonte.slice(i + m[0].length))) erro(`número mal formado: "${fonte.slice(i, i + m[0].length + 1)}"`);
      toks.push({ t: 'numero', v: m[0], linha, col, ini: i, fim: i + m[0].length, inteiro: !m[1] });
      i += m[0].length;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < fonte.length && fonte[j] !== c && fonte[j] !== '\n') j++;
      if (fonte[j] !== c) erro('texto sem as aspas de fechamento');
      toks.push({ t: 'texto', v: fonte.slice(i + 1, j), linha, col, ini: i, fim: j + 1 });
      i = j + 1;
      continue;
    }
    if (c === '“' || c === '”') erro('use aspas retas (") em vez de aspas curvas (“ ”)');
    const op = OPERADORES.find((o) => fonte.startsWith(o, i));
    if (!op) erro(`caractere inesperado: "${c}"`);
    toks.push({ t: 'op', v: op === '←' || op === ':=' ? '<-' : op!, linha, col, ini: i, fim: i + op!.length });
    i += op!.length;
  }
  toks.push({ t: 'fim', v: '', linha, col: i - iniLinha + 1, ini: i, fim: i });
  return toks;
}

// ---------------------------------------------------------------- árvore

interface Pos { linha: number; col: number }
export type Expr = Pos & (
  | { k: 'num'; v: number; inteiro: boolean }
  | { k: 'texto'; v: string }
  | { k: 'logico'; v: boolean }
  | { k: 'var'; nome: string }
  | { k: 'chamada'; nome: string; args: Expr[] }
  | { k: 'bin'; op: string; a: Expr; b: Expr }
  | { k: 'un'; op: string; a: Expr }
) & { fonte: string };

export interface ArgEscreva { expr: Expr; largura?: Expr; casas?: Expr }

interface BaseCmd { id: number; linha: number; col: number; fonte: string }
export type Cmd = BaseCmd & (
  | { k: 'atrib'; alvo: string; expr: Expr }
  | { k: 'leia'; alvos: { nome: string; linha: number; col: number }[] }
  | { k: 'escreva'; args: ArgEscreva[]; quebra: boolean }
  | { k: 'se'; cond: Expr; entao: Cmd[]; senao: Cmd[] | null; linhaSenao?: number; linhaFim: number }
  | { k: 'escolha'; expr: Expr; casos: { valores: Expr[]; corpo: Cmd[]; linha: number }[]; outro: Cmd[] | null; linhaOutro?: number; linhaFim: number }
  | { k: 'enquanto'; cond: Expr; corpo: Cmd[]; linhaFim: number }
  | { k: 'para'; var: string; de: Expr; ate: Expr; passo: Expr | null; corpo: Cmd[]; linhaFim: number }
  | { k: 'repita'; corpo: Cmd[]; cond: Expr; linhaAte: number }
  | { k: 'retorne'; expr: Expr | null }
  | { k: 'chamada'; nome: string; args: Expr[] }
  | { k: 'interrompa' }
);

export interface Declaracao { nome: string; tipo: Tipo; linha: number; col: number }

export interface Funcao {
  nome: string;
  /** Nome como foi escrito (para mostrar). */
  original: string;
  params: Declaracao[];
  retorno: Tipo | null;
  locais: Declaracao[];
  corpo: Cmd[];
  linha: number;
  linhaInicio: number;
  linhaFim: number;
}

export interface Programa {
  nome: string;
  globais: Declaracao[];
  funcoes: Map<string, Funcao>;
  corpo: Cmd[];
  linhaInicio: number;
  linhaFim: number;
  /** Nome normalizado -> como foi escrito na declaração. */
  nomes: Map<string, string>;
}

// ---------------------------------------------------------------- sintaxe

const TIPOS: Record<string, Tipo> = { inteiro: 'inteiro', real: 'real', caractere: 'caractere', caracter: 'caractere', literal: 'caractere', logico: 'logico' };

/** Palavras reservadas (normalizadas): não podem ser nomes de variáveis. */
export const RESERVADAS = new Set([
  'algoritmo', 'var', 'inicio', 'fimalgoritmo', 'fim', 'se', 'entao', 'senao', 'fimse', 'enquanto', 'faca', 'fimenquanto',
  'para', 'de', 'ate', 'passo', 'fimpara', 'repita', 'escolha', 'caso', 'outrocaso', 'fimescolha', 'leia', 'escreva',
  'escreval', 'e', 'ou', 'nao', 'xou', 'div', 'mod', 'verdadeiro', 'falso', 'funcao', 'fimfuncao', 'procedimento',
  'fimprocedimento', 'retorne', 'interrompa', 'inteiro', 'real', 'caractere', 'caracter', 'literal', 'logico',
]);

/** Palavras que fecham blocos: encontrar uma fora de lugar quase sempre é um "fim..." esquecido. */
const FECHOS = new Set(['fimalgoritmo', 'fim', 'senao', 'fimse', 'fimenquanto', 'fimpara', 'ate', 'caso', 'outrocaso', 'fimescolha', 'fimfuncao', 'fimprocedimento']);

/** Funções prontas: nome -> quantidade de argumentos. */
export const EMBUTIDAS: Record<string, number> = {
  abs: 1, raizq: 1, quad: 1, exp: 2, int: 1, arredonda: 1, compr: 1, maiusc: 1, minusc: 1, copia: 3, pos: 2, numpcarac: 1, caracpnum: 1,
};

class Leitor {
  // Sem "parameter properties" no construtor: o validador roda este arquivo com a remoção de tipos do Node.
  p = 0;
  private proximoId = 1;
  readonly nomes = new Map<string, string>();
  private readonly toks: Token[];
  private readonly fonte: string;
  constructor(toks: Token[], fonte: string) {
    this.toks = toks;
    this.fonte = fonte;
  }

  /** Posição do próximo token (para saber se uma expressão sozinha consumiu tudo). */
  get restante(): Token { return this.atual; }

  private get atual(): Token { return this.toks[this.p]!; }
  private olhar(n = 0): Token { return this.toks[Math.min(this.p + n, this.toks.length - 1)]!; }
  private avancar(): Token { return this.toks[this.p++]!; }
  private palavra(t: Token = this.atual): string { return t.t === 'nome' ? normalizar(t.v) : ''; }
  private eh(...ps: string[]): boolean { return ps.includes(this.palavra()); }
  private ehOp(...os: string[]): boolean { return this.atual.t === 'op' && os.includes(this.atual.v); }

  erro(msg: string, t: Token = this.atual): never {
    throw new ErroPseudo('sintaxe', t.linha, t.col, msg);
  }

  private descrever(t: Token): string {
    if (t.t === 'fim') return 'o fim do programa';
    if (t.t === 'texto') return `"${t.v}"`;
    return `"${t.v}"`;
  }

  private esperarPalavra(p: string, contexto?: string): Token {
    if (!this.eh(p)) this.erro(`esperava "${p}"${contexto ? ` ${contexto}` : ''}, mas encontrou ${this.descrever(this.atual)}`);
    return this.avancar();
  }

  private esperarOp(o: string, contexto?: string): Token {
    if (!this.ehOp(o)) this.erro(`esperava "${o}"${contexto ? ` ${contexto}` : ''}, mas encontrou ${this.descrever(this.atual)}`);
    return this.avancar();
  }

  private nome(oque: string): Token {
    const t = this.atual;
    if (t.t !== 'nome') this.erro(`esperava o nome ${oque}, mas encontrou ${this.descrever(t)}`);
    if (RESERVADAS.has(normalizar(t.v))) this.erro(`"${t.v}" é uma palavra reservada e não pode ser usada como nome ${oque}`);
    return this.avancar();
  }

  private texto(ini: number, fim: number): string {
    return this.fonte.slice(ini, fim).replace(/\s+/g, ' ').trim();
  }

  // -------- programa

  programa(): Programa {
    let nome = '';
    if (this.eh('algoritmo')) {
      this.avancar();
      if (this.atual.t === 'texto' || (this.atual.t === 'nome' && !RESERVADAS.has(this.palavra()))) nome = this.avancar().v;
    }
    const globais: Declaracao[] = [];
    const funcoes = new Map<string, Funcao>();
    while (!this.eh('inicio')) {
      if (this.eh('var')) { this.avancar(); globais.push(...this.declaracoes()); }
      else if (this.eh('funcao', 'procedimento')) {
        const f = this.funcao();
        if (funcoes.has(f.nome)) this.erro(`a função "${f.original}" foi declarada duas vezes`);
        funcoes.set(f.nome, f);
      } else if (this.atual.t === 'fim') this.erro('faltou o "inicio" do programa principal');
      else if (this.atual.t === 'nome' && this.olhar(1).t === 'op' && (this.olhar(1).v === ':' || this.olhar(1).v === ',')) {
        this.erro('as declarações de variáveis precisam vir depois de "var"');
      } else this.erro(`esperava "var", "funcao", "procedimento" ou "inicio", mas encontrou ${this.descrever(this.atual)}`);
    }
    const tIni = this.avancar();
    const corpo = this.comandos(['fimalgoritmo', 'fim']);
    if (!this.eh('fimalgoritmo', 'fim')) this.erro('faltou o "fimalgoritmo" no final do programa');
    const tFim = this.avancar();
    if (this.atual.t !== 'fim') this.erro(`texto depois do "fimalgoritmo": ${this.descrever(this.atual)}`);
    return { nome, globais, funcoes, corpo, linhaInicio: tIni.linha, linhaFim: tFim.linha, nomes: this.nomes };
  }

  /** "a, b: inteiro" (várias linhas) até a próxima palavra-chave de seção. */
  private declaracoes(): Declaracao[] {
    const ds: Declaracao[] = [];
    while (this.atual.t === 'nome' && !this.eh('inicio', 'funcao', 'procedimento', 'var')) {
      ds.push(...this.grupo());
      if (this.ehOp(';')) this.avancar();
    }
    return ds;
  }

  private grupo(): Declaracao[] {
    const nomes: Token[] = [this.nome('da variável')];
    while (this.ehOp(',')) { this.avancar(); nomes.push(this.nome('da variável')); }
    this.esperarOp(':', 'e o tipo depois do nome da variável (ex.: "x: inteiro")');
    const tt = this.atual;
    const tipo = TIPOS[this.palavra()];
    if (!tipo) this.erro(`tipo desconhecido ${this.descrever(tt)} (use inteiro, real, caractere ou logico)`);
    this.avancar();
    return nomes.map((n) => {
      this.nomes.set(normalizar(n.v), n.v);
      return { nome: normalizar(n.v), tipo, linha: n.linha, col: n.col };
    });
  }

  private funcao(): Funcao {
    const tKw = this.avancar();
    const ehFuncao = this.palavra(tKw) === 'funcao';
    const tNome = this.nome(ehFuncao ? 'da função' : 'do procedimento');
    const params: Declaracao[] = [];
    if (this.ehOp('(')) {
      this.avancar();
      if (!this.ehOp(')')) {
        params.push(...this.grupo());
        while (this.ehOp(';', ',')) { this.avancar(); params.push(...this.grupo()); }
      }
      this.esperarOp(')', 'para fechar os parâmetros');
    }
    let retorno: Tipo | null = null;
    if (ehFuncao) {
      this.esperarOp(':', `e o tipo do resultado da função (ex.: "funcao ${tNome.v}(x: inteiro): inteiro")`);
      const tt = this.atual;
      retorno = TIPOS[this.palavra()] ?? null;
      if (!retorno) this.erro(`tipo desconhecido ${this.descrever(tt)}`);
      this.avancar();
    }
    const locais = this.eh('var') ? (this.avancar(), this.declaracoes()) : [];
    const tIni = this.esperarPalavra('inicio', `no começo do corpo ${ehFuncao ? 'da função' : 'do procedimento'}`);
    const fecho = ehFuncao ? 'fimfuncao' : 'fimprocedimento';
    const corpo = this.comandos([fecho], tKw);
    const tFim = this.esperarPalavra(fecho, `para fechar "${tNome.v}"`);
    this.nomes.set(normalizar(tNome.v), tNome.v);
    return {
      nome: normalizar(tNome.v), original: tNome.v, params, retorno, locais, corpo,
      linha: tKw.linha, linhaInicio: tIni.linha, linhaFim: tFim.linha,
    };
  }

  // -------- comandos

  /** Comandos até uma das palavras de `fechos`. `aberto` diz qual bloco está aberto (para a mensagem de erro). */
  private comandos(fechos: string[], aberto?: Token): Cmd[] {
    const cs: Cmd[] = [];
    const onde = aberto ? ` para fechar o "${normalizar(aberto.v)}" da linha ${aberto.linha}` : '';
    while (!this.eh(...fechos)) {
      if (this.atual.t === 'fim') this.erro(`faltou ${fechos.map((f) => `"${f}"`).join(' ou ')}${onde}`);
      if (FECHOS.has(this.palavra())) this.erro(`faltou "${fechos[fechos.length - 1]}"${onde} antes de "${this.atual.v}"`);
      cs.push(this.comando());
    }
    return cs;
  }

  private base(t: Token, fimFonte: number): BaseCmd {
    return { id: this.proximoId++, linha: t.linha, col: t.col, fonte: this.texto(t.ini, fimFonte) };
  }

  private fimAnterior(): number { return this.toks[this.p - 1]!.fim; }

  private comando(): Cmd {
    const t = this.atual;
    const p = this.palavra();
    if (t.t !== 'nome') this.erro(`esperava um comando, mas encontrou ${this.descrever(t)}`);
    switch (p) {
      case 'leia': {
        this.avancar();
        this.esperarOp('(', 'depois de "leia"');
        const alvos = [];
        do {
          if (alvos.length) this.avancar();
          const n = this.nome('da variável a ler');
          alvos.push({ nome: normalizar(n.v), linha: n.linha, col: n.col });
        } while (this.ehOp(','));
        this.esperarOp(')', 'para fechar o "leia"');
        return { ...this.base(t, this.fimAnterior()), k: 'leia', alvos };
      }
      case 'escreva':
      case 'escreval': {
        this.avancar();
        const args: ArgEscreva[] = [];
        if (this.ehOp('(')) {
          this.avancar();
          if (!this.ehOp(')')) {
            do {
              if (args.length) this.avancar();
              const a: ArgEscreva = { expr: this.expr() };
              if (this.ehOp(':')) { this.avancar(); a.largura = this.expr(); if (this.ehOp(':')) { this.avancar(); a.casas = this.expr(); } }
              args.push(a);
            } while (this.ehOp(','));
          }
          this.esperarOp(')', `para fechar o "${t.v}"`);
        }
        return { ...this.base(t, this.fimAnterior()), k: 'escreva', args, quebra: p === 'escreval' };
      }
      case 'se': {
        this.avancar();
        const cond = this.expr();
        const fonte = this.texto(t.ini, this.fimAnterior());
        this.esperarPalavra('entao', 'depois da condição do "se"');
        const entao = this.comandos(['senao', 'fimse'], t);
        let senao: Cmd[] | null = null;
        let linhaSenao: number | undefined;
        if (this.eh('senao')) { linhaSenao = this.avancar().linha; senao = this.comandos(['fimse'], t); }
        const tFim = this.esperarPalavra('fimse', 'para fechar o "se"');
        return { ...this.base(t, 0), fonte, k: 'se', cond, entao, senao, ...(linhaSenao ? { linhaSenao } : {}), linhaFim: tFim.linha };
      }
      case 'escolha': {
        this.avancar();
        const expr = this.expr();
        const fonte = this.texto(t.ini, this.fimAnterior());
        const casos: { valores: Expr[]; corpo: Cmd[]; linha: number }[] = [];
        let outro: Cmd[] | null = null;
        let linhaOutro: number | undefined;
        while (this.eh('caso')) {
          const tc = this.avancar();
          const valores = [this.expr()];
          while (this.ehOp(',')) { this.avancar(); valores.push(this.expr()); }
          casos.push({ valores, corpo: this.comandos(['caso', 'outrocaso', 'fimescolha'], t), linha: tc.linha });
        }
        if (this.eh('outrocaso')) { linhaOutro = this.avancar().linha; outro = this.comandos(['fimescolha'], t); }
        if (!casos.length) this.erro('o "escolha" precisa de pelo menos um "caso"');
        const tFim = this.esperarPalavra('fimescolha', 'para fechar o "escolha"');
        return { ...this.base(t, 0), fonte, k: 'escolha', expr, casos, outro, ...(linhaOutro ? { linhaOutro } : {}), linhaFim: tFim.linha };
      }
      case 'enquanto': {
        this.avancar();
        const cond = this.expr();
        const fonte = this.texto(t.ini, this.fimAnterior());
        this.esperarPalavra('faca', 'depois da condição do "enquanto"');
        const corpo = this.comandos(['fimenquanto'], t);
        const tFim = this.esperarPalavra('fimenquanto', 'para fechar o "enquanto"');
        return { ...this.base(t, 0), fonte, k: 'enquanto', cond, corpo, linhaFim: tFim.linha };
      }
      case 'para': {
        this.avancar();
        const v = this.nome('da variável de controle');
        this.esperarPalavra('de', 'em "para i de 1 ate 10 faca"');
        const de = this.expr();
        this.esperarPalavra('ate', 'em "para i de 1 ate 10 faca"');
        const ate = this.expr();
        let passo: Expr | null = null;
        if (this.eh('passo')) { this.avancar(); passo = this.expr(); }
        const fonte = this.texto(t.ini, this.fimAnterior());
        this.esperarPalavra('faca', 'no fim da linha do "para"');
        const corpo = this.comandos(['fimpara'], t);
        const tFim = this.esperarPalavra('fimpara', 'para fechar o "para"');
        return { ...this.base(t, 0), fonte, k: 'para', var: normalizar(v.v), de, ate, passo, corpo, linhaFim: tFim.linha };
      }
      case 'repita': {
        this.avancar();
        const corpo = this.comandos(['ate'], t);
        const tAte = this.avancar();
        const cond = this.expr();
        return { ...this.base(t, 0), fonte: this.texto(tAte.ini, this.fimAnterior()), k: 'repita', corpo, cond, linhaAte: tAte.linha };
      }
      case 'retorne': {
        this.avancar();
        const fimLinha = this.atual.linha !== t.linha || this.eh('fimfuncao', 'fimprocedimento', 'fimse', 'senao', 'fimenquanto', 'fimpara');
        const expr = fimLinha ? null : this.expr();
        return { ...this.base(t, this.fimAnterior()), k: 'retorne', expr };
      }
      case 'interrompa':
        this.avancar();
        return { ...this.base(t, this.fimAnterior()), k: 'interrompa' };
    }
    if (RESERVADAS.has(p)) {
      const dicas: Record<string, string> = {
        senao: '"senao" sem um "se" aberto', fimse: '"fimse" sem um "se" aberto', fimenquanto: '"fimenquanto" sem um "enquanto" aberto',
        fimpara: '"fimpara" sem um "para" aberto', ate: '"ate" sem um "repita" aberto', entao: '"entao" fora de um "se"',
        faca: '"faca" fora de um "enquanto" ou "para"',
      };
      this.erro(dicas[p] ?? `"${t.v}" não pode começar um comando`);
    }
    // atribuição ou chamada de procedimento
    this.avancar();
    if (this.ehOp('<-')) {
      this.avancar();
      const expr = this.expr();
      return { ...this.base(t, this.fimAnterior()), k: 'atrib', alvo: normalizar(t.v), expr };
    }
    if (this.ehOp('=')) this.erro('para guardar um valor numa variável use "<-" (ex.: "x <- 5"); "=" compara', this.atual);
    if (this.ehOp('(')) {
      const args = this.argumentos();
      return { ...this.base(t, this.fimAnterior()), k: 'chamada', nome: normalizar(t.v), args };
    }
    this.erro(`comando incompleto depois de "${t.v}" (esperava "<-" ou uma chamada como "${t.v}(...)")`, this.atual);
  }

  private argumentos(): Expr[] {
    this.esperarOp('(');
    const args: Expr[] = [];
    if (!this.ehOp(')')) {
      args.push(this.expr());
      while (this.ehOp(',')) { this.avancar(); args.push(this.expr()); }
    }
    this.esperarOp(')', 'para fechar os argumentos');
    return args;
  }

  // -------- expressões (da menor para a maior precedência)

  expr(): Expr { return this.bicondicional(); }

  private binaria(prox: () => Expr, ops: string[], palavras: string[]): Expr {
    let a = prox();
    for (;;) {
      const t = this.atual;
      const op = t.t === 'op' && ops.includes(t.v) ? t.v : palavras.includes(this.palavra()) ? this.palavra() : null;
      if (!op) return a;
      this.avancar();
      const b = prox();
      a = { k: 'bin', op, a, b, linha: a.linha, col: a.col, fonte: this.texto(this.inicioDe(a), this.fimAnterior()) };
    }
  }

  private inicios = new WeakMap<Expr, number>();
  private inicioDe(e: Expr): number { return this.inicios.get(e) ?? 0; }
  private marcar(e: Expr, ini: number): Expr { this.inicios.set(e, ini); return e; }

  private bicondicional(): Expr {
    const ini = this.atual.ini;
    const e = this.binaria(() => this.condicional(), ['<->'], []);
    return this.marcar(e, ini);
  }
  private condicional(): Expr {
    const ini = this.atual.ini;
    const a = this.marcar(this.ou(), ini);
    if (this.ehOp('->')) {
      this.avancar();
      const b = this.condicional(); // associa à direita
      return this.marcar({ k: 'bin', op: '->', a, b, linha: a.linha, col: a.col, fonte: this.texto(ini, this.fimAnterior()) }, ini);
    }
    return a;
  }
  private ou(): Expr { const ini = this.atual.ini; return this.marcar(this.binaria(() => this.e(), [], ['ou', 'xou']), ini); }
  private e(): Expr { const ini = this.atual.ini; return this.marcar(this.binaria(() => this.nao(), [], ['e']), ini); }
  private nao(): Expr {
    const t = this.atual;
    if (this.eh('nao')) {
      this.avancar();
      const a = this.nao();
      return this.marcar({ k: 'un', op: 'nao', a, linha: t.linha, col: t.col, fonte: this.texto(t.ini, this.fimAnterior()) }, t.ini);
    }
    return this.relacional();
  }
  private relacional(): Expr {
    const ini = this.atual.ini;
    const a = this.marcar(this.soma(), ini);
    if (this.ehOp('==')) this.erro('para comparar use "=" (em pseudocódigo não existe "==")');
    if (this.ehOp('!=')) this.erro('para "diferente" use "<>"');
    if (this.ehOp('=', '<>', '<', '>', '<=', '>=')) {
      const op = this.avancar().v;
      const b = this.soma();
      const r: Expr = { k: 'bin', op, a, b, linha: a.linha, col: a.col, fonte: this.texto(ini, this.fimAnterior()) };
      if (this.ehOp('=', '<>', '<', '>', '<=', '>=')) {
        this.erro(`não dá para encadear comparações: escreva "${a.fonte} ${op} ${b.fonte} e ${b.fonte} ${this.atual.v} ..."`);
      }
      return this.marcar(r, ini);
    }
    return a;
  }
  private soma(): Expr { const ini = this.atual.ini; return this.marcar(this.binaria(() => this.produto(), ['+', '-'], []), ini); }
  private produto(): Expr { const ini = this.atual.ini; return this.marcar(this.binaria(() => this.unario(), ['*', '/', '%'], ['div', 'mod']), ini); }
  private unario(): Expr {
    const t = this.atual;
    if (this.ehOp('-', '+')) {
      this.avancar();
      const a = this.unario();
      return this.marcar({ k: 'un', op: t.v, a, linha: t.linha, col: t.col, fonte: this.texto(t.ini, this.fimAnterior()) }, t.ini);
    }
    return this.potencia();
  }
  private potencia(): Expr {
    const ini = this.atual.ini;
    const a = this.marcar(this.primario(), ini);
    if (this.ehOp('^')) {
      this.avancar();
      const b = this.unario(); // associa à direita
      return this.marcar({ k: 'bin', op: '^', a, b, linha: a.linha, col: a.col, fonte: this.texto(ini, this.fimAnterior()) }, ini);
    }
    return a;
  }
  private primario(): Expr {
    const t = this.atual;
    const pos = { linha: t.linha, col: t.col };
    if (t.t === 'numero') { this.avancar(); return this.marcar({ k: 'num', v: Number(t.v), inteiro: !!t.inteiro, ...pos, fonte: t.v }, t.ini); }
    if (t.t === 'texto') { this.avancar(); return this.marcar({ k: 'texto', v: t.v, ...pos, fonte: this.texto(t.ini, t.fim) }, t.ini); }
    if (this.ehOp('(')) {
      this.avancar();
      const e = this.expr();
      this.esperarOp(')', 'para fechar o parêntese');
      return this.marcar({ ...e, fonte: this.texto(t.ini, this.fimAnterior()) }, t.ini);
    }
    if (t.t === 'nome') {
      const p = this.palavra();
      if (p === 'verdadeiro' || p === 'falso') { this.avancar(); return this.marcar({ k: 'logico', v: p === 'verdadeiro', ...pos, fonte: t.v }, t.ini); }
      if (RESERVADAS.has(p)) this.erro(`esperava um valor, mas encontrou "${t.v}"`);
      this.avancar();
      if (this.ehOp('(')) {
        const args = this.argumentos();
        return this.marcar({ k: 'chamada', nome: p, args, ...pos, fonte: this.texto(t.ini, this.fimAnterior()) }, t.ini);
      }
      return this.marcar({ k: 'var', nome: p, ...pos, fonte: t.v }, t.ini);
    }
    if (t.t === 'fim') this.erro('a expressão terminou antes da hora');
    this.erro(`esperava um valor, mas encontrou ${this.descrever(t)}`);
  }
}

// ---------------------------------------------------------------- checagens estáticas

function checar(prog: Programa): void {
  function err(l: number, c: number, m: string): never { throw new ErroPseudo('sintaxe', l, c, m); }
  const unicos = (ds: Declaracao[], onde: string) => {
    const vistos = new Set<string>();
    for (const d of ds) {
      if (vistos.has(d.nome)) err(d.linha, d.col, `a variável "${prog.nomes.get(d.nome) ?? d.nome}" foi declarada duas vezes ${onde}`);
      vistos.add(d.nome);
    }
  };
  unicos(prog.globais, 'no programa');

  const verExpr = (e: Expr, escopo: Map<string, Tipo>) => {
    switch (e.k) {
      case 'var':
        if (!escopo.has(e.nome)) {
          if (prog.funcoes.has(e.nome)) err(e.linha, e.col, `"${e.fonte}" é uma função: chame com parênteses, como "${e.fonte}(...)"`);
          err(e.linha, e.col, `a variável "${e.fonte}" não foi declarada (declare em "var")`);
        }
        break;
      case 'chamada': {
        const f = prog.funcoes.get(e.nome);
        const n = f ? f.params.length : EMBUTIDAS[e.nome];
        if (n === undefined) err(e.linha, e.col, `a função "${e.fonte.split('(')[0]}" não existe`);
        if (f && f.retorno === null) err(e.linha, e.col, `"${f.original}" é um procedimento: ele não devolve valor para usar numa expressão`);
        if (e.args.length !== n) err(e.linha, e.col, `"${e.fonte.split('(')[0]}" recebe ${n} ${n === 1 ? 'argumento' : 'argumentos'}, mas foram passados ${e.args.length}`);
        e.args.forEach((a) => verExpr(a, escopo));
        break;
      }
      case 'bin': verExpr(e.a, escopo); verExpr(e.b, escopo); break;
      case 'un': verExpr(e.a, escopo); break;
    }
  };

  const verVar = (nome: string, l: number, c: number, escopo: Map<string, Tipo>, original: string) => {
    if (!escopo.has(nome)) err(l, c, `a variável "${original}" não foi declarada (declare em "var")`);
  };

  const verCmds = (cs: Cmd[], escopo: Map<string, Tipo>, f: Funcao | null, emLaco: boolean) => {
    for (const c of cs) {
      switch (c.k) {
        case 'atrib': verVar(c.alvo, c.linha, c.col, escopo, c.fonte.split('<-')[0]!.trim()); verExpr(c.expr, escopo); break;
        case 'leia': for (const a of c.alvos) verVar(a.nome, a.linha, a.col, escopo, prog.nomes.get(a.nome) ?? a.nome); break;
        case 'escreva': for (const a of c.args) { verExpr(a.expr, escopo); if (a.largura) verExpr(a.largura, escopo); if (a.casas) verExpr(a.casas, escopo); } break;
        case 'se': verExpr(c.cond, escopo); verCmds(c.entao, escopo, f, emLaco); if (c.senao) verCmds(c.senao, escopo, f, emLaco); break;
        case 'escolha': verExpr(c.expr, escopo); for (const k of c.casos) { k.valores.forEach((v) => verExpr(v, escopo)); verCmds(k.corpo, escopo, f, emLaco); } if (c.outro) verCmds(c.outro, escopo, f, emLaco); break;
        case 'enquanto': verExpr(c.cond, escopo); verCmds(c.corpo, escopo, f, true); break;
        case 'repita': verCmds(c.corpo, escopo, f, true); verExpr(c.cond, escopo); break;
        case 'para':
          verVar(c.var, c.linha, c.col, escopo, prog.nomes.get(c.var) ?? c.var);
          if (escopo.get(c.var) !== 'inteiro') err(c.linha, c.col, `a variável de controle do "para" precisa ser inteiro`);
          verExpr(c.de, escopo); verExpr(c.ate, escopo); if (c.passo) verExpr(c.passo, escopo);
          verCmds(c.corpo, escopo, f, true);
          break;
        case 'retorne':
          if (!f) err(c.linha, c.col, '"retorne" só pode aparecer dentro de uma função');
          if (f.retorno === null && c.expr) err(c.linha, c.col, `o procedimento "${f.original}" não devolve valor (use uma função)`);
          if (f.retorno !== null && !c.expr) err(c.linha, c.col, `a função "${f.original}" precisa devolver um valor: "retorne ..."`);
          if (c.expr) verExpr(c.expr, escopo);
          break;
        case 'chamada': {
          const g = prog.funcoes.get(c.nome);
          if (!g) {
            if (EMBUTIDAS[c.nome] !== undefined) err(c.linha, c.col, `o resultado de "${c.fonte}" precisa ser usado (ex.: "x <- ${c.fonte}")`);
            err(c.linha, c.col, `o procedimento "${c.fonte.split('(')[0]}" não existe`);
          }
          if (c.args.length !== g.params.length) err(c.linha, c.col, `"${g.original}" recebe ${g.params.length} ${g.params.length === 1 ? 'argumento' : 'argumentos'}, mas foram passados ${c.args.length}`);
          c.args.forEach((a) => verExpr(a, escopo));
          break;
        }
        case 'interrompa':
          if (!emLaco) err(c.linha, c.col, '"interrompa" só pode aparecer dentro de um laço');
          break;
      }
    }
  };

  const globais = new Map(prog.globais.map((d) => [d.nome, d.tipo] as const));
  verCmds(prog.corpo, globais, null, false);
  for (const f of prog.funcoes.values()) {
    unicos([...f.params, ...f.locais], `em "${f.original}"`);
    const escopo = new Map(globais);
    for (const d of [...f.params, ...f.locais]) escopo.set(d.nome, d.tipo);
    verCmds(f.corpo, escopo, f, false);
  }
}

/** Lê e checa o programa. Lança ErroPseudo('sintaxe') com linha e coluna. */
export function analisar(fonte: string): Programa {
  const toks = tokenizar(fonte.replace(/\r\n?/g, '\n'));
  const prog = new Leitor(toks, fonte.replace(/\r\n?/g, '\n')).programa();
  checar(prog);
  return prog;
}

/** Lê só uma expressão (tabelas-verdade). As variáveis são as letras/nomes que aparecem nela. */
export function analisarExpressao(fonte: string): Expr {
  const toks = tokenizar(fonte);
  const l = new Leitor(toks, fonte);
  const e = l.expr();
  const t = l.restante;
  if (t.t !== 'fim') throw new ErroPseudo('sintaxe', t.linha, t.col, `sobrou "${t.v}" depois da expressão`);
  return e;
}
