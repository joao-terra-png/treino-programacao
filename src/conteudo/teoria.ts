// Leitura da teoria em "Markdown estendido" (formato documentado no README).
// Blocos interativos são cercas ":::tipo argumentos" ... ":::" no meio do Markdown comum.
// Este arquivo não depende do navegador: o validador do CI usa o mesmo parser.
import { LINGUAGENS, type Linguagem } from './schema.ts';

export type VarianteCaixa = 'erro-comum' | 'comparacao' | 'nota';

export interface Lacuna {
  /** Respostas aceitas (a primeira é a "oficial", usada pelo validador). */
  respostas: string[];
}

export type BlocoTeoria =
  | { tipo: 'markdown'; texto: string }
  | { tipo: 'executar'; linha: number; texto: string; linguagem: Linguagem; codigo: string; entrada: string; esperaErro: boolean }
  | { tipo: 'preveja'; linha: number; texto: string; linguagem: Linguagem; codigo: string; entrada: string; saida: string }
  | { tipo: 'quiz'; linha: number; pergunta: string; opcoes: { texto: string; correta: boolean }[]; explicacao: string }
  | { tipo: 'lacuna'; linha: number; texto: string; linguagem: Linguagem; partes: (string | Lacuna)[]; entrada: string; saida?: string }
  | { tipo: 'caixa'; linha: number; variante: VarianteCaixa; titulo: string; texto: string }
  /** Visualização de algoritmo do registro (src/visualizacao/registro.ts); entrada opcional. */
  | { tipo: 'visualizar'; linha: number; id: string; texto: string; entrada?: string }
  /** Execução passo a passo de um programa em pseudocódigo, com ou sem fluxograma. */
  | { tipo: 'passo-a-passo'; linha: number; texto: string; codigo: string; entrada: string; fluxograma: boolean }
  /** Teste de mesa para preencher; colunas vazias = todas as variáveis + condição + saída. */
  | { tipo: 'teste-de-mesa'; linha: number; texto: string; codigo: string; entrada: string; colunas: string[] }
  /** Tabela-verdade: "preencher" (o aluno completa), "mostrar" (pronta) ou "livre" (o aluno digita a expressão). */
  | { tipo: 'tabela-verdade'; linha: number; texto: string; modo: ModoTabelaVerdade; expressao: string }
  /** Gráfico interativo das funções de crescimento (ids de src/analise/complexidade.ts; vazio = as seis padrão). */
  | { tipo: 'complexidade'; linha: number; texto: string; funcoes: string[] }
  /** Calculadora do Teorema Mestre com a árvore de recursão: T(n) = a·T(n/b) + Θ(n^k). */
  | { tipo: 'teorema-mestre'; linha: number; texto: string; a: number; b: number; k: number }
  /** Medição empírica no navegador (ids de src/analise/medicao.ts). */
  | { tipo: 'medicao'; linha: number; texto: string; algoritmos: string[] }
  /** Corrida de dois algoritmos de ordenação (CORREDORES de src/visualizacao/registro.ts). */
  | { tipo: 'corrida'; linha: number; texto: string; a?: string; b?: string }
  /** Terminal de Git com o grafo de commits; `preparacao` monta o repositório antes (o aluno não vê). */
  | { tipo: 'terminal'; linha: number; texto: string; preparacao: string }
  /** AOC: simulador RISC-V com o código (e a entrada das ecalls). */
  | { tipo: 'riscv'; linha: number; texto: string; codigo: string; entrada: string }
  /** :::placa — Verilog (um arquivo ou vários, src/conteudo/arquivos.ts) que roda na placa do simulador DE0-CV. */
  | { tipo: 'placa'; linha: number; texto: string; codigo: string }
  /** AOC: decodificador de instruções começando numa instrução ou palavra. */
  | { tipo: 'decodificador'; linha: number; texto: string; inicial: string }
  /** AOC: mapa de Karnaugh com as variáveis e, opcional, a função ("m(1,3) d(7)"). */
  | { tipo: 'karnaugh'; linha: number; texto: string; nomes: string[]; funcao: string }
  /** AOC: circuito de portas (texto de src/digital/circuito.ts) e máquina de estados (src/digital/fsm.ts). */
  | { tipo: 'circuito'; linha: number; texto: string; circuito: string }
  | { tipo: 'fsm'; linha: number; texto: string; fsm: string }
  /** AOC: conversores (bases numéricas, IEEE 754, bytes/UTF-8/endianness) com um valor inicial. */
  | { tipo: 'bases' | 'ieee754' | 'bytes'; linha: number; texto: string; valor: string }
  /**
   * AOC parte 3 (src/organizacao): caminho de dados, pipeline, cache e desempenho. As opções vêm dos argumentos
   * (":::pipeline sem-forwarding 2-bits", ":::cache tamanho=64 bloco=16 vias=2 FIFO") no mesmo formato das `opcoes`
   * dos exercícios "simulacao"; o programa vem de uma cerca ```riscv e os endereços da cache de uma ```enderecos.
   */
  | { tipo: TipoOrganizacao; linha: number; texto: string; opcoes: Record<string, string | number | boolean>; codigo: string; enderecos: string }
  /**
   * Eletrônica (src/eletronica): o simulador de circuitos com o circuito da cerca ```circuito (":::eletrico escala=0.01
   * estatico pecas=R,V,LED"), o código de cores (":::cores-resistor 4k7" ou as cores), a protoboard e a calculadora do LED.
   */
  | { tipo: 'eletrico'; linha: number; texto: string; circuito: string; escala?: number; estatico: boolean; pecas: string[] }
  | { tipo: 'cores-resistor'; linha: number; texto: string; valor: string }
  | { tipo: 'protoboard' | 'led'; linha: number; texto: string }
  /**
   * Arduino (src/arduino): o sketch da cerca ```arduino na placa simulada, com os componentes da cerca ```componentes
   * ("led D13; botao D2") e, opcional, o roteiro de entradas da cerca ```roteiro (usado ao reproduzir sem o modo ao vivo).
   */
  | { tipo: 'arduino'; linha: number; texto: string; codigo: string; componentes: string; roteiro: string }
  /** Robô (src/robotica): o sketch da cerca ```arduino dirigindo o robô na arena da cerca ```arena, com replay. */
  | { tipo: 'robo'; linha: number; texto: string; codigo: string; arena: string }
  /** PID sem sketch: o controlador roda na página; `:::pid kp=60 ki=0 kd=20 base=150`, cerca ```arena opcional. */
  | { tipo: 'pid'; linha: number; texto: string; arena: string; ganhos: { kp: number; ki: number; kd: number; base: number } };

export const TIPOS_ORGANIZACAO = ['datapath', 'pipeline', 'cache', 'desempenho'] as const;
export type TipoOrganizacao = (typeof TIPOS_ORGANIZACAO)[number];
/** Palavras soltas nos argumentos dos blocos de organização → opção. */
const PALAVRAS_ORGANIZACAO: Record<string, [string, string | boolean]> = {
  'sem-forwarding': ['forwarding', false], forwarding: ['forwarding', true],
  parar: ['predicao', 'parar'], 'nao-tomado': ['predicao', 'nao-tomado'], '1-bit': ['predicao', '1-bit'], '2-bits': ['predicao', '2-bits'],
  LRU: ['substituicao', 'LRU'], FIFO: ['substituicao', 'FIFO'], 'write-back': ['escrita', 'write-back'], 'write-through': ['escrita', 'write-through'],
  cpu: ['modo', 'cpu'], mix: ['modo', 'mix'], amdahl: ['modo', 'amdahl'], comparar: ['modo', 'comparar'],
};

export type ModoTabelaVerdade = 'preencher' | 'mostrar' | 'livre';

export class ErroTeoria extends Error {
  readonly linha: number;
  constructor(linha: number, mensagem: string) {
    super(`linha ${linha}: ${mensagem}`);
    this.linha = linha;
  }
}

const TIPOS = [
  'executar', 'preveja', 'quiz', 'lacuna', 'erro-comum', 'comparacao', 'nota',
  'visualizar', 'passo-a-passo', 'fluxograma', 'teste-de-mesa', 'tabela-verdade',
  'complexidade', 'teorema-mestre', 'medicao', 'corrida', 'terminal',
  'riscv', 'decodificador', 'karnaugh', 'circuito', 'fsm', 'bases', 'ieee754', 'bytes', 'placa',
  'datapath', 'pipeline', 'cache', 'desempenho',
  'eletrico', 'cores-resistor', 'protoboard', 'led', 'arduino', 'robo', 'pid',
] as const;

/** Ids das funções de crescimento aceitas por ":::complexidade" (iguais aos de src/analise/complexidade.ts). */
const FUNCOES_COMPLEXIDADE = ['1', 'logn', 'n', 'nlogn', 'n2', 'n3', '2n', 'nfat'];
type TipoBloco = (typeof TIPOS)[number];

const CERCA = /^(`{3,})\s*([\w#+-]*)\s*$/;

interface Cerca { info: string; conteudo: string; linha: number }

/** Separa as cercas de código (```info) do texto em volta. */
function separarCercas(linhas: string[], linhaInicial: number): { texto: string; cercas: Cerca[] } {
  const texto: string[] = [];
  const cercas: Cerca[] = [];
  for (let i = 0; i < linhas.length; i++) {
    const m = CERCA.exec(linhas[i]!);
    if (!m) { texto.push(linhas[i]!); continue; }
    const fecho = m[1]!;
    const corpo: string[] = [];
    let j = i + 1;
    while (j < linhas.length && linhas[j]!.trim() !== fecho) corpo.push(linhas[j++]!);
    if (j >= linhas.length) throw new ErroTeoria(linhaInicial + i, 'bloco de código sem o ``` de fechamento');
    cercas.push({ info: m[2]!, conteudo: corpo.join('\n'), linha: linhaInicial + i });
    i = j;
  }
  return { texto: texto.join('\n').trim(), cercas };
}

/** Cerca com o código (info vazia ou nome de linguagem) + cercas "entrada"/"saida". */
function lerCodigo(cercas: Cerca[], padrao: Linguagem, linha: number, tipo: string) {
  let codigo: Cerca | undefined;
  let entrada = '';
  let saida: string | undefined;
  for (const c of cercas) {
    if (c.info === 'entrada') entrada = c.conteudo;
    else if (c.info === 'saida') saida = c.conteudo;
    else if (c.info === '' || (LINGUAGENS as readonly string[]).includes(c.info)) {
      if (codigo) throw new ErroTeoria(c.linha, `o bloco "${tipo}" tem mais de um trecho de código`);
      codigo = c;
    } else {
      throw new ErroTeoria(c.linha, `cerca "${c.info}" desconhecida (use uma linguagem, "entrada" ou "saida")`);
    }
  }
  if (!codigo) throw new ErroTeoria(linha, `o bloco "${tipo}" precisa de um trecho de código`);
  const linguagem = (codigo.info || padrao) as Linguagem;
  return { codigo: codigo.conteudo, linguagem, entrada, saida };
}

const OPCAO = /^[-*]\s+\[( |x|X)\]\s+(.+)$/;

function lerQuiz(linhas: string[], linha: number): BlocoTeoria {
  const sep = linhas.findIndex((l) => l.trim() === '---');
  const corpo = sep >= 0 ? linhas.slice(0, sep) : linhas;
  const explicacao = sep >= 0 ? linhas.slice(sep + 1).join('\n').trim() : '';
  const pergunta: string[] = [];
  const opcoes: { texto: string; correta: boolean }[] = [];
  for (const l of corpo) {
    const m = OPCAO.exec(l.trim());
    if (m) opcoes.push({ texto: m[2]!.trim(), correta: m[1] !== ' ' });
    else if (opcoes.length === 0) pergunta.push(l);
    else if (l.trim()) throw new ErroTeoria(linha, `texto depois das opções do quiz: "${l.trim()}" (a explicação vem depois de uma linha "---")`);
  }
  if (opcoes.length < 2) throw new ErroTeoria(linha, 'o quiz precisa de pelo menos 2 opções ("- [ ] ..." e "- [x] ...")');
  if (!opcoes.some((o) => o.correta)) throw new ErroTeoria(linha, 'o quiz precisa de pelo menos uma opção correta ("- [x] ...")');
  if (!explicacao) throw new ErroTeoria(linha, 'o quiz precisa de uma explicação depois de uma linha "---"');
  return { tipo: 'quiz', linha, pergunta: pergunta.join('\n').trim(), opcoes, explicacao };
}

/**
 * Divide o código nas partes fixas e nas lacunas "[[resposta|alternativa]]".
 * A lacuna fecha no primeiro "]]" com os colchetes da resposta balanceados, então colchetes do
 * próprio código funcionam dos dois lados: `v[[[1:]]]` tem a resposta "[1:]" e
 * `[x for x in s.[[split()]]]` tem "split()" (o último "]" é do código).
 */
export function dividirLacunas(codigo: string): (string | Lacuna)[] {
  const partes: (string | Lacuna)[] = [];
  let ultimo = 0;
  let inicio = codigo.indexOf('[[');
  while (inicio >= 0) {
    let fim = -1;
    let profundidade = 0;
    for (let j = inicio + 2; j < codigo.length; j++) {
      if (profundidade === 0 && j > inicio + 2 && codigo.startsWith(']]', j)) { fim = j; break; }
      if (codigo[j] === '[') profundidade++;
      else if (codigo[j] === ']') profundidade = Math.max(0, profundidade - 1);
    }
    if (fim < 0) break;
    if (inicio > ultimo) partes.push(codigo.slice(ultimo, inicio));
    partes.push({ respostas: codigo.slice(inicio + 2, fim).split('|').map((r) => r.trim()).filter(Boolean) });
    ultimo = fim + 2;
    inicio = codigo.indexOf('[[', ultimo);
  }
  if (ultimo < codigo.length) partes.push(codigo.slice(ultimo));
  return partes;
}

/** Monta o código com as respostas oficiais (ou as dadas) no lugar das lacunas. */
export function preencherLacunas(partes: (string | Lacuna)[], respostas?: string[]): string {
  let k = 0;
  return partes.map((p) => (typeof p === 'string' ? p : (respostas?.[k++] ?? p.respostas[0]!))).join('');
}

/** Compara a resposta de uma lacuna ignorando espaços nas pontas e espaços repetidos. */
export function lacunaCorreta(lacuna: Lacuna, resposta: string): boolean {
  const norm = (s: string) => s.trim().replace(/\s+/g, ' ');
  return lacuna.respostas.some((r) => norm(r) === norm(resposta));
}

/** Blocos de pseudocódigo (passo a passo, fluxograma, teste de mesa): o código precisa ser pseudocódigo. */
function lerPseudo(tipo: string, linhas: string[], linha: number) {
  const { texto, cercas } = separarCercas(linhas, linha + 1);
  const c = lerCodigo(cercas, 'pseudocodigo', linha, tipo);
  if (c.linguagem !== 'pseudocodigo') throw new ErroTeoria(linha, `o bloco "${tipo}" só aceita pseudocódigo`);
  if (c.saida !== undefined) throw new ErroTeoria(linha, `o bloco "${tipo}" não tem "saida"`);
  return { texto, codigo: c.codigo, entrada: c.entrada };
}

/** Blocos que só têm texto (Markdown), sem cercas de código. */
function soTexto(tipo: string, linhas: string[], linha: number): string {
  const { texto, cercas } = separarCercas(linhas, linha + 1);
  if (cercas.length) throw new ErroTeoria(cercas[0]!.linha, `o bloco "${tipo}" não aceita cercas de código`);
  return texto;
}

function lerBloco(tipo: TipoBloco, args: string, linhas: string[], linha: number, padrao: Linguagem): BlocoTeoria {
  switch (tipo) {
    case 'visualizar': {
      if (!/^[a-z0-9-]+$/.test(args)) throw new ErroTeoria(linha, 'diga o id da visualização: ":::visualizar bubble-sort"');
      const { texto, cercas } = separarCercas(linhas, linha + 1);
      let entrada: string | undefined;
      for (const c of cercas) {
        if (c.info !== 'entrada') throw new ErroTeoria(c.linha, 'o bloco "visualizar" só aceita uma cerca ```entrada');
        entrada = c.conteudo;
      }
      return { tipo, linha, id: args, texto, ...(entrada !== undefined ? { entrada } : {}) };
    }
    case 'passo-a-passo':
    case 'fluxograma': {
      if (args && !(tipo === 'passo-a-passo' && args === 'fluxograma')) throw new ErroTeoria(linha, `argumento "${args}" desconhecido`);
      return { tipo: 'passo-a-passo', linha, ...lerPseudo(tipo, linhas, linha), fluxograma: tipo === 'fluxograma' || args === 'fluxograma' };
    }
    case 'teste-de-mesa': {
      const colunas = args ? args.split(/[\s,]+/).filter(Boolean) : [];
      return { tipo, linha, ...lerPseudo(tipo, linhas, linha), colunas };
    }
    case 'tabela-verdade': {
      const modo = (args || 'preencher') as ModoTabelaVerdade;
      if (!['preencher', 'mostrar', 'livre'].includes(modo)) throw new ErroTeoria(linha, `modo "${args}" desconhecido (use nada, "mostrar" ou "livre")`);
      const { texto, cercas } = separarCercas(linhas, linha + 1);
      let expressao = '';
      for (const c of cercas) {
        if (c.info !== 'expressao') throw new ErroTeoria(c.linha, 'o bloco "tabela-verdade" só aceita uma cerca ```expressao');
        expressao = c.conteudo.trim();
      }
      if (!expressao && modo !== 'livre') throw new ErroTeoria(linha, 'o bloco "tabela-verdade" precisa de uma cerca ```expressao');
      return { tipo, linha, texto, modo, expressao };
    }
    case 'complexidade': {
      const funcoes = args ? args.split(/[\s,]+/).filter(Boolean) : [];
      for (const f of funcoes) if (!FUNCOES_COMPLEXIDADE.includes(f)) throw new ErroTeoria(linha, `função "${f}" desconhecida (use ${FUNCOES_COMPLEXIDADE.join(', ')})`);
      return { tipo, linha, texto: soTexto(tipo, linhas, linha), funcoes };
    }
    case 'teorema-mestre': {
      const nums = (args || '2 2 1').split(/[\s,]+/).map(Number);
      const [a, b, k] = nums;
      if (nums.length !== 3 || !(a! >= 1) || !(b! > 1) || !(k! >= 0)) throw new ErroTeoria(linha, 'use ":::teorema-mestre a b k" com a ≥ 1, b > 1 e k ≥ 0');
      return { tipo, linha, texto: soTexto(tipo, linhas, linha), a: a!, b: b!, k: k! };
    }
    case 'medicao': {
      const algoritmos = args.split(/[\s,]+/).filter(Boolean);
      if (!algoritmos.length) throw new ErroTeoria(linha, 'diga os algoritmos: ":::medicao insertion merge"');
      return { tipo, linha, texto: soTexto(tipo, linhas, linha), algoritmos };
    }
    case 'corrida': {
      const [a, b, ...resto] = args.split(/[\s,]+/).filter(Boolean);
      if (resto.length || (a && !b)) throw new ErroTeoria(linha, 'use ":::corrida" ou ":::corrida algoritmo-a algoritmo-b"');
      return { tipo, linha, texto: soTexto(tipo, linhas, linha), ...(a && b ? { a, b } : {}) };
    }
    case 'riscv': {
      const { texto, cercas } = separarCercas(linhas, linha + 1);
      let codigo = '', entrada = '';
      for (const c of cercas) {
        if (c.info === 'riscv') codigo = c.conteudo;
        else if (c.info === 'entrada') entrada = c.conteudo;
        else throw new ErroTeoria(c.linha, 'o bloco "riscv" aceita uma cerca ```riscv e uma ```entrada');
      }
      if (!codigo.trim()) throw new ErroTeoria(linha, 'o bloco "riscv" precisa de uma cerca ```riscv');
      return { tipo, linha, texto, codigo, entrada };
    }
    case 'datapath':
    case 'pipeline':
    case 'cache':
    case 'desempenho': {
      const opcoes: Record<string, string | number | boolean> = {};
      for (const a of args.split(/\s+/).filter(Boolean)) {
        const kv = /^([a-zA-Z]+)=(\S+)$/.exec(a);
        if (kv) opcoes[kv[1]!] = /^-?\d+(\.\d+)?$/.test(kv[2]!) ? Number(kv[2]) : kv[2]!;
        else if (PALAVRAS_ORGANIZACAO[a]) opcoes[PALAVRAS_ORGANIZACAO[a]![0]] = PALAVRAS_ORGANIZACAO[a]![1];
        else throw new ErroTeoria(linha, `argumento "${a}" desconhecido (use chave=valor ou ${Object.keys(PALAVRAS_ORGANIZACAO).join(', ')})`);
      }
      const { texto, cercas } = separarCercas(linhas, linha + 1);
      let codigo = '', enderecos = '';
      for (const c of cercas) {
        if (c.info === 'riscv') codigo = c.conteudo;
        else if (c.info === 'enderecos' && tipo === 'cache') enderecos = c.conteudo.trim();
        else if (c.info === 'mix' && tipo === 'desempenho') opcoes.mix = c.conteudo.trim();
        else throw new ErroTeoria(c.linha, `o bloco "${tipo}" não aceita a cerca \`\`\`${c.info}`);
      }
      if ((tipo === 'datapath' || tipo === 'pipeline') && !codigo.trim()) throw new ErroTeoria(linha, `o bloco "${tipo}" precisa de uma cerca \`\`\`riscv`);
      if (tipo === 'cache' && !codigo.trim() && !enderecos) throw new ErroTeoria(linha, 'o bloco "cache" precisa de uma cerca ```enderecos ou ```riscv');
      if (tipo === 'desempenho') {
        if (!['cpu', 'mix', 'amdahl', 'comparar'].includes(String(opcoes.modo))) throw new ErroTeoria(linha, 'diga qual: ":::desempenho cpu", "mix", "amdahl" ou "comparar"');
        if (opcoes.modo === 'comparar' && !codigo.trim()) throw new ErroTeoria(linha, '":::desempenho comparar" precisa de uma cerca ```riscv');
      }
      return { tipo, linha, texto, opcoes, codigo, enderecos };
    }
    case 'eletrico': {
      let escala: number | undefined, estatico = false, pecas: string[] = [];
      for (const a of args.split(/\s+/).filter(Boolean)) {
        const kv = /^(escala|pecas)=(\S+)$/.exec(a);
        if (kv?.[1] === 'escala' && Number(kv[2]) > 0) escala = Number(kv[2]);
        else if (kv?.[1] === 'pecas') pecas = kv[2]!.split(',');
        else if (a === 'estatico') estatico = true;
        else throw new ErroTeoria(linha, `argumento "${a}" desconhecido (use escala=0.01, pecas=R,V,LED ou estatico)`);
      }
      const ok = ['W', 'V', 'F', 'R', 'C', 'L', 'LED', 'D', 'S', 'P', 'Q', 'G', 'N'];
      const ruim = pecas.find((p) => !ok.includes(p));
      if (ruim) throw new ErroTeoria(linha, `peça "${ruim}" desconhecida em pecas= (use ${ok.join(', ')})`);
      const { texto, cercas } = separarCercas(linhas, linha + 1);
      if (cercas.length !== 1 || cercas[0]!.info !== 'circuito') throw new ErroTeoria(linha, 'o bloco "eletrico" precisa de uma cerca ```circuito (e só ela)');
      return { tipo, linha, texto, circuito: cercas[0]!.conteudo, ...(escala ? { escala } : {}), estatico, pecas };
    }
    case 'cores-resistor':
      return { tipo, linha, texto: soTexto(tipo, linhas, linha), valor: args };
    case 'protoboard':
    case 'led':
      return { tipo, linha, texto: soTexto(tipo, linhas, linha) };
    case 'arduino': {
      const { texto, cercas } = separarCercas(linhas, linha + 1);
      const de = (info: string) => cercas.filter((c) => c.info === info);
      const ruim = cercas.find((c) => !['arduino', 'componentes', 'roteiro'].includes(c.info));
      if (ruim) throw new ErroTeoria(ruim.linha, `cerca "${ruim.info}" desconhecida no bloco "arduino" (use arduino, componentes e roteiro)`);
      if (de('arduino').length !== 1) throw new ErroTeoria(linha, 'o bloco "arduino" precisa de uma cerca ```arduino (e só uma)');
      if (de('componentes').length > 1 || de('roteiro').length > 1) throw new ErroTeoria(linha, 'uma cerca ```componentes e uma ```roteiro no máximo');
      return { tipo, linha, texto, codigo: de('arduino')[0]!.conteudo, componentes: de('componentes')[0]?.conteudo ?? '', roteiro: de('roteiro')[0]?.conteudo ?? '' };
    }
    case 'robo': {
      const { texto, cercas } = separarCercas(linhas, linha + 1);
      const de = (info: string) => cercas.filter((c) => c.info === info);
      const ruim = cercas.find((c) => !['arduino', 'arena'].includes(c.info));
      if (ruim) throw new ErroTeoria(ruim.linha, `cerca "${ruim.info}" desconhecida no bloco "robo" (use arduino e arena)`);
      if (de('arduino').length !== 1 || de('arena').length !== 1) throw new ErroTeoria(linha, 'o bloco "robo" precisa de uma cerca ```arduino e uma ```arena');
      return { tipo, linha, texto, codigo: de('arduino')[0]!.conteudo, arena: de('arena')[0]!.conteudo };
    }
    case 'pid': {
      const { texto, cercas } = separarCercas(linhas, linha + 1);
      if (cercas.some((c) => c.info !== 'arena') || cercas.length > 1) throw new ErroTeoria(linha, 'o bloco "pid" aceita só uma cerca ```arena');
      const ganhos = { kp: 60, ki: 0, kd: 0, base: 150 };
      for (const par of args.split(/\s+/).filter(Boolean)) {
        const m = /^(kp|ki|kd|base)=(\d+(?:\.\d+)?)$/.exec(par);
        if (!m) throw new ErroTeoria(linha, `opção "${par}" desconhecida no bloco "pid" (use kp=, ki=, kd= e base=)`);
        ganhos[m[1] as keyof typeof ganhos] = Number(m[2]);
      }
      return { tipo, linha, texto, arena: cercas[0]?.conteudo ?? '', ganhos };
    }
    case 'placa': {
      const { texto, cercas } = separarCercas(linhas, linha + 1);
      if (cercas.length !== 1 || cercas[0]!.info !== 'verilog') throw new ErroTeoria(linha, 'o bloco "placa" precisa de uma cerca ```verilog (e só ela)');
      return { tipo, linha, texto, codigo: cercas[0]!.conteudo };
    }
    case 'decodificador':
      return { tipo, linha, texto: soTexto(tipo, linhas, linha), inicial: args || 'add a0, a1, a2' };
    case 'bases':
    case 'ieee754':
    case 'bytes':
      return { tipo, linha, texto: soTexto(tipo, linhas, linha), valor: args };
    case 'karnaugh': {
      const nomes = args.split(/[\s,]+/).filter(Boolean);
      if (nomes.length < 2 || nomes.length > 4 || nomes.some((n) => !/^[A-Z]\d*$/.test(n))) {
        throw new ErroTeoria(linha, 'diga de 2 a 4 variáveis (maiúsculas): ":::karnaugh A B C"');
      }
      const { texto, cercas } = separarCercas(linhas, linha + 1);
      let funcao = '';
      for (const c of cercas) {
        if (c.info !== 'funcao') throw new ErroTeoria(c.linha, 'o bloco "karnaugh" só aceita uma cerca ```funcao');
        funcao = c.conteudo.trim();
      }
      return { tipo, linha, texto, nomes, funcao };
    }
    case 'circuito':
    case 'fsm': {
      const { texto, cercas } = separarCercas(linhas, linha + 1);
      const c = cercas[0];
      if (!c || cercas.length > 1 || c.info !== tipo) throw new ErroTeoria(linha, `o bloco "${tipo}" precisa de uma cerca \`\`\`${tipo}`);
      return tipo === 'circuito' ? { tipo, linha, texto, circuito: c.conteudo } : { tipo, linha, texto, fsm: c.conteudo };
    }
    case 'terminal': {
      if (args) throw new ErroTeoria(linha, `argumento "${args}" desconhecido (o bloco "terminal" não tem argumentos)`);
      const { texto, cercas } = separarCercas(linhas, linha + 1);
      let preparacao = '';
      for (const c of cercas) {
        if (c.info !== 'preparacao') throw new ErroTeoria(c.linha, 'o bloco "terminal" só aceita uma cerca ```preparacao');
        preparacao = c.conteudo;
      }
      return { tipo, linha, texto, preparacao };
    }
    case 'quiz':
      return lerQuiz(linhas, linha);
    case 'erro-comum':
    case 'comparacao':
    case 'nota': {
      const texto = linhas.join('\n').trim();
      if (!texto) throw new ErroTeoria(linha, `o bloco "${tipo}" está vazio`);
      if (tipo === 'comparacao' && !args) throw new ErroTeoria(linha, 'diga a linguagem: ":::comparacao C"');
      const titulo = tipo === 'comparacao' ? `Comparando com ${args}` : args || (tipo === 'erro-comum' ? 'Erro comum' : 'Nota');
      return { tipo: 'caixa', linha, variante: tipo, titulo, texto };
    }
    default: {
      const { texto, cercas } = separarCercas(linhas, linha + 1);
      const c = lerCodigo(cercas, padrao, linha, tipo);
      if (tipo === 'executar') {
        if (args && args !== 'erro') throw new ErroTeoria(linha, `argumento "${args}" desconhecido (só "erro")`);
        if (c.saida !== undefined) throw new ErroTeoria(linha, 'o bloco "executar" não tem "saida" (use "preveja")');
        return { tipo, linha, texto, linguagem: c.linguagem, codigo: c.codigo, entrada: c.entrada, esperaErro: args === 'erro' };
      }
      if (tipo === 'preveja') {
        if (c.saida === undefined) throw new ErroTeoria(linha, 'o bloco "preveja" precisa de uma cerca ```saida');
        return { tipo, linha, texto, linguagem: c.linguagem, codigo: c.codigo, entrada: c.entrada, saida: c.saida };
      }
      const partes = dividirLacunas(c.codigo);
      if (!partes.some((p) => typeof p !== 'string')) throw new ErroTeoria(linha, 'o bloco "lacuna" precisa de pelo menos uma [[resposta]] no código');
      return { tipo: 'lacuna', linha, texto, linguagem: c.linguagem, partes, entrada: c.entrada, ...(c.saida !== undefined ? { saida: c.saida } : {}) };
    }
  }
}

/**
 * Lê a teoria. Lança ErroTeoria (com a linha) se algum bloco estiver malformado.
 * @param padrao linguagem dos trechos de código sem linguagem explícita.
 */
export function lerTeoria(md: string, padrao: Linguagem): BlocoTeoria[] {
  const linhas = md.replace(/\r\n?/g, '\n').split('\n');
  const blocos: BlocoTeoria[] = [];
  let markdown: string[] = [];
  let dentroDeCerca: string | null = null;
  const soltarMarkdown = () => {
    const texto = markdown.join('\n').trim();
    if (texto) blocos.push({ tipo: 'markdown', texto });
    markdown = [];
  };

  for (let i = 0; i < linhas.length; i++) {
    const l = linhas[i]!;
    // ":::" dentro de um bloco de código comum não abre bloco interativo.
    if (dentroDeCerca) {
      if (l.trim() === dentroDeCerca) dentroDeCerca = null;
      markdown.push(l);
      continue;
    }
    const cerca = CERCA.exec(l);
    if (cerca) { dentroDeCerca = cerca[1]!; markdown.push(l); continue; }

    const abre = /^:::([\w-]+)\s*(.*)$/.exec(l.trim());
    if (!abre) {
      if (l.trim() === ':::') throw new ErroTeoria(i + 1, '":::" de fechamento sem bloco aberto');
      markdown.push(l);
      continue;
    }
    const tipo = abre[1]!;
    if (!(TIPOS as readonly string[]).includes(tipo)) throw new ErroTeoria(i + 1, `bloco ":::${tipo}" desconhecido (tipos: ${TIPOS.join(', ')})`);
    soltarMarkdown();
    // Procura o ":::" de fechamento, pulando os ":::" que estiverem dentro de cercas de código.
    const corpo: string[] = [];
    let j = i + 1;
    let cercaInterna: string | null = null;
    for (; j < linhas.length; j++) {
      const lj = linhas[j]!;
      if (cercaInterna) { if (lj.trim() === cercaInterna) cercaInterna = null; }
      else if (lj.trim() === ':::') break;
      else { const c = CERCA.exec(lj); if (c) cercaInterna = c[1]!; }
      corpo.push(lj);
    }
    if (j >= linhas.length) throw new ErroTeoria(i + 1, `bloco ":::${tipo}" sem o ":::" de fechamento`);
    blocos.push(lerBloco(tipo as TipoBloco, abre[2]!.trim(), corpo, i + 1, padrao));
    i = j;
  }
  if (dentroDeCerca) throw new ErroTeoria(linhas.length, 'bloco de código sem o ``` de fechamento');
  soltarMarkdown();
  return blocos;
}
