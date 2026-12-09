// Recursão e backtracking: pilha de chamadas animada, árvore de recursão, Fibonacci ingênuo × memoizado,
// Torre de Hanói, permutações e N-rainhas.
import type { Desenho, Destaque, NoArvore, Passo, Visualizacao } from '../tipos.ts';

const GRUPO = 'Recursão e backtracking';

/** Árvore que cresce durante a execução (árvore de recursão ou de decisões). */
export class ArvoreViva {
  nos: NoArvore[] = [];
  novo(valor: string, pai?: string): NoArvore {
    const n: NoArvore = { id: `n${this.nos.length}`, valor, filhos: [] };
    this.nos.push(n);
    if (pai) this.nos.find((x) => x.id === pai)!.filhos.push(n.id);
    return n;
  }
  desenho(titulo: string, atual?: string | null): Desenho {
    return {
      tipo: 'arvore', titulo, raizes: this.nos.length ? ['n0'] : [],
      nos: this.nos.map((n) => ({ ...n, filhos: [...n.filhos], ...(n.id === atual ? { destaque: 'atual' as Destaque } : {}) })),
    };
  }
}

const pilhaChamadas = (itens: string[]): Desenho => ({ tipo: 'pilha', titulo: 'Pilha de chamadas', itens: [...itens], destaque: 'atual' });

// ---------------------------------------------------------------- Fibonacci

function fibonacci(memo: boolean): Visualizacao {
  const m = memo;
  return {
    id: memo ? 'fibonacci-memo' : 'fibonacci',
    grupo: GRUPO,
    titulo: memo ? 'Fibonacci memoizado' : 'Fibonacci recursivo ingênuo',
    resumo: memo
      ? 'Guarda cada fib(k) calculado num vetor: cada valor é calculado uma vez só, O(n) chamadas.'
      : 'fib(n) = fib(n − 1) + fib(n − 2) recalcula os mesmos valores: a árvore de recursão cresce como 1,6ⁿ.',
    entrada: { tipo: 'numeros', campos: [{ rotulo: 'n', padrao: 5, min: 1, max: memo ? 12 : 7 }] },
    codigos: {
      pseudocodigo: `funcao fib(n: inteiro): inteiro          ⟦chama⟧
inicio
   se n < 2 entao                         ⟦base⟧
      retorne n                           ⟦base⟧
   fimse${m ? `
   se memo[n] <> -1 entao                 ⟦memo⟧
      retorne memo[n]                     ⟦memo⟧
   fimse` : ''}
   ${m ? 'memo[n] <- fib(n - 1) + fib(n - 2)    ⟦rec,guarda⟧' : 'retorne fib(n - 1) + fib(n - 2)       ⟦rec⟧'}${m ? `
   retorne memo[n]` : ''}
fimfuncao                                 ⟦volta⟧`,
      c: `long fib(int n) {                        ⟦chama⟧
    if (n < 2)                            ⟦base⟧
        return n;                         ⟦base⟧${m ? `
    if (memo[n] != -1)                    ⟦memo⟧
        return memo[n];                   ⟦memo⟧
    memo[n] = fib(n - 1) + fib(n - 2);    ⟦rec,guarda⟧
    return memo[n];` : `
    return fib(n - 1) + fib(n - 2);       ⟦rec⟧`}
}                                         ⟦volta⟧`,
      python: `def fib(n):                               ⟦chama⟧
    if n < 2:                             ⟦base⟧
        return n                          ⟦base⟧${m ? `
    if memo[n] != -1:                     ⟦memo⟧
        return memo[n]                    ⟦memo⟧
    memo[n] = fib(n - 1) + fib(n - 2)     ⟦rec,guarda⟧
    return memo[n]                        ⟦volta⟧` : `
    return fib(n - 1) + fib(n - 2)        ⟦rec,volta⟧`}`,
      csharp: `static long Fib(int n)                    ⟦chama⟧
{
    if (n < 2)                            ⟦base⟧
        return n;                         ⟦base⟧${m ? `
    if (memo[n] != -1)                    ⟦memo⟧
        return memo[n];                   ⟦memo⟧
    memo[n] = Fib(n - 1) + Fib(n - 2);    ⟦rec,guarda⟧
    return memo[n];` : `
    return Fib(n - 1) + Fib(n - 2);       ⟦rec⟧`}
}                                         ⟦volta⟧`,
    },
    *passos(e) {
      const n = e.numeros?.[0] ?? 5;
      const arv = new ArvoreViva();
      const pilha: string[] = [];
      const tabela: (number | null)[] = Array(n + 1).fill(null);
      let chamadas = 0;
      const foto = (linha: string, explicacao: string, atual: string | null, extra: Partial<Passo> = {}): Passo => ({
        desenhos: [
          pilhaChamadas(pilha), arv.desenho('Árvore de recursão', atual),
          ...(memo ? [{ tipo: 'vetor', modo: 'caixas', titulo: 'memo (-1 = ainda não calculado)', valores: tabela.map((x) => (x === null ? -1 : x)) } as Desenho] : []),
        ],
        linha, explicacao, contadores: { chamadas }, ...extra,
      });
      function* fib(k: number, pai?: string): Generator<Passo, number> {
        chamadas++;
        const no = arv.novo(`fib(${k})`, pai);
        pilha.push(`fib(${k})`);
        yield foto('chama', `Chamada fib(${k}): um quadro novo vai para o topo da pilha.`, no.id, { marco: `chamada ${chamadas}`, variaveis: { n: k } });
        let r: number;
        if (k < 2) {
          r = k;
          yield foto('base', `Caso base: fib(${k}) = ${k}, sem chamar mais ninguém.`, no.id, { variaveis: { n: k } });
        } else if (memo && tabela[k] !== null) {
          r = tabela[k]!;
          no.destaque = 'encontrado';
          yield foto('memo', `memo[${k}] já vale ${r}: devolve na hora, sem descer de novo.`, no.id, { variaveis: { n: k } });
        } else {
          yield foto('rec', `fib(${k}) = fib(${k - 1}) + fib(${k - 2}). Primeiro calcula fib(${k - 1}); fib(${k}) fica esperando na pilha.`, no.id, { variaveis: { n: k } });
          const a = yield* fib(k - 1, no.id);
          yield foto('rec', `Voltou fib(${k - 1}) = ${a}. Agora fib(${k - 2}).`, no.id, { variaveis: { n: k } });
          const b = yield* fib(k - 2, no.id);
          r = a + b;
          if (memo) {
            tabela[k] = r;
            yield foto('guarda', `memo[${k}] = ${a} + ${b} = ${r}: da próxima vez não precisa recalcular.`, no.id, { variaveis: { n: k } });
          }
        }
        no.nota = `= ${r}`;
        if (!no.destaque) no.destaque = 'ok';
        pilha.pop();
        yield foto('volta', `fib(${k}) devolve ${r}; o quadro sai da pilha e o controle volta para ${pilha.at(-1) ?? 'quem chamou'}.`, pai ?? null, { variaveis: { n: k, retorno: r } });
        return r;
      }
      const r = yield* fib(n);
      yield foto('volta', `Fim: fib(${n}) = ${r} com ${chamadas} chamadas${memo ? '' : ` (repare quantas vezes fib(${Math.max(0, n - 3)}) aparece)`}.`, null, { variaveis: { resultado: r } });
    },
  };
}

export const fibonacciIngenuo = fibonacci(false);
export const fibonacciMemo = fibonacci(true);

// ---------------------------------------------------------------- Hanói

const PINOS = ['A', 'B', 'C'];

export const hanoi: Visualizacao = {
  id: 'hanoi',
  grupo: GRUPO,
  titulo: 'Torre de Hanói',
  resumo: 'Para mover n discos: mova n − 1 para o pino auxiliar, mova o maior, mova os n − 1 por cima. 2ⁿ − 1 movimentos.',
  entrada: { tipo: 'numeros', campos: [{ rotulo: 'Discos', padrao: 3, min: 1, max: 5 }] },
  codigos: {
    pseudocodigo: `procedimento hanoi(n, origem, destino, aux)     ⟦chama⟧
inicio
   se n = 1 entao                                ⟦base⟧
      mova o disco 1 de origem para destino      ⟦base⟧
   senao
      hanoi(n - 1, origem, aux, destino)         ⟦antes⟧
      mova o disco n de origem para destino      ⟦move⟧
      hanoi(n - 1, aux, destino, origem)         ⟦depois⟧
   fimse
fimprocedimento                                  ⟦volta⟧`,
    c: `void hanoi(int n, char origem, char destino, char aux) {   ⟦chama⟧
    if (n == 1) {                                           ⟦base⟧
        printf("disco 1: %c -> %c\\n", origem, destino);     ⟦base⟧
        return;
    }
    hanoi(n - 1, origem, aux, destino);                     ⟦antes⟧
    printf("disco %d: %c -> %c\\n", n, origem, destino);     ⟦move⟧
    hanoi(n - 1, aux, destino, origem);                     ⟦depois⟧
}                                                           ⟦volta⟧`,
    python: `def hanoi(n, origem, destino, aux):           ⟦chama⟧
    if n == 1:                                 ⟦base⟧
        print(f"disco 1: {origem} -> {destino}")   ⟦base⟧
        return
    hanoi(n - 1, origem, aux, destino)         ⟦antes⟧
    print(f"disco {n}: {origem} -> {destino}") ⟦move⟧
    hanoi(n - 1, aux, destino, origem)         ⟦depois,volta⟧`,
    csharp: `static void Hanoi(int n, char origem, char destino, char aux)   ⟦chama⟧
{
    if (n == 1)                                              ⟦base⟧
    {
        Console.WriteLine($"disco 1: {origem} -> {destino}");   ⟦base⟧
        return;
    }
    Hanoi(n - 1, origem, aux, destino);                      ⟦antes⟧
    Console.WriteLine($"disco {n}: {origem} -> {destino}");  ⟦move⟧
    Hanoi(n - 1, aux, destino, origem);                      ⟦depois⟧
}                                                            ⟦volta⟧`,
  },
  *passos(e) {
    const n = e.numeros?.[0] ?? 3;
    const pinos: number[][] = [Array.from({ length: n }, (_, k) => n - k), [], []];
    const pilha: string[] = [];
    let movimentos = 0, saida = '';
    const foto = (linha: string, explicacao: string, mexido: number | null, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [
        ...pinos.map((p, k): Desenho => ({ tipo: 'pilha', titulo: `Pino ${PINOS[k]}`, itens: p.map(String), ...(mexido === k ? { destaque: 'trocando' as Destaque } : {}) })),
        pilhaChamadas(pilha),
      ],
      linha, explicacao, contadores: { movimentos }, saida, ...extra,
    });
    function* mover(k: number, o: number, d: number, linha: string): Generator<Passo, void> {
      pinos[d]!.push(pinos[o]!.pop()!);
      movimentos++;
      saida += `disco ${k}: ${PINOS[o]} -> ${PINOS[d]}\n`;
      yield foto(linha, `Movimento ${movimentos}: o disco ${k} vai do pino ${PINOS[o]} para o ${PINOS[d]}.`, d, { marco: `movimento ${movimentos}` });
    }
    function* h(k: number, o: number, d: number, a: number): Generator<Passo, void> {
      pilha.push(`hanoi(${k}, ${PINOS[o]}, ${PINOS[d]}, ${PINOS[a]})`);
      yield foto('chama', `hanoi(${k}, ${PINOS[o]}, ${PINOS[d]}, ${PINOS[a]}): levar ${k} disco${k > 1 ? 's' : ''} de ${PINOS[o]} para ${PINOS[d]}.`, null, { variaveis: { n: k, origem: PINOS[o]!, destino: PINOS[d]!, aux: PINOS[a]! } });
      if (k === 1) yield* mover(1, o, d, 'base');
      else {
        yield foto('antes', `Primeiro tira os ${k - 1} de cima do caminho: para o pino ${PINOS[a]}.`, null, { variaveis: { n: k, origem: PINOS[o]!, destino: PINOS[d]!, aux: PINOS[a]! } });
        yield* h(k - 1, o, a, d);
        yield* mover(k, o, d, 'move');
        yield* h(k - 1, a, d, o);
      }
      pilha.pop();
      yield foto('volta', `hanoi(${k}, ${PINOS[o]}, ${PINOS[d]}, ${PINOS[a]}) terminou.`, null);
    }
    yield* h(n, 0, 2, 1);
    yield foto('volta', `Fim: ${movimentos} movimentos (2^${n} − 1 = ${2 ** n - 1}).`, null);
  },
};

// ---------------------------------------------------------------- permutações

export const permutacoes: Visualizacao = {
  id: 'permutacoes',
  grupo: GRUPO,
  titulo: 'Permutações (backtracking)',
  resumo: 'Escolhe um número ainda não usado para cada posição, desce e desfaz a escolha na volta. n! folhas.',
  entrada: { tipo: 'numeros', campos: [{ rotulo: 'n', padrao: 3, min: 1, max: 4 }] },
  codigos: {
    pseudocodigo: `procedimento permuta(k: inteiro)          ⟦chama⟧
inicio
   se k = n entao                          ⟦imprime⟧
      escreval(atual)                      ⟦imprime⟧
   senao
      para i de 1 ate n faca               ⟦laco⟧
         se nao usado[i] entao             ⟦testa⟧
            usado[i] <- verdadeiro         ⟦escolhe⟧
            atual[k] <- i                  ⟦escolhe⟧
            permuta(k + 1)                 ⟦desce⟧
            usado[i] <- falso              ⟦desfaz⟧
         fimse
      fimpara
   fimse
fimprocedimento                            ⟦volta⟧`,
    c: `void permuta(int k) {                     ⟦chama⟧
    if (k == n) {                          ⟦imprime⟧
        imprime(atual, n);                 ⟦imprime⟧
        return;
    }
    for (int i = 1; i <= n; i++)           ⟦laco⟧
        if (!usado[i]) {                   ⟦testa⟧
            usado[i] = 1;                  ⟦escolhe⟧
            atual[k] = i;                  ⟦escolhe⟧
            permuta(k + 1);                ⟦desce⟧
            usado[i] = 0;                  ⟦desfaz⟧
        }
}                                          ⟦volta⟧`,
    python: `def permuta(k):                           ⟦chama⟧
    if k == n:                             ⟦imprime⟧
        print(*atual)                      ⟦imprime⟧
        return
    for i in range(1, n + 1):              ⟦laco⟧
        if not usado[i]:                   ⟦testa⟧
            usado[i] = True                ⟦escolhe⟧
            atual[k] = i                   ⟦escolhe⟧
            permuta(k + 1)                 ⟦desce⟧
            usado[i] = False               ⟦desfaz,volta⟧`,
    csharp: `static void Permuta(int k)                 ⟦chama⟧
{
    if (k == n)                            ⟦imprime⟧
    {
        Console.WriteLine(string.Join(" ", atual));   ⟦imprime⟧
        return;
    }
    for (int i = 1; i <= n; i++)           ⟦laco⟧
        if (!usado[i])                     ⟦testa⟧
        {
            usado[i] = true;               ⟦escolhe⟧
            atual[k] = i;                  ⟦escolhe⟧
            Permuta(k + 1);                ⟦desce⟧
            usado[i] = false;              ⟦desfaz⟧
        }
}                                          ⟦volta⟧`,
  },
  *passos(e) {
    const n = e.numeros?.[0] ?? 3;
    const atual: (number | null)[] = Array(n).fill(null);
    const usado = Array(n + 1).fill(false);
    const arv = new ArvoreViva();
    arv.novo('início');
    let saida = '', folhas = 0, chamadas = 0;
    const foto = (linha: string, explicacao: string, no: string, k: number, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [
        { tipo: 'vetor', modo: 'caixas', titulo: 'atual', valores: atual.map((x) => (x === null ? '' : x)), destaques: k < n ? { [k]: 'atual' } : {}, ponteiros: k < n ? [{ indice: k, rotulo: 'k' }] : [] },
        arv.desenho('Árvore de decisões', no),
      ],
      linha, explicacao, saida, contadores: { chamadas, 'permutações': folhas }, variaveis: { k }, ...extra,
    });
    function* permuta(k: number, no: string): Generator<Passo, void> {
      chamadas++;
      yield foto('chama', `permuta(${k}): escolher o número da posição ${k}.`, no, k);
      if (k === n) {
        folhas++;
        saida += atual.join(' ') + '\n';
        arv.nos.find((x) => x.id === no)!.destaque = 'ok';
        yield foto('imprime', `Todas as posições preenchidas: imprime ${atual.join(' ')}.`, no, k, { marco: `permutação ${folhas}` });
        return;
      }
      for (let i = 1; i <= n; i++) {
        if (usado[i]) { yield foto('testa', `${i} já está em uso nesta permutação: pula.`, no, k, { variaveis: { k, i } }); continue; }
        usado[i] = true;
        atual[k] = i;
        const filho = arv.novo(String(i), no);
        yield foto('escolhe', `Escolhe ${i} para a posição ${k} e desce.`, filho.id, k, { variaveis: { k, i } });
        yield* permuta(k + 1, filho.id);
        usado[i] = false;
        atual[k] = null;
        yield foto('desfaz', `Voltou: desfaz a escolha de ${i} (fica livre de novo) e tenta o próximo.`, no, k, { variaveis: { k, i } });
      }
      yield foto('volta', `Acabaram as opções da posição ${k}: volta um nível.`, no, k);
    }
    yield* permuta(0, 'n0');
    yield foto('volta', `Fim: ${folhas} permutações (${n}! = ${folhas}).`, 'n0', n);
  },
};

// ---------------------------------------------------------------- N-rainhas

export const nRainhas: Visualizacao = {
  id: 'n-rainhas',
  grupo: GRUPO,
  titulo: 'N-rainhas (backtracking)',
  resumo: 'Uma rainha por linha: tenta cada coluna livre de ataques; se a linha seguinte não tiver saída, volta e tenta outra.',
  entrada: { tipo: 'numeros', campos: [{ rotulo: 'n', padrao: 4, min: 4, max: 6 }] },
  codigos: {
    pseudocodigo: `funcao resolve(lin: inteiro): logico        ⟦chama⟧
inicio
   se lin = n entao retorne verdadeiro       ⟦fim⟧
   para c de 0 ate n - 1 faca                ⟦laco⟧
      se pode(lin, c) entao                  ⟦testa⟧
         col[lin] <- c                       ⟦coloca⟧
         se resolve(lin + 1) entao           ⟦desce⟧
            retorne verdadeiro
         fimse
         col[lin] <- -1                      ⟦tira⟧
      fimse
   fimpara
   retorne falso                             ⟦volta⟧
fimfuncao
// pode: nenhuma rainha acima na coluna c nem nas diagonais`,
    c: `int resolve(int lin) {                       ⟦chama⟧
    if (lin == n) return 1;                  ⟦fim⟧
    for (int c = 0; c < n; c++)              ⟦laco⟧
        if (pode(lin, c)) {                  ⟦testa⟧
            col[lin] = c;                    ⟦coloca⟧
            if (resolve(lin + 1)) return 1;  ⟦desce⟧
            col[lin] = -1;                   ⟦tira⟧
        }
    return 0;                                ⟦volta⟧
}
/* pode: para i < lin, col[i] != c e abs(col[i] - c) != lin - i */`,
    python: `def resolve(lin):                            ⟦chama⟧
    if lin == n:                             ⟦fim⟧
        return True
    for c in range(n):                       ⟦laco⟧
        if pode(lin, c):                     ⟦testa⟧
            col[lin] = c                     ⟦coloca⟧
            if resolve(lin + 1):             ⟦desce⟧
                return True
            col[lin] = -1                    ⟦tira⟧
    return False                             ⟦volta⟧
# pode: para i < lin, col[i] != c e abs(col[i] - c) != lin - i`,
    csharp: `static bool Resolve(int lin)                 ⟦chama⟧
{
    if (lin == n) return true;               ⟦fim⟧
    for (int c = 0; c < n; c++)              ⟦laco⟧
        if (Pode(lin, c))                    ⟦testa⟧
        {
            col[lin] = c;                    ⟦coloca⟧
            if (Resolve(lin + 1)) return true;   ⟦desce⟧
            col[lin] = -1;                   ⟦tira⟧
        }
    return false;                            ⟦volta⟧
}
// Pode: para i < lin, col[i] != c e Math.Abs(col[i] - c) != lin - i`,
  },
  *passos(e) {
    const n = e.numeros?.[0] ?? 4;
    const col = Array(n).fill(-1);
    let colocacoes = 0, testes = 0;
    const foto = (linha: string, explicacao: string, cel: { l: number; c: number; d: Destaque }[] = [], extra: Partial<Passo> = {}): Passo => ({
      desenhos: [
        { tipo: 'vetor', modo: 'caixas', titulo: 'col[linha] (-1 = sem rainha)', valores: [...col] },
        {
          tipo: 'tabela', titulo: 'Tabuleiro', colunas: Array.from({ length: n }, (_, c) => String(c)), linhas: Array.from({ length: n }, (_, l) => String(l)),
          celulas: Array.from({ length: n }, (_, l) => Array.from({ length: n }, (_, c) => (col[l] === c ? 'Q' : ''))),
          destaques: [...col.flatMap((c, l) => (c >= 0 ? [{ l, c, d: 'ok' as Destaque }] : [])), ...cel],
        },
      ],
      linha, explicacao, contadores: { 'testes de posição': testes, 'colocações': colocacoes }, ...extra,
    });
    const atacante = (lin: number, c: number) => {
      for (let i = 0; i < lin; i++) if (col[i] === c || Math.abs(col[i] - c) === lin - i) return i;
      return -1;
    };
    function* resolve(lin: number): Generator<Passo, boolean> {
      yield foto('chama', lin < n ? `resolve(${lin}): procurar uma coluna para a rainha da linha ${lin}.` : `resolve(${n}): todas as linhas têm rainha.`, [], { variaveis: { lin } });
      if (lin === n) return true;
      for (let c = 0; c < n; c++) {
        testes++;
        const i = atacante(lin, c);
        if (i >= 0) {
          yield foto('testa', `(${lin}, ${c}) é atacada pela rainha da linha ${i} (coluna ${col[i]}${col[i] === c ? '' : ', na diagonal'}).`,
            [{ l: lin, c, d: 'trocando' }, { l: i, c: col[i], d: 'comparando' }], { variaveis: { lin, c } });
          continue;
        }
        col[lin] = c;
        colocacoes++;
        yield foto('coloca', `(${lin}, ${c}) está livre: coloca a rainha e desce para a linha ${lin + 1}.`, [{ l: lin, c, d: 'atual' }], { variaveis: { lin, c }, marco: `colocação ${colocacoes}` });
        if (yield* resolve(lin + 1)) return true;
        col[lin] = -1;
        yield foto('tira', `A linha ${lin + 1} não teve saída: tira a rainha de (${lin}, ${c}) e tenta a próxima coluna.`, [{ l: lin, c, d: 'trocando' }], { variaveis: { lin, c } });
      }
      yield foto('volta', `Nenhuma coluna serve na linha ${lin}: devolve falso (backtracking).`, [], { variaveis: { lin } });
      return false;
    }
    yield* resolve(0);
    yield foto('fim', `Solução: col = [${col.join(', ')}], com ${colocacoes} colocações e ${testes} testes.`, [], { variaveis: { resultado: `[${col.join(', ')}]` } });
  },
};

export const VISUALIZACOES_RECURSAO: Visualizacao[] = [fibonacciIngenuo, fibonacciMemo, hanoi, permutacoes, nRainhas];
