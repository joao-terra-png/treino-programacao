// Tabelas de dispersão: encadeamento (lista em cada posição) e endereçamento aberto (linear, quadrático, duplo),
// com fator de carga e rehash para o próximo primo ≥ 2m.
import type { Desenho, Destaque, Passo, Visualizacao } from '../tipos.ts';

const GRUPO = 'Hashing';

export function proximoPrimo(x: number): number {
  const primo = (p: number) => { if (p < 2) return false; for (let d = 2; d * d <= p; d++) if (p % d === 0) return false; return true; };
  while (!primo(x)) x++;
  return x;
}

const fmt = (x: number) => x.toFixed(2).replace('.', ',');

// ---------------------------------------------------------------- encadeamento

export const hashEncadeamento: Visualizacao = {
  id: 'hash-encadeamento',
  grupo: GRUPO,
  titulo: 'Hash com encadeamento',
  resumo: 'Cada posição guarda uma lista com as chaves que caíram nela. Fator de carga α = n/m; passou de 1, dobra a tabela (rehash).',
  entrada: { tipo: 'vetor', padrao: [15, 8, 22, 4, 29, 11, 36, 1, 50], min: 0, max: 99, tamanhoMin: 1, tamanhoMax: 14, extra: { rotulo: 'Tamanho m', padrao: 7 } },
  codigos: {
    pseudocodigo: `procedimento insere(k: inteiro)
inicio
   se (n + 1) / m > 1 entao rehash()         ⟦rehash⟧
   h <- k mod m                              ⟦hash⟧
   se k esta na lista t[h] entao retorne     ⟦busca⟧
   insere k no inicio da lista t[h]          ⟦insere⟧
   n <- n + 1                                ⟦insere⟧
fimprocedimento`,
    c: `void insere(int k) {
    if ((double)(n + 1) / m > 1.0) rehash();      ⟦rehash⟧
    int h = k % m;                                ⟦hash⟧
    for (No *p = t[h]; p != NULL; p = p->prox)    ⟦busca⟧
        if (p->chave == k) return;                ⟦busca⟧
    No *novo = malloc(sizeof(No));                ⟦insere⟧
    novo->chave = k;
    novo->prox = t[h];                            ⟦insere⟧
    t[h] = novo;
    n++;
}`,
    python: `def insere(k):
    if (n + 1) / m > 1:                       ⟦rehash⟧
        rehash()
    h = k % m                                 ⟦hash⟧
    if k in t[h]:                             ⟦busca⟧
        return
    t[h].insert(0, k)                         ⟦insere⟧
    n += 1`,
    csharp: `void Insere(int k)
{
    if ((double)(n + 1) / m > 1.0) Rehash();      ⟦rehash⟧
    int h = k % m;                                ⟦hash⟧
    if (t[h].Contains(k)) return;                 ⟦busca⟧
    t[h].AddFirst(k);                             ⟦insere⟧
    n++;
}`,
  },
  *passos(e) {
    const chaves = e.vetor ?? [];
    let m = Math.max(2, Math.min(23, e.extra ?? 7));
    let t: number[][] = Array.from({ length: m }, () => []);
    let n = 0, colisoes = 0, rehashes = 0;
    const foto = (linha: string, explicacao: string, h: number | null, d: Destaque = 'atual', extra: Partial<Passo> = {}): Passo => ({
      desenhos: [{
        tipo: 'tabela', titulo: `Tabela (m = ${m})`, colunas: ['lista'], linhas: t.map((_, i) => String(i)),
        celulas: t.map((l) => [l.length ? l.join(' → ') : '/']), destaques: h === null ? [] : [{ l: h, c: 0, d }],
      }],
      linha, explicacao, contadores: { 'colisões': colisoes, rehashes }, variaveis: { n, m, 'α': fmt(n / m) }, ...extra,
    });
    yield foto('hash', `Tabela vazia com m = ${m} posições; h(k) = k mod ${m}.`, null);
    for (const [idx, k] of chaves.entries()) {
      if ((n + 1) / m > 1) {
        const velho = t;
        m = proximoPrimo(2 * m);
        t = Array.from({ length: m }, () => []);
        rehashes++;
        for (const lista of velho) for (const x of [...lista].reverse()) t[x % m]!.unshift(x);
        yield foto('rehash', `Com mais uma chave, α passaria de 1: rehash para m = ${m} (próximo primo ≥ ${2 * velho.length}). Cada chave vai para k mod ${m}.`, null, 'atual', { marco: `rehash ${rehashes}` });
      }
      const h = k % m;
      yield foto('hash', `Inserir ${k}: h(${k}) = ${k} mod ${m} = ${h}.`, h, 'comparando', { variaveis: { k, h, n, m, 'α': fmt(n / m) } });
      if (t[h]!.includes(k)) {
        yield foto('busca', `${k} já está na lista da posição ${h}: nada a fazer.`, h, 'encontrado', { marco: `inserção ${idx + 1}` });
        continue;
      }
      if (t[h]!.length) colisoes++;
      t[h]!.unshift(k);
      n++;
      yield foto('insere', `${t[h]!.length > 1 ? `Colisão: a posição ${h} já tinha chave. ` : ''}${k} entra no início da lista ${h}. α = ${n}/${m} = ${fmt(n / m)}.`, h, 'ok', { marco: `inserção ${idx + 1}`, variaveis: { k, h, n, m, 'α': fmt(n / m) } });
    }
    const maior = Math.max(...t.map((l) => l.length));
    yield foto('insere', `Fim: ${n} chaves em ${m} posições (α = ${fmt(n / m)}); a maior lista tem ${maior} chave${maior === 1 ? '' : 's'}.`, null);
  },
};

// ---------------------------------------------------------------- endereçamento aberto

const SONDAGENS = ['linear', 'quadrática', 'dupla'];
const VAZIO = '-';

export const hashAberto: Visualizacao = {
  id: 'hash-aberto',
  grupo: GRUPO,
  titulo: 'Hash com endereçamento aberto',
  resumo: 'Tudo fica no próprio vetor: numa colisão, sonda a próxima posição (linear, quadrática ou com um segundo hash). Rehash quando α passaria de 0,7.',
  entrada: {
    tipo: 'vetor', padrao: [15, 8, 22, 4, 29, 11, 36], min: 0, max: 99, tamanhoMin: 1, tamanhoMax: 14,
    extra: { rotulo: 'Tamanho m', padrao: 11 }, escolha: { rotulo: 'Sondagem', opcoes: SONDAGENS },
  },
  codigos: {
    pseudocodigo: `procedimento insere(k: inteiro)
inicio
   se (n + 1) / m > 0.7 entao rehash()           ⟦rehash⟧
   h <- k mod m                                  ⟦hash⟧
   i <- 0
   enquanto t[(h + s(i)) mod m] ocupada faca     ⟦sonda⟧
      i <- i + 1                                 ⟦colisao⟧
   fimenquanto
   t[(h + s(i)) mod m] <- k                      ⟦guarda⟧
   n <- n + 1
fimprocedimento
// linear: s(i) = i;  quadrática: s(i) = i * i
// dupla:  s(i) = i * (1 + k mod (m - 1))`,
    c: `void insere(int k) {
    if ((double)(n + 1) / m > 0.7) rehash();          ⟦rehash⟧
    int h = k % m, i = 0;                             ⟦hash⟧
    while (t[(h + s(k, i)) % m] != VAZIO)             ⟦sonda⟧
        i++;                                          ⟦colisao⟧
    t[(h + s(k, i)) % m] = k;                         ⟦guarda⟧
    n++;
}
/* linear: s = i; quadrática: s = i * i; dupla: s = i * (1 + k % (m - 1)) */`,
    python: `def insere(k):
    if (n + 1) / m > 0.7:                         ⟦rehash⟧
        rehash()
    h, i = k % m, 0                               ⟦hash⟧
    while t[(h + s(k, i)) % m] is not None:       ⟦sonda⟧
        i += 1                                    ⟦colisao⟧
    t[(h + s(k, i)) % m] = k                      ⟦guarda⟧
    n += 1
# linear: s = i; quadrática: s = i * i; dupla: s = i * (1 + k % (m - 1))`,
    csharp: `void Insere(int k)
{
    if ((double)(n + 1) / m > 0.7) Rehash();          ⟦rehash⟧
    int h = k % m, i = 0;                             ⟦hash⟧
    while (t[(h + S(k, i)) % m] != VAZIO)             ⟦sonda⟧
        i++;                                          ⟦colisao⟧
    t[(h + S(k, i)) % m] = k;                         ⟦guarda⟧
    n++;
}
// linear: S = i; quadrática: S = i * i; dupla: S = i * (1 + k % (m - 1))`,
  },
  *passos(e) {
    const chaves = e.vetor ?? [];
    const modo = e.escolha ?? 0;
    let m = Math.max(2, Math.min(23, e.extra ?? 11));
    let t: (number | null)[] = Array(m).fill(null);
    let n = 0, sondagens = 0, rehashes = 0;
    const s = (k: number, i: number) => (modo === 0 ? i : modo === 1 ? i * i : i * (1 + (k % Math.max(1, m - 1))));
    const foto = (linha: string, explicacao: string, destaques: Record<number, Destaque> = {}, ponteiros: { indice: number; rotulo: string }[] = [], extra: Partial<Passo> = {}): Passo => ({
      desenhos: [{ tipo: 'vetor', modo: 'caixas', titulo: `Tabela (m = ${m}, sondagem ${SONDAGENS[modo]})`, valores: t.map((x) => (x === null ? VAZIO : x)), destaques, ponteiros } as Desenho],
      linha, explicacao, contadores: { 'sondagens extras': sondagens, rehashes }, variaveis: { n, m, 'α': fmt(n / m) }, ...extra,
    });
    // Insere sem animar (rehash) ou animando; devolve false se não achou vaga em m tentativas.
    function* insere(k: number, animar: boolean, marco?: string): Generator<Passo, boolean> {
      const h = k % m;
      if (animar) yield foto('hash', `Inserir ${k}: h(${k}) = ${k} mod ${m} = ${h}.`, { [h]: 'comparando' }, [{ indice: h, rotulo: 'h' }], { variaveis: { k, h, n, m, 'α': fmt(n / m) } });
      for (let i = 0; i < m; i++) {
        const p = (h + s(k, i)) % m;
        if (t[p] === k) {
          if (animar) yield foto('sonda', `${k} já está na posição ${p}: nada a fazer.`, { [p]: 'encontrado' }, [], { ...(marco ? { marco } : {}) });
          return true;
        }
        if (t[p] === null) {
          t[p] = k;
          n++;
          if (animar) yield foto('guarda', `Posição ${p} livre: ${k} fica ali${i ? ` depois de ${i} colisão${i > 1 ? 'ões' : ''}` : ''}. α = ${n}/${m} = ${fmt(n / m)}.`, { [p]: 'ok' }, [{ indice: p, rotulo: 'aqui' }], { ...(marco ? { marco } : {}), variaveis: { k, h, i, n, m, 'α': fmt(n / m) } });
          return true;
        }
        if (animar) {
          sondagens++;
          const q = (h + s(k, i + 1)) % m;
          yield foto('colisao', `Posição ${p} ocupada por ${t[p]}: colisão. Próxima tentativa (i = ${i + 1}): (${h} + ${s(k, i + 1)}) mod ${m} = ${q}.`, { [p]: 'trocando', [q]: 'comparando' }, [{ indice: q, rotulo: `i=${i + 1}` }], { variaveis: { k, h, i: i + 1, n, m, 'α': fmt(n / m) } });
        }
      }
      return false;
    }
    function* rehash(motivo: string): Generator<Passo, void> {
      const velhas = t.filter((x): x is number => x !== null);
      const antes = m;
      m = proximoPrimo(2 * m);
      t = Array(m).fill(null);
      n = 0;
      rehashes++;
      for (const x of velhas) yield* insere(x, false);
      yield foto('rehash', `${motivo}: rehash de m = ${antes} para m = ${m} (próximo primo ≥ ${2 * antes}). As chaves são reinseridas na ordem em que estavam no vetor antigo.`, {}, [], { marco: `rehash ${rehashes}` });
    }
    yield foto('hash', `Tabela vazia com m = ${m}; ${VAZIO} marca posição livre.`);
    for (const [idx, k] of chaves.entries()) {
      if (t.includes(k)) { yield* insere(k, true, `inserção ${idx + 1}`); continue; }
      if ((n + 1) / m > 0.7) yield* rehash(`Com ${k}, α seria ${n + 1}/${m} = ${fmt((n + 1) / m)} > 0,7`);
      while (!(yield* insere(k, true, `inserção ${idx + 1}`))) yield* rehash(`A sondagem de ${k} deu a volta sem achar vaga`);
    }
    yield foto('guarda', `Fim: ${n} chaves, m = ${m}, α = ${fmt(n / m)}, ${sondagens} sondagens extras.`);
  },
};

export const VISUALIZACOES_HASHING: Visualizacao[] = [hashEncadeamento, hashAberto];
