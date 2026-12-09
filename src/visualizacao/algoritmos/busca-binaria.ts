import type { Destaque, Passo, Visualizacao } from '../tipos.ts';

const VARIANTES = ['qualquer ocorrência', 'primeira ocorrência'];

export const buscaBinaria: Visualizacao = {
  id: 'busca-binaria',
  grupo: 'Busca',
  titulo: 'Busca binária',
  resumo: 'Num vetor ordenado, olha o meio e descarta a metade onde o valor não pode estar. O(log n).',
  entrada: {
    tipo: 'vetor', padrao: [2, 5, 8, 8, 8, 13, 21, 34, 55, 89], min: 0, max: 99, tamanhoMin: 1, tamanhoMax: 16,
    extra: { rotulo: 'Procurar', padrao: 8 }, escolha: { rotulo: 'Variante', opcoes: VARIANTES },
  },
  codigos: {
    pseudocodigo: `ini <- 0; fim <- n - 1; pos <- -1            ⟦inicio⟧
enquanto ini <= fim faca                     ⟦laco⟧
   meio <- ini + (fim - ini) div 2           ⟦meio⟧
   se v[meio] = x entao                      ⟦compara⟧
      pos <- meio                            ⟦achou⟧
      // qualquer ocorrência: interrompa
      // primeira ocorrência: fim <- meio - 1 (continua à esquerda)
   senao se v[meio] < x entao                ⟦compara⟧
      ini <- meio + 1                        ⟦direita⟧
   senao
      fim <- meio - 1                        ⟦esquerda⟧
   fimse
fimenquanto                                  ⟦fim⟧`,
    c: `int ini = 0, fim = n - 1, pos = -1;          ⟦inicio⟧
while (ini <= fim) {                         ⟦laco⟧
    int meio = ini + (fim - ini) / 2;        ⟦meio⟧
    if (v[meio] == x) {                      ⟦compara⟧
        pos = meio;                          ⟦achou⟧
        break;           /* primeira ocorrência: fim = meio - 1; */  ⟦achou⟧
    } else if (v[meio] < x)                  ⟦compara⟧
        ini = meio + 1;                      ⟦direita⟧
    else
        fim = meio - 1;                      ⟦esquerda⟧
}                                            ⟦fim⟧`,
    python: `ini, fim, pos = 0, n - 1, -1                 ⟦inicio⟧
while ini <= fim:                            ⟦laco⟧
    meio = (ini + fim) // 2                  ⟦meio⟧
    if v[meio] == x:                         ⟦compara⟧
        pos = meio                           ⟦achou⟧
        break            # primeira ocorrência: fim = meio - 1  ⟦achou⟧
    elif v[meio] < x:                        ⟦compara⟧
        ini = meio + 1                       ⟦direita⟧
    else:
        fim = meio - 1                       ⟦esquerda,fim⟧`,
    csharp: `int ini = 0, fim = n - 1, pos = -1;          ⟦inicio⟧
while (ini <= fim)                           ⟦laco⟧
{
    int meio = ini + (fim - ini) / 2;        ⟦meio⟧
    if (v[meio] == x)                        ⟦compara⟧
    {
        pos = meio;                          ⟦achou⟧
        break;           // primeira ocorrência: fim = meio - 1;  ⟦achou⟧
    }
    else if (v[meio] < x)                    ⟦compara⟧
        ini = meio + 1;                      ⟦direita⟧
    else
        fim = meio - 1;                      ⟦esquerda⟧
}                                            ⟦fim⟧`,
  },
  *passos({ vetor = [], extra = 0, escolha = 0 }) {
    const v = [...vetor].sort((a, b) => a - b);
    const ordenou = v.some((x, k) => x !== vetor[k]);
    const n = v.length;
    const x = extra;
    const primeira = escolha === 1;
    let ini = 0, fim = n - 1, pos = -1, comparacoes = 0, iteracao = 0;
    const passo = (linha: string, explicacao: string, extraDest: Record<number, Destaque> = {}, meio?: number, marco?: string): Passo => {
      const d: Record<number, Destaque> = {};
      for (let k = 0; k < n; k++) if (k < ini || k > fim) d[k] = 'apagado';
      if (pos >= 0) d[pos] = 'encontrado';
      const ptr = [{ indice: ini, rotulo: 'ini' }, { indice: fim, rotulo: 'fim' }, ...(meio !== undefined ? [{ indice: meio, rotulo: 'meio' }] : [])].filter((p) => p.indice >= 0 && p.indice < n);
      const vars: Record<string, number | string> = { x, ini, fim, pos, variante: VARIANTES[escolha] ?? '' };
      if (meio !== undefined) vars.meio = meio;
      const p: Passo = { desenhos: [{ tipo: 'vetor', modo: 'caixas', valores: v, destaques: { ...d, ...extraDest }, ponteiros: ptr }], linha, explicacao, variaveis: vars, contadores: { comparações: comparacoes } };
      if (marco) p.marco = marco;
      return p;
    };
    yield passo('inicio', `${ordenou ? 'A busca binária só funciona em vetor ordenado: ordenamos a sua entrada. ' : ''}Procurar ${x} em ${n} elementos: o intervalo de busca começa sendo o vetor todo.`);
    while (ini <= fim) {
      iteracao++;
      const meio = ini + Math.floor((fim - ini) / 2);
      yield passo('meio', `Intervalo [${ini}..${fim}] (${fim - ini + 1} elementos). meio = ${meio}.`, { [meio]: 'atual' }, meio);
      comparacoes++;
      if (v[meio] === x) {
        pos = meio;
        if (primeira) {
          fim = meio - 1;
          yield passo('achou', `v[${meio}] = ${x}: achou! Mas pode haver outro ${x} antes; guarda pos = ${meio} e continua procurando à esquerda.`, {}, meio, `iteração ${iteracao}`);
          continue;
        }
        yield passo('achou', `v[${meio}] = ${x}: achou na posição ${meio}.`, {}, meio, `iteração ${iteracao}`);
        break;
      }
      if (v[meio]! < x) {
        ini = meio + 1;
        yield passo('direita', `${v[meio]} < ${x}: o valor só pode estar à direita. Descarta [..${meio}].`, { [meio]: 'comparando' }, meio, `iteração ${iteracao}`);
      } else {
        fim = meio - 1;
        yield passo('esquerda', `${v[meio]} > ${x}: o valor só pode estar à esquerda. Descarta [${meio}..].`, { [meio]: 'comparando' }, meio, `iteração ${iteracao}`);
      }
    }
    yield passo('fim', pos >= 0
      ? `Resultado: pos = ${pos}, com ${comparacoes} comparações (a busca linear poderia precisar de até ${n}). Cada iteração corta o intervalo pela metade: no máximo ⌊log₂ n⌋ + 1 = ${Math.floor(Math.log2(Math.max(1, n))) + 1}.`
      : `ini > fim: o intervalo ficou vazio, ${x} não está no vetor (pos = −1). ${comparacoes} comparações.`);
  },
};
