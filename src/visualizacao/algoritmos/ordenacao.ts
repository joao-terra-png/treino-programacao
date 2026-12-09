// Algoritmos de ordenação (além do bubble sort): selection, insertion, shell, merge, quick, heap, counting e radix.
// Cada um marca os fins de etapa com `marco` (ex.: "passada 2"), usados nos exercícios "qual o estado depois de…?".
import type { Desenho, Destaque, Passo, Visualizacao } from '../tipos.ts';

const GRUPO = 'Ordenação';
type Ponteiros = { indice: number; rotulo: string }[];

function barras(v: number[], destaques: Record<number, Destaque> = {}, ponteiros: Ponteiros = [], titulo?: string): Desenho {
  const d: Desenho = { tipo: 'vetor', modo: 'barras', valores: [...v], destaques, ponteiros };
  if (titulo) d.titulo = titulo;
  return d;
}

function caixas(v: (number | string)[], destaques: Record<number, Destaque> = {}, ponteiros: Ponteiros = [], titulo?: string): Desenho {
  const d: Desenho = { tipo: 'vetor', modo: 'caixas', valores: [...v], destaques, ponteiros };
  if (titulo) d.titulo = titulo;
  return d;
}

/** Destaca como "ok" as posições do intervalo [de, ate). */
function prontos(de: number, ate: number): Record<number, Destaque> {
  const r: Record<number, Destaque> = {};
  for (let k = de; k < ate; k++) r[k] = 'ok';
  return r;
}

const ENTRADA_PADRAO = { tipo: 'vetor' as const, padrao: [29, 10, 14, 37, 13, 5, 21, 8], min: 1, max: 99, tamanhoMin: 2, tamanhoMax: 14 };

// ---------------------------------------------------------------- selection sort

export const selectionSort: Visualizacao = {
  id: 'selection-sort',
  grupo: GRUPO,
  titulo: 'Ordenação por seleção (selection sort)',
  resumo: 'A cada passada acha o menor dos que faltam e o troca com a primeira posição ainda não ordenada.',
  entrada: ENTRADA_PADRAO,
  codigos: {
    pseudocodigo: `para i de 0 ate n - 2 faca              ⟦externo⟧
   menor <- i                           ⟦externo⟧
   para j de i + 1 ate n - 1 faca       ⟦interno⟧
      se v[j] < v[menor] entao          ⟦compara⟧
         menor <- j                     ⟦novo_menor⟧
      fimse
   fimpara
   se menor <> i entao                  ⟦troca⟧
      aux <- v[i]                       ⟦troca⟧
      v[i] <- v[menor]                  ⟦troca⟧
      v[menor] <- aux                   ⟦troca⟧
   fimse
fimpara                                 ⟦fim⟧`,
    c: `for (int i = 0; i < n - 1; i++) {        ⟦externo⟧
    int menor = i;                       ⟦externo⟧
    for (int j = i + 1; j < n; j++) {    ⟦interno⟧
        if (v[j] < v[menor])             ⟦compara⟧
            menor = j;                   ⟦novo_menor⟧
    }
    if (menor != i) {                    ⟦troca⟧
        int aux = v[i];                  ⟦troca⟧
        v[i] = v[menor];                 ⟦troca⟧
        v[menor] = aux;                  ⟦troca⟧
    }
}                                        ⟦fim⟧`,
    python: `for i in range(n - 1):                   ⟦externo⟧
    menor = i                            ⟦externo⟧
    for j in range(i + 1, n):            ⟦interno⟧
        if v[j] < v[menor]:              ⟦compara⟧
            menor = j                    ⟦novo_menor⟧
    if menor != i:                       ⟦troca⟧
        v[i], v[menor] = v[menor], v[i]  ⟦troca,fim⟧`,
    csharp: `for (int i = 0; i < n - 1; i++)          ⟦externo⟧
{
    int menor = i;                       ⟦externo⟧
    for (int j = i + 1; j < n; j++)      ⟦interno⟧
    {
        if (v[j] < v[menor])             ⟦compara⟧
            menor = j;                   ⟦novo_menor⟧
    }
    if (menor != i)                      ⟦troca⟧
        (v[i], v[menor]) = (v[menor], v[i]);  ⟦troca⟧
}                                        ⟦fim⟧`,
  },
  *passos({ vetor = [] }) {
    const v = [...vetor];
    const n = v.length;
    let comparacoes = 0, trocas = 0;
    const passo = (linha: string, explicacao: string, i: number, extra: Record<number, Destaque>, ptr: Ponteiros, vars: Record<string, number>, marco?: string): Passo => {
      const p: Passo = { desenhos: [barras(v, { ...prontos(0, i), ...extra }, ptr)], linha, explicacao, variaveis: { n, ...vars }, contadores: { comparações: comparacoes, trocas } };
      if (marco) p.marco = marco;
      return p;
    };
    for (let i = 0; i < n - 1; i++) {
      let menor = i;
      yield passo('externo', `Passada ${i + 1}: procurar o menor entre as posições ${i} e ${n - 1}. Por enquanto o menor é v[${i}] = ${v[i]}.`, i, { [i]: 'atual' }, [{ indice: i, rotulo: 'i, menor' }], { i, menor });
      for (let j = i + 1; j < n; j++) {
        comparacoes++;
        const menorQue = v[j]! < v[menor]!;
        yield passo('compara', `${v[j]} < ${v[menor]}? ${menorQue ? 'Sim.' : 'Não.'}`, i, { [menor]: 'atual', [j]: 'comparando' }, [{ indice: menor, rotulo: 'menor' }, { indice: j, rotulo: 'j' }], { i, menor, j });
        if (menorQue) {
          menor = j;
          yield passo('novo_menor', `Novo menor: v[${j}] = ${v[j]}.`, i, { [menor]: 'atual' }, [{ indice: menor, rotulo: 'menor' }], { i, menor, j });
        }
      }
      if (menor !== i) {
        [v[i], v[menor]] = [v[menor]!, v[i]!];
        trocas++;
        yield passo('troca', `Troca v[${i}] com v[${menor}]: o ${v[i]} vai para o seu lugar definitivo.`, i, { [i]: 'trocando', [menor]: 'trocando' }, [{ indice: i, rotulo: 'i' }, { indice: menor, rotulo: 'menor' }], { i, menor }, `passada ${i + 1}`);
      } else {
        yield passo('troca', `O menor já está na posição ${i}: nada a trocar.`, i, { [i]: 'ok' }, [{ indice: i, rotulo: 'i' }], { i, menor }, `passada ${i + 1}`);
      }
    }
    yield passo('fim', `Ordenado: ${comparacoes} comparações (sempre n(n−1)/2) e ${trocas} trocas (no máximo n − 1).`, n, {}, [], {});
  },
};

// ---------------------------------------------------------------- insertion sort

export const insertionSort: Visualizacao = {
  id: 'insertion-sort',
  grupo: GRUPO,
  titulo: 'Ordenação por inserção (insertion sort)',
  resumo: 'Como arrumar cartas na mão: cada elemento é inserido no lugar certo da parte já ordenada.',
  entrada: ENTRADA_PADRAO,
  codigos: {
    pseudocodigo: `para i de 1 ate n - 1 faca                ⟦externo⟧
   x <- v[i]                              ⟦pega⟧
   j <- i - 1                             ⟦pega⟧
   enquanto (j >= 0) e (v[j] > x) faca    ⟦compara⟧
      v[j + 1] <- v[j]                    ⟦desloca⟧
      j <- j - 1                          ⟦desloca⟧
   fimenquanto
   v[j + 1] <- x                          ⟦insere⟧
fimpara                                   ⟦fim⟧`,
    c: `for (int i = 1; i < n; i++) {             ⟦externo⟧
    int x = v[i];                         ⟦pega⟧
    int j = i - 1;                        ⟦pega⟧
    while (j >= 0 && v[j] > x) {          ⟦compara⟧
        v[j + 1] = v[j];                  ⟦desloca⟧
        j--;                              ⟦desloca⟧
    }
    v[j + 1] = x;                         ⟦insere⟧
}                                         ⟦fim⟧`,
    python: `for i in range(1, n):                     ⟦externo⟧
    x = v[i]                              ⟦pega⟧
    j = i - 1                             ⟦pega⟧
    while j >= 0 and v[j] > x:            ⟦compara⟧
        v[j + 1] = v[j]                   ⟦desloca⟧
        j -= 1                            ⟦desloca⟧
    v[j + 1] = x                          ⟦insere,fim⟧`,
    csharp: `for (int i = 1; i < n; i++)               ⟦externo⟧
{
    int x = v[i];                         ⟦pega⟧
    int j = i - 1;                        ⟦pega⟧
    while (j >= 0 && v[j] > x)            ⟦compara⟧
    {
        v[j + 1] = v[j];                  ⟦desloca⟧
        j--;                              ⟦desloca⟧
    }
    v[j + 1] = x;                         ⟦insere⟧
}                                         ⟦fim⟧`,
  },
  *passos({ vetor = [] }) {
    const v = [...vetor];
    const n = v.length;
    let comparacoes = 0, movimentos = 0;
    const passo = (linha: string, explicacao: string, ordenadoAte: number, extra: Record<number, Destaque>, ptr: Ponteiros, vars: Record<string, number>, marco?: string): Passo => {
      const p: Passo = { desenhos: [barras(v, { ...prontos(0, ordenadoAte), ...extra }, ptr)], linha, explicacao, variaveis: { n, ...vars }, contadores: { comparações: comparacoes, movimentos } };
      if (marco) p.marco = marco;
      return p;
    };
    for (let i = 1; i < n; i++) {
      const x = v[i]!;
      let j = i - 1;
      yield passo('pega', `Invariante: v[0..${i - 1}] já está ordenado. Pegamos x = v[${i}] = ${x} para inserir nessa parte.`, i, { [i]: 'atual' }, [{ indice: i, rotulo: 'i' }], { i, x, j });
      while (true) {
        if (j < 0) {
          yield passo('compara', 'j = −1: chegamos ao começo do vetor.', i, {}, [], { i, x, j });
          break;
        }
        comparacoes++;
        const maior = v[j]! > x;
        yield passo('compara', `v[${j}] = ${v[j]} > ${x}? ${maior ? 'Sim: ele precisa andar uma casa para a direita.' : 'Não: achamos o lugar de x.'}`, i, { [j]: 'comparando' }, [{ indice: j, rotulo: 'j' }], { i, x, j });
        if (!maior) break;
        v[j + 1] = v[j]!;
        movimentos++;
        j--;
        yield passo('desloca', `Desloca ${v[j + 1]} para a posição ${j + 2}.`, i, { [j + 2]: 'trocando' }, (j >= 0 ? [{ indice: j, rotulo: 'j' }] : []), { i, x, j });
      }
      v[j + 1] = x;
      movimentos++;
      yield passo('insere', `Põe x = ${x} na posição ${j + 1}. Agora v[0..${i}] está ordenado.`, i + 1, { [j + 1]: 'trocando' }, [{ indice: j + 1, rotulo: 'j+1' }], { i, x, j }, `passada ${i}`);
    }
    yield passo('fim', `Ordenado com ${comparacoes} comparações e ${movimentos} movimentos. Vetor quase ordenado = quase nenhum deslocamento: O(n) no melhor caso.`, n, {}, [], {});
  },
};

// ---------------------------------------------------------------- shell sort

export const shellSort: Visualizacao = {
  id: 'shell-sort',
  grupo: GRUPO,
  titulo: 'Shell sort',
  resumo: 'Insertion sort com saltos: primeiro arruma elementos distantes (gap grande), depois diminui o gap até 1.',
  entrada: { ...ENTRADA_PADRAO, padrao: [35, 33, 42, 10, 14, 19, 27, 44, 26, 31] },
  codigos: {
    pseudocodigo: `h <- n div 2                                 ⟦gap⟧
enquanto h > 0 faca                          ⟦gap⟧
   para i de h ate n - 1 faca                ⟦externo⟧
      x <- v[i]                              ⟦pega⟧
      j <- i                                 ⟦pega⟧
      enquanto (j >= h) e (v[j - h] > x) faca  ⟦compara⟧
         v[j] <- v[j - h]                    ⟦desloca⟧
         j <- j - h                          ⟦desloca⟧
      fimenquanto
      v[j] <- x                              ⟦insere⟧
   fimpara
   h <- h div 2                              ⟦proximo⟧
fimenquanto                                  ⟦fim⟧`,
    c: `for (int h = n / 2; h > 0; h /= 2) {         ⟦gap,proximo⟧
    for (int i = h; i < n; i++) {            ⟦externo⟧
        int x = v[i];                        ⟦pega⟧
        int j = i;                           ⟦pega⟧
        while (j >= h && v[j - h] > x) {     ⟦compara⟧
            v[j] = v[j - h];                 ⟦desloca⟧
            j -= h;                          ⟦desloca⟧
        }
        v[j] = x;                            ⟦insere⟧
    }
}                                            ⟦fim⟧`,
    python: `h = n // 2                                   ⟦gap⟧
while h > 0:                                 ⟦gap⟧
    for i in range(h, n):                    ⟦externo⟧
        x = v[i]                             ⟦pega⟧
        j = i                                ⟦pega⟧
        while j >= h and v[j - h] > x:       ⟦compara⟧
            v[j] = v[j - h]                  ⟦desloca⟧
            j -= h                           ⟦desloca⟧
        v[j] = x                             ⟦insere⟧
    h //= 2                                  ⟦proximo,fim⟧`,
    csharp: `for (int h = n / 2; h > 0; h /= 2)           ⟦gap,proximo⟧
{
    for (int i = h; i < n; i++)              ⟦externo⟧
    {
        int x = v[i];                        ⟦pega⟧
        int j = i;                           ⟦pega⟧
        while (j >= h && v[j - h] > x)       ⟦compara⟧
        {
            v[j] = v[j - h];                 ⟦desloca⟧
            j -= h;                          ⟦desloca⟧
        }
        v[j] = x;                            ⟦insere⟧
    }
}                                            ⟦fim⟧`,
  },
  *passos({ vetor = [] }) {
    const v = [...vetor];
    const n = v.length;
    let comparacoes = 0, movimentos = 0;
    const passo = (linha: string, explicacao: string, extra: Record<number, Destaque>, ptr: Ponteiros, vars: Record<string, number>, marco?: string): Passo => {
      const p: Passo = { desenhos: [barras(v, extra, ptr)], linha, explicacao, variaveis: { n, ...vars }, contadores: { comparações: comparacoes, movimentos } };
      if (marco) p.marco = marco;
      return p;
    };
    for (let h = Math.floor(n / 2); h > 0; h = Math.floor(h / 2)) {
      yield passo('gap', h === 1 ? 'h = 1: agora é um insertion sort comum, mas o vetor já está quase ordenado (pouco a deslocar).' : `h = ${h}: cada elemento é comparado com o que está ${h} posições antes. São ${h} "subvetores" intercalados.`, {}, [], { h });
      for (let i = h; i < n; i++) {
        const x = v[i]!;
        let j = i;
        yield passo('pega', `x = v[${i}] = ${x}. As posições do mesmo subvetor (de ${h} em ${h}) ficam em destaque; as outras, apagadas.`, { ...apagarOutros(n, i, h), [i]: 'atual' }, [{ indice: i, rotulo: 'i' }], { h, i, x, j });
        while (j >= h) {
          comparacoes++;
          const maior = v[j - h]! > x;
          yield passo('compara', `v[${j - h}] = ${v[j - h]} > ${x}? ${maior ? 'Sim: desloca.' : 'Não.'}`, { ...apagarOutros(n, i, h), [j - h]: 'comparando' }, [{ indice: j - h, rotulo: 'j−h' }], { h, i, x, j });
          if (!maior) break;
          v[j] = v[j - h]!;
          movimentos++;
          j -= h;
          yield passo('desloca', `${v[j + h]} anda ${h} casas para a direita.`, { ...apagarOutros(n, i, h), [j + h]: 'trocando' }, [{ indice: j, rotulo: 'j' }], { h, i, x, j });
        }
        v[j] = x;
        movimentos++;
        yield passo('insere', `x = ${x} fica na posição ${j}.`, { ...apagarOutros(n, i, h), [j]: 'trocando' }, [{ indice: j, rotulo: 'j' }], { h, i, x, j });
      }
      yield passo('proximo', `Fim do gap ${h}: os elementos a ${h} posições de distância estão em ordem entre si.`, {}, [], { h }, `gap ${h}`);
    }
    yield passo('fim', `Ordenado com ${comparacoes} comparações e ${movimentos} movimentos.`, prontos(0, n), [], {});
  },
};

/** No shell sort, apaga as posições que não são do subvetor de i. */
function apagarOutros(n: number, i: number, h: number): Record<number, Destaque> {
  const r: Record<number, Destaque> = {};
  for (let k = 0; k < n; k++) if ((k - i) % h !== 0) r[k] = 'apagado';
  return r;
}

// ---------------------------------------------------------------- merge sort

export const mergeSort: Visualizacao = {
  id: 'merge-sort',
  grupo: GRUPO,
  titulo: 'Merge sort (intercalação)',
  resumo: 'Divide o vetor ao meio até sobrar um elemento e intercala as metades já ordenadas. Sempre O(n log n).',
  entrada: ENTRADA_PADRAO,
  codigos: {
    pseudocodigo: `procedimento intercala(ini, meio, fim)
   i <- ini; j <- meio + 1; k <- ini              ⟦inicia⟧
   enquanto (i <= meio) e (j <= fim) faca         ⟦compara⟧
      se v[i] <= v[j] entao                       ⟦copia⟧
         aux[k] <- v[i]; i <- i + 1               ⟦copia⟧
      senao
         aux[k] <- v[j]; j <- j + 1               ⟦copia⟧
      fimse
      k <- k + 1                                  ⟦copia⟧
   fimenquanto
   copie o que sobrou de v[i..meio] ou v[j..fim]  ⟦resto⟧
   v[ini..fim] <- aux[ini..fim]                   ⟦volta⟧
fimprocedimento

procedimento merge_sort(ini, fim)
   se ini >= fim entao retorne                    ⟦base⟧
   meio <- (ini + fim) div 2                      ⟦divide⟧
   merge_sort(ini, meio)                          ⟦esq⟧
   merge_sort(meio + 1, fim)                      ⟦dir⟧
   intercala(ini, meio, fim)                      ⟦intercala⟧
fimprocedimento`,
    c: `void intercala(int v[], int ini, int meio, int fim, int aux[]) {
    int i = ini, j = meio + 1, k = ini;               ⟦inicia⟧
    while (i <= meio && j <= fim)                     ⟦compara⟧
        aux[k++] = (v[i] <= v[j]) ? v[i++] : v[j++];  ⟦copia⟧
    while (i <= meio) aux[k++] = v[i++];              ⟦resto⟧
    while (j <= fim)  aux[k++] = v[j++];              ⟦resto⟧
    for (k = ini; k <= fim; k++) v[k] = aux[k];       ⟦volta⟧
}

void merge_sort(int v[], int ini, int fim, int aux[]) {
    if (ini >= fim) return;                           ⟦base⟧
    int meio = (ini + fim) / 2;                       ⟦divide⟧
    merge_sort(v, ini, meio, aux);                    ⟦esq⟧
    merge_sort(v, meio + 1, fim, aux);                ⟦dir⟧
    intercala(v, ini, meio, fim, aux);                ⟦intercala⟧
}`,
    python: `def intercala(v, ini, meio, fim, aux):
    i, j, k = ini, meio + 1, ini                  ⟦inicia⟧
    while i <= meio and j <= fim:                 ⟦compara⟧
        if v[i] <= v[j]:                          ⟦copia⟧
            aux[k] = v[i]; i += 1                 ⟦copia⟧
        else:
            aux[k] = v[j]; j += 1                 ⟦copia⟧
        k += 1                                    ⟦copia⟧
    aux[k:fim + 1] = v[i:meio + 1] + v[j:fim + 1] ⟦resto⟧
    v[ini:fim + 1] = aux[ini:fim + 1]             ⟦volta⟧

def merge_sort(v, ini, fim, aux):
    if ini >= fim:                                ⟦base⟧
        return                                    ⟦base⟧
    meio = (ini + fim) // 2                       ⟦divide⟧
    merge_sort(v, ini, meio, aux)                 ⟦esq⟧
    merge_sort(v, meio + 1, fim, aux)             ⟦dir⟧
    intercala(v, ini, meio, fim, aux)             ⟦intercala⟧`,
    csharp: `static void Intercala(int[] v, int ini, int meio, int fim, int[] aux)
{
    int i = ini, j = meio + 1, k = ini;               ⟦inicia⟧
    while (i <= meio && j <= fim)                     ⟦compara⟧
        aux[k++] = (v[i] <= v[j]) ? v[i++] : v[j++];  ⟦copia⟧
    while (i <= meio) aux[k++] = v[i++];              ⟦resto⟧
    while (j <= fim) aux[k++] = v[j++];               ⟦resto⟧
    for (k = ini; k <= fim; k++) v[k] = aux[k];       ⟦volta⟧
}

static void MergeSort(int[] v, int ini, int fim, int[] aux)
{
    if (ini >= fim) return;                           ⟦base⟧
    int meio = (ini + fim) / 2;                       ⟦divide⟧
    MergeSort(v, ini, meio, aux);                     ⟦esq⟧
    MergeSort(v, meio + 1, fim, aux);                 ⟦dir⟧
    Intercala(v, ini, meio, fim, aux);                ⟦intercala⟧
}`,
  },
  *passos({ vetor = [] }) {
    const v = [...vetor];
    const n = v.length;
    const aux: (number | string)[] = Array(n).fill('');
    let comparacoes = 0, copias = 0, nIntercalacoes = 0;
    const fora = (ini: number, fim: number): Record<number, Destaque> => {
      const r: Record<number, Destaque> = {};
      for (let k = 0; k < n; k++) if (k < ini || k > fim) r[k] = 'apagado';
      return r;
    };
    const passo = (linha: string, explicacao: string, ini: number, fim: number, extra: Record<number, Destaque>, ptr: Ponteiros, vars: Record<string, number | string>, auxDest: Record<number, Destaque> = {}, marco?: string): Passo => {
      const p: Passo = {
        desenhos: [barras(v, { ...fora(ini, fim), ...extra }, ptr), caixas(aux, auxDest, [], 'aux (vetor auxiliar)')],
        linha, explicacao, variaveis: { ...vars }, contadores: { comparações: comparacoes, cópias: copias },
      };
      if (marco) p.marco = marco;
      return p;
    };
    function* ordena(ini: number, fim: number, prof: number): Generator<Passo> {
      const chamada = `merge_sort(${ini}, ${fim})`;
      if (ini >= fim) {
        yield passo('base', `${chamada}: um elemento só já está ordenado.`, ini, fim, { [ini]: 'ok' }, [], { chamada, profundidade: prof });
        return;
      }
      const meio = Math.floor((ini + fim) / 2);
      yield passo('divide', `${chamada}: divide em [${ini}..${meio}] e [${meio + 1}..${fim}].`, ini, fim, {}, [{ indice: ini, rotulo: 'ini' }, { indice: meio, rotulo: 'meio' }, { indice: fim, rotulo: 'fim' }], { chamada, meio, profundidade: prof });
      yield* ordena(ini, meio, prof + 1);
      yield* ordena(meio + 1, fim, prof + 1);
      // intercala
      let i = ini, j = meio + 1, k = ini;
      for (let x = ini; x <= fim; x++) aux[x] = '';
      yield passo('inicia', `Intercalar [${ini}..${meio}] e [${meio + 1}..${fim}], as duas já ordenadas.`, ini, fim, {}, [{ indice: i, rotulo: 'i' }, { indice: j, rotulo: 'j' }], { chamada: `intercala(${ini}, ${meio}, ${fim})`, i, j, k });
      while (i <= meio && j <= fim) {
        comparacoes++;
        const daEsq = v[i]! <= v[j]!;
        yield passo('compara', `${v[i]} <= ${v[j]}? ${daEsq ? `Sim: o ${v[i]} vai primeiro.` : `Não: o ${v[j]} vai primeiro.`}`, ini, fim, { [i]: 'comparando', [j]: 'comparando' }, [{ indice: i, rotulo: 'i' }, { indice: j, rotulo: 'j' }], { i, j, k });
        aux[k] = daEsq ? v[i++]! : v[j++]!;
        copias++;
        yield passo('copia', `aux[${k}] = ${aux[k]}.`, ini, fim, {}, [...(i <= meio ? [{ indice: i, rotulo: 'i' }] : []), ...(j <= fim ? [{ indice: j, rotulo: 'j' }] : [])], { i, j, k: k + 1 }, { [k]: 'trocando' });
        k++;
      }
      if (i <= meio || j <= fim) {
        const de = k;
        while (i <= meio) { aux[k++] = v[i++]!; copias++; }
        while (j <= fim) { aux[k++] = v[j++]!; copias++; }
        const d: Record<number, Destaque> = {};
        for (let x = de; x < k; x++) d[x] = 'trocando';
        yield passo('resto', 'Uma das metades acabou: o que sobrou da outra já está em ordem e é copiado direto.', ini, fim, {}, [], { i, j, k }, d);
      }
      for (let x = ini; x <= fim; x++) { v[x] = aux[x] as number; copias++; }
      nIntercalacoes++;
      yield passo('volta', `Copia aux[${ini}..${fim}] de volta para v: este trecho está ordenado.`, ini, fim, prontos(ini, fim + 1), [], { chamada: `intercala(${ini}, ${meio}, ${fim})` }, {}, `intercalação ${nIntercalacoes}`);
      if (prof === 0) {
        yield passo('intercala', `Ordenado com ${comparacoes} comparações e ${copias} cópias. A recursão tem cerca de log₂ n níveis, e cada nível intercala n elementos: O(n log n).`, 0, n - 1, prontos(0, n), [], {});
      }
    }
    if (n < 2) {
      yield passo('base', 'Um elemento só: nada a fazer.', 0, n - 1, prontos(0, n), [], {});
      return;
    }
    yield* ordena(0, n - 1, 0);
  },
};

// ---------------------------------------------------------------- quick sort

const PIVOS = ['último', 'meio', 'mediana de três'];

export const quickSort: Visualizacao = {
  id: 'quick-sort',
  grupo: GRUPO,
  titulo: 'Quicksort (partição de Lomuto)',
  resumo: 'Escolhe um pivô, põe os menores à esquerda e os maiores à direita, e repete em cada lado. A escolha do pivô muda tudo.',
  entrada: { ...ENTRADA_PADRAO, escolha: { rotulo: 'Pivô', opcoes: PIVOS } },
  codigos: {
    pseudocodigo: `funcao particiona(ini, fim): inteiro
   p <- escolhe_pivo(ini, fim)    // último, meio ou mediana de três  ⟦pivo⟧
   troque v[p] e v[fim]                                ⟦pivo⟧
   pivo <- v[fim]; i <- ini                            ⟦pivo⟧
   para j de ini ate fim - 1 faca                      ⟦laco⟧
      se v[j] < pivo entao                             ⟦compara⟧
         troque v[i] e v[j]; i <- i + 1                ⟦troca⟧
      fimse
   fimpara
   troque v[i] e v[fim]                                ⟦final⟧
   retorne i                                           ⟦final⟧
fimfuncao

procedimento quick_sort(ini, fim)
   se ini >= fim entao retorne                         ⟦base⟧
   q <- particiona(ini, fim)                           ⟦particiona⟧
   quick_sort(ini, q - 1)                              ⟦esq⟧
   quick_sort(q + 1, fim)                              ⟦dir⟧
fimprocedimento`,
    c: `int particiona(int v[], int ini, int fim) {
    int p = escolhe_pivo(v, ini, fim);  /* último, meio ou mediana de três */  ⟦pivo⟧
    troca(&v[p], &v[fim]);                             ⟦pivo⟧
    int pivo = v[fim], i = ini;                        ⟦pivo⟧
    for (int j = ini; j < fim; j++) {                  ⟦laco⟧
        if (v[j] < pivo) {                             ⟦compara⟧
            troca(&v[i], &v[j]);                       ⟦troca⟧
            i++;                                       ⟦troca⟧
        }
    }
    troca(&v[i], &v[fim]);                             ⟦final⟧
    return i;                                          ⟦final⟧
}

void quick_sort(int v[], int ini, int fim) {
    if (ini >= fim) return;                            ⟦base⟧
    int q = particiona(v, ini, fim);                   ⟦particiona⟧
    quick_sort(v, ini, q - 1);                         ⟦esq⟧
    quick_sort(v, q + 1, fim);                         ⟦dir⟧
}`,
    python: `def particiona(v, ini, fim):
    p = escolhe_pivo(v, ini, fim)  # último, meio ou mediana de três  ⟦pivo⟧
    v[p], v[fim] = v[fim], v[p]                        ⟦pivo⟧
    pivo, i = v[fim], ini                              ⟦pivo⟧
    for j in range(ini, fim):                          ⟦laco⟧
        if v[j] < pivo:                                ⟦compara⟧
            v[i], v[j] = v[j], v[i]                    ⟦troca⟧
            i += 1                                     ⟦troca⟧
    v[i], v[fim] = v[fim], v[i]                        ⟦final⟧
    return i                                           ⟦final⟧

def quick_sort(v, ini, fim):
    if ini >= fim:                                     ⟦base⟧
        return                                         ⟦base⟧
    q = particiona(v, ini, fim)                        ⟦particiona⟧
    quick_sort(v, ini, q - 1)                          ⟦esq⟧
    quick_sort(v, q + 1, fim)                          ⟦dir⟧`,
    csharp: `static int Particiona(int[] v, int ini, int fim)
{
    int p = EscolhePivo(v, ini, fim);  // último, meio ou mediana de três  ⟦pivo⟧
    (v[p], v[fim]) = (v[fim], v[p]);                   ⟦pivo⟧
    int pivo = v[fim], i = ini;                        ⟦pivo⟧
    for (int j = ini; j < fim; j++)                    ⟦laco⟧
    {
        if (v[j] < pivo)                               ⟦compara⟧
        {
            (v[i], v[j]) = (v[j], v[i]);               ⟦troca⟧
            i++;                                       ⟦troca⟧
        }
    }
    (v[i], v[fim]) = (v[fim], v[i]);                   ⟦final⟧
    return i;                                          ⟦final⟧
}

static void QuickSort(int[] v, int ini, int fim)
{
    if (ini >= fim) return;                            ⟦base⟧
    int q = Particiona(v, ini, fim);                   ⟦particiona⟧
    QuickSort(v, ini, q - 1);                          ⟦esq⟧
    QuickSort(v, q + 1, fim);                          ⟦dir⟧
}`,
  },
  *passos({ vetor = [], escolha = 0 }) {
    const v = [...vetor];
    const n = v.length;
    const fixos = new Set<number>();
    let comparacoes = 0, trocas = 0, nParticoes = 0, profMax = 0;
    const base = (): Record<number, Destaque> => Object.fromEntries([...fixos].map((k) => [k, 'ok' as Destaque]));
    const fora = (ini: number, fim: number): Record<number, Destaque> => {
      const r: Record<number, Destaque> = {};
      for (let k = 0; k < n; k++) if ((k < ini || k > fim) && !fixos.has(k)) r[k] = 'apagado';
      return r;
    };
    const passo = (linha: string, explicacao: string, ini: number, fim: number, extra: Record<number, Destaque>, ptr: Ponteiros, vars: Record<string, number | string>, marco?: string): Passo => {
      const p: Passo = { desenhos: [barras(v, { ...base(), ...fora(ini, fim), ...extra }, ptr)], linha, explicacao, variaveis: { pivô: PIVOS[escolha] ?? 'último', ...vars }, contadores: { comparações: comparacoes, trocas, 'profundidade máxima': profMax } };
      if (marco) p.marco = marco;
      return p;
    };
    const escolhePivo = (ini: number, fim: number): number => {
      if (escolha === 1) return Math.floor((ini + fim) / 2);
      if (escolha === 2 && fim - ini >= 2) {
        const meio = Math.floor((ini + fim) / 2);
        const tres = [ini, meio, fim].sort((a, b) => v[a]! - v[b]!);
        return tres[1]!;
      }
      return fim;
    };
    function* ordena(ini: number, fim: number, prof: number): Generator<Passo> {
      profMax = Math.max(profMax, prof);
      const chamada = `quick_sort(${ini}, ${fim})`;
      if (ini >= fim) {
        if (ini === fim) fixos.add(ini);
        yield passo('base', `${chamada}: ${ini === fim ? 'um elemento' : 'trecho vazio'}, nada a fazer.`, ini, fim, {}, [], { chamada, profundidade: prof });
        return;
      }
      const p = escolhePivo(ini, fim);
      yield passo('pivo', `${chamada}: pivô escolhido pela regra "${PIVOS[escolha]}": v[${p}] = ${v[p]}. Ele vai para o fim do trecho.`, ini, fim, { [p]: 'atual' }, [{ indice: p, rotulo: 'pivô' }], { chamada, profundidade: prof });
      if (p !== fim) { [v[p], v[fim]] = [v[fim]!, v[p]!]; trocas++; }
      const pivo = v[fim]!;
      let i = ini;
      for (let j = ini; j < fim; j++) {
        comparacoes++;
        const menor = v[j]! < pivo;
        yield passo('compara', `${v[j]} < ${pivo}? ${menor ? 'Sim: vai para o lado dos menores (posição i).' : 'Não: fica do lado dos maiores.'} Tudo antes de i é menor que o pivô.`, ini, fim, { [fim]: 'atual', [j]: 'comparando' }, [{ indice: i, rotulo: 'i' }, { indice: j, rotulo: 'j' }, { indice: fim, rotulo: 'pivô' }], { pivo, i, j });
        if (menor) {
          if (i !== j) { [v[i], v[j]] = [v[j]!, v[i]!]; trocas++; }
          yield passo('troca', i !== j ? `Troca v[${i}] e v[${j}]; i avança.` : 'i = j: troca consigo mesmo; i avança.', ini, fim, { [fim]: 'atual', [i]: 'trocando', [j]: 'trocando' }, [{ indice: i, rotulo: 'i' }, { indice: j, rotulo: 'j' }], { pivo, i: i + 1, j });
          i++;
        }
      }
      if (i !== fim) { [v[i], v[fim]] = [v[fim]!, v[i]!]; trocas++; }
      fixos.add(i);
      nParticoes++;
      yield passo('final', `O pivô ${pivo} vai para a posição ${i}: à esquerda só menores, à direita só maiores ou iguais. Ele está no lugar definitivo.`, ini, fim, { [i]: 'ok' }, [{ indice: i, rotulo: 'q' }], { pivo, q: i }, `partição ${nParticoes}`);
      yield* ordena(ini, i - 1, prof + 1);
      yield* ordena(i + 1, fim, prof + 1);
    }
    yield* ordena(0, n - 1, 0);
    for (let k = 0; k < n; k++) fixos.add(k);
    yield passo('particiona', `Ordenado: ${comparacoes} comparações, ${trocas} trocas, recursão com profundidade ${profMax}. Com pivô "último" num vetor já ordenado, cada partição só tira 1 elemento: O(n²). Experimente a entrada "Ordenada" com cada pivô.`, 0, n - 1, {}, [], {});
  },
};

// ---------------------------------------------------------------- heap sort

export const heapSort: Visualizacao = {
  id: 'heap-sort',
  grupo: GRUPO,
  titulo: 'Heap sort',
  resumo: 'Monta um heap de máximo dentro do próprio vetor e, a cada passo, leva o maior para o fim.',
  entrada: ENTRADA_PADRAO,
  codigos: {
    pseudocodigo: `procedimento desce(n, i)
   repita
      maior <- i; e <- 2 * i + 1; d <- 2 * i + 2       ⟦filhos⟧
      se (e < n) e (v[e] > v[maior]) entao maior <- e  ⟦compara⟧
      se (d < n) e (v[d] > v[maior]) entao maior <- d  ⟦compara⟧
      se maior = i entao retorne                       ⟦parou⟧
      troque v[i] e v[maior]; i <- maior               ⟦troca⟧
   ate falso
fimprocedimento

para i de n div 2 - 1 ate 0 passo -1 faca              ⟦constroi⟧
   desce(n, i)                                         ⟦constroi⟧
fimpara
para fim de n - 1 ate 1 passo -1 faca                  ⟦extrai⟧
   troque v[0] e v[fim]                                ⟦extrai⟧
   desce(fim, 0)                                       ⟦extrai⟧
fimpara                                                ⟦fim⟧`,
    c: `void desce(int v[], int n, int i) {
    while (1) {
        int maior = i, e = 2 * i + 1, d = 2 * i + 2;   ⟦filhos⟧
        if (e < n && v[e] > v[maior]) maior = e;       ⟦compara⟧
        if (d < n && v[d] > v[maior]) maior = d;       ⟦compara⟧
        if (maior == i) return;                        ⟦parou⟧
        troca(&v[i], &v[maior]);                       ⟦troca⟧
        i = maior;                                     ⟦troca⟧
    }
}

void heap_sort(int v[], int n) {
    for (int i = n / 2 - 1; i >= 0; i--)               ⟦constroi⟧
        desce(v, n, i);                                ⟦constroi⟧
    for (int fim = n - 1; fim > 0; fim--) {            ⟦extrai⟧
        troca(&v[0], &v[fim]);                         ⟦extrai⟧
        desce(v, fim, 0);                              ⟦extrai⟧
    }
}                                                      ⟦fim⟧`,
    python: `def desce(v, n, i):
    while True:
        maior, e, d = i, 2 * i + 1, 2 * i + 2          ⟦filhos⟧
        if e < n and v[e] > v[maior]: maior = e        ⟦compara⟧
        if d < n and v[d] > v[maior]: maior = d        ⟦compara⟧
        if maior == i: return                          ⟦parou⟧
        v[i], v[maior] = v[maior], v[i]                ⟦troca⟧
        i = maior                                      ⟦troca⟧

def heap_sort(v):
    n = len(v)
    for i in range(n // 2 - 1, -1, -1):                ⟦constroi⟧
        desce(v, n, i)                                 ⟦constroi⟧
    for fim in range(n - 1, 0, -1):                    ⟦extrai⟧
        v[0], v[fim] = v[fim], v[0]                    ⟦extrai⟧
        desce(v, fim, 0)                               ⟦extrai,fim⟧`,
    csharp: `static void Desce(int[] v, int n, int i)
{
    while (true)
    {
        int maior = i, e = 2 * i + 1, d = 2 * i + 2;   ⟦filhos⟧
        if (e < n && v[e] > v[maior]) maior = e;       ⟦compara⟧
        if (d < n && v[d] > v[maior]) maior = d;       ⟦compara⟧
        if (maior == i) return;                        ⟦parou⟧
        (v[i], v[maior]) = (v[maior], v[i]);           ⟦troca⟧
        i = maior;                                     ⟦troca⟧
    }
}

static void HeapSort(int[] v)
{
    int n = v.Length;
    for (int i = n / 2 - 1; i >= 0; i--)               ⟦constroi⟧
        Desce(v, n, i);                                ⟦constroi⟧
    for (int fim = n - 1; fim > 0; fim--)              ⟦extrai⟧
    {
        (v[0], v[fim]) = (v[fim], v[0]);               ⟦extrai⟧
        Desce(v, fim, 0);                              ⟦extrai⟧
    }
}                                                      ⟦fim⟧`,
  },
  *passos({ vetor = [] }) {
    const v = [...vetor];
    const n = v.length;
    let comparacoes = 0, trocas = 0, tamHeap = n;
    const passo = (linha: string, explicacao: string, extra: Record<number, Destaque>, ptr: Ponteiros, vars: Record<string, number | string>, marco?: string): Passo => {
      const p: Passo = { desenhos: [barras(v, { ...prontos(tamHeap, n), ...extra }, ptr)], linha, explicacao, variaveis: { 'tamanho do heap': tamHeap, ...vars }, contadores: { comparações: comparacoes, trocas } };
      if (marco) p.marco = marco;
      return p;
    };
    function* desce(tam: number, i0: number): Generator<Passo> {
      let i = i0;
      for (;;) {
        let maior = i;
        const e = 2 * i + 1, d = 2 * i + 2;
        const filhos: Ponteiros = [{ indice: i, rotulo: 'i' }, ...(e < tam ? [{ indice: e, rotulo: 'e' }] : []), ...(d < tam ? [{ indice: d, rotulo: 'd' }] : [])];
        if (e >= tam) {
          yield passo('filhos', `v[${i}] não tem filhos dentro do heap (2·${i}+1 = ${e} ≥ ${tam}).`, { [i]: 'atual' }, filhos, { i });
          return;
        }
        if (e < tam) { comparacoes++; if (v[e]! > v[maior]!) maior = e; }
        if (d < tam) { comparacoes++; if (v[d]! > v[maior]!) maior = d; }
        const dest: Record<number, Destaque> = { [i]: 'atual', [e]: 'comparando' };
        if (d < tam) dest[d] = 'comparando';
        yield passo('compara', `Pai v[${i}] = ${v[i]}, filhos ${d < tam ? `v[${e}] = ${v[e]} e v[${d}] = ${v[d]}` : `v[${e}] = ${v[e]}`}. O maior dos três é ${v[maior]}.`, dest, filhos, { i, e, d });
        if (maior === i) {
          yield passo('parou', `O pai já é o maior: v[${i}] está no lugar certo do heap.`, { [i]: 'ok' }, filhos, { i });
          return;
        }
        [v[i], v[maior]] = [v[maior]!, v[i]!];
        trocas++;
        yield passo('troca', `Troca o pai com o filho maior e continua descendo a partir da posição ${maior}.`, { [i]: 'trocando', [maior]: 'trocando' }, [{ indice: maior, rotulo: 'i' }], { i: maior });
        i = maior;
      }
    }
    yield passo('constroi', 'Fase 1: transformar o vetor num heap de máximo (cada pai ≥ seus filhos; os filhos de i estão em 2i+1 e 2i+2). Começamos pelo último pai.', {}, [], {});
    for (let i = Math.floor(n / 2) - 1; i >= 0; i--) yield* desce(n, i);
    yield passo('constroi', `Heap pronto: o maior (${v[0]}) está em v[0].`, { 0: 'encontrado' }, [], {}, 'heap construído');
    for (let fim = n - 1, k = 1; fim > 0; fim--, k++) {
      [v[0], v[fim]] = [v[fim]!, v[0]!];
      trocas++;
      tamHeap = fim;
      yield passo('extrai', `Fase 2: o maior vai para o fim (posição ${fim}) e sai do heap. O que estava no fim sobe para a raiz e precisa descer.`, { 0: 'trocando' }, [{ indice: 0, rotulo: 'raiz' }], { fim });
      yield* desce(fim, 0);
      yield passo('extrai', `Extração ${k} concluída: o heap tem ${fim} elementos.`, {}, [], { fim }, `extração ${k}`);
    }
    tamHeap = 0;
    yield passo('fim', `Ordenado com ${comparacoes} comparações e ${trocas} trocas: O(n log n) sempre, sem vetor auxiliar (in-place), mas não é estável.`, {}, [], {});
  },
};

// ---------------------------------------------------------------- counting sort

export const countingSort: Visualizacao = {
  id: 'counting-sort',
  grupo: GRUPO,
  titulo: 'Counting sort (contagem)',
  resumo: 'Sem comparar ninguém: conta quantas vezes cada valor aparece e reescreve o vetor em ordem. O(n + k).',
  entrada: { tipo: 'vetor', padrao: [4, 1, 3, 4, 0, 2, 1, 4, 3], min: 0, max: 9, tamanhoMin: 2, tamanhoMax: 14 },
  codigos: {
    pseudocodigo: `para x de 0 ate MAX faca cont[x] <- 0        ⟦zera⟧
para i de 0 ate n - 1 faca                   ⟦conta⟧
   cont[v[i]] <- cont[v[i]] + 1              ⟦conta⟧
fimpara
k <- 0                                       ⟦escreve⟧
para x de 0 ate MAX faca                     ⟦escreve⟧
   enquanto cont[x] > 0 faca                 ⟦copia⟧
      v[k] <- x; k <- k + 1                  ⟦copia⟧
      cont[x] <- cont[x] - 1                 ⟦copia⟧
   fimenquanto
fimpara                                      ⟦fim⟧`,
    c: `int cont[MAX + 1] = {0};                     ⟦zera⟧
for (int i = 0; i < n; i++)                  ⟦conta⟧
    cont[v[i]]++;                            ⟦conta⟧
int k = 0;                                   ⟦escreve⟧
for (int x = 0; x <= MAX; x++)               ⟦escreve⟧
    while (cont[x]-- > 0)                    ⟦copia⟧
        v[k++] = x;                          ⟦copia⟧
                                             ⟦fim⟧`,
    python: `cont = [0] * (MAX + 1)                       ⟦zera⟧
for x in v:                                  ⟦conta⟧
    cont[x] += 1                             ⟦conta⟧
k = 0                                        ⟦escreve⟧
for x in range(MAX + 1):                     ⟦escreve⟧
    for _ in range(cont[x]):                 ⟦copia⟧
        v[k] = x                             ⟦copia⟧
        k += 1                               ⟦copia,fim⟧`,
    csharp: `int[] cont = new int[MAX + 1];               ⟦zera⟧
foreach (int x in v)                         ⟦conta⟧
    cont[x]++;                               ⟦conta⟧
int k = 0;                                   ⟦escreve⟧
for (int x = 0; x <= MAX; x++)               ⟦escreve⟧
    while (cont[x]-- > 0)                    ⟦copia⟧
        v[k++] = x;                          ⟦copia⟧
                                             ⟦fim⟧`,
  },
  *passos({ vetor = [] }) {
    const v: (number | string)[] = [...vetor];
    const n = v.length;
    const MAX = Math.max(0, ...vetor);
    const cont = Array(MAX + 1).fill(0) as number[];
    let acessos = 0;
    const passo = (linha: string, explicacao: string, dv: Record<number, Destaque>, dc: Record<number, Destaque>, ptr: Ponteiros, vars: Record<string, number>, marco?: string): Passo => {
      const p: Passo = { desenhos: [caixas(v, dv, ptr, 'v'), caixas(cont, dc, [], 'cont (índice = valor)')], linha, explicacao, variaveis: { n, MAX, ...vars }, contadores: { 'acessos ao vetor': acessos } };
      if (marco) p.marco = marco;
      return p;
    };
    yield passo('zera', `Valores de 0 a ${MAX}: um contador para cada valor possível, todos em 0.`, {}, {}, [], {});
    for (let i = 0; i < n; i++) {
      const x = vetor[i]!;
      cont[x]!++;
      acessos++;
      yield passo('conta', `v[${i}] = ${x}: cont[${x}] passa a ${cont[x]}.`, { [i]: 'atual' }, { [x]: 'trocando' }, [{ indice: i, rotulo: 'i' }], { i });
    }
    yield passo('conta', 'Contagem pronta: sabemos quantas vezes cada valor aparece. Nenhuma comparação entre elementos foi feita.', {}, {}, [], {}, 'contagem');
    let k = 0;
    for (let i = 0; i < n; i++) v[i] = '';
    for (let x = 0; x <= MAX; x++) {
      while (cont[x]! > 0) {
        v[k] = x;
        cont[x]!--;
        acessos++;
        yield passo('copia', `Escreve ${x} em v[${k}] (faltam ${cont[x]} cópias de ${x}).`, { ...prontos(0, k), [k]: 'trocando' }, { [x]: 'atual' }, [{ indice: k, rotulo: 'k' }], { x, k });
        k++;
      }
    }
    yield passo('fim', `Ordenado em O(n + k): ${n} elementos e ${MAX + 1} valores possíveis. Só funciona bem quando o intervalo de valores é pequeno.`, prontos(0, n), {}, [], {});
  },
};

// ---------------------------------------------------------------- radix sort

export const radixSort: Visualizacao = {
  id: 'radix-sort',
  grupo: GRUPO,
  titulo: 'Radix sort (por dígitos)',
  resumo: 'Distribui pelo dígito das unidades, recolhe, depois pelas dezenas… Cada distribuição é estável.',
  entrada: { tipo: 'vetor', padrao: [170, 45, 75, 90, 802, 24, 2, 66], min: 0, max: 999, tamanhoMin: 2, tamanhoMax: 12 },
  codigos: {
    pseudocodigo: `exp <- 1                                         ⟦digito⟧
enquanto maior div exp > 0 faca                  ⟦digito⟧
   para i de 0 ate n - 1 faca                    ⟦distribui⟧
      coloque v[i] no fim do balde (v[i] div exp) mod 10   ⟦distribui⟧
   fimpara
   k <- 0                                        ⟦recolhe⟧
   para b de 0 ate 9 faca                        ⟦recolhe⟧
      tire os itens do balde b, na ordem, para v[k], v[k+1]…  ⟦recolhe⟧
   fimpara
   exp <- exp * 10                               ⟦digito⟧
fimenquanto                                      ⟦fim⟧`,
    c: `for (int exp = 1; maior / exp > 0; exp *= 10) {   ⟦digito⟧
    for (int i = 0; i < n; i++)                   ⟦distribui⟧
        enfileira(&balde[(v[i] / exp) % 10], v[i]);  ⟦distribui⟧
    int k = 0;                                    ⟦recolhe⟧
    for (int b = 0; b < 10; b++)                  ⟦recolhe⟧
        while (!vazia(&balde[b]))                 ⟦recolhe⟧
            v[k++] = desenfileira(&balde[b]);     ⟦recolhe⟧
}                                                 ⟦fim⟧`,
    python: `exp = 1                                          ⟦digito⟧
while maior // exp > 0:                          ⟦digito⟧
    baldes = [[] for _ in range(10)]             ⟦distribui⟧
    for x in v:                                  ⟦distribui⟧
        baldes[(x // exp) % 10].append(x)        ⟦distribui⟧
    v = [x for b in baldes for x in b]           ⟦recolhe⟧
    exp *= 10                                    ⟦digito,fim⟧`,
    csharp: `for (int exp = 1; maior / exp > 0; exp *= 10)     ⟦digito⟧
{
    var baldes = new List<int>[10];              ⟦distribui⟧
    for (int b = 0; b < 10; b++) baldes[b] = new List<int>();  ⟦distribui⟧
    foreach (int x in v)                         ⟦distribui⟧
        baldes[(x / exp) % 10].Add(x);           ⟦distribui⟧
    int k = 0;                                   ⟦recolhe⟧
    foreach (var balde in baldes)                ⟦recolhe⟧
        foreach (int x in balde) v[k++] = x;     ⟦recolhe⟧
}                                                ⟦fim⟧`,
  },
  *passos({ vetor = [] }) {
    let v = [...vetor];
    const n = v.length;
    const maior = Math.max(0, ...v);
    const nomes = ['unidades', 'dezenas', 'centenas'];
    let baldes: number[][] = Array.from({ length: 10 }, () => []);
    const tabela = (dest?: number): Desenho => ({
      tipo: 'tabela', titulo: 'Baldes', colunas: ['balde', 'itens'],
      celulas: baldes.map((b, k) => [String(k), b.join('  ')]),
      ...(dest !== undefined ? { destaques: [{ l: dest, c: 1, d: 'trocando' as Destaque }] } : {}),
    });
    const passo = (linha: string, explicacao: string, dv: Record<number, Destaque>, ptr: Ponteiros, vars: Record<string, number | string>, dest?: number, marco?: string): Passo => {
      const p: Passo = { desenhos: [caixas(v, dv, ptr, 'v'), tabela(dest)], linha, explicacao, variaveis: { maior, ...vars } };
      if (marco) p.marco = marco;
      return p;
    };
    let d = 0;
    for (let exp = 1; Math.floor(maior / exp) > 0; exp *= 10, d++) {
      yield passo('digito', `Rodada ${d + 1}: ordenar pelo dígito das ${nomes[d] ?? `posições 10^${d}`} (exp = ${exp}).`, {}, [], { exp });
      baldes = Array.from({ length: 10 }, () => []);
      for (let i = 0; i < n; i++) {
        const b = Math.floor(v[i]! / exp) % 10;
        baldes[b]!.push(v[i]!);
        yield passo('distribui', `${v[i]}: dígito das ${nomes[d] ?? '…'} = ${b}, vai para o fim do balde ${b}.`, { [i]: 'atual' }, [{ indice: i, rotulo: 'i' }], { exp, i }, b);
      }
      v = baldes.flat();
      yield passo('recolhe', 'Recolhe os baldes de 0 a 9, cada um na ordem em que os itens entraram (por isso é estável).', {}, [], { exp }, undefined, `dígito ${d + 1}`);
    }
    yield passo('fim', `Ordenado em ${d} rodadas (uma por dígito do maior valor). Cada rodada é O(n + 10): o total é O(d·n).`, prontos(0, n), [], {});
  },
};

export const VISUALIZACOES_ORDENACAO: Visualizacao[] = [selectionSort, insertionSort, shellSort, mergeSort, quickSort, heapSort, countingSort, radixSort];
