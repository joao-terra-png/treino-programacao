// Árvores: percursos, árvore binária de busca, AVL, rubro-negra, B-tree (t = 2), heap/fila de prioridade, trie
// e union-find. As binárias usam ponteiro para o pai, para o desenho da árvore inteira ficar certo no meio das
// rotações. Os exercícios de estado leem a árvore em pré-ordem (estado.ts) ou o vetor do heap/union-find.
import type { Desenho, Destaque, NoArvore, Passo, Visualizacao } from '../tipos.ts';

const GRUPO = 'Árvores';

// ---------------------------------------------------------------- árvore binária com pai

export interface NoB { chave: number; esq: NoB | null; dir: NoB | null; pai: NoB | null; h: number; cor?: 'vermelho' | 'preto' }

const altura = (n: NoB | null) => (n ? n.h : 0);
const fb = (n: NoB) => altura(n.esq) - altura(n.dir);
const atualiza = (n: NoB) => { n.h = 1 + Math.max(altura(n.esq), altura(n.dir)); };

export class ArvoreBin {
  raiz: NoB | null = null;

  novo(chave: number, pai: NoB | null): NoB {
    const n: NoB = { chave, esq: null, dir: null, pai, h: 1 };
    if (!pai) this.raiz = n;
    else if (chave < pai.chave) pai.esq = n;
    else pai.dir = n;
    return n;
  }

  private troca(velho: NoB, novo: NoB | null) {
    if (!velho.pai) this.raiz = novo;
    else if (velho === velho.pai.esq) velho.pai.esq = novo;
    else velho.pai.dir = novo;
    if (novo) novo.pai = velho.pai;
  }

  /** x desce para a esquerda; o filho direito sobe. */
  rotEsq(x: NoB): NoB {
    const y = x.dir!;
    x.dir = y.esq;
    if (y.esq) y.esq.pai = x;
    this.troca(x, y);
    y.esq = x;
    x.pai = y;
    atualiza(x); atualiza(y);
    return y;
  }

  rotDir(x: NoB): NoB {
    const y = x.esq!;
    x.esq = y.dir;
    if (y.dir) y.dir.pai = x;
    this.troca(x, y);
    y.dir = x;
    x.pai = y;
    atualiza(x); atualiza(y);
    return y;
  }

  /** Tira um nó com no máximo um filho (o filho toma o lugar dele). */
  desliga(n: NoB) { this.troca(n, n.esq ?? n.dir); }

  atualizaAte(n: NoB | null) { for (let a = n; a; a = a.pai) atualiza(a); }

  desenho(titulo: string, dest: Map<NoB, Destaque> = new Map(), nota?: (n: NoB) => string | undefined, ponteiros: [NoB, string][] = []): Desenho {
    const nos: NoArvore[] = [];
    const id = (n: NoB) => `k${n.chave}`;
    const visita = (n: NoB | null) => {
      if (!n) return;
      const no: NoArvore = { id: id(n), valor: String(n.chave), filhos: n.esq || n.dir ? [n.esq ? id(n.esq) : null, n.dir ? id(n.dir) : null] : [] };
      const d = dest.get(n), t = nota?.(n);
      if (d) no.destaque = d;
      if (t) no.nota = t;
      if (n.cor) no.cor = n.cor;
      nos.push(no);
      visita(n.esq); visita(n.dir);
    };
    visita(this.raiz);
    return { tipo: 'arvore', titulo, binaria: true, nos, raizes: this.raiz ? [id(this.raiz)] : [], ponteiros: ponteiros.map(([n, rotulo]) => ({ no: id(n), rotulo })) };
  }
}

const preOrdem = (n: NoB | null): number[] => (n ? [n.chave, ...preOrdem(n.esq), ...preOrdem(n.dir)] : []);
const ENTRADA_CHAVES = { tipo: 'vetor' as const, min: 1, max: 99, tamanhoMin: 1, tamanhoMax: 12 };

/** Desce da raiz comparando, como na inserção de qualquer árvore de busca; devolve o pai do novo nó (ou o nó igual). */
function* desce(a: ArvoreBin, k: number, foto: (linha: string, explicacao: string, dest: Map<NoB, Destaque>, p?: NoB) => Passo): Generator<Passo, { pai: NoB | null; igual: NoB | null }> {
  let p = a.raiz, pai: NoB | null = null;
  while (p) {
    if (k === p.chave) return { pai, igual: p };
    yield foto('compara', `${k} ${k < p.chave ? '<' : '>'} ${p.chave}: vai para a ${k < p.chave ? 'esquerda' : 'direita'}.`, new Map([[p, 'comparando']]), p);
    pai = p;
    p = k < p.chave ? p.esq : p.dir;
  }
  return { pai, igual: null };
}

// ---------------------------------------------------------------- percursos

const PERCURSOS = ['pré-ordem', 'em ordem', 'pós-ordem', 'em nível'];

export const percursos: Visualizacao = {
  id: 'percursos',
  grupo: GRUPO,
  titulo: 'Percursos em árvore binária',
  resumo: 'Pré-ordem (raiz, esquerda, direita), em ordem (esquerda, raiz, direita), pós-ordem (esquerda, direita, raiz) e em nível (com uma fila).',
  entrada: { ...ENTRADA_CHAVES, padrao: [50, 30, 70, 20, 40, 60, 80, 35], escolha: { rotulo: 'Percurso', opcoes: PERCURSOS } },
  codigos: {
    pseudocodigo: `procedimento percorre(no)              ⟦chama⟧
inicio
   se no = nulo entao retorne          ⟦nulo⟧
   visita(no)   // pré-ordem           ⟦pre⟧
   percorre(no.esq)                    ⟦esq⟧
   visita(no)   // em ordem            ⟦em⟧
   percorre(no.dir)                    ⟦dir⟧
   visita(no)   // pós-ordem           ⟦pos⟧
fimprocedimento                        ⟦fim⟧
procedimento emNivel(raiz)
inicio
   enfileira(raiz)                     ⟦fila⟧
   enquanto fila nao vazia faca        ⟦fila⟧
      no <- desenfileira()             ⟦tira⟧
      visita(no)                       ⟦tira⟧
      enfileira os filhos de no        ⟦poe⟧
   fimenquanto
fimprocedimento`,
    c: `void percorre(No *no) {                ⟦chama⟧
    if (no == NULL) return;            ⟦nulo⟧
    visita(no);   /* pré-ordem */      ⟦pre⟧
    percorre(no->esq);                 ⟦esq⟧
    visita(no);   /* em ordem */       ⟦em⟧
    percorre(no->dir);                 ⟦dir⟧
    visita(no);   /* pós-ordem */      ⟦pos⟧
}                                      ⟦fim⟧
void em_nivel(No *raiz) {
    enfileira(raiz);                   ⟦fila⟧
    while (!fila_vazia()) {            ⟦fila⟧
        No *no = desenfileira();       ⟦tira⟧
        visita(no);                    ⟦tira⟧
        if (no->esq) enfileira(no->esq);   ⟦poe⟧
        if (no->dir) enfileira(no->dir);   ⟦poe⟧
    }
}`,
    python: `def percorre(no):                      ⟦chama⟧
    if no is None:                     ⟦nulo⟧
        return
    visita(no)    # pré-ordem          ⟦pre⟧
    percorre(no.esq)                   ⟦esq⟧
    visita(no)    # em ordem           ⟦em⟧
    percorre(no.dir)                   ⟦dir⟧
    visita(no)    # pós-ordem          ⟦pos,fim⟧

def em_nivel(raiz):
    fila = deque([raiz])               ⟦fila⟧
    while fila:                        ⟦fila⟧
        no = fila.popleft()            ⟦tira⟧
        visita(no)                     ⟦tira⟧
        for f in (no.esq, no.dir):     ⟦poe⟧
            if f: fila.append(f)       ⟦poe⟧`,
    csharp: `static void Percorre(No? no)           ⟦chama⟧
{
    if (no == null) return;            ⟦nulo⟧
    Visita(no);   // pré-ordem         ⟦pre⟧
    Percorre(no.Esq);                  ⟦esq⟧
    Visita(no);   // em ordem          ⟦em⟧
    Percorre(no.Dir);                  ⟦dir⟧
    Visita(no);   // pós-ordem         ⟦pos⟧
}                                      ⟦fim⟧
static void EmNivel(No raiz)
{
    var fila = new Queue<No>();
    fila.Enqueue(raiz);                ⟦fila⟧
    while (fila.Count > 0)             ⟦fila⟧
    {
        var no = fila.Dequeue();       ⟦tira⟧
        Visita(no);                    ⟦tira⟧
        if (no.Esq != null) fila.Enqueue(no.Esq);   ⟦poe⟧
        if (no.Dir != null) fila.Enqueue(no.Dir);   ⟦poe⟧
    }
}`,
  },
  *passos(e) {
    const a = new ArvoreBin();
    for (const k of e.vetor ?? []) {
      let p = a.raiz, pai: NoB | null = null;
      while (p && p.chave !== k) { pai = p; p = k < p.chave ? p.esq : p.dir; }
      if (!p) a.novo(k, pai);
    }
    const modo = e.escolha ?? 0;
    const visitados: number[] = [];
    const feitos = new Set<NoB>();
    const pilha: string[] = [];
    const fila: NoB[] = [];
    const foto = (linha: string, explicacao: string, atual: NoB | null, extra: Partial<Passo> = {}): Passo => {
      const dest = new Map<NoB, Destaque>([...feitos].map((n) => [n, 'ok']));
      if (atual) dest.set(atual, 'atual');
      return {
        desenhos: [
          { tipo: 'vetor', modo: 'caixas', titulo: `Visitados (${PERCURSOS[modo]})`, valores: [...visitados] },
          a.desenho('Árvore (montada inserindo o vetor numa árvore de busca)', dest),
          modo === 3 ? { tipo: 'fila', titulo: 'Fila', itens: fila.map((n) => String(n.chave)) } : { tipo: 'pilha', titulo: 'Pilha de chamadas', itens: [...pilha], destaque: 'atual' },
        ],
        linha, explicacao, ...extra,
      };
    };
    const visita = (n: NoB, linha: string): Passo => {
      visitados.push(n.chave);
      feitos.add(n);
      return foto(linha, `Visita ${n.chave}.`, n, { marco: `visita ${visitados.length}` });
    };
    function* rec(n: NoB | null, lado: string): Generator<Passo, void> {
      if (!n) { yield foto('nulo', `Filho ${lado} vazio (nulo): volta.`, null); return; }
      pilha.push(`percorre(${n.chave})`);
      yield foto('chama', `percorre(${n.chave}).`, n);
      if (modo === 0) yield visita(n, 'pre');
      yield foto('esq', `Desce para a esquerda de ${n.chave}.`, n);
      yield* rec(n.esq, 'esquerdo');
      if (modo === 1) yield visita(n, 'em');
      yield foto('dir', `Desce para a direita de ${n.chave}.`, n);
      yield* rec(n.dir, 'direito');
      if (modo === 2) yield visita(n, 'pos');
      pilha.pop();
    }
    if (modo < 3) yield* rec(a.raiz, '');
    else if (a.raiz) {
      fila.push(a.raiz);
      yield foto('fila', `A fila começa com a raiz ${a.raiz.chave}.`, a.raiz);
      while (fila.length) {
        const n = fila.shift()!;
        yield visita(n, 'tira');
        for (const f of [n.esq, n.dir]) if (f) fila.push(f);
        yield foto('poe', n.esq || n.dir ? `Os filhos de ${n.chave} entram no fim da fila.` : `${n.chave} não tem filhos.`, n);
      }
    }
    yield foto('fim', `${PERCURSOS[modo]}: ${visitados.join(' ')}.`, null);
  },
};

// ---------------------------------------------------------------- árvore binária de busca

const OPERACOES_ABB = ['buscar', 'remover'];

export const abb: Visualizacao = {
  id: 'abb',
  grupo: GRUPO,
  titulo: 'Árvore binária de busca',
  resumo: 'Menores à esquerda, maiores à direita: busca, inserção e remoção descem um caminho, O(altura).',
  entrada: { ...ENTRADA_CHAVES, padrao: [50, 30, 70, 20, 40, 60, 80, 35, 45], extra: { rotulo: 'Depois, x =', padrao: 30 }, escolha: { rotulo: 'Operação com x', opcoes: OPERACOES_ABB } },
  codigos: {
    pseudocodigo: `funcao insere(no, k): no                      ⟦compara⟧
inicio
   se no = nulo entao retorne novoNo(k)        ⟦cria⟧
   se k < no.chave entao no.esq <- insere(no.esq, k)
   senao no.dir <- insere(no.dir, k)           ⟦compara⟧
   retorne no
fimfuncao
funcao remove(no, k): no
inicio
   ... desce como na busca até achar k         ⟦compara,achou⟧
   se no tem 0 ou 1 filho entao
      retorne o filho (ou nulo)                ⟦remove⟧
   s <- menor da subárvore direita             ⟦sucessor⟧
   no.chave <- s.chave                         ⟦sucessor⟧
   no.dir <- remove(no.dir, s.chave)           ⟦remove⟧
   retorne no
fimfuncao`,
    c: `No *insere(No *no, int k) {                      ⟦compara⟧
    if (no == NULL) return novo_no(k);           ⟦cria⟧
    if (k < no->chave) no->esq = insere(no->esq, k);
    else no->dir = insere(no->dir, k);           ⟦compara⟧
    return no;
}
No *remove_(No *no, int k) {
    if (k < no->chave) no->esq = remove_(no->esq, k);      ⟦compara⟧
    else if (k > no->chave) no->dir = remove_(no->dir, k);
    else {                                                 ⟦achou⟧
        if (no->esq == NULL || no->dir == NULL) {          ⟦remove⟧
            No *f = no->esq ? no->esq : no->dir;
            free(no);
            return f;
        }
        No *s = no->dir;
        while (s->esq) s = s->esq;                         ⟦sucessor⟧
        no->chave = s->chave;                              ⟦sucessor⟧
        no->dir = remove_(no->dir, s->chave);              ⟦remove⟧
    }
    return no;
}`,
    python: `def insere(no, k):                             ⟦compara⟧
    if no is None:
        return No(k)                           ⟦cria⟧
    if k < no.chave:
        no.esq = insere(no.esq, k)
    else:
        no.dir = insere(no.dir, k)             ⟦compara⟧
    return no

def remove(no, k):
    if k < no.chave:                           ⟦compara⟧
        no.esq = remove(no.esq, k)
    elif k > no.chave:
        no.dir = remove(no.dir, k)
    else:                                      ⟦achou⟧
        if no.esq is None or no.dir is None:   ⟦remove⟧
            return no.esq or no.dir
        s = no.dir
        while s.esq:                           ⟦sucessor⟧
            s = s.esq
        no.chave = s.chave                     ⟦sucessor⟧
        no.dir = remove(no.dir, s.chave)       ⟦remove⟧
    return no`,
    csharp: `static No Insere(No? no, int k)                ⟦compara⟧
{
    if (no == null) return new No(k);          ⟦cria⟧
    if (k < no.Chave) no.Esq = Insere(no.Esq, k);
    else no.Dir = Insere(no.Dir, k);           ⟦compara⟧
    return no;
}
static No? Remove(No no, int k)
{
    if (k < no.Chave) no.Esq = Remove(no.Esq!, k);       ⟦compara⟧
    else if (k > no.Chave) no.Dir = Remove(no.Dir!, k);
    else                                                 ⟦achou⟧
    {
        if (no.Esq == null || no.Dir == null)            ⟦remove⟧
            return no.Esq ?? no.Dir;
        var s = no.Dir;
        while (s.Esq != null) s = s.Esq;                 ⟦sucessor⟧
        no.Chave = s.Chave;                              ⟦sucessor⟧
        no.Dir = Remove(no.Dir, s.Chave);                ⟦remove⟧
    }
    return no;
}`,
  },
  *passos(e) {
    const a = new ArvoreBin();
    const foto = (linha: string, explicacao: string, dest: Map<NoB, Destaque> = new Map(), p?: NoB, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [a.desenho('Árvore binária de busca', dest, undefined, p ? [[p, 'p']] : [])],
      linha, explicacao, variaveis: { altura: altura(a.raiz) }, ...extra,
    });
    const recalc = (n: NoB | null): number => (n ? (n.h = 1 + Math.max(recalc(n.esq), recalc(n.dir))) : 0);
    for (const [idx, k] of (e.vetor ?? []).entries()) {
      const { pai, igual } = yield* desce(a, k, foto);
      if (igual) { yield foto('compara', `${k} já está na árvore: não insere de novo.`, new Map([[igual, 'encontrado']]), igual, { marco: `inserção ${idx + 1}` }); continue; }
      const n = a.novo(k, pai);
      recalc(a.raiz);
      yield foto('cria', pai ? `Lugar vazio à ${k < pai.chave ? 'esquerda' : 'direita'} de ${pai.chave}: ${k} entra ali.` : `Árvore vazia: ${k} vira a raiz.`, new Map([[n, 'ok']]), n, { marco: `inserção ${idx + 1}` });
    }
    const x = e.extra ?? 30;
    const op = e.escolha ?? 0;
    yield foto('compara', `Agora: ${OPERACOES_ABB[op]} ${x}.`);
    let p = a.raiz, comparacoes = 0;
    while (p && p.chave !== x) {
      comparacoes++;
      yield foto('compara', `${x} ${x < p.chave ? '<' : '>'} ${p.chave}: ${x < p.chave ? 'esquerda' : 'direita'}.`, new Map([[p, 'comparando']]), p, { contadores: { 'comparações': comparacoes } });
      p = x < p.chave ? p.esq : p.dir;
    }
    if (!p) { yield foto('compara', `Chegou a um lugar vazio: ${x} não está na árvore.`, new Map(), undefined, { marco: OPERACOES_ABB[op]!, contadores: { 'comparações': comparacoes } }); return; }
    comparacoes++;
    yield foto('achou', `Achou ${x} com ${comparacoes} comparações.`, new Map([[p, 'encontrado']]), p, { contadores: { 'comparações': comparacoes }, ...(op === 0 ? { marco: 'buscar' } : {}) });
    if (op === 0) return;
    if (p.esq && p.dir) {
      let s = p.dir;
      while (s.esq) s = s.esq;
      yield foto('sucessor', `${x} tem dois filhos: o sucessor (menor da subárvore direita) é ${s.chave}.`, new Map([[p, 'trocando'], [s, 'comparando']]), s);
      const chave = s.chave;
      a.desliga(s);
      p.chave = chave;
      recalc(a.raiz);
      yield foto('sucessor', `${chave} sobe para o lugar de ${x}; o nó de onde ele saiu (que tinha no máximo um filho) é tirado.`, new Map([[p, 'ok']]), p, { marco: 'remover' });
    } else {
      const f = p.esq ?? p.dir;
      a.desliga(p);
      recalc(a.raiz);
      yield foto('remove', f ? `${x} tinha um filho só: ${f.chave} sobe para o lugar dele.` : `${x} era folha: só sai.`, f ? new Map([[f, 'ok']]) : new Map(), undefined, { marco: 'remover' });
    }
    yield foto('fim', `Pré-ordem: ${preOrdem(a.raiz).join(' ')}.`);
  },
};

// ---------------------------------------------------------------- AVL

export const avl: Visualizacao = {
  id: 'avl',
  grupo: GRUPO,
  titulo: 'Árvore AVL (rotações)',
  resumo: 'Árvore de busca em que as alturas das subárvores de cada nó diferem em no máximo 1; rotações consertam depois de inserir.',
  entrada: { ...ENTRADA_CHAVES, padrao: [10, 20, 30, 25, 28, 5, 4] },
  codigos: {
    pseudocodigo: `funcao insere(no, k): no                              ⟦compara⟧
inicio
   se no = nulo entao retorne novoNo(k)                ⟦cria⟧
   se k < no.chave entao no.esq <- insere(no.esq, k)
   senao no.dir <- insere(no.dir, k)                   ⟦compara⟧
   no.h <- 1 + max(altura(no.esq), altura(no.dir))     ⟦altura⟧
   fb <- altura(no.esq) - altura(no.dir)               ⟦altura⟧
   se fb > 1 e k > no.esq.chave entao no.esq <- rotEsq(no.esq)    ⟦dupla⟧
   se fb > 1 entao retorne rotDir(no)                  ⟦rotacao⟧
   se fb < -1 e k < no.dir.chave entao no.dir <- rotDir(no.dir)   ⟦dupla⟧
   se fb < -1 entao retorne rotEsq(no)                 ⟦rotacao⟧
   retorne no                                          ⟦fim⟧
fimfuncao`,
    c: `No *insere(No *no, int k) {                              ⟦compara⟧
    if (no == NULL) return novo_no(k);                   ⟦cria⟧
    if (k < no->chave) no->esq = insere(no->esq, k);
    else no->dir = insere(no->dir, k);                   ⟦compara⟧
    no->h = 1 + max(h(no->esq), h(no->dir));             ⟦altura⟧
    int fb = h(no->esq) - h(no->dir);                    ⟦altura⟧
    if (fb > 1 && k > no->esq->chave) no->esq = rot_esq(no->esq);   ⟦dupla⟧
    if (fb > 1) return rot_dir(no);                      ⟦rotacao⟧
    if (fb < -1 && k < no->dir->chave) no->dir = rot_dir(no->dir);  ⟦dupla⟧
    if (fb < -1) return rot_esq(no);                     ⟦rotacao⟧
    return no;                                           ⟦fim⟧
}`,
    python: `def insere(no, k):                                       ⟦compara⟧
    if no is None:
        return No(k)                                    ⟦cria⟧
    if k < no.chave:
        no.esq = insere(no.esq, k)
    else:
        no.dir = insere(no.dir, k)                      ⟦compara⟧
    no.h = 1 + max(h(no.esq), h(no.dir))                ⟦altura⟧
    fb = h(no.esq) - h(no.dir)                          ⟦altura⟧
    if fb > 1 and k > no.esq.chave:
        no.esq = rot_esq(no.esq)                        ⟦dupla⟧
    if fb > 1:
        return rot_dir(no)                              ⟦rotacao⟧
    if fb < -1 and k < no.dir.chave:
        no.dir = rot_dir(no.dir)                        ⟦dupla⟧
    if fb < -1:
        return rot_esq(no)                              ⟦rotacao⟧
    return no                                           ⟦fim⟧`,
    csharp: `static No Insere(No? no, int k)                          ⟦compara⟧
{
    if (no == null) return new No(k);                    ⟦cria⟧
    if (k < no.Chave) no.Esq = Insere(no.Esq, k);
    else no.Dir = Insere(no.Dir, k);                     ⟦compara⟧
    no.H = 1 + Math.Max(H(no.Esq), H(no.Dir));           ⟦altura⟧
    int fb = H(no.Esq) - H(no.Dir);                      ⟦altura⟧
    if (fb > 1 && k > no.Esq!.Chave) no.Esq = RotEsq(no.Esq);    ⟦dupla⟧
    if (fb > 1) return RotDir(no);                       ⟦rotacao⟧
    if (fb < -1 && k < no.Dir!.Chave) no.Dir = RotDir(no.Dir);   ⟦dupla⟧
    if (fb < -1) return RotEsq(no);                      ⟦rotacao⟧
    return no;                                           ⟦fim⟧
}`,
  },
  *passos(e) {
    const a = new ArvoreBin();
    let rotacoes = 0;
    const nota = (n: NoB) => `fb ${fb(n) > 0 ? '+' : ''}${fb(n)}`;
    const foto = (linha: string, explicacao: string, dest: Map<NoB, Destaque> = new Map(), p?: NoB, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [a.desenho('AVL (fb = altura da esquerda − altura da direita)', dest, nota, p ? [[p, 'p']] : [])],
      linha, explicacao, contadores: { 'rotações': rotacoes }, variaveis: { altura: altura(a.raiz) }, ...extra,
    });
    for (const [idx, k] of (e.vetor ?? []).entries()) {
      const marco = `inserção ${idx + 1}`;
      const { pai, igual } = yield* desce(a, k, foto);
      if (igual) { yield foto('compara', `${k} já está na árvore.`, new Map([[igual, 'encontrado']]), igual, { marco }); continue; }
      const n = a.novo(k, pai);
      yield foto('cria', `${k} entra como folha (fb 0).`, new Map([[n, 'ok']]), n);
      for (let x: NoB | null = n.pai; x; x = x.pai) {
        atualiza(x);
        const f = fb(x);
        if (Math.abs(f) <= 1) { yield foto('altura', `Volta subindo: ${x.chave} fica com altura ${x.h} e fb ${f > 0 ? '+' : ''}${f} — está equilibrado.`, new Map([[x, 'comparando']]), x); continue; }
        const lado = f > 1 ? 'esquerda' : 'direita';
        const filho = f > 1 ? x.esq! : x.dir!;
        const dupla = f > 1 ? k > filho.chave : k < filho.chave;
        yield foto('altura', `${x.chave} ficou com fb ${f > 0 ? '+' : ''}${f}: pendeu para a ${lado}. Caso ${f > 1 ? (dupla ? 'esquerda-direita' : 'esquerda-esquerda') : (dupla ? 'direita-esquerda' : 'direita-direita')}.`, new Map([[x, 'trocando']]), x);
        if (dupla) {
          rotacoes++;
          const r = f > 1 ? a.rotEsq(filho) : a.rotDir(filho);
          yield foto('dupla', `Rotação dupla, 1ª parte: rotação à ${f > 1 ? 'esquerda' : 'direita'} em ${filho.chave} (${r.chave} sobe). Agora o desequilíbrio fica "em linha".`, new Map([[r, 'atual'], [x, 'trocando']]), r);
        }
        rotacoes++;
        const r = f > 1 ? a.rotDir(x) : a.rotEsq(x);
        a.atualizaAte(r.pai);
        yield foto('rotacao', `Rotação à ${f > 1 ? 'direita' : 'esquerda'} em ${x.chave}: ${r.chave} sobe para o lugar dele e ${x.chave} desce. Depois de uma rotação na inserção, a árvore toda fica equilibrada.`, new Map([[r, 'ok']]), r);
        break;
      }
      yield foto('fim', `Inserção de ${k} concluída. Pré-ordem: ${preOrdem(a.raiz).join(' ')}.`, new Map(), undefined, { marco });
    }
  },
};

// ---------------------------------------------------------------- rubro-negra

export const rubroNegra: Visualizacao = {
  id: 'rubro-negra',
  grupo: GRUPO,
  titulo: 'Árvore rubro-negra',
  resumo: 'Raiz preta, vermelho não tem filho vermelho e todo caminho até um nulo tem o mesmo número de pretos: altura ≤ 2·log₂(n + 1).',
  entrada: { ...ENTRADA_CHAVES, padrao: [10, 20, 30, 15, 25, 5, 1] },
  codigos: {
    pseudocodigo: `insere z como numa árvore de busca, vermelho     ⟦compara,cria⟧
enquanto z.pai é vermelho faca                    ⟦laco⟧
   tio <- irmão do pai de z
   se tio é vermelho entao                        ⟦recolore⟧
      pai e tio ficam pretos, avô fica vermelho   ⟦recolore⟧
      z <- avô                                    ⟦recolore⟧
   senao
      se z, pai e avô formam um "joelho" entao    ⟦joelho⟧
         z <- pai; gira z para endireitar         ⟦joelho⟧
      pai fica preto, avô fica vermelho           ⟦linha⟧
      gira o avô para o outro lado                ⟦linha⟧
   fimse
fimenquanto
raiz fica preta                                   ⟦raiz⟧`,
    c: `void conserta(No *z) {
    while (z->pai && z->pai->cor == VERMELHO) {                  ⟦laco⟧
        No *avo = z->pai->pai;
        No *tio = (z->pai == avo->esq) ? avo->dir : avo->esq;
        if (tio && tio->cor == VERMELHO) {                       ⟦recolore⟧
            z->pai->cor = tio->cor = PRETO;                      ⟦recolore⟧
            avo->cor = VERMELHO;
            z = avo;                                             ⟦recolore⟧
        } else {
            if (joelho(z)) { z = z->pai; gira(z, para_fora(z)); }   ⟦joelho⟧
            z->pai->cor = PRETO;                                 ⟦linha⟧
            avo->cor = VERMELHO;
            gira(avo, lado_oposto(z));                           ⟦linha⟧
        }
    }
    raiz->cor = PRETO;                                           ⟦raiz⟧
}
/* antes: insere z como numa árvore de busca, VERMELHO */        ⟦compara,cria⟧`,
    python: `def conserta(z):                                   # z entrou vermelho  ⟦compara,cria⟧
    while z.pai and z.pai.cor == VERMELHO:         ⟦laco⟧
        avo = z.pai.pai
        tio = avo.dir if z.pai is avo.esq else avo.esq
        if tio and tio.cor == VERMELHO:            ⟦recolore⟧
            z.pai.cor = tio.cor = PRETO            ⟦recolore⟧
            avo.cor = VERMELHO
            z = avo                                ⟦recolore⟧
        else:
            if joelho(z):                          ⟦joelho⟧
                z = z.pai
                gira(z, para_fora(z))              ⟦joelho⟧
            z.pai.cor = PRETO                      ⟦linha⟧
            avo.cor = VERMELHO
            gira(avo, lado_oposto(z))              ⟦linha⟧
    raiz.cor = PRETO                               ⟦raiz⟧`,
    csharp: `static void Conserta(No z)                                ⟦compara,cria⟧
{
    while (z.Pai != null && z.Pai.Cor == Vermelho)        ⟦laco⟧
    {
        var avo = z.Pai.Pai!;
        var tio = z.Pai == avo.Esq ? avo.Dir : avo.Esq;
        if (tio != null && tio.Cor == Vermelho)           ⟦recolore⟧
        {
            z.Pai.Cor = tio.Cor = Preto;                  ⟦recolore⟧
            avo.Cor = Vermelho;
            z = avo;                                      ⟦recolore⟧
        }
        else
        {
            if (Joelho(z)) { z = z.Pai; Gira(z, ParaFora(z)); }   ⟦joelho⟧
            z.Pai!.Cor = Preto;                           ⟦linha⟧
            avo.Cor = Vermelho;
            Gira(avo, LadoOposto(z));                     ⟦linha⟧
        }
    }
    raiz.Cor = Preto;                                     ⟦raiz⟧
}`,
  },
  *passos(e) {
    const a = new ArvoreBin();
    let rotacoes = 0;
    const foto = (linha: string, explicacao: string, dest: Map<NoB, Destaque> = new Map(), p?: NoB, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [a.desenho('Rubro-negra (V = vermelho, P = preto)', dest, undefined, p ? [[p, 'z']] : [])],
      linha, explicacao, contadores: { 'rotações': rotacoes }, variaveis: { altura: (function h(n: NoB | null): number { return n ? 1 + Math.max(h(n.esq), h(n.dir)) : 0; })(a.raiz) }, ...extra,
    });
    const vermelho = (n: NoB | null) => n?.cor === 'vermelho';
    for (const [idx, k] of (e.vetor ?? []).entries()) {
      const marco = `inserção ${idx + 1}`;
      const { pai, igual } = yield* desce(a, k, foto);
      if (igual) { yield foto('cria', `${k} já está na árvore.`, new Map([[igual, 'encontrado']]), igual, { marco }); continue; }
      let z = a.novo(k, pai);
      z.cor = 'vermelho';
      yield foto('cria', `${k} entra como folha vermelha${pai ? '' : ' (e, como é a raiz, vai ficar preta)'}.`, new Map([[z, 'ok']]), z);
      while (z.pai && vermelho(z.pai)) {
        const p = z.pai, avo = p.pai!;
        const tio = p === avo.esq ? avo.dir : avo.esq;
        yield foto('laco', `${z.chave} e o pai ${p.chave} são vermelhos: viola a regra. O tio é ${tio ? `${tio.chave} (${tio.cor})` : 'nulo (preto)'}.`, new Map([[z, 'trocando'], [p, 'trocando']]), z);
        if (vermelho(tio)) {
          p.cor = 'preto'; tio!.cor = 'preto'; avo.cor = 'vermelho';
          z = avo;
          yield foto('recolore', `Tio vermelho: recolore. ${p.chave} e ${tio!.chave} ficam pretos, o avô ${avo.chave} fica vermelho, e o problema sobe para ele.`, new Map([[avo, 'atual']]), z);
          continue;
        }
        const esquerda = p === avo.esq;
        if (esquerda ? z === p.dir : z === p.esq) {
          rotacoes++;
          const zk = z.chave;
          z = p;
          if (esquerda) a.rotEsq(p); else a.rotDir(p);
          yield foto('joelho', `${zk}, ${p.chave} e ${avo.chave} formam um joelho: rotação à ${esquerda ? 'esquerda' : 'direita'} em ${p.chave} deixa os três em linha.`, new Map([[z.pai!, 'atual']]), z);
        }
        rotacoes++;
        z.pai!.cor = 'preto'; avo.cor = 'vermelho';
        if (esquerda) a.rotDir(avo); else a.rotEsq(avo);
        yield foto('linha', `Em linha: ${z.pai!.chave} fica preto, ${avo.chave} vermelho, e rotação à ${esquerda ? 'direita' : 'esquerda'} no avô. ${z.pai!.chave} sobe.`, new Map([[z.pai!, 'ok']]), z.pai!);
        break;
      }
      if (a.raiz!.cor !== 'preto') {
        a.raiz!.cor = 'preto';
        yield foto('raiz', `A raiz ${a.raiz!.chave} fica preta.`, new Map([[a.raiz!, 'ok']]));
      }
      yield foto('raiz', `Inserção de ${k} concluída.`, new Map(), undefined, { marco });
    }
  },
};

// ---------------------------------------------------------------- B-tree (grau mínimo t = 2: de 1 a 3 chaves por nó)

interface NoBT { id: string; chaves: number[]; filhos: NoBT[] }

export const bTree: Visualizacao = {
  id: 'b-tree',
  grupo: GRUPO,
  titulo: 'B-tree (t = 2)',
  resumo: 'Nós com várias chaves e todas as folhas no mesmo nível. Na descida, um nó cheio (3 chaves) é dividido: a chave do meio sobe.',
  entrada: { ...ENTRADA_CHAVES, tamanhoMax: 16, padrao: [10, 20, 5, 6, 12, 30, 7, 17, 3, 25] },
  codigos: {
    pseudocodigo: `procedimento insere(k)
inicio
   se raiz cheia entao divide a raiz (a árvore cresce em cima)   ⟦raiz⟧
   x <- raiz
   enquanto x nao é folha faca                                   ⟦desce⟧
      f <- filho de x onde k deve ficar                          ⟦desce⟧
      se f cheio entao divide f (a chave do meio sobe para x)    ⟦divide⟧
      x <- o filho certo depois da divisão                       ⟦desce⟧
   fimenquanto
   põe k em x, em ordem                                          ⟦folha⟧
fimprocedimento`,
    c: `void insere(int k) {
    if (raiz->n == 3) raiz = divide_raiz(raiz);              ⟦raiz⟧
    No *x = raiz;
    while (!x->folha) {                                      ⟦desce⟧
        int i = 0;
        while (i < x->n && k > x->chave[i]) i++;             ⟦desce⟧
        if (x->filho[i]->n == 3) {                           ⟦divide⟧
            divide(x, i);                                    ⟦divide⟧
            if (k > x->chave[i]) i++;
        }
        x = x->filho[i];                                     ⟦desce⟧
    }
    poe_em_ordem(x, k);                                      ⟦folha⟧
}`,
    python: `def insere(k):
    global raiz
    if len(raiz.chaves) == 3:                      ⟦raiz⟧
        raiz = divide_raiz(raiz)
    x = raiz
    while x.filhos:                                ⟦desce⟧
        i = bisect_left(x.chaves, k)               ⟦desce⟧
        if len(x.filhos[i].chaves) == 3:           ⟦divide⟧
            divide(x, i)                           ⟦divide⟧
            if k > x.chaves[i]:
                i += 1
        x = x.filhos[i]                            ⟦desce⟧
    insort(x.chaves, k)                            ⟦folha⟧`,
    csharp: `static void Insere(int k)
{
    if (raiz.Chaves.Count == 3) raiz = DivideRaiz(raiz);     ⟦raiz⟧
    var x = raiz;
    while (x.Filhos.Count > 0)                               ⟦desce⟧
    {
        int i = 0;
        while (i < x.Chaves.Count && k > x.Chaves[i]) i++;   ⟦desce⟧
        if (x.Filhos[i].Chaves.Count == 3)                   ⟦divide⟧
        {
            Divide(x, i);                                    ⟦divide⟧
            if (k > x.Chaves[i]) i++;
        }
        x = x.Filhos[i];                                     ⟦desce⟧
    }
    x.Chaves.Insert(PosicaoEmOrdem(x, k), k);                ⟦folha⟧
}`,
  },
  *passos(e) {
    let cont = 0;
    const novo = (chaves: number[], filhos: NoBT[] = []): NoBT => ({ id: `b${cont++}`, chaves, filhos });
    let raiz = novo([]);
    let divisoes = 0;
    const foto = (linha: string, explicacao: string, dest: Map<NoBT, Destaque> = new Map(), extra: Partial<Passo> = {}): Passo => {
      const nos: NoArvore[] = [];
      const visita = (n: NoBT) => {
        const no: NoArvore = { id: n.id, valor: n.chaves.join(' ') || '∅', filhos: n.filhos.map((f) => f.id) };
        const d = dest.get(n);
        if (d) no.destaque = d;
        nos.push(no);
        n.filhos.forEach(visita);
      };
      visita(raiz);
      let h = 0;
      for (let x = raiz; x.filhos.length; x = x.filhos[0]!) h++;
      return { desenhos: [{ tipo: 'arvore', titulo: 'B-tree de grau mínimo 2 (até 3 chaves por nó)', nos, raizes: [raiz.id] }], linha, explicacao, contadores: { 'divisões': divisoes }, variaveis: { altura: h + 1 }, ...extra };
    };
    const divide = (x: NoBT, i: number) => {
      const y = x.filhos[i]!;
      const z = novo(y.chaves.slice(2), y.filhos.slice(2));
      const meio = y.chaves[1]!;
      y.chaves = y.chaves.slice(0, 1);
      y.filhos = y.filhos.slice(0, 2);
      x.chaves.splice(i, 0, meio);
      x.filhos.splice(i + 1, 0, z);
      divisoes++;
      return { y, z, meio };
    };
    const existe = (n: NoBT, k: number): boolean => n.chaves.includes(k) || n.filhos.some((f) => existe(f, k));
    for (const [idx, k] of (e.vetor ?? []).entries()) {
      const marco = `inserção ${idx + 1}`;
      if (existe(raiz, k)) { yield foto('desce', `${k} já está na árvore.`, new Map(), { marco }); continue; }
      if (raiz.chaves.length === 3) {
        const velha = raiz;
        raiz = novo([], [velha]);
        const { y, z, meio } = divide(raiz, 0);
        yield foto('raiz', `A raiz está cheia: divide. ${meio} sobe e vira a nova raiz; a árvore cresce para cima (todas as folhas continuam no mesmo nível).`, new Map([[raiz, 'atual'], [y, 'comparando'], [z, 'comparando']]));
      }
      let x = raiz;
      while (x.filhos.length) {
        let i = 0;
        while (i < x.chaves.length && k > x.chaves[i]!) i++;
        yield foto('desce', `${k}: em [${x.chaves.join(' ')}] ele fica no filho ${i}.`, new Map([[x, 'comparando']]));
        if (x.filhos[i]!.chaves.length === 3) {
          const { y, z, meio } = divide(x, i);
          yield foto('divide', `O filho [${[...y.chaves, meio, ...z.chaves].join(' ')}] está cheio: divide antes de descer. ${meio} sobe para o pai.`, new Map([[x, 'atual'], [y, 'comparando'], [z, 'comparando']]));
          if (k > x.chaves[i]!) i++;
        }
        x = x.filhos[i]!;
      }
      x.chaves.push(k);
      x.chaves.sort((p, q) => p - q);
      yield foto('folha', `${k} entra na folha, em ordem: [${x.chaves.join(' ')}].`, new Map([[x, 'ok']]), { marco });
    }
  },
};

// ---------------------------------------------------------------- heap / fila de prioridade

const TIPOS_HEAP = ['mínimo no topo', 'máximo no topo'];

export const heap: Visualizacao = {
  id: 'heap',
  grupo: GRUPO,
  titulo: 'Heap e fila de prioridade',
  resumo: 'Árvore completa guardada num vetor (filhos de i em 2i + 1 e 2i + 2). Inserir sobe; remover o topo desce. O(log n).',
  entrada: { ...ENTRADA_CHAVES, padrao: [42, 17, 30, 8, 25, 12, 5], extra: { rotulo: 'Remoções do topo', padrao: 2 }, escolha: { rotulo: 'Heap de', opcoes: TIPOS_HEAP } },
  codigos: {
    pseudocodigo: `procedimento insere(x)
inicio
   v[n] <- x; i <- n; n <- n + 1                         ⟦insere⟧
   enquanto i > 0 e v[i] tem prioridade sobre v[(i - 1) div 2] faca   ⟦sobe⟧
      troque v[i] e v[(i - 1) div 2]                     ⟦sobe⟧
      i <- (i - 1) div 2
   fimenquanto
fimprocedimento
funcao removeTopo(): inteiro
inicio
   topo <- v[0]; n <- n - 1; v[0] <- v[n]                ⟦remove⟧
   i <- 0
   enquanto algum filho de i tem prioridade sobre v[i] faca   ⟦desce⟧
      troque v[i] com o filho de maior prioridade        ⟦desce⟧
   fimenquanto
   retorne topo
fimfuncao`,
    c: `void insere(int x) {
    int i = n++;
    v[i] = x;                                            ⟦insere⟧
    while (i > 0 && antes(v[i], v[(i - 1) / 2])) {       ⟦sobe⟧
        troca(&v[i], &v[(i - 1) / 2]);                   ⟦sobe⟧
        i = (i - 1) / 2;
    }
}
int remove_topo(void) {
    int topo = v[0];
    v[0] = v[--n];                                       ⟦remove⟧
    for (int i = 0;;) {                                  ⟦desce⟧
        int m = i, e = 2 * i + 1, d = 2 * i + 2;
        if (e < n && antes(v[e], v[m])) m = e;
        if (d < n && antes(v[d], v[m])) m = d;
        if (m == i) break;
        troca(&v[i], &v[m]);                             ⟦desce⟧
        i = m;
    }
    return topo;
}`,
    python: `def insere(x):
    v.append(x)                                          ⟦insere⟧
    i = len(v) - 1
    while i > 0 and antes(v[i], v[(i - 1) // 2]):        ⟦sobe⟧
        v[i], v[(i - 1) // 2] = v[(i - 1) // 2], v[i]    ⟦sobe⟧
        i = (i - 1) // 2

def remove_topo():
    topo = v[0]
    v[0] = v[-1]                                         ⟦remove⟧
    v.pop()
    i = 0
    while True:                                          ⟦desce⟧
        m, e, d = i, 2 * i + 1, 2 * i + 2
        if e < len(v) and antes(v[e], v[m]): m = e
        if d < len(v) and antes(v[d], v[m]): m = d
        if m == i: break
        v[i], v[m] = v[m], v[i]                          ⟦desce⟧
        i = m
    return topo`,
    csharp: `static void Insere(int x)
{
    v.Add(x);                                            ⟦insere⟧
    int i = v.Count - 1;
    while (i > 0 && Antes(v[i], v[(i - 1) / 2]))         ⟦sobe⟧
    {
        (v[i], v[(i - 1) / 2]) = (v[(i - 1) / 2], v[i]); ⟦sobe⟧
        i = (i - 1) / 2;
    }
}
static int RemoveTopo()
{
    int topo = v[0];
    v[0] = v[^1];                                        ⟦remove⟧
    v.RemoveAt(v.Count - 1);
    for (int i = 0; ;)                                   ⟦desce⟧
    {
        int m = i, e = 2 * i + 1, d = 2 * i + 2;
        if (e < v.Count && Antes(v[e], v[m])) m = e;
        if (d < v.Count && Antes(v[d], v[m])) m = d;
        if (m == i) break;
        (v[i], v[m]) = (v[m], v[i]);                     ⟦desce⟧
        i = m;
    }
    return topo;
}`,
  },
  *passos(e) {
    const max = (e.escolha ?? 0) === 1;
    const antes = (p: number, q: number) => (max ? p > q : p < q);
    const v: number[] = [];
    const removidos: number[] = [];
    let trocas = 0;
    const foto = (linha: string, explicacao: string, dest: Record<number, Destaque> = {}, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [
        { tipo: 'vetor', modo: 'caixas', titulo: 'Vetor do heap', valores: [...v], destaques: dest },
        {
          tipo: 'arvore', titulo: `Heap de ${max ? 'máximo' : 'mínimo'} (o número embaixo é o índice)`, raizes: v.length ? ['i0'] : [],
          nos: v.map((x, i) => {
            const no: NoArvore = { id: `i${i}`, valor: String(x), nota: `[${i}]`, filhos: [2 * i + 1, 2 * i + 2].filter((f) => f < v.length).map((f) => `i${f}`) };
            if (no.filhos.length === 1) no.filhos.push(null);
            if (dest[i]) no.destaque = dest[i];
            return no;
          }), binaria: true,
        },
        { tipo: 'vetor', modo: 'caixas', titulo: 'Removidos (em ordem de saída)', valores: [...removidos] },
      ],
      linha, explicacao, contadores: { trocas }, variaveis: { n: v.length }, ...extra,
    });
    for (const [idx, x] of (e.vetor ?? []).entries()) {
      v.push(x);
      let i = v.length - 1;
      yield foto('insere', `Inserir ${x}: entra na primeira vaga, a posição ${i}.`, { [i]: 'atual' });
      while (i > 0 && antes(v[i]!, v[(i - 1) >> 1]!)) {
        const p = (i - 1) >> 1;
        [v[i], v[p]] = [v[p]!, v[i]!];
        trocas++;
        yield foto('sobe', `${x} ${max ? '>' : '<'} ${v[i]} (o pai, na posição ${p}): troca e sobe.`, { [p]: 'trocando', [i]: 'trocando' });
        i = p;
      }
      yield foto('sobe', i > 0 ? `O pai ${v[(i - 1) >> 1]} já tem prioridade: ${x} para na posição ${i}.` : `${x} chegou ao topo.`, { [i]: 'ok' }, { marco: `inserção ${idx + 1}` });
    }
    const r = Math.min(e.extra ?? 0, v.length);
    for (let k = 1; k <= r; k++) {
      const topo = v[0]!;
      const ultimo = v.pop()!;
      removidos.push(topo);
      if (v.length) v[0] = ultimo;
      yield foto('remove', `Remove o topo ${topo}. O último (${ultimo}) vai para a raiz e precisa descer.`, v.length ? { 0: 'atual' } : {});
      let i = 0;
      for (;;) {
        let m = i;
        const esq = 2 * i + 1, dir = 2 * i + 2;
        if (esq < v.length && antes(v[esq]!, v[m]!)) m = esq;
        if (dir < v.length && antes(v[dir]!, v[m]!)) m = dir;
        if (m === i) break;
        [v[i], v[m]] = [v[m]!, v[i]!];
        trocas++;
        yield foto('desce', `O filho ${v[i]} (posição ${m}) tem mais prioridade que ${v[m]}: troca e desce.`, { [i]: 'trocando', [m]: 'trocando' });
        i = m;
      }
      yield foto('desce', `Heap arrumado de novo.`, v.length ? { [i]: 'ok' } : {}, { marco: `remoção ${k}` });
    }
  },
};

// ---------------------------------------------------------------- trie

export const trie: Visualizacao = {
  id: 'trie',
  grupo: GRUPO,
  titulo: 'Trie (árvore de prefixos)',
  resumo: 'Cada aresta é uma letra; palavras com o mesmo prefixo dividem o caminho. Inserir e buscar custam O(tamanho da palavra).',
  entrada: { tipo: 'texto', padrao: 'casa casco caso cama gato gata', rotulo: 'Palavras', ajuda: 'Palavras de a a z separadas por espaço (até 8).', max: 80 },
  codigos: {
    pseudocodigo: `procedimento insere(palavra)
inicio
   no <- raiz                                   ⟦inicio⟧
   para cada letra c de palavra faca            ⟦letra⟧
      se no.filho[c] = nulo entao               ⟦cria⟧
         no.filho[c] <- novoNo()                ⟦cria⟧
      fimse
      no <- no.filho[c]                         ⟦segue⟧
   fimpara
   no.fim <- verdadeiro                         ⟦fim⟧
fimprocedimento`,
    c: `void insere(No *raiz, const char *p) {
    No *no = raiz;                                  ⟦inicio⟧
    for (; *p; p++) {                               ⟦letra⟧
        int c = *p - 'a';
        if (no->filho[c] == NULL)                   ⟦cria⟧
            no->filho[c] = novo_no();               ⟦cria⟧
        no = no->filho[c];                          ⟦segue⟧
    }
    no->fim = 1;                                    ⟦fim⟧
}`,
    python: `def insere(raiz, palavra):
    no = raiz                                       ⟦inicio⟧
    for c in palavra:                               ⟦letra⟧
        if c not in no.filhos:                      ⟦cria⟧
            no.filhos[c] = No()                     ⟦cria⟧
        no = no.filhos[c]                           ⟦segue⟧
    no.fim = True                                   ⟦fim⟧`,
    csharp: `static void Insere(No raiz, string palavra)
{
    var no = raiz;                                  ⟦inicio⟧
    foreach (char c in palavra)                     ⟦letra⟧
    {
        if (!no.Filhos.ContainsKey(c))              ⟦cria⟧
            no.Filhos[c] = new No();                ⟦cria⟧
        no = no.Filhos[c];                          ⟦segue⟧
    }
    no.Fim = true;                                  ⟦fim⟧
}`,
  },
  *passos(e) {
    const palavras = (e.texto ?? '').toLowerCase().split(/\s+/).filter((p) => /^[a-z]{1,12}$/.test(p)).slice(0, 8);
    const filhos = new Map<string, Set<string>>([['', new Set()]]);
    const fins = new Set<string>();
    const foto = (linha: string, explicacao: string, atual: string | null, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [{
        tipo: 'arvore', titulo: 'Trie (contorno duplo = fim de palavra)', raizes: ['p:'],
        nos: [...filhos.keys()].map((pre) => {
          const no: NoArvore = { id: `p:${pre}`, valor: pre ? pre.at(-1)! : '·', filhos: [...filhos.get(pre)!].sort().map((f) => `p:${f}`) };
          if (fins.has(pre)) no.marcado = true;
          if (pre === atual) no.destaque = 'atual';
          else if (atual !== null && atual.startsWith(pre)) no.destaque = 'comparando';
          return no;
        }),
      }],
      linha, explicacao, contadores: { 'nós': filhos.size, palavras: fins.size }, ...extra,
    });
    yield foto('inicio', palavras.length ? `A trie começa só com a raiz.` : 'Nenhuma palavra válida (use letras de a a z).', '');
    for (const [idx, p] of palavras.entries()) {
      let pre = '';
      yield foto('inicio', `Inserir "${p}": começa na raiz.`, pre, { variaveis: { palavra: p } });
      for (const c of p) {
        const prox = pre + c;
        if (!filhos.has(prox)) {
          filhos.set(prox, new Set());
          filhos.get(pre)!.add(prox);
          yield foto('cria', `Não há aresta "${c}" saindo de "${pre || 'raiz'}": cria o nó.`, prox, { variaveis: { palavra: p, c } });
        } else yield foto('segue', `Já existe a aresta "${c}": segue por ela (prefixo "${prox}" compartilhado).`, prox, { variaveis: { palavra: p, c } });
        pre = prox;
      }
      fins.add(pre);
      yield foto('fim', `Marca o nó de "${p}" como fim de palavra.`, pre, { marco: `palavra ${idx + 1}`, variaveis: { palavra: p } });
    }
  },
};

// ---------------------------------------------------------------- union-find

export const unionFind: Visualizacao = {
  id: 'union-find',
  grupo: GRUPO,
  titulo: 'Union-find (conjuntos disjuntos)',
  resumo: 'Cada conjunto é uma árvore e a raiz o representa. União por rank e compressão de caminho: quase O(1) por operação.',
  entrada: { tipo: 'texto', padrao: '0-1 2-3 4-5 1-3 5-6 3-6 7-8', rotulo: 'Uniões', ajuda: 'Pares a-b de elementos de 0 a 9, separados por espaço.', max: 80 },
  codigos: {
    pseudocodigo: `funcao acha(x): inteiro
inicio
   se pai[x] <> x entao                       ⟦acha⟧
      pai[x] <- acha(pai[x])   // compressão  ⟦comprime⟧
   fimse
   retorne pai[x]
fimfuncao
procedimento une(a, b)
inicio
   ra <- acha(a); rb <- acha(b)               ⟦une⟧
   se ra = rb entao retorne                   ⟦mesmo⟧
   se rank[ra] < rank[rb] entao troque ra e rb
   pai[rb] <- ra                              ⟦liga⟧
   se rank[ra] = rank[rb] entao rank[ra] <- rank[ra] + 1   ⟦liga⟧
fimprocedimento`,
    c: `int acha(int x) {
    if (pai[x] != x)                           ⟦acha⟧
        pai[x] = acha(pai[x]);  /* compressão */   ⟦comprime⟧
    return pai[x];
}
void une(int a, int b) {
    int ra = acha(a), rb = acha(b);            ⟦une⟧
    if (ra == rb) return;                      ⟦mesmo⟧
    if (rank_[ra] < rank_[rb]) { int t = ra; ra = rb; rb = t; }
    pai[rb] = ra;                              ⟦liga⟧
    if (rank_[ra] == rank_[rb]) rank_[ra]++;   ⟦liga⟧
}`,
    python: `def acha(x):
    if pai[x] != x:                            ⟦acha⟧
        pai[x] = acha(pai[x])   # compressão   ⟦comprime⟧
    return pai[x]

def une(a, b):
    ra, rb = acha(a), acha(b)                  ⟦une⟧
    if ra == rb:                               ⟦mesmo⟧
        return
    if rank[ra] < rank[rb]:
        ra, rb = rb, ra
    pai[rb] = ra                               ⟦liga⟧
    if rank[ra] == rank[rb]:
        rank[ra] += 1                          ⟦liga⟧`,
    csharp: `static int Acha(int x)
{
    if (pai[x] != x)                           ⟦acha⟧
        pai[x] = Acha(pai[x]);  // compressão  ⟦comprime⟧
    return pai[x];
}
static void Une(int a, int b)
{
    int ra = Acha(a), rb = Acha(b);            ⟦une⟧
    if (ra == rb) return;                      ⟦mesmo⟧
    if (rank[ra] < rank[rb]) (ra, rb) = (rb, ra);
    pai[rb] = ra;                              ⟦liga⟧
    if (rank[ra] == rank[rb]) rank[ra]++;      ⟦liga⟧
}`,
  },
  *passos(e) {
    const pares = (e.texto ?? '').split(/[\s,;]+/).map((t) => /^(\d)-(\d)$/.exec(t)).filter((m): m is RegExpExecArray => !!m).map((m) => [Number(m[1]), Number(m[2])] as const);
    const n = Math.max(2, ...pares.flat().map((x) => x + 1));
    const pai = Array.from({ length: n }, (_, i) => i);
    const rank = Array(n).fill(0);
    let unioes = 0;
    const foto = (linha: string, explicacao: string, dest: Record<number, Destaque> = {}, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [
        { tipo: 'vetor', modo: 'caixas', titulo: 'pai[]', valores: [...pai], destaques: dest },
        {
          tipo: 'arvore', titulo: 'Floresta (cada árvore é um conjunto; rank embaixo das raízes)',
          raizes: pai.flatMap((p, i) => (p === i ? [`e${i}`] : [])),
          nos: pai.map((p, i) => {
            const no: NoArvore = { id: `e${i}`, valor: String(i), filhos: pai.flatMap((q, j) => (q === i && j !== i ? [`e${j}`] : [])) };
            if (p === i) no.nota = `rank ${rank[i]}`;
            if (dest[i]) no.destaque = dest[i];
            return no;
          }),
        },
      ],
      linha, explicacao, contadores: { 'uniões': unioes, conjuntos: pai.filter((p, i) => p === i).length }, ...extra,
    });
    function* acha(x: number): Generator<Passo, number> {
      const caminho = [x];
      while (pai[caminho.at(-1)!] !== caminho.at(-1)) caminho.push(pai[caminho.at(-1)!]!);
      const r = caminho.at(-1)!;
      yield foto('acha', `acha(${x}): sobe ${caminho.join(' → ')}; a raiz é ${r}.`, Object.fromEntries(caminho.map((c) => [c, c === r ? 'encontrado' : 'comparando'])));
      const mudam = caminho.slice(0, -1).filter((c) => pai[c] !== r);
      if (mudam.length) {
        for (const c of mudam) pai[c] = r;
        yield foto('comprime', `Compressão de caminho: ${mudam.join(', ')} passa${mudam.length > 1 ? 'm' : ''} a apontar direto para ${r}.`, Object.fromEntries(mudam.map((c) => [c, 'atual'])));
      }
      return r;
    }
    yield foto('une', `${n} elementos, cada um no próprio conjunto (pai[i] = i).`);
    for (const [k, [a, b]] of pares.entries()) {
      yield foto('une', `une(${a}, ${b}).`, { [a]: 'atual', [b]: 'atual' });
      let ra = yield* acha(a);
      let rb = yield* acha(b);
      if (ra === rb) { yield foto('mesmo', `${a} e ${b} já estão no mesmo conjunto (raiz ${ra}).`, { [ra]: 'encontrado' }, { marco: `união ${k + 1}` }); continue; }
      if (rank[ra] < rank[rb]) [ra, rb] = [rb, ra];
      pai[rb] = ra;
      if (rank[ra] === rank[rb]) rank[ra]++;
      unioes++;
      yield foto('liga', `A raiz de rank menor (ou ${rb}, no empate) fica embaixo: pai[${rb}] = ${ra}.`, { [rb]: 'ok', [ra]: 'ok' }, { marco: `união ${k + 1}` });
    }
  },
};

export const VISUALIZACOES_ARVORES: Visualizacao[] = [percursos, abb, avl, rubroNegra, bTree, heap, trie, unionFind];
