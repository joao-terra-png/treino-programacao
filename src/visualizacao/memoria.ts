// Máquina de memória para roteirizar as visualizações de C: quadros da pilha, variáveis (simples, vetores,
// structs), blocos do heap (malloc/free), área de dados (globais e literais) e ponteiros. Os ponteiros guardam
// o endereço do alvo (como em C) e viram setas no desenho. Não é um interpretador de C: o gerador de cada
// visualização descreve o que o programa faz, passo a passo.
import type { CelulaMem, Destaque, DesenhoMemoria, VarMem } from './tipos';

const TAMANHO: Record<string, number> = { char: 1, int: 4, float: 4, double: 8, long: 8 };
/** Tamanho em bytes de um tipo (ponteiros têm 8 bytes, como num PC de 64 bits). */
export function tamanhoDe(tipo: string): number {
  if (tipo.includes('*')) return 8;
  return TAMANHO[tipo] ?? 4;
}

const hex = (n: number) => '0x' + n.toString(16);

interface Celula { id: string; valor: string; rotulo?: string; endereco: number }
interface Variavel { id: string; nome: string; tipo: string; endereco: number; celulas: Celula[]; simples: boolean }
interface Quadro { nome: string; nivel: number; vars: Variavel[] }
interface Bloco { id: string; endereco: number; rotulo?: string; celulas: Celula[]; liberado: boolean }
interface Estatico { id: string; rotulo: string; celulas: Celula[] }

/** Campos de struct: [nome, tipo, valor inicial?]. */
export type Campo = [string, string, string?];

export interface Memoria {
  /** Empilha um quadro (chamada de função). */
  quadro(nome: string): void;
  /** Desempilha o quadro atual (retorno). */
  sair(): void;
  /** Fim do escopo de uma variável do quadro atual (ex.: o i de um for). */
  remover(nome: string): void;
  /** Declara uma variável simples no quadro atual; devolve o id. */
  variavel(nome: string, tipo: string, valor?: string): string;
  vetor(nome: string, tipo: string, valores: string[]): string;
  struct(nome: string, tipo: string, campos: Campo[]): string;
  /** Variável global ou literal de texto (área de dados). */
  global(nome: string, tipo: string, valor: string): string;
  literal(texto: string): string;
  /** Aloca n elementos (ou uma struct, se `campos`); devolve o id do bloco ("@1", "@2"…). */
  malloc(tipo: string, n: number, opcoes?: { campos?: Campo[]; rotulo?: string }): string;
  free(bloco: string): void;
  /** Muda o valor de uma célula ("x", "v[2]", "a.nota", "@1[0]", "@1.prox", "main:x"). */
  mudar(ref: string, valor: string): void;
  valor(ref: string): string;
  /** Faz o ponteiro apontar para o alvo (célula, variável ou bloco), ou para NULL. */
  apontar(ponteiro: string, alvo: string | null): void;
  /** Para onde o ponteiro aponta (id resolvido) ou null. */
  alvo(ponteiro: string): string | null;
  endereco(ref: string): string;
  /** Id resolvido de uma referência (para os destaques e testes). */
  id(ref: string): string;
  foto(destaques?: Record<string, Destaque>, titulo?: string): DesenhoMemoria;
}

export function criarMemoria(): Memoria {
  const quadros: Quadro[] = [];
  const heap: Bloco[] = [];
  const estaticos: Estatico[] = [];
  const setas = new Map<string, string>();
  let topoPilha = 0x7ff0; // a pilha cresce para baixo
  const basesPilha: number[] = [];
  let topoHeap = 0x5000;
  let topoDados = 0x1000;
  let nBlocos = 0;
  let nLiterais = 0;

  const atual = () => {
    const q = quadros.at(-1);
    if (!q) throw new Error('nenhum quadro: chame quadro("main") antes');
    return q;
  };

  function todasCelulas(): Celula[] {
    const r: Celula[] = [];
    for (const q of quadros) for (const v of q.vars) r.push(...v.celulas);
    for (const b of heap) r.push(...b.celulas);
    for (const e of estaticos) r.push(...e.celulas);
    return r;
  }

  /** "main:x" → quadro main; "x" → quadro atual (ou global); "@1.prox" → heap. */
  function resolver(ref: string): string {
    if (ref.startsWith('@') || ref.startsWith('lit') || ref.startsWith('g.')) return ref;
    let q: Quadro | undefined;
    let resto = ref;
    const dois = ref.indexOf(':');
    if (dois > 0) {
      const nome = ref.slice(0, dois);
      resto = ref.slice(dois + 1);
      q = [...quadros].reverse().find((x) => x.nome === nome);
      if (!q) throw new Error(`quadro "${nome}" não existe`);
    } else q = quadros.at(-1);
    const nomeVar = /^[A-Za-z_]\w*/.exec(resto)?.[0] ?? resto;
    const v = q?.vars.find((x) => x.nome === nomeVar);
    if (v) return v.id + resto.slice(nomeVar.length);
    const g = estaticos.find((e) => e.id === 'g.' + nomeVar);
    if (g) return g.id + resto.slice(nomeVar.length);
    throw new Error(`variável "${ref}" não existe`);
  }

  function celula(ref: string): Celula {
    const id = resolver(ref);
    const c = todasCelulas().find((x) => x.id === id);
    if (!c) throw new Error(`célula "${ref}" (${id}) não existe`);
    return c;
  }

  /** Endereço de uma célula, variável, bloco ou literal (id resolvido). */
  function enderecoDe(id: string): number {
    const c = todasCelulas().find((x) => x.id === id);
    if (c) return c.endereco;
    for (const q of quadros) for (const v of q.vars) if (v.id === id) return v.endereco;
    const b = heap.find((x) => x.id === id);
    if (b) return b.endereco;
    const e = estaticos.find((x) => x.id === id);
    if (e) return e.celulas[0]!.endereco;
    throw new Error(`"${id}" não existe`);
  }

  function celulasDe(prefixo: string, tipo: string, base: number, n: number, valores: string[], campos?: Campo[]): Celula[] {
    if (campos) {
      let end = base;
      return campos.map(([nome, t, v]) => {
        const c = { id: `${prefixo}.${nome}`, valor: v ?? '?', rotulo: `.${nome}`, endereco: end };
        end += tamanhoDe(t);
        return c;
      });
    }
    const t = tamanhoDe(tipo);
    return Array.from({ length: n }, (_, i) => ({ id: `${prefixo}[${i}]`, valor: valores[i] ?? '?', rotulo: `[${i}]`, endereco: base + i * t }));
  }

  function reservarPilha(bytes: number): number {
    topoPilha -= Math.max(4, Math.ceil(bytes / 4) * 4);
    return topoPilha;
  }

  function novaVar(nome: string, tipo: string, celulas: (id: string, base: number) => Celula[], bytes: number, simples: boolean): string {
    const q = atual();
    const id = `${q.nome}#${q.nivel}:${nome}`;
    const endereco = reservarPilha(bytes);
    q.vars.push({ id, nome, tipo, endereco, celulas: celulas(id, endereco), simples });
    return id;
  }

  return {
    quadro(nome) {
      basesPilha.push(topoPilha);
      quadros.push({ nome, nivel: quadros.length, vars: [] });
    },
    sair() {
      const q = quadros.pop();
      topoPilha = basesPilha.pop() ?? topoPilha;
      if (!q) return;
      // Setas que saíam das variáveis do quadro somem; as que chegavam ficam penduradas (ponteiro inválido).
      for (const v of q.vars) for (const c of [v.id, ...v.celulas.map((x) => x.id)]) setas.delete(c);
    },
    remover(nome) {
      const q = atual();
      const v = q.vars.find((x) => x.nome === nome);
      if (!v) throw new Error(`variável "${nome}" não existe`);
      q.vars = q.vars.filter((x) => x !== v);
      for (const c of [v.id, ...v.celulas.map((x) => x.id)]) setas.delete(c);
    },
    variavel(nome, tipo, valor = '?') {
      return novaVar(nome, tipo, (id, base) => [{ id, valor, endereco: base }], tamanhoDe(tipo), true);
    },
    vetor(nome, tipo, valores) {
      const n = valores.length;
      return novaVar(nome, `${tipo}[${n}]`, (id, base) => celulasDe(id, tipo, base, n, valores), n * tamanhoDe(tipo), false);
    },
    struct(nome, tipo, campos) {
      const bytes = campos.reduce((s, [, t]) => s + tamanhoDe(t), 0);
      return novaVar(nome, tipo, (id, base) => celulasDe(id, tipo, base, 0, [], campos), bytes, false);
    },
    global(nome, tipo, valor) {
      const id = 'g.' + nome;
      estaticos.push({ id, rotulo: `${tipo} ${nome}`, celulas: [{ id, valor, endereco: topoDados }] });
      topoDados += Math.max(4, tamanhoDe(tipo));
      return id;
    },
    literal(texto) {
      const id = `lit${++nLiterais}`;
      const chars = [...texto, '\\0'];
      const celulas = chars.map((ch, i) => ({ id: `${id}[${i}]`, valor: ch === '\\0' ? '\\0' : `'${ch}'`, rotulo: `[${i}]`, endereco: topoDados + i }));
      estaticos.push({ id, rotulo: `"${texto}"`, celulas });
      topoDados += Math.ceil(chars.length / 4) * 4;
      return id;
    },
    malloc(tipo, n, opcoes = {}) {
      const id = `@${++nBlocos}`;
      const bytes = opcoes.campos ? opcoes.campos.reduce((s, [, t]) => s + tamanhoDe(t), 0) : n * tamanhoDe(tipo);
      const b: Bloco = { id, endereco: topoHeap, celulas: celulasDe(id, tipo, topoHeap, n, [], opcoes.campos), liberado: false };
      if (opcoes.rotulo !== undefined) b.rotulo = opcoes.rotulo;
      heap.push(b);
      topoHeap += Math.ceil(bytes / 16) * 16 + 16;
      return id;
    },
    free(bloco) {
      const b = heap.find((x) => x.id === bloco);
      if (!b) throw new Error(`bloco ${bloco} não existe`);
      b.liberado = true;
      for (const c of b.celulas) setas.delete(c.id);
    },
    mudar(ref, valor) {
      const c = celula(ref);
      c.valor = valor;
      setas.delete(c.id);
    },
    valor(ref) {
      return celula(ref).valor;
    },
    apontar(ponteiro, alvo) {
      const c = celula(ponteiro);
      if (alvo === null) {
        c.valor = 'NULL';
        setas.delete(c.id);
        return;
      }
      const id = resolver(alvo);
      c.valor = hex(enderecoDe(id));
      setas.set(c.id, id);
    },
    alvo(ponteiro) {
      return setas.get(resolver(ponteiro)) ?? null;
    },
    endereco(ref) {
      return hex(enderecoDe(resolver(ref)));
    },
    id: resolver,
    foto(destaques = {}, titulo) {
      const d: Record<string, Destaque> = {};
      for (const [ref, v] of Object.entries(destaques)) d[resolver(ref)] = v;
      const cel = (c: Celula): CelulaMem => {
        const r: CelulaMem = { id: c.id, valor: c.valor };
        if (c.rotulo !== undefined) r.rotulo = c.rotulo;
        const x = d[c.id];
        if (x) r.destaque = x;
        return r;
      };
      const desenho: DesenhoMemoria = {
        tipo: 'memoria',
        pilha: quadros.map((q) => ({
          nome: q.nome,
          vars: q.vars.map((v): VarMem => {
            const r: VarMem = { id: v.id, nome: v.nome, tipo: v.tipo, endereco: hex(v.endereco), celulas: v.celulas.map(cel) };
            const dv = d[v.id];
            if (dv && !v.simples) r.celulas = r.celulas.map((c) => ({ ...c, destaque: c.destaque ?? dv }));
            return r;
          }),
        })),
        heap: heap.map((b) => {
          const db = d[b.id];
          const r: DesenhoMemoria['heap'][number] = {
            id: b.id, endereco: hex(b.endereco),
            celulas: b.celulas.map((c) => (db && !d[c.id] ? { ...cel(c), destaque: db } : cel(c))),
          };
          if (b.rotulo !== undefined) r.rotulo = b.rotulo;
          if (b.liberado) r.liberado = true;
          return r;
        }),
        setas: [...setas].map(([de, para]) => ({ de, para })),
      };
      if (estaticos.length) desenho.estaticos = estaticos.map((e) => ({ id: e.id, rotulo: e.rotulo, celulas: e.celulas.map(cel) }));
      if (titulo !== undefined) desenho.titulo = titulo;
      return desenho;
    },
  };
}
