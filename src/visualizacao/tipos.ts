// Motor de visualização: cada algoritmo é um gerador que emite "passos" (estado + linha do código +
// explicação). O player (Visualizador.tsx) só sabe andar pelos passos e desenhar os estados.
// Arquivo sem dependências do navegador: os testes e o validador importam direto.

/** Como uma posição/célula está sendo usada no passo (vira cor + rótulo no desenho). */
export type Destaque = 'atual' | 'comparando' | 'trocando' | 'ok' | 'encontrado' | 'apagado';

/** Um painel do desenho. Um passo pode ter vários (ex.: o texto e a pilha ao lado). */
export type Desenho =
  | {
      tipo: 'vetor';
      titulo?: string;
      valores: (number | string)[];
      /** Barras (altura = valor, para números) ou caixas (valor escrito). */
      modo: 'barras' | 'caixas';
      destaques?: Record<number, Destaque>;
      /** Setas com o nome das variáveis que apontam para posições (i, j, menor…). */
      ponteiros?: { indice: number; rotulo: string }[];
      /** Índices mostrados a partir de 0 (C, Python, C#) ou 1 (pseudocódigo). */
      base?: 0 | 1;
      /** Rótulos no lugar dos índices (ex.: os vértices A, B, C… de um grafo). */
      indices?: string[];
    }
  | { tipo: 'pilha'; titulo?: string; itens: string[]; destaque?: Destaque }
  | { tipo: 'fila'; titulo?: string; itens: string[]; destaqueInicio?: Destaque; destaqueFim?: Destaque }
  | {
      tipo: 'tabela';
      titulo?: string;
      colunas?: string[];
      linhas?: string[];
      celulas: string[][];
      destaques?: { l: number; c: number; d: Destaque }[];
    }
  | DesenhoMemoria
  | DesenhoLista
  | DesenhoGrafico
  | DesenhoArvore
  | DesenhoGrafo;

/** Nó de árvore: os filhos são ids (null = filho vazio, que nas binárias guarda o lado esquerdo/direito). */
export interface NoArvore {
  id: string;
  /** Texto do nó; nas B-trees, as chaves separadas por espaço. */
  valor: string;
  filhos: (string | null)[];
  destaque?: Destaque;
  cor?: 'vermelho' | 'preto';
  /** Texto pequeno embaixo do nó (altura, fator de balanceamento, posição no vetor…). */
  nota?: string;
  /** Rótulo da aresta que chega do pai (a letra na trie). */
  aresta?: string;
  /** Contorno duplo (fim de palavra na trie). */
  marcado?: boolean;
}

/** Árvore ou floresta (várias raízes, como no union-find). */
export interface DesenhoArvore {
  tipo: 'arvore';
  titulo?: string;
  nos: NoArvore[];
  raizes: string[];
  binaria?: boolean;
  ponteiros?: { no: string; rotulo: string }[];
}

/** Grafo com vértices em posições fixas (coordenadas de 0 a 400 × 0 a 260). */
export interface DesenhoGrafo {
  tipo: 'grafo';
  titulo?: string;
  vertices: { id: number; rotulo: string; x: number; y: number; destaque?: Destaque; nota?: string }[];
  arestas: { de: number; para: number; peso?: number; destaque?: Destaque }[];
  dirigido?: boolean;
  pesos?: boolean;
}

/** Uma caixa de memória (variável, posição de vetor ou célula de um bloco do heap). */
export interface CelulaMem {
  /** Identificador único no desenho: as setas ligam ids. */
  id: string;
  valor: string;
  /** Nome mostrado (índice "[2]", campo ".idade"…). */
  rotulo?: string;
  destaque?: Destaque;
}

/** Variável de um quadro da pilha; vetores e structs têm várias células. */
export interface VarMem {
  /** Id da variável inteira (setas para um vetor ou struct como um todo). */
  id?: string;
  nome: string;
  tipo: string;
  endereco?: string;
  /** Variável simples: uma célula com o próprio id; vetor/struct: uma por posição/campo. */
  celulas: CelulaMem[];
}

export interface DesenhoMemoria {
  tipo: 'memoria';
  titulo?: string;
  /** Quadros da pilha, do primeiro chamado (main) ao atual. */
  pilha: { nome: string; vars: VarMem[] }[];
  /** Blocos alocados com malloc; liberados continuam aparecendo (riscados) até o fim. */
  heap: { id: string; endereco: string; rotulo?: string; celulas: CelulaMem[]; liberado?: boolean }[];
  /** Setas de ponteiros: da célula `de` até a célula ou bloco `para`. */
  setas: { de: string; para: string }[];
  /** Textos fora da memória que também ganham caixas (ex.: literais "abc" em .rodata). */
  estaticos?: { id: string; rotulo: string; celulas: CelulaMem[] }[];
}

/** Lista ligada: nós em ordem a partir da cabeça. */
export interface DesenhoLista {
  tipo: 'lista';
  titulo?: string;
  nos: { id: string; valor: string; destaque?: Destaque }[];
  dupla?: boolean;
  circular?: boolean;
  /** O primeiro nó é o sentinela (desenhado diferente, sem valor). */
  sentinela?: boolean;
  /** Ponteiros com nome (inicio, fim, p…) apontando para um nó (id) ou para NULL. */
  ponteiros?: { rotulo: string; no: string | null }[];
  /** Nós ainda (ou já) fora da lista, desenhados abaixo, com a seta para o próximo deles. */
  soltos?: { id: string; valor: string; proximo?: string | null; destaque?: Destaque }[];
}

/** Gráfico de linhas ou barras (valores × n, custo por operação…). */
export interface DesenhoGrafico {
  tipo: 'grafico';
  titulo?: string;
  eixoX: string;
  eixoY: string;
  /** `cor`: índice fixo da cor (0 a 5), para a mesma entidade manter a cor em séries diferentes. */
  series: { nome: string; pontos: [number, number][]; estilo?: 'linha' | 'barras' | 'tracejada'; cor?: number }[];
  logY?: boolean;
}

export interface Passo {
  desenhos: Desenho[];
  /** Rótulo da linha do código (marcado com ⟦rótulo⟧ nos códigos) ou número da linha (1 = primeira). */
  linha?: string | number;
  explicacao: string;
  variaveis?: Record<string, string | number | boolean>;
  contadores?: Record<string, number>;
  /**
   * Marco do algoritmo (ex.: "fim da passada 2"). Os exercícios "qual o estado depois de…?" pedem o
   * estado do primeiro vetor/lista do desenho em cada passo com marco.
   */
  marco?: string;
  /** Saída acumulada do programa até este passo (visualizações de programas em C). */
  saida?: string;
}

/** Linguagens em que o código de uma visualização pode ser mostrado. */
export const LINGUAGENS_VIS = ['pseudocodigo', 'c', 'python', 'csharp'] as const;
export type LinguagemVis = (typeof LINGUAGENS_VIS)[number];
export const ROTULO_VIS: Record<LinguagemVis, string> = { pseudocodigo: 'Pseudocódigo', c: 'C', python: 'Python', csharp: 'C#' };

export type EntradaDef =
  | {
      tipo: 'vetor'; padrao: number[]; min: number; max: number; tamanhoMin: number; tamanhoMax: number;
      extra?: { rotulo: string; padrao: number };
      /** Variante do algoritmo (ex.: escolha do pivô); vira `Entrada.escolha` (índice da opção). */
      escolha?: { rotulo: string; opcoes: string[] };
    }
  /** Programa fixo (as visualizações de memória): só o player. */
  | { tipo: 'nenhuma' }
  | { tipo: 'texto'; padrao: string; rotulo: string; ajuda: string; max: number }
  | { tipo: 'numeros'; campos: { rotulo: string; padrao: number; min: number; max: number }[] }
  /** Grafo desenhado pelo aluno ou digitado como "A-B:4 B-C:1"; a origem é sempre o vértice A. */
  | { tipo: 'grafo'; padrao: string; dirigido?: boolean; pesos?: boolean; pesoMin?: number; posicoes?: Record<string, [number, number]> };

export interface GrafoEntrada {
  rotulos: string[];
  pos: [number, number][];
  /** [de, para, peso] (peso 1 quando o grafo não tem pesos). */
  arestas: [number, number, number][];
}

/** Valor da entrada: o vetor (e o número extra), o texto ou os números dos campos. */
export interface Entrada { vetor?: number[]; extra?: number; texto?: string; numeros?: number[]; escolha?: number; grafo?: GrafoEntrada }

export interface Visualizacao {
  id: string;
  titulo: string;
  /** Uma frase sobre o que o algoritmo faz. */
  resumo: string;
  entrada: EntradaDef;
  /**
   * Código em cada linguagem, com ⟦rótulo⟧ no fim das linhas que os passos destacam. Os algoritmos têm as
   * quatro; as visualizações de memória, só C.
   */
  codigos: Partial<Record<LinguagemVis, string>>;
  /** Agrupa a galeria (ex.: "Ordenação", "Memória em C"). */
  grupo?: string;
  passos(e: Entrada): Generator<Passo, void>;
}

// ---------------------------------------------------------------- código com rótulos

export interface CodigoRotulado { linhas: string[]; rotulos: Map<string, number[]> }

/** Tira os ⟦rótulos⟧ do código e guarda em que linhas (0, 1, …) cada um aparece. */
export function lerRotulos(codigo: string): CodigoRotulado {
  const rotulos = new Map<string, number[]>();
  const linhas = codigo.replace(/\n$/, '').split('\n').map((l, i) => {
    const m = /\s*⟦([^⟧]+)⟧\s*$/.exec(l);
    if (!m) return l;
    for (const r of m[1]!.split(',')) {
      const k = r.trim();
      rotulos.set(k, [...(rotulos.get(k) ?? []), i]);
    }
    return l.slice(0, m.index);
  });
  return { linhas, rotulos };
}

/** Linhas destacadas (0, 1, …) para o rótulo ou número de linha do passo. */
export function linhasDoPasso(c: CodigoRotulado, linha: string | number | undefined): number[] {
  if (linha === undefined) return [];
  if (typeof linha === 'number') return [linha - 1];
  return c.rotulos.get(linha) ?? [];
}

// ---------------------------------------------------------------- entradas prontas

export type TipoVetor = 'aleatoria' | 'ordenada' | 'invertida' | 'quase';

/** Gerador pseudoaleatório pequeno com semente (para os testes repetirem). */
export function aleatorio(semente = Date.now()): () => number {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gerarVetor(tipo: TipoVetor, n: number, min: number, max: number, rnd = aleatorio()): number[] {
  const v = Array.from({ length: n }, () => min + Math.floor(rnd() * (max - min + 1)));
  if (tipo === 'aleatoria') return v;
  v.sort((a, b) => a - b);
  if (tipo === 'invertida') return v.reverse();
  if (tipo === 'quase' && n > 2) {
    // Ordenado com duas trocas de vizinhos.
    for (let k = 0; k < Math.max(1, Math.floor(n / 5)); k++) {
      const i = Math.floor(rnd() * (n - 1));
      [v[i], v[i + 1]] = [v[i + 1]!, v[i]!];
    }
  }
  return v;
}

/** Lê "5 3 8, 1" como vetor; devolve a mensagem de erro se algo estiver fora das regras. */
export function lerVetor(texto: string, def: Extract<EntradaDef, { tipo: 'vetor' }>): number[] | string {
  const partes = texto.split(/[\s,;]+/).filter(Boolean);
  const v: number[] = [];
  for (const p of partes) {
    if (!/^-?\d+$/.test(p)) return `"${p}" não é um número inteiro`;
    const n = Number(p);
    if (n < def.min || n > def.max) return `use números de ${def.min} a ${def.max} ("${p}" está fora)`;
    v.push(n);
  }
  if (v.length < def.tamanhoMin || v.length > def.tamanhoMax) return `use de ${def.tamanhoMin} a ${def.tamanhoMax} números`;
  return v;
}

// ---------------------------------------------------------------- grafos

export const LETRAS = 'ABCDEFGHIJ';
export const LARGURA_GRAFO = 400, ALTURA_GRAFO = 260;

/** Posições em círculo para os vértices sem posição conhecida. */
function posicaoCirculo(k: number, n: number): [number, number] {
  const a = -Math.PI / 2 + (2 * Math.PI * k) / Math.max(1, n);
  return [Math.round(200 + 150 * Math.cos(a)), Math.round(130 + 100 * Math.sin(a))];
}

type DefGrafo = Extract<EntradaDef, { tipo: 'grafo' }>;

/**
 * Lê "A-B:4 B-C:1 D" (vértice sozinho também vale). Vértices A a J; com `pesos`, toda aresta precisa de peso.
 * `conhecidas` guarda as posições dos vértices já desenhados.
 */
export function lerGrafo(texto: string, def: DefGrafo, conhecidas?: Map<string, [number, number]>): GrafoEntrada | string {
  const letras = new Set<string>();
  const brutas: [string, string, number][] = [];
  for (const tok of texto.toUpperCase().split(/[\s,;]+/).filter(Boolean)) {
    const m = /^([A-J])(?:-([A-J])(?::(-?\d+))?)?$/.exec(tok);
    if (!m) return `"${tok}" não é um vértice (A a J) nem uma aresta como A-B${def.pesos ? ':4' : ''}`;
    letras.add(m[1]!);
    if (!m[2]) continue;
    if (m[1] === m[2]) return `${tok}: laço no próprio vértice não vale`;
    letras.add(m[2]);
    if (def.pesos && m[3] === undefined) return `${tok}: falta o peso (ex.: ${m[1]}-${m[2]}:4)`;
    const w = def.pesos ? Number(m[3]) : 1;
    if (w < (def.pesoMin ?? 0) || w > 99) return `${tok}: use pesos de ${def.pesoMin ?? 0} a 99`;
    const repetida = brutas.some(([a, b]) => (a === m[1] && b === m[2]) || (!def.dirigido && a === m[2] && b === m[1]));
    if (repetida) return `${tok}: aresta repetida`;
    brutas.push([m[1]!, m[2], w]);
  }
  if (!letras.size) return 'desenhe ou digite pelo menos um vértice';
  if (brutas.length > 20) return 'no máximo 20 arestas';
  const rotulos = [...letras].sort();
  const pos = rotulos.map((r, k) => conhecidas?.get(r) ?? def.posicoes?.[r] ?? posicaoCirculo(k, rotulos.length));
  return { rotulos, pos, arestas: brutas.map(([a, b, w]) => [rotulos.indexOf(a), rotulos.indexOf(b), w]) };
}

export function grafoComoTexto(g: GrafoEntrada, pesos?: boolean): string {
  const partes = g.arestas.map(([a, b, w]) => `${g.rotulos[a]}-${g.rotulos[b]}${pesos ? `:${w}` : ''}`);
  g.rotulos.forEach((r, k) => { if (!g.arestas.some(([a, b]) => a === k || b === k)) partes.push(r); });
  return partes.join(' ');
}

/** Junta todos os passos (com um limite, para entradas grandes não travarem a página). */
export function todosOsPassos(vis: Visualizacao, e: Entrada, limite = 5000): Passo[] {
  const r: Passo[] = [];
  for (const p of vis.passos(e)) {
    r.push(p);
    if (r.length >= limite) break;
  }
  return r;
}

export function entradaPadrao(vis: Visualizacao): Entrada {
  const e = vis.entrada;
  if (e.tipo === 'nenhuma') return {};
  if (e.tipo === 'vetor') return { vetor: e.padrao, ...(e.extra ? { extra: e.extra.padrao } : {}), ...(e.escolha ? { escolha: 0 } : {}) };
  if (e.tipo === 'texto') return { texto: e.padrao };
  if (e.tipo === 'grafo') return { grafo: lerGrafo(e.padrao, e) as GrafoEntrada };
  return { numeros: e.campos.map((c) => c.padrao) };
}

/** Entrada inicial vinda da teoria (texto da cerca ```entrada), com a padrão como reserva. */
export function lerEntradaTexto(vis: Visualizacao, texto: string | undefined): Entrada {
  const e = vis.entrada;
  if (texto === undefined || !texto.trim() || e.tipo === 'nenhuma') return entradaPadrao(vis);
  const linhas = texto.trim().split('\n');
  if (e.tipo === 'vetor') {
    const v = lerVetor(linhas[0]!, e);
    let k = 1;
    const extra = e.extra ? (linhas[k] !== undefined ? Number(linhas[k++]!.trim()) : e.extra.padrao) : undefined;
    const r: Entrada = { vetor: typeof v === 'string' ? e.padrao : v };
    if (extra !== undefined && Number.isFinite(extra)) r.extra = extra;
    if (e.escolha) {
      // A opção pode vir pelo nome ("meio") ou pelo número (1, 2…).
      const t = linhas[k]?.trim().toLowerCase() ?? '';
      const porNome = e.escolha.opcoes.findIndex((o) => o.toLowerCase() === t);
      r.escolha = porNome >= 0 ? porNome : Math.max(0, Math.min(e.escolha.opcoes.length - 1, (Number(t) || 1) - 1));
    }
    return r;
  }
  if (e.tipo === 'texto') return { texto: texto.trim().slice(0, e.max) };
  if (e.tipo === 'grafo') {
    const g = lerGrafo(texto, e);
    return typeof g === 'string' ? entradaPadrao(vis) : { grafo: g };
  }
  const nums = texto.trim().split(/\s+/).map(Number);
  return { numeros: e.campos.map((c, k) => Math.min(c.max, Math.max(c.min, Number.isFinite(nums[k]) ? nums[k]! : c.padrao))) };
}
