// Estruturas lineares: vetor dinâmico (análise amortizada), listas ligadas (simples, dupla circular com
// sentinela, circular), pilha (parênteses, notação polonesa), fila circular e deque.
import type { Desenho, DesenhoLista, Destaque, Passo, Visualizacao } from '../tipos.ts';

const GRUPO = 'Estruturas lineares';

/** Lê operações como "+3 >9 -7 ?9": [prefixo, número]; os tokens inválidos voltam com número NaN. */
function lerOperacoes(texto: string, prefixos: string[]): { op: string; x: number; token: string }[] {
  return texto.split(/[\s,;]+/).filter(Boolean).map((token) => {
    const op = prefixos.find((p) => token.startsWith(p));
    if (op === undefined) return { op: '?', x: NaN, token };
    const resto = token.slice(op.length);
    return { op, x: resto === '' ? 0 : /^-?\d+$/.test(resto) ? Number(resto) : NaN, token };
  });
}

// ---------------------------------------------------------------- vetor dinâmico

export const vetorDinamico: Visualizacao = {
  id: 'vetor-dinamico',
  grupo: GRUPO,
  titulo: 'Vetor dinâmico (dobrando a capacidade)',
  resumo: 'Quando enche, aloca o dobro e copia tudo. Algumas inserções são caras, mas a média é O(1): análise amortizada.',
  entrada: { tipo: 'numeros', campos: [{ rotulo: 'Inserções', padrao: 17, min: 1, max: 40 }] },
  codigos: {
    pseudocodigo: `procedimento insere(x)
   se tam = cap entao                              ⟦cheio⟧
      se cap = 0 entao cap <- 1 senao cap <- 2 * cap  ⟦dobra⟧
      novo <- vetor com cap posições               ⟦dobra⟧
      copie dados[0..tam - 1] para novo            ⟦dobra⟧
      dados <- novo                                ⟦dobra⟧
   fimse
   dados[tam] <- x                                 ⟦insere⟧
   tam <- tam + 1                                  ⟦insere⟧
fimprocedimento`,
    c: `typedef struct { int *dados; int tam, cap; } Vetor;

void insere(Vetor *v, int x) {
    if (v->tam == v->cap) {                                  ⟦cheio⟧
        v->cap = (v->cap == 0) ? 1 : 2 * v->cap;             ⟦dobra⟧
        v->dados = realloc(v->dados, v->cap * sizeof(int));  ⟦dobra⟧
    }
    v->dados[v->tam++] = x;                                  ⟦insere⟧
}`,
    python: `class Vetor:
    def __init__(self):
        self.dados, self.tam, self.cap = [], 0, 0

    def insere(self, x):
        if self.tam == self.cap:                             ⟦cheio⟧
            self.cap = 1 if self.cap == 0 else 2 * self.cap  ⟦dobra⟧
            novo = [None] * self.cap                         ⟦dobra⟧
            novo[:self.tam] = self.dados[:self.tam]          ⟦dobra⟧
            self.dados = novo                                ⟦dobra⟧
        self.dados[self.tam] = x                             ⟦insere⟧
        self.tam += 1                                        ⟦insere⟧`,
    csharp: `class Vetor
{
    int[] dados = new int[0];
    int tam = 0;

    public void Insere(int x)
    {
        if (tam == dados.Length)                             ⟦cheio⟧
            Array.Resize(ref dados, dados.Length == 0 ? 1 : 2 * dados.Length);  ⟦dobra⟧
        dados[tam++] = x;                                    ⟦insere⟧
    }
}`,
  },
  *passos({ numeros = [17] }) {
    const total = numeros[0] ?? 17;
    let dados: (number | string)[] = [];
    let tam = 0, cap = 0, copias = 0, custoTotal = 0;
    const custos: [number, number][] = [];
    const medias: [number, number][] = [];
    const desenhos = (dest: Record<number, Destaque>): Desenho[] => [
      { tipo: 'vetor', modo: 'caixas', titulo: `dados (tam = ${tam}, cap = ${cap})`, valores: dados, destaques: dest },
      { tipo: 'grafico', titulo: 'Custo de cada inserção', eixoX: 'inserção', eixoY: 'operações', series: [
        { nome: 'custo da inserção', pontos: custos.length ? custos : [[1, 0]], estilo: 'barras' },
        { nome: 'custo médio até aqui', pontos: medias.length ? medias : [[1, 0]] },
      ] },
    ];
    const passo = (linha: string, explicacao: string, dest: Record<number, Destaque> = {}, k?: number, marco?: string): Passo => {
      const p: Passo = { desenhos: desenhos(dest), linha, explicacao, variaveis: { tam, cap, ...(k !== undefined ? { x: k } : {}) }, contadores: { cópias: copias, inserções: custos.length } };
      if (marco) p.marco = marco;
      return p;
    };
    yield passo('cheio', 'Vetor vazio: tam = 0 e cap = 0. Vamos inserir 1, 2, 3, … e contar o trabalho.');
    for (let k = 1; k <= total; k++) {
      let custo = 1;
      if (tam === cap) {
        yield passo('cheio', `Inserir ${k}: tam = cap = ${cap}, não cabe.`, {}, k);
        const nova = cap === 0 ? 1 : 2 * cap;
        const dest: Record<number, Destaque> = {};
        for (let i = 0; i < tam; i++) dest[i] = 'trocando';
        dados = [...dados.slice(0, tam), ...Array(nova - tam).fill('')];
        cap = nova;
        copias += tam;
        custo += tam;
        yield passo('dobra', `Aloca ${nova} posições e copia os ${tam} elementos: ${tam} cópias de uma vez.`, dest, k);
      }
      dados[tam] = k;
      tam++;
      custoTotal += custo;
      custos.push([k, custo]);
      medias.push([k, Number((custoTotal / k).toFixed(2))]);
      yield passo('insere', `dados[${tam - 1}] = ${k}. Custo desta inserção: ${custo}. Média até agora: ${(custoTotal / k).toFixed(2)} operações por inserção.`, { [tam - 1]: 'atual' }, k, `inserção ${k}`);
    }
    yield passo('insere', `Total: ${custoTotal} operações para ${total} inserções (${copias} cópias). As cópias somam 1 + 2 + 4 + … < 2n, então o custo médio fica abaixo de 3: O(1) amortizado. Se a capacidade crescesse de 1 em 1, seriam ~n²/2 cópias.`);
  },
};

// ---------------------------------------------------------------- lista simples

export const listaSimples: Visualizacao = {
  id: 'lista-simples',
  grupo: GRUPO,
  titulo: 'Lista ligada simples',
  resumo: 'Inserir no início é O(1); no fim ou buscar exige andar nó por nó: O(n).',
  entrada: { tipo: 'texto', padrao: '+3 +7 >9 ?9 -7 -4', rotulo: 'Operações', ajuda: '+x insere no início, >x insere no fim, -x remove x, ?x busca x', max: 60 },
  codigos: {
    pseudocodigo: `// insere no início
novo <- novo nó com valor x                      ⟦novo⟧
novo.prox <- inicio                              ⟦liga⟧
inicio <- novo                                   ⟦inicio⟧
// insere no fim
se inicio = nulo entao inicio <- novo            ⟦vazia⟧
senao
   p <- inicio                                   ⟦anda⟧
   enquanto p.prox <> nulo faca p <- p.prox      ⟦anda⟧
   p.prox <- novo                                ⟦liga_fim⟧
fimse
// busca x
p <- inicio                                      ⟦busca⟧
enquanto (p <> nulo) e (p.valor <> x) faca p <- p.prox  ⟦busca⟧
// remove x
ant <- nulo; p <- inicio                         ⟦rem_anda⟧
enquanto (p <> nulo) e (p.valor <> x) faca       ⟦rem_anda⟧
   ant <- p; p <- p.prox                         ⟦rem_anda⟧
fimenquanto
se p = nulo entao retorne    // não achou        ⟦rem_nao⟧
se ant = nulo entao inicio <- p.prox             ⟦rem_liga⟧
senao ant.prox <- p.prox                         ⟦rem_liga⟧
libere p                                         ⟦rem_free⟧`,
    c: `No *insere_inicio(No *ini, int x) {
    No *novo = malloc(sizeof(No));               ⟦novo⟧
    novo->valor = x;                             ⟦novo⟧
    novo->prox = ini;                            ⟦liga⟧
    return novo;                                 ⟦inicio⟧
}

No *insere_fim(No *ini, int x) {
    No *novo = malloc(sizeof(No));               ⟦novo⟧
    novo->valor = x; novo->prox = NULL;          ⟦novo⟧
    if (ini == NULL) return novo;                ⟦vazia⟧
    No *p = ini;                                 ⟦anda⟧
    while (p->prox != NULL) p = p->prox;         ⟦anda⟧
    p->prox = novo;                              ⟦liga_fim⟧
    return ini;                                  ⟦liga_fim⟧
}

No *busca(No *ini, int x) {
    No *p = ini;                                 ⟦busca⟧
    while (p != NULL && p->valor != x) p = p->prox;  ⟦busca⟧
    return p;                                    ⟦busca⟧
}

No *remove_valor(No *ini, int x) {
    No *ant = NULL, *p = ini;                    ⟦rem_anda⟧
    while (p != NULL && p->valor != x) {         ⟦rem_anda⟧
        ant = p; p = p->prox;                    ⟦rem_anda⟧
    }
    if (p == NULL) return ini;  /* não achou */  ⟦rem_nao⟧
    if (ant == NULL) ini = p->prox;              ⟦rem_liga⟧
    else ant->prox = p->prox;                    ⟦rem_liga⟧
    free(p);                                     ⟦rem_free⟧
    return ini;                                  ⟦rem_free⟧
}`,
    python: `class No:
    def __init__(self, valor, prox=None):
        self.valor, self.prox = valor, prox

def insere_inicio(ini, x):
    novo = No(x)                                 ⟦novo⟧
    novo.prox = ini                              ⟦liga⟧
    return novo                                  ⟦inicio⟧

def insere_fim(ini, x):
    novo = No(x)                                 ⟦novo⟧
    if ini is None: return novo                  ⟦vazia⟧
    p = ini                                      ⟦anda⟧
    while p.prox is not None: p = p.prox         ⟦anda⟧
    p.prox = novo                                ⟦liga_fim⟧
    return ini                                   ⟦liga_fim⟧

def busca(ini, x):
    p = ini                                      ⟦busca⟧
    while p is not None and p.valor != x: p = p.prox  ⟦busca⟧
    return p                                     ⟦busca⟧

def remove_valor(ini, x):
    ant, p = None, ini                           ⟦rem_anda⟧
    while p is not None and p.valor != x:        ⟦rem_anda⟧
        ant, p = p, p.prox                       ⟦rem_anda⟧
    if p is None: return ini   # não achou       ⟦rem_nao⟧
    if ant is None: ini = p.prox                 ⟦rem_liga⟧
    else: ant.prox = p.prox                      ⟦rem_liga⟧
    return ini   # o coletor de lixo libera p    ⟦rem_free⟧`,
    csharp: `class No { public int Valor; public No? Prox; }

static No InsereInicio(No? ini, int x)
{
    var novo = new No { Valor = x };             ⟦novo⟧
    novo.Prox = ini;                             ⟦liga⟧
    return novo;                                 ⟦inicio⟧
}

static No InsereFim(No? ini, int x)
{
    var novo = new No { Valor = x };             ⟦novo⟧
    if (ini == null) return novo;                ⟦vazia⟧
    No p = ini;                                  ⟦anda⟧
    while (p.Prox != null) p = p.Prox;           ⟦anda⟧
    p.Prox = novo;                               ⟦liga_fim⟧
    return ini;                                  ⟦liga_fim⟧
}

static No? Busca(No? ini, int x)
{
    No? p = ini;                                 ⟦busca⟧
    while (p != null && p.Valor != x) p = p.Prox;  ⟦busca⟧
    return p;                                    ⟦busca⟧
}

static No? RemoveValor(No? ini, int x)
{
    No? ant = null, p = ini;                     ⟦rem_anda⟧
    while (p != null && p.Valor != x)            ⟦rem_anda⟧
    { ant = p; p = p.Prox; }                     ⟦rem_anda⟧
    if (p == null) return ini;  // não achou     ⟦rem_nao⟧
    if (ant == null) ini = p.Prox;               ⟦rem_liga⟧
    else ant.Prox = p.Prox;                      ⟦rem_liga⟧
    return ini;  // o coletor de lixo libera p   ⟦rem_free⟧
}`,
  },
  *passos({ texto = '' }) {
    type No = { id: string; valor: number };
    let lista: No[] = [];
    let nId = 0, acessos = 0, k = 0;
    const desenho = (extra: Partial<DesenhoLista> = {}, dest: Record<string, Destaque> = {}): DesenhoLista => ({
      tipo: 'lista', nos: lista.map((n) => ({ id: n.id, valor: String(n.valor), ...(dest[n.id] ? { destaque: dest[n.id]! } : {}) })),
      ...extra, ponteiros: [{ rotulo: 'inicio', no: lista[0]?.id ?? null }, ...(extra.ponteiros ?? [])],
    });
    const passo = (linha: string, explicacao: string, d: DesenhoLista = desenho(), marco?: string): Passo => {
      const p: Passo = { desenhos: [d], linha, explicacao, variaveis: { tamanho: lista.length }, contadores: { 'nós visitados': acessos } };
      if (marco) p.marco = marco;
      return p;
    };
    yield passo('inicio', 'Lista vazia: inicio = NULL.');
    for (const { op, x, token } of lerOperacoes(texto, ['+', '>', '-', '?'])) {
      if (!Number.isFinite(x)) { yield passo('inicio', `"${token}" não é uma operação válida (use +x, >x, -x ou ?x): ignorada.`); continue; }
      k++;
      if (op === '+' || op === '>') {
        const novo = { id: `n${++nId}`, valor: x };
        yield passo('novo', `Cria um nó com ${x} (ainda solto, fora da lista).`, desenho({ soltos: [{ id: novo.id, valor: String(x), proximo: null, destaque: 'atual' }], ponteiros: [{ rotulo: 'novo', no: novo.id }] }));
        if (op === '+') {
          yield passo('liga', `novo->prox = inicio: o nó novo aponta para ${lista[0] ? `o ${lista[0].valor}` : 'NULL'}.`, desenho({ soltos: [{ id: novo.id, valor: String(x), proximo: lista[0]?.id ?? null, destaque: 'atual' }], ponteiros: [{ rotulo: 'novo', no: novo.id }] }));
          lista = [novo, ...lista];
          yield passo('inicio', `inicio = novo. Inserir no início é O(1): não depende do tamanho da lista.`, desenho({}, { [novo.id]: 'ok' }), `operação ${k}`);
        } else {
          if (!lista.length) {
            lista = [novo];
            yield passo('vazia', 'A lista estava vazia: o nó novo é o primeiro.', desenho({}, { [novo.id]: 'ok' }), `operação ${k}`);
            continue;
          }
          for (let i = 0; i < lista.length; i++) {
            acessos++;
            const ultimo = i === lista.length - 1;
            yield passo('anda', ultimo ? `p->prox é NULL: p está no último nó (${lista[i]!.valor}).` : `p->prox não é NULL: p anda para o próximo.`, desenho({ ponteiros: [{ rotulo: 'p', no: lista[i]!.id }], soltos: [{ id: novo.id, valor: String(x), proximo: null }] }, { [lista[i]!.id]: 'comparando' }));
          }
          lista = [...lista, novo];
          yield passo('liga_fim', `p->prox = novo. Foi preciso percorrer os ${lista.length - 1} nós: O(n). (Guardar um ponteiro para o fim deixaria O(1).)`, desenho({}, { [novo.id]: 'ok' }), `operação ${k}`);
        }
      } else if (op === '?') {
        let achou = false;
        for (let i = 0; i < lista.length; i++) {
          acessos++;
          const n = lista[i]!;
          if (n.valor === x) {
            achou = true;
            yield passo('busca', `p->valor = ${x}: achou (nó ${i + 1} da lista).`, desenho({ ponteiros: [{ rotulo: 'p', no: n.id }] }, { [n.id]: 'encontrado' }), `operação ${k}`);
            break;
          }
          yield passo('busca', `${n.valor} ≠ ${x}: segue para o próximo.`, desenho({ ponteiros: [{ rotulo: 'p', no: n.id }] }, { [n.id]: 'comparando' }));
        }
        if (!achou) yield passo('busca', `p = NULL: ${x} não está na lista. Não dá para pular direto para o meio como na busca binária.`, desenho({ ponteiros: [{ rotulo: 'p', no: null }] }), `operação ${k}`);
      } else {
        let i = 0;
        for (; i < lista.length; i++) {
          acessos++;
          const n = lista[i]!;
          const ant = lista[i - 1];
          const ptr = [{ rotulo: 'p', no: n.id }, ...(ant ? [{ rotulo: 'ant', no: ant.id }] : [])];
          if (n.valor === x) {
            yield passo('rem_anda', `Achou ${x}. ant ${ant ? `está no ${ant.valor}` : 'é NULL (p é o primeiro)'}.`, desenho({ ponteiros: ptr }, { [n.id]: 'trocando' }));
            break;
          }
          yield passo('rem_anda', `${n.valor} ≠ ${x}: ant = p; p = p->prox.`, desenho({ ponteiros: ptr }, { [n.id]: 'comparando' }));
        }
        if (i === lista.length) { yield passo('rem_nao', `${x} não está na lista: nada a remover.`, desenho(), `operação ${k}`); continue; }
        const sai = lista[i]!;
        lista = lista.filter((n) => n !== sai);
        yield passo('rem_liga', i === 0 ? 'Era o primeiro: inicio = p->prox.' : `ant->prox = p->prox: a lista "pula" o nó ${x}.`,
          desenho({ soltos: [{ id: sai.id, valor: String(sai.valor), proximo: lista[i]?.id ?? null, destaque: 'trocando' }] }));
        yield passo('rem_free', `free(p): o nó ${x} é liberado.`, desenho(), `operação ${k}`);
      }
    }
    yield passo('inicio', `Fim: ${lista.map((n) => n.valor).join(' → ') || 'lista vazia'}.`);
  },
};

// ---------------------------------------------------------------- lista dupla circular com sentinela

export const listaDupla: Visualizacao = {
  id: 'lista-dupla',
  grupo: GRUPO,
  titulo: 'Lista duplamente ligada, circular, com sentinela',
  resumo: 'O nó sentinela fica sempre lá: inserir e remover nunca têm caso especial (lista vazia, primeiro ou último).',
  entrada: { tipo: 'texto', padrao: '>5 >8 +2 -8 >4 -2', rotulo: 'Operações', ajuda: '+x insere no início, >x insere no fim, -x remove x', max: 60 },
  codigos: {
    pseudocodigo: `procedimento insere_depois(a, x)
   novo <- novo nó com valor x            ⟦novo⟧
   novo.ant <- a; novo.prox <- a.prox     ⟦liga⟧
   a.prox.ant <- novo; a.prox <- novo     ⟦liga⟧
fimprocedimento
// início: insere_depois(sent, x)   fim: insere_depois(sent.ant, x)

procedimento remove_no(p)
   p.ant.prox <- p.prox                   ⟦desliga⟧
   p.prox.ant <- p.ant                    ⟦desliga⟧
   libere p                               ⟦free⟧
fimprocedimento

// busca: p <- sent.prox; enquanto (p <> sent) e (p.valor <> x) faca p <- p.prox  ⟦busca⟧`,
    c: `typedef struct No { int valor; struct No *ant, *prox; } No;
/* lista vazia: só o sentinela, apontando para si mesmo */

void insere_depois(No *a, int x) {
    No *novo = malloc(sizeof(No));     ⟦novo⟧
    novo->valor = x;                   ⟦novo⟧
    novo->ant = a;                     ⟦liga⟧
    novo->prox = a->prox;              ⟦liga⟧
    a->prox->ant = novo;               ⟦liga⟧
    a->prox = novo;                    ⟦liga⟧
}
/* início: insere_depois(sent, x);  fim: insere_depois(sent->ant, x) */

void remove_no(No *p) {
    p->ant->prox = p->prox;            ⟦desliga⟧
    p->prox->ant = p->ant;             ⟦desliga⟧
    free(p);                           ⟦free⟧
}

No *busca(No *sent, int x) {
    No *p = sent->prox;                                 ⟦busca⟧
    while (p != sent && p->valor != x) p = p->prox;     ⟦busca⟧
    return p == sent ? NULL : p;                        ⟦busca⟧
}`,
    python: `class No:
    def __init__(self, valor=None):
        self.valor = valor
        self.ant = self.prox = self   # sozinho: aponta para si mesmo

def insere_depois(a, x):
    novo = No(x)                       ⟦novo⟧
    novo.ant, novo.prox = a, a.prox    ⟦liga⟧
    a.prox.ant = novo                  ⟦liga⟧
    a.prox = novo                      ⟦liga⟧

def remove_no(p):
    p.ant.prox = p.prox                ⟦desliga⟧
    p.prox.ant = p.ant                 ⟦desliga,free⟧

def busca(sent, x):
    p = sent.prox                                  ⟦busca⟧
    while p is not sent and p.valor != x: p = p.prox  ⟦busca⟧
    return None if p is sent else p                ⟦busca⟧`,
    csharp: `class No
{
    public int Valor;
    public No Ant, Prox;
    public No() { Ant = Prox = this; }   // sozinho: aponta para si mesmo
}

static void InsereDepois(No a, int x)
{
    var novo = new No { Valor = x };   ⟦novo⟧
    novo.Ant = a;                      ⟦liga⟧
    novo.Prox = a.Prox;                ⟦liga⟧
    a.Prox.Ant = novo;                 ⟦liga⟧
    a.Prox = novo;                     ⟦liga⟧
}

static void RemoveNo(No p)
{
    p.Ant.Prox = p.Prox;               ⟦desliga⟧
    p.Prox.Ant = p.Ant;                ⟦desliga,free⟧
}

static No? Busca(No sent, int x)
{
    No p = sent.Prox;                                  ⟦busca⟧
    while (p != sent && p.Valor != x) p = p.Prox;      ⟦busca⟧
    return p == sent ? null : p;                       ⟦busca⟧
}`,
  },
  *passos({ texto = '' }) {
    type No = { id: string; valor: number };
    let lista: No[] = [];
    let nId = 0, k = 0;
    const desenho = (dest: Record<string, Destaque> = {}, extra: Partial<DesenhoLista> = {}): DesenhoLista => ({
      tipo: 'lista', dupla: true, circular: true, sentinela: true,
      nos: [{ id: 'sent', valor: '' }, ...lista.map((n) => ({ id: n.id, valor: String(n.valor), ...(dest[n.id] ? { destaque: dest[n.id]! } : {}) }))],
      ponteiros: [{ rotulo: 'sent', no: 'sent' }, ...(extra.ponteiros ?? [])],
      ...(extra.soltos ? { soltos: extra.soltos } : {}),
    });
    const passo = (linha: string, explicacao: string, d = desenho(), marco?: string): Passo => {
      const p: Passo = { desenhos: [d], linha, explicacao, variaveis: { tamanho: lista.length } };
      if (marco) p.marco = marco;
      return p;
    };
    yield passo('novo', 'Lista vazia: só o sentinela S, com ant e prox apontando para ele mesmo. Ele nunca guarda dado.');
    for (const { op, x, token } of lerOperacoes(texto, ['+', '>', '-'])) {
      if (!Number.isFinite(x)) { yield passo('novo', `"${token}" não é uma operação válida (use +x, >x ou -x): ignorada.`); continue; }
      k++;
      if (op === '-') {
        const i = lista.findIndex((n) => n.valor === x);
        if (i < 0) { yield passo('busca', `Busca ${x} a partir de sent->prox… deu a volta e chegou no sentinela: não está na lista.`, desenho(), `operação ${k}`); continue; }
        const p = lista[i]!;
        yield passo('busca', `Busca: achou ${x}. Para remover, basta religar os vizinhos dele.`, desenho({ [p.id]: 'trocando' }, { ponteiros: [{ rotulo: 'p', no: p.id }] }));
        lista = lista.filter((n) => n !== p);
        yield passo('desliga', `p->ant->prox = p->prox e p->prox->ant = p->ant. Mesmo código se p for o primeiro, o último ou o único: o sentinela garante que os vizinhos existem.`, desenho({}, { soltos: [{ id: p.id, valor: String(p.valor), destaque: 'trocando' }] }));
        yield passo('free', `free(p).`, desenho(), `operação ${k}`);
        continue;
      }
      const novo = { id: `n${++nId}`, valor: x };
      const depoisDe = op === '+' ? 'o sentinela' : (lista.length ? `o último (${lista.at(-1)!.valor}), que é sent->ant` : 'o sentinela (lista vazia: sent->ant é ele mesmo)');
      yield passo('novo', `Inserir ${x} no ${op === '+' ? 'início' : 'fim'} = inserir depois de ${depoisDe}.`, desenho({}, { soltos: [{ id: novo.id, valor: String(x), destaque: 'atual' }] }));
      lista = op === '+' ? [novo, ...lista] : [...lista, novo];
      yield passo('liga', 'Quatro ponteiros: os dois do nó novo e o prox/ant dos vizinhos. O(1), sem if.', desenho({ [novo.id]: 'ok' }), `operação ${k}`);
    }
    yield passo('busca', `Fim: ${lista.map((n) => n.valor).join(' ⇄ ') || 'lista vazia'}.`);
  },
};

// ---------------------------------------------------------------- lista circular (Josephus)

export const listaCircular: Visualizacao = {
  id: 'lista-circular',
  grupo: GRUPO,
  titulo: 'Lista circular: problema de Josephus',
  resumo: 'n pessoas em roda; contando de k em k, a k-ésima sai. Quem sobra? A lista circular faz a roda.',
  entrada: { tipo: 'numeros', campos: [{ rotulo: 'Pessoas (n)', padrao: 7, min: 2, max: 12 }, { rotulo: 'Passo (k)', padrao: 3, min: 1, max: 6 }] },
  codigos: {
    pseudocodigo: `// roda com n nós (1..n); p começa no último
enquanto p.prox <> p faca                  ⟦laco⟧
   para c de 1 ate k - 1 faca              ⟦conta⟧
      p <- p.prox                          ⟦conta⟧
   fimpara
   sai <- p.prox                           ⟦sai⟧
   p.prox <- sai.prox; libere sai          ⟦sai⟧
fimenquanto
escreval(p.valor)                          ⟦fim⟧`,
    c: `/* roda com n nós (1..n); p começa no último */
while (p->prox != p) {                     ⟦laco⟧
    for (int c = 1; c < k; c++)            ⟦conta⟧
        p = p->prox;                       ⟦conta⟧
    No *sai = p->prox;                     ⟦sai⟧
    p->prox = sai->prox;                   ⟦sai⟧
    free(sai);                             ⟦sai⟧
}
printf("%d\\n", p->valor);                  ⟦fim⟧`,
    python: `# roda com n nós (1..n); p começa no último
while p.prox is not p:                     ⟦laco⟧
    for _ in range(k - 1):                 ⟦conta⟧
        p = p.prox                         ⟦conta⟧
    sai = p.prox                           ⟦sai⟧
    p.prox = sai.prox                      ⟦sai⟧
print(p.valor)                             ⟦fim⟧`,
    csharp: `// roda com n nós (1..n); p começa no último
while (p.Prox != p)                        ⟦laco⟧
{
    for (int c = 1; c < k; c++)            ⟦conta⟧
        p = p.Prox;                        ⟦conta⟧
    No sai = p.Prox;                       ⟦sai⟧
    p.Prox = sai.Prox;                     ⟦sai⟧
}
Console.WriteLine(p.Valor);                ⟦fim⟧`,
  },
  *passos({ numeros = [7, 3] }) {
    const n = numeros[0] ?? 7, k = numeros[1] ?? 3;
    let roda = Array.from({ length: n }, (_, i) => i + 1);
    let p = n - 1; // índice em roda
    let eliminacoes = 0;
    const saiu: number[] = [];
    const passo = (linha: string, explicacao: string, dest: Record<number, Destaque> = {}, marco?: string): Passo => {
      const r: Passo = {
        desenhos: [
          { tipo: 'lista', circular: true, nos: roda.map((v, i) => ({ id: `p${v}`, valor: String(v), ...(dest[i] ? { destaque: dest[i]! } : {}) })), ponteiros: [{ rotulo: 'p', no: `p${roda[p]}` }] },
          { tipo: 'vetor', modo: 'caixas', titulo: 'Ordem de saída', valores: [...saiu] },
        ],
        linha, explicacao, variaveis: { n, k, restam: roda.length },
      };
      if (marco) r.marco = marco;
      return r;
    };
    yield passo('laco', `${n} pessoas em roda (o último aponta para o primeiro). p começa no ${n} para que a contagem comece no 1.`);
    while (roda.length > 1) {
      for (let c = 1; c < k; c++) {
        p = (p + 1) % roda.length;
        yield passo('conta', `Conta ${c}: p anda para ${roda[p]}.`, { [p]: 'comparando' });
      }
      const s = (p + 1) % roda.length;
      const valor = roda[s]!;
      yield passo('sai', `A ${k}ª pessoa é ${valor} (p->prox): sai da roda.`, { [s]: 'trocando' });
      roda = roda.filter((_, i) => i !== s);
      if (s < p) p--;
      p = ((p % roda.length) + roda.length) % roda.length;
      saiu.push(valor);
      eliminacoes++;
      yield passo('sai', `p->prox = sai->prox: a roda se fecha sem ${valor}. Restam ${roda.length}.`, {}, `eliminação ${eliminacoes}`);
    }
    yield passo('fim', `Sobrou ${roda[0]}: o sobrevivente com n = ${n} e k = ${k}.`, { 0: 'encontrado' });
  },
};

// ---------------------------------------------------------------- pilha: parênteses

const PARES: Record<string, string> = { ')': '(', ']': '[', '}': '{' };

export const pilhaParenteses: Visualizacao = {
  id: 'pilha-parenteses',
  grupo: GRUPO,
  titulo: 'Pilha: parênteses balanceados',
  resumo: 'Cada abertura é empilhada; cada fechamento precisa casar com o topo. No fim a pilha tem que estar vazia.',
  entrada: { tipo: 'texto', padrao: '{[(a+b)*c]-(d)}', rotulo: 'Expressão', ajuda: 'Use ( ) [ ] { } e o que mais quiser', max: 30 },
  codigos: {
    pseudocodigo: `para i de 0 ate n - 1 faca                     ⟦laco⟧
   c <- s[i]                                   ⟦laco⟧
   se c é "(", "[" ou "{" entao                ⟦abre⟧
      empilha(c)                               ⟦empilha⟧
   senao se c é ")", "]" ou "}" entao          ⟦fecha⟧
      se vazia() ou (topo() não casa com c) entao  ⟦confere⟧
         retorne falso                         ⟦erro⟧
      fimse
      desempilha()                             ⟦desempilha⟧
   fimse
fimpara
retorne vazia()      // sobrou alguém aberto?  ⟦fim⟧`,
    c: `for (int i = 0; s[i] != '\\0'; i++) {            ⟦laco⟧
    char c = s[i];                               ⟦laco⟧
    if (c == '(' || c == '[' || c == '{')         ⟦abre⟧
        empilha(&p, c);                          ⟦empilha⟧
    else if (c == ')' || c == ']' || c == '}') {  ⟦fecha⟧
        if (vazia(&p) || !casa(topo(&p), c))     ⟦confere⟧
            return 0;                            ⟦erro⟧
        desempilha(&p);                          ⟦desempilha⟧
    }
}
return vazia(&p);  /* sobrou alguém aberto? */   ⟦fim⟧`,
    python: `pares = {')': '(', ']': '[', '}': '{'}
pilha = []
for c in s:                                      ⟦laco⟧
    if c in '([{':                               ⟦abre⟧
        pilha.append(c)                          ⟦empilha⟧
    elif c in ')]}':                             ⟦fecha⟧
        if not pilha or pilha[-1] != pares[c]:   ⟦confere⟧
            return False                         ⟦erro⟧
        pilha.pop()                              ⟦desempilha⟧
return not pilha   # sobrou alguém aberto?       ⟦fim⟧`,
    csharp: `var pares = new Dictionary<char, char> { [')'] = '(', [']'] = '[', ['}'] = '{' };
var pilha = new Stack<char>();
foreach (char c in s)                            ⟦laco⟧
{
    if ("([{".Contains(c))                       ⟦abre⟧
        pilha.Push(c);                           ⟦empilha⟧
    else if (")]}".Contains(c))                  ⟦fecha⟧
    {
        if (pilha.Count == 0 || pilha.Peek() != pares[c])  ⟦confere⟧
            return false;                        ⟦erro⟧
        pilha.Pop();                             ⟦desempilha⟧
    }
}
return pilha.Count == 0;  // sobrou alguém aberto?  ⟦fim⟧`,
  },
  *passos({ texto = '' }) {
    const s = [...texto];
    const pilha: string[] = [];
    const passo = (linha: string, explicacao: string, i?: number, d?: Destaque, dp?: Destaque): Passo => ({
      desenhos: [
        { tipo: 'vetor', modo: 'caixas', titulo: 'Expressão', valores: s, ...(i !== undefined ? { destaques: { [i]: d ?? 'atual' }, ponteiros: [{ indice: i, rotulo: 'i' }] } : {}) },
        { tipo: 'pilha', titulo: 'Pilha', itens: [...pilha], ...(dp ? { destaque: dp } : {}) },
      ],
      linha, explicacao, variaveis: { 'tamanho da pilha': pilha.length },
    });
    yield passo('laco', 'Percorre a expressão da esquerda para a direita; letras e operadores são ignorados.');
    for (let i = 0; i < s.length; i++) {
      const c = s[i]!;
      if ('([{'.includes(c)) {
        pilha.push(c);
        yield passo('empilha', `"${c}" abre: empilha.`, i, 'atual', 'atual');
      } else if (')]}'.includes(c)) {
        const esperado = PARES[c]!;
        if (!pilha.length) { yield passo('erro', `"${c}" fecha, mas a pilha está vazia: não há quem ele feche. Desbalanceada!`, i, 'trocando'); return; }
        if (pilha.at(-1) !== esperado) { yield passo('erro', `"${c}" fecha, mas o topo é "${pilha.at(-1)}": os pares se cruzaram. Desbalanceada!`, i, 'trocando', 'trocando'); return; }
        yield passo('confere', `"${c}" fecha e o topo é "${esperado}": casam.`, i, 'comparando', 'comparando');
        pilha.pop();
        yield passo('desempilha', 'Desempilha.', i, 'ok');
      } else {
        yield passo('laco', `"${c}" não é parêntese: ignora.`, i, 'apagado');
      }
    }
    yield passo('fim', pilha.length ? `Acabou a expressão, mas sobrou "${pilha.join('')}" aberto na pilha. Desbalanceada!` : 'Acabou a expressão e a pilha está vazia: balanceada!');
  },
};

// ---------------------------------------------------------------- pilha: notação polonesa (pós-fixa)

export const notacaoPolonesa: Visualizacao = {
  id: 'notacao-polonesa',
  grupo: GRUPO,
  titulo: 'Pilha: notação polonesa reversa (pós-fixa)',
  resumo: 'Números vão para a pilha; um operador tira dois, calcula e empilha o resultado. Sem parênteses nem precedência.',
  entrada: { tipo: 'texto', padrao: '5 1 2 + 4 * + 3 -', rotulo: 'Expressão pós-fixa', ajuda: 'Números inteiros e + - * / separados por espaço (divisão inteira)', max: 60 },
  codigos: {
    pseudocodigo: `para cada token t faca                           ⟦laco⟧
   se t é número entao                           ⟦numero⟧
      empilha(t)                                 ⟦numero⟧
   senao
      b <- desempilha(); a <- desempilha()       ⟦operador⟧
      empilha(a t b)                             ⟦resultado⟧
   fimse
fimpara
escreval(desempilha())                           ⟦fim⟧`,
    c: `for (int i = 0; i < ntok; i++) {                 ⟦laco⟧
    if (eh_numero(tok[i]))                       ⟦numero⟧
        empilha(&p, atoi(tok[i]));               ⟦numero⟧
    else {
        int b = desempilha(&p);                  ⟦operador⟧
        int a = desempilha(&p);                  ⟦operador⟧
        empilha(&p, aplica(tok[i][0], a, b));    ⟦resultado⟧
    }
}
printf("%d\\n", desempilha(&p));                  ⟦fim⟧`,
    python: `pilha = []
for t in s.split():                              ⟦laco⟧
    if t.lstrip('-').isdigit():                  ⟦numero⟧
        pilha.append(int(t))                     ⟦numero⟧
    else:
        b, a = pilha.pop(), pilha.pop()          ⟦operador⟧
        pilha.append(aplica(t, a, b))            ⟦resultado⟧
print(pilha.pop())                               ⟦fim⟧`,
    csharp: `var pilha = new Stack<int>();
foreach (string t in s.Split(' '))               ⟦laco⟧
{
    if (int.TryParse(t, out int x))              ⟦numero⟧
        pilha.Push(x);                           ⟦numero⟧
    else
    {
        int b = pilha.Pop(), a = pilha.Pop();    ⟦operador⟧
        pilha.Push(Aplica(t, a, b));             ⟦resultado⟧
    }
}
Console.WriteLine(pilha.Pop());                  ⟦fim⟧`,
  },
  *passos({ texto = '' }) {
    const tokens = texto.split(/\s+/).filter(Boolean);
    const pilha: number[] = [];
    const passo = (linha: string, explicacao: string, i?: number, dp?: Destaque, marco?: string): Passo => {
      const p: Passo = {
        desenhos: [
          { tipo: 'pilha', titulo: 'Pilha', itens: pilha.map(String), ...(dp ? { destaque: dp } : {}) },
          { tipo: 'vetor', modo: 'caixas', titulo: 'Tokens', valores: tokens, ...(i !== undefined ? { destaques: { [i]: 'atual' as Destaque }, ponteiros: [{ indice: i, rotulo: 'atual' }] } : {}) },
        ],
        linha, explicacao, variaveis: { 'tamanho da pilha': pilha.length },
      };
      if (marco) p.marco = marco;
      return p;
    };
    yield passo('laco', 'Lê os tokens da esquerda para a direita.');
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i]!;
      if (/^-?\d+$/.test(t)) {
        pilha.push(Number(t));
        yield passo('numero', `${t} é número: empilha.`, i, 'atual', `token ${i + 1}`);
        continue;
      }
      if (!['+', '-', '*', '/'].includes(t)) { yield passo('laco', `"${t}" não é número nem operador (+ - * /). Expressão inválida.`, i); return; }
      if (pilha.length < 2) { yield passo('operador', `"${t}" precisa de dois operandos, mas a pilha tem ${pilha.length}. Expressão inválida.`, i, 'trocando'); return; }
      const b = pilha.pop()!, a = pilha.pop()!;
      if (t === '/' && b === 0) { yield passo('operador', 'Divisão por zero!', i, 'trocando'); return; }
      yield passo('operador', `"${t}": desempilha b = ${b} e depois a = ${a} (a ordem importa em - e /).`, i, 'comparando');
      const r = t === '+' ? a + b : t === '-' ? a - b : t === '*' ? a * b : Math.trunc(a / b);
      pilha.push(r);
      yield passo('resultado', `${a} ${t} ${b} = ${r}: empilha o resultado.`, i, 'atual', `token ${i + 1}`);
    }
    if (pilha.length !== 1) { yield passo('fim', `Acabaram os tokens com ${pilha.length} valores na pilha (deveria ser 1). Expressão inválida.`); return; }
    yield passo('fim', `Resultado: ${pilha[0]}.`, undefined, 'encontrado');
  },
};

// ---------------------------------------------------------------- fila circular

const N_FILA = 5;

export const filaCircular: Visualizacao = {
  id: 'fila-circular',
  grupo: GRUPO,
  titulo: 'Fila circular em vetor',
  resumo: 'Os índices dão a volta com % N: o espaço liberado no começo é reaproveitado sem deslocar ninguém.',
  entrada: { tipo: 'texto', padrao: '+10 +20 +30 - +40 +50 - +60 +70 +80', rotulo: 'Operações', ajuda: `+x enfileira x, - desenfileira (capacidade ${N_FILA})`, max: 80 },
  codigos: {
    pseudocodigo: `// N = ${N_FILA}; ini = posição do primeiro; tam = quantos há
funcao enfileira(x): logico
   se tam = N entao retorne falso   // cheia      ⟦cheia⟧
   dados[(ini + tam) mod N] <- x                  ⟦enfileira⟧
   tam <- tam + 1                                 ⟦enfileira⟧
   retorne verdadeiro
fimfuncao

funcao desenfileira(): inteiro
   se tam = 0 entao erro: fila vazia              ⟦vazia⟧
   x <- dados[ini]                                ⟦desenfileira⟧
   ini <- (ini + 1) mod N; tam <- tam - 1         ⟦desenfileira⟧
   retorne x
fimfuncao`,
    c: `#define N ${N_FILA}
typedef struct { int dados[N]; int ini, tam; } Fila;

int enfileira(Fila *f, int x) {
    if (f->tam == N) return 0;   /* cheia */      ⟦cheia⟧
    f->dados[(f->ini + f->tam) % N] = x;          ⟦enfileira⟧
    f->tam++;                                     ⟦enfileira⟧
    return 1;
}

int desenfileira(Fila *f, int *x) {
    if (f->tam == 0) return 0;   /* vazia */      ⟦vazia⟧
    *x = f->dados[f->ini];                        ⟦desenfileira⟧
    f->ini = (f->ini + 1) % N;                    ⟦desenfileira⟧
    f->tam--;                                     ⟦desenfileira⟧
    return 1;
}`,
    python: `N = ${N_FILA}
dados, ini, tam = [None] * N, 0, 0

def enfileira(x):
    global tam
    if tam == N: return False    # cheia          ⟦cheia⟧
    dados[(ini + tam) % N] = x                    ⟦enfileira⟧
    tam += 1                                      ⟦enfileira⟧
    return True

def desenfileira():
    global ini, tam
    if tam == 0: raise IndexError('fila vazia')   ⟦vazia⟧
    x = dados[ini]                                ⟦desenfileira⟧
    ini, tam = (ini + 1) % N, tam - 1             ⟦desenfileira⟧
    return x`,
    csharp: `const int N = ${N_FILA};
int[] dados = new int[N];
int ini = 0, tam = 0;

bool Enfileira(int x)
{
    if (tam == N) return false;  // cheia         ⟦cheia⟧
    dados[(ini + tam) % N] = x;                   ⟦enfileira⟧
    tam++;                                        ⟦enfileira⟧
    return true;
}

int Desenfileira()
{
    if (tam == 0) throw new InvalidOperationException("fila vazia");  ⟦vazia⟧
    int x = dados[ini];                           ⟦desenfileira⟧
    ini = (ini + 1) % N; tam--;                   ⟦desenfileira⟧
    return x;
}`,
  },
  *passos({ texto = '' }) {
    const dados: (number | string)[] = Array(N_FILA).fill('');
    let ini = 0, tam = 0, k = 0;
    const saida: number[] = [];
    const passo = (linha: string, explicacao: string, extra: Record<number, Destaque> = {}, marco?: string): Passo => {
      const dest: Record<number, Destaque> = {};
      for (let i = 0; i < N_FILA; i++) {
        const dentro = (i - ini + N_FILA) % N_FILA < tam;
        if (!dentro) dest[i] = 'apagado';
      }
      const livre = (ini + tam) % N_FILA;
      const ptr = tam === N_FILA ? [{ indice: ini, rotulo: 'ini (cheia)' }] : [{ indice: ini, rotulo: 'ini' }, { indice: livre, rotulo: 'próx. livre' }];
      const p: Passo = {
        desenhos: [
          { tipo: 'vetor', modo: 'caixas', titulo: `dados[${N_FILA}] (apagado = fora da fila)`, valores: [...dados], destaques: { ...dest, ...extra }, ponteiros: ptr },
          { tipo: 'vetor', modo: 'caixas', titulo: 'Saíram (em ordem)', valores: [...saida] },
        ],
        linha, explicacao, variaveis: { ini, tam, '(ini + tam) % N': livre },
      };
      if (marco) p.marco = marco;
      return p;
    };
    yield passo('enfileira', `Fila vazia: ini = 0, tam = 0. Capacidade ${N_FILA}.`);
    for (const { op, x, token } of lerOperacoes(texto, ['+', '-'])) {
      if (!Number.isFinite(x)) { yield passo('enfileira', `"${token}" não é uma operação válida (use +x ou -): ignorada.`); continue; }
      k++;
      if (op === '+') {
        if (tam === N_FILA) { yield passo('cheia', `Enfileirar ${x}: tam = N, a fila está cheia. A operação falha.`, {}, `operação ${k}`); continue; }
        const pos = (ini + tam) % N_FILA;
        dados[pos] = x;
        tam++;
        yield passo('enfileira', `Enfileira ${x} na posição (${ini} + ${tam - 1}) % ${N_FILA} = ${pos}.${pos < ini ? ' Deu a volta para o começo do vetor!' : ''}`, { [pos]: 'atual' }, `operação ${k}`);
      } else {
        if (tam === 0) { yield passo('vazia', 'Desenfileirar com a fila vazia: erro.', {}, `operação ${k}`); continue; }
        const x2 = dados[ini] as number;
        saida.push(x2);
        const antigo = ini;
        ini = (ini + 1) % N_FILA;
        tam--;
        yield passo('desenfileira', `Sai ${x2} (o primeiro). ini anda para ${ini}. O valor continua no vetor, mas agora é lixo: está fora da fila.`, { [antigo]: 'trocando' }, `operação ${k}`);
      }
    }
    yield passo('desenfileira', `Fim. Todas as operações foram O(1): ninguém foi deslocado.`);
  },
};

// ---------------------------------------------------------------- deque

export const deque: Visualizacao = {
  id: 'deque',
  grupo: GRUPO,
  titulo: 'Deque (fila de duas pontas)',
  resumo: 'Insere e remove nas duas pontas em O(1), com o mesmo vetor circular da fila.',
  entrada: { tipo: 'texto', padrao: 'f1 f2 i0 f3 ri rf i9 i8', rotulo: 'Operações', ajuda: 'ix insere x no início, fx insere x no fim, ri remove do início, rf remove do fim (capacidade 6)', max: 80 },
  codigos: {
    pseudocodigo: `// N = 6; ini = posição do primeiro; tam = quantos há
insere_inicio(x): ini <- (ini - 1 + N) mod N; dados[ini] <- x; tam <- tam + 1  ⟦ins_ini⟧
insere_fim(x):    dados[(ini + tam) mod N] <- x; tam <- tam + 1              ⟦ins_fim⟧
remove_inicio():  x <- dados[ini]; ini <- (ini + 1) mod N; tam <- tam - 1   ⟦rem_ini⟧
remove_fim():     tam <- tam - 1; x <- dados[(ini + tam) mod N]             ⟦rem_fim⟧
// antes de inserir: tam = N é erro (cheio); antes de remover: tam = 0 é erro (vazio)  ⟦erro⟧`,
    c: `void insere_inicio(Deque *d, int x) {
    d->ini = (d->ini - 1 + N) % N;            ⟦ins_ini⟧
    d->dados[d->ini] = x; d->tam++;           ⟦ins_ini⟧
}
void insere_fim(Deque *d, int x) {
    d->dados[(d->ini + d->tam) % N] = x;      ⟦ins_fim⟧
    d->tam++;                                 ⟦ins_fim⟧
}
int remove_inicio(Deque *d) {
    int x = d->dados[d->ini];                 ⟦rem_ini⟧
    d->ini = (d->ini + 1) % N; d->tam--;      ⟦rem_ini⟧
    return x;
}
int remove_fim(Deque *d) {
    d->tam--;                                 ⟦rem_fim⟧
    return d->dados[(d->ini + d->tam) % N];   ⟦rem_fim⟧
}
/* (testes de cheio/vazio omitidos) */        ⟦erro⟧`,
    python: `from collections import deque   # pronto na biblioteca padrão
d = deque()
d.appendleft(x)   # insere no início         ⟦ins_ini⟧
d.append(x)       # insere no fim            ⟦ins_fim⟧
d.popleft()       # remove do início         ⟦rem_ini⟧
d.pop()           # remove do fim            ⟦rem_fim⟧
# pop em deque vazio: IndexError             ⟦erro⟧`,
    csharp: `// .NET não tem Deque pronto; LinkedList<T> serve:
var d = new LinkedList<int>();
d.AddFirst(x);      // insere no início      ⟦ins_ini⟧
d.AddLast(x);       // insere no fim         ⟦ins_fim⟧
d.RemoveFirst();    // remove do início      ⟦rem_ini⟧
d.RemoveLast();     // remove do fim         ⟦rem_fim⟧
// remover de vazio: InvalidOperationException  ⟦erro⟧`,
  },
  *passos({ texto = '' }) {
    const N = 6;
    const dados: (number | string)[] = Array(N).fill('');
    let ini = 0, tam = 0, k = 0;
    const passo = (linha: string, explicacao: string, extra: Record<number, Destaque> = {}, marco?: string): Passo => {
      const dest: Record<number, Destaque> = {};
      for (let i = 0; i < N; i++) if ((i - ini + N) % N >= tam) dest[i] = 'apagado';
      const ptr = tam ? [{ indice: ini, rotulo: 'início' }, { indice: (ini + tam - 1) % N, rotulo: 'fim' }] : [{ indice: ini, rotulo: 'ini' }];
      const conteudo = Array.from({ length: tam }, (_, j) => dados[(ini + j) % N]!);
      const p: Passo = {
        desenhos: [
          { tipo: 'vetor', modo: 'caixas', titulo: `dados[${N}] (circular)`, valores: [...dados], destaques: { ...dest, ...extra }, ponteiros: ptr },
          { tipo: 'fila', titulo: 'O deque, do início ao fim', itens: conteudo.map(String) },
        ],
        linha, explicacao, variaveis: { ini, tam },
      };
      if (marco) p.marco = marco;
      return p;
    };
    yield passo('ins_fim', `Deque vazio (capacidade ${N}).`);
    for (const token of texto.split(/[\s,;]+/).filter(Boolean)) {
      const m = /^(i|f)(-?\d+)$|^(ri|rf)$/.exec(token);
      if (!m) { yield passo('erro', `"${token}" não é uma operação válida (ix, fx, ri, rf): ignorada.`); continue; }
      k++;
      const marco = `operação ${k}`;
      if (m[1]) {
        const x = Number(m[2]);
        if (tam === N) { yield passo('erro', `Inserir ${x}: o deque está cheio.`, {}, marco); continue; }
        if (m[1] === 'i') {
          ini = (ini - 1 + N) % N;
          dados[ini] = x;
          tam++;
          yield passo('ins_ini', `Insere ${x} no início: ini recua para ${ini}${ini === N - 1 ? ' (deu a volta para o fim do vetor)' : ''}.`, { [ini]: 'atual' }, marco);
        } else {
          const pos = (ini + tam) % N;
          dados[pos] = x;
          tam++;
          yield passo('ins_fim', `Insere ${x} no fim, na posição ${pos}.`, { [pos]: 'atual' }, marco);
        }
      } else {
        if (tam === 0) { yield passo('erro', 'Remover de um deque vazio: erro.', {}, marco); continue; }
        if (m[3] === 'ri') {
          const x = dados[ini];
          const antigo = ini;
          ini = (ini + 1) % N;
          tam--;
          yield passo('rem_ini', `Remove do início: sai ${x}; ini avança para ${ini}.`, { [antigo]: 'trocando' }, marco);
        } else {
          tam--;
          const pos = (ini + tam) % N;
          yield passo('rem_fim', `Remove do fim: sai ${dados[pos]} (posição ${pos}).`, { [pos]: 'trocando' }, marco);
        }
      }
    }
    yield passo('ins_fim', 'Fim. Pilha e fila são casos particulares do deque.');
  },
};

export const VISUALIZACOES_LINEARES: Visualizacao[] = [vetorDinamico, listaSimples, listaDupla, listaCircular, pilhaParenteses, notacaoPolonesa, filaCircular, deque];
