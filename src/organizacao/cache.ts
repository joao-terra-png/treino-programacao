// Simulador de cache: mapeamento direto, associativo por conjunto e totalmente associativo; LRU ou FIFO; write-through
// (sem alocar na escrita) ou write-back (alocando na escrita), as duplas dos livros. Cada acesso diz conjunto, tag,
// acerto/falha e o tipo da falha (os "3 Cs": compulsória, capacidade, conflito). Puro e testado.

export type Substituicao = 'LRU' | 'FIFO';
export type Escrita = 'write-back' | 'write-through';

export interface ConfigCache {
  /** Bytes de dados da cache (potência de 2). */
  tamanho: number;
  /** Bytes por bloco (potência de 2, pelo menos 4). */
  bloco: number;
  /** Vias por conjunto: 1 = mapeamento direto; tamanho / bloco = totalmente associativa. */
  vias: number;
  substituicao: Substituicao;
  escrita: Escrita;
}

export const CACHE_PADRAO: ConfigCache = { tamanho: 64, bloco: 16, vias: 1, substituicao: 'LRU', escrita: 'write-back' };

export interface Acesso { endereco: number; escrita: boolean }

export interface Via { valida: boolean; tag: number; suja: boolean; /** Ordem de chegada (FIFO). */ chegada: number; /** Último uso (LRU). */ uso: number }

export type TipoFalha = 'compulsória' | 'capacidade' | 'conflito';

export interface ResultadoAcesso extends Acesso {
  conjunto: number;
  tag: number;
  deslocamento: number;
  acerto: boolean;
  falha?: TipoFalha;
  /** Via usada (null: falha de escrita sem alocar, no write-through). */
  via: number | null;
  /** Bloco que saiu para dar lugar (tag e se estava sujo, então volta para a memória). */
  saiu?: { tag: number; suja: boolean };
}

export interface ResultadoCache {
  acessos: ResultadoAcesso[];
  acertos: number;
  falhas: number;
  /** Blocos lidos da memória principal. */
  blocosLidos: number;
  /** Escritas na memória principal: palavras (write-through) ou blocos sujos que saíram (write-back). */
  escritasMemoria: number;
  /** Write-back: blocos ainda sujos no fim (iriam para a memória depois). */
  sujosNoFim: number;
  conjuntos: Via[][];
}

const potencia2 = (n: number) => Number.isInteger(n) && n > 0 && (n & (n - 1)) === 0;
export const log2 = (n: number) => Math.round(Math.log2(n));

/** Mensagem de erro se a configuração não fecha (ou null). */
export function validarCache(c: ConfigCache): string | null {
  if (!potencia2(c.tamanho) || !potencia2(c.bloco) || !potencia2(c.vias)) return 'tamanho, bloco e vias precisam ser potências de 2';
  if (c.bloco < 4) return 'o bloco precisa ter pelo menos 4 bytes (uma palavra)';
  if (c.bloco > c.tamanho) return 'o bloco não pode ser maior que a cache';
  if (c.vias > c.tamanho / c.bloco) return `com ${c.tamanho / c.bloco} blocos, cabem no máximo ${c.tamanho / c.bloco} vias`;
  return null;
}

/** Bits do endereço: tag | índice | deslocamento. */
export function bitsDoEndereco(c: ConfigCache): { tag: number; indice: number; deslocamento: number; conjuntos: number } {
  const conjuntos = c.tamanho / c.bloco / c.vias;
  const deslocamento = log2(c.bloco), indice = log2(conjuntos);
  return { tag: 32 - indice - deslocamento, indice, deslocamento, conjuntos };
}

export function nomeDoMapeamento(c: ConfigCache): string {
  const linhas = c.tamanho / c.bloco;
  if (c.vias === 1) return 'mapeamento direto';
  if (c.vias === linhas) return 'totalmente associativa';
  return `associativa por conjunto de ${c.vias} vias`;
}

export function simularCache(c: ConfigCache, acessos: Acesso[]): ResultadoCache {
  const erro = validarCache(c);
  if (erro) throw new Error(erro);
  const { conjuntos: nConj } = bitsDoEndereco(c);
  const nLinhas = c.tamanho / c.bloco;
  const conjuntos: Via[][] = Array.from({ length: nConj }, () =>
    Array.from({ length: c.vias }, () => ({ valida: false, tag: 0, suja: false, chegada: 0, uso: 0 })));
  // Para classificar as falhas: blocos já vistos e uma cache totalmente associativa LRU do mesmo tamanho.
  const vistos = new Set<number>();
  const total: number[] = []; // blocos, do usado há mais tempo ao mais recente
  const r: ResultadoCache = { acessos: [], acertos: 0, falhas: 0, blocosLidos: 0, escritasMemoria: 0, sujosNoFim: 0, conjuntos };
  acessos.forEach((a, t) => {
    const end = a.endereco >>> 0;
    const bloco = Math.floor(end / c.bloco);
    const conjunto = bloco % nConj, tag = Math.floor(bloco / nConj), deslocamento = end % c.bloco;
    const vias = conjuntos[conjunto]!;
    let via = vias.findIndex((v) => v.valida && v.tag === tag);
    const acerto = via >= 0;
    const acesso: ResultadoAcesso = { ...a, endereco: end, conjunto, tag, deslocamento, acerto, via: null };

    // Classificação (antes de mexer na cache "total").
    const k = total.indexOf(bloco);
    if (!acerto) {
      acesso.falha = !vistos.has(bloco) ? 'compulsória' : k < 0 ? 'capacidade' : 'conflito';
    }
    if (k >= 0) total.splice(k, 1);
    total.push(bloco);
    if (total.length > nLinhas) total.shift();
    vistos.add(bloco);

    if (acerto) {
      r.acertos++;
    } else {
      r.falhas++;
    }
    const alocar = !acerto && !(a.escrita && c.escrita === 'write-through');
    if (alocar) {
      via = vias.findIndex((v) => !v.valida);
      if (via < 0) {
        // Todas ocupadas: sai a usada há mais tempo (LRU) ou a que chegou primeiro (FIFO).
        const chave = (v: Via) => (c.substituicao === 'LRU' ? v.uso : v.chegada);
        via = vias.reduce((m, v, i) => (chave(v) < chave(vias[m]!) ? i : m), 0);
        const velha = vias[via]!;
        acesso.saiu = { tag: velha.tag, suja: velha.suja };
        if (velha.suja) r.escritasMemoria++;
      }
      vias[via] = { valida: true, tag, suja: false, chegada: t + 1, uso: t + 1 };
      r.blocosLidos++;
    }
    if (via >= 0) {
      acesso.via = via;
      vias[via]!.uso = t + 1;
    }
    if (a.escrita) {
      if (c.escrita === 'write-through') r.escritasMemoria++;
      else vias[via]!.suja = true;
    }
    r.acessos.push(acesso);
  });
  r.sujosNoFim = conjuntos.flat().filter((v) => v.valida && v.suja).length;
  return r;
}

/** Tempo médio de acesso (AMAT) = tempo de acerto + taxa de falhas × penalidade. */
export function amat(acerto: number, taxaFalhas: number, penalidade: number): number {
  return acerto + taxaFalhas * penalidade;
}

/**
 * "0x10 4 E:0x20 L:8" → acessos. E: = escrita (store), L: (ou nada) = leitura. Números em decimal, 0x… ou 0b….
 * Devolve a mensagem de erro se algum não for um endereço.
 */
export function lerAcessos(texto: string): Acesso[] | string {
  const acessos: Acesso[] = [];
  for (const t of texto.split(/[\s,;]+/).filter(Boolean)) {
    const m = /^(?:([EeLlWwRr]):?)?(0x[0-9a-f]+|0b[01]+|\d+)$/i.exec(t);
    if (!m) return `"${t}" não é um endereço (use 12, 0x1c ou E:0x20 para uma escrita)`;
    const n = /^0b/i.test(m[2]!) ? parseInt(m[2]!.slice(2), 2) : Number(m[2]);
    if (n > 0xffffffff) return `"${t}" passa de 32 bits`;
    acessos.push({ endereco: n, escrita: /^[EeWw]$/.test(m[1] ?? '') });
  }
  return acessos;
}

/** Endereço em hexa com 4 dígitos (os programas do site usam 64 KB). */
export const hexEndereco = (a: number) => `0x${(a >>> 0).toString(16).padStart(4, '0')}`;
