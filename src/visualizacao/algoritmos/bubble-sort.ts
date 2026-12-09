import type { Destaque, Passo, Visualizacao } from '../tipos.ts';

export const bubbleSort: Visualizacao = {
  id: 'bubble-sort',
  grupo: 'Ordenação',
  titulo: 'Ordenação por bolha (bubble sort)',
  resumo: 'Compara vizinhos e troca os que estão fora de ordem; a cada passada o maior "sobe" para o fim.',
  entrada: { tipo: 'vetor', padrao: [5, 1, 4, 2, 8, 3], min: 1, max: 99, tamanhoMin: 2, tamanhoMax: 14 },
  codigos: {
    pseudocodigo: `para i de 0 ate n - 2 faca                 ⟦externo⟧
   trocou <- falso                         ⟦externo⟧
   para j de 0 ate n - 2 - i faca          ⟦interno⟧
      se v[j] > v[j + 1] entao             ⟦compara⟧
         aux <- v[j]                       ⟦troca⟧
         v[j] <- v[j + 1]                  ⟦troca⟧
         v[j + 1] <- aux                   ⟦troca⟧
         trocou <- verdadeiro              ⟦troca⟧
      fimse
   fimpara
   se nao trocou entao                     ⟦parou⟧
      interrompa                           ⟦parou⟧
   fimse
fimpara                                    ⟦fim⟧`,
    c: `for (int i = 0; i < n - 1; i++) {          ⟦externo⟧
    int trocou = 0;                        ⟦externo⟧
    for (int j = 0; j < n - 1 - i; j++) {  ⟦interno⟧
        if (v[j] > v[j + 1]) {             ⟦compara⟧
            int aux = v[j];                ⟦troca⟧
            v[j] = v[j + 1];               ⟦troca⟧
            v[j + 1] = aux;                ⟦troca⟧
            trocou = 1;                    ⟦troca⟧
        }
    }
    if (!trocou) break;                    ⟦parou⟧
}                                          ⟦fim⟧`,
    python: `for i in range(n - 1):                     ⟦externo⟧
    trocou = False                         ⟦externo⟧
    for j in range(n - 1 - i):             ⟦interno⟧
        if v[j] > v[j + 1]:                ⟦compara⟧
            v[j], v[j + 1] = v[j + 1], v[j]  ⟦troca⟧
            trocou = True                  ⟦troca⟧
    if not trocou:                         ⟦parou⟧
        break                              ⟦parou,fim⟧`,
    csharp: `for (int i = 0; i < n - 1; i++)            ⟦externo⟧
{
    bool trocou = false;                   ⟦externo⟧
    for (int j = 0; j < n - 1 - i; j++)    ⟦interno⟧
    {
        if (v[j] > v[j + 1])               ⟦compara⟧
        {
            (v[j], v[j + 1]) = (v[j + 1], v[j]);  ⟦troca⟧
            trocou = true;                 ⟦troca⟧
        }
    }
    if (!trocou) break;                    ⟦parou⟧
}                                          ⟦fim⟧`,
  },
  *passos({ vetor = [] }) {
    const v = [...vetor];
    const n = v.length;
    let comparacoes = 0, trocas = 0;
    let ordenadosDesde = n; // v[ordenadosDesde..] já está no lugar final
    const passo = (linha: string, explicacao: string, vars: Record<string, number | boolean>, extra: Record<number, Destaque> = {}, j?: number, marco?: string): Passo => {
      const destaques: Record<number, Destaque> = {};
      for (let k = ordenadosDesde; k < n; k++) destaques[k] = 'ok';
      return {
        desenhos: [{ tipo: 'vetor', modo: 'barras', valores: [...v], destaques: { ...destaques, ...extra }, ponteiros: j !== undefined ? [{ indice: j, rotulo: 'j' }, { indice: j + 1, rotulo: 'j+1' }] : [] }],
        linha, explicacao, variaveis: { n, ...vars }, contadores: { comparações: comparacoes, trocas },
        ...(marco ? { marco } : {}),
      };
    };
    let i = 0;
    for (; i < n - 1; i++) {
      let trocou = false;
      yield passo('externo', `Passada ${i + 1}: vamos levar o maior dos que faltam para a posição ${n - 1 - i}.`, { i, trocou });
      for (let j = 0; j < n - 1 - i; j++) {
        comparacoes++;
        const fora = v[j]! > v[j + 1]!;
        yield passo('compara', `${v[j]} > ${v[j + 1]}? ${fora ? 'Sim: estão fora de ordem.' : 'Não: ficam onde estão.'}`, { i, j, trocou }, { [j]: 'comparando', [j + 1]: 'comparando' }, j);
        if (fora) {
          [v[j], v[j + 1]] = [v[j + 1]!, v[j]!];
          trocas++;
          trocou = true;
          yield passo('troca', `Trocamos: agora ${v[j]} vem antes de ${v[j + 1]}.`, { i, j, trocou }, { [j]: 'trocando', [j + 1]: 'trocando' }, j);
        }
      }
      ordenadosDesde = n - 1 - i;
      if (!trocou) {
        ordenadosDesde = 0;
        yield passo('parou', `Nenhuma troca nesta passada: o vetor já está ordenado e podemos parar antes.`, { i, trocou }, {}, undefined, `passada ${i + 1}`);
        break;
      }
      yield passo('parou', `Fim da passada ${i + 1}: o ${v[n - 1 - i]} chegou ao seu lugar. Houve troca, então continua.`, { i, trocou }, {}, undefined, `passada ${i + 1}`);
    }
    ordenadosDesde = 0;
    yield passo('fim', `Ordenado com ${comparacoes} comparações e ${trocas} trocas.`, { i: Math.min(i, n - 1) });
  },
};
