import type { Destaque, Passo, Visualizacao } from '../tipos.ts';

export const maiorElemento: Visualizacao = {
  id: 'maior-elemento',
  titulo: 'Maior elemento de um vetor',
  resumo: 'Percorre o vetor uma vez, guardando o maior valor visto até agora.',
  entrada: { tipo: 'vetor', padrao: [4, 9, 2, 7, 12, 5, 8], min: 0, max: 99, tamanhoMin: 1, tamanhoMax: 16 },
  codigos: {
    pseudocodigo: `maior <- v[0]                      ⟦ini⟧
para i de 1 ate n - 1 faca         ⟦laco⟧
   se v[i] > maior entao           ⟦compara⟧
      maior <- v[i]                ⟦troca⟧
   fimse
fimpara
escreval("Maior: ", maior)         ⟦fim⟧`,
    c: `int maior = v[0];                  ⟦ini⟧
for (int i = 1; i < n; i++) {      ⟦laco⟧
    if (v[i] > maior) {            ⟦compara⟧
        maior = v[i];              ⟦troca⟧
    }
}
printf("Maior: %d\\n", maior);      ⟦fim⟧`,
    python: `maior = v[0]                       ⟦ini⟧
for i in range(1, n):              ⟦laco⟧
    if v[i] > maior:               ⟦compara⟧
        maior = v[i]               ⟦troca⟧
print("Maior:", maior)             ⟦fim⟧`,
    csharp: `int maior = v[0];                  ⟦ini⟧
for (int i = 1; i < n; i++)        ⟦laco⟧
{
    if (v[i] > maior)              ⟦compara⟧
    {
        maior = v[i];              ⟦troca⟧
    }
}
Console.WriteLine($"Maior: {maior}"); ⟦fim⟧`,
  },
  *passos({ vetor = [] }) {
    const v = vetor;
    const n = v.length;
    let comparacoes = 0;
    let imaior = 0;
    const passo = (linha: string, explicacao: string, i: number | null, extra: Record<number, Destaque> = {}): Passo => ({
      desenhos: [{
        tipo: 'vetor', modo: 'barras', valores: v,
        destaques: { [imaior]: 'atual', ...extra },
        ponteiros: [...(i !== null && i < n ? [{ indice: i, rotulo: 'i' }] : []), { indice: imaior, rotulo: 'maior' }],
      }],
      linha, explicacao,
      variaveis: { n, ...(i !== null ? { i } : {}), maior: v[imaior]! },
      contadores: { comparações: comparacoes },
    });
    yield passo('ini', `Começamos supondo que o primeiro valor, ${v[0]}, é o maior.`, null);
    for (let i = 1; i < n; i++) {
      yield passo('laco', `i = ${i}: vamos olhar a posição ${i}.`, i);
      comparacoes++;
      const maior = v[i]! > v[imaior]!;
      yield passo('compara', `${v[i]} > ${v[imaior]}? ${maior ? 'Sim' : 'Não'}.`, i, { [i]: 'comparando' });
      if (maior) {
        imaior = i;
        yield passo('troca', `Achamos um maior: agora maior = ${v[i]}.`, i);
      }
    }
    yield passo('fim', `Fim do vetor: o maior é ${v[imaior]} (posição ${imaior}), depois de ${comparacoes} comparações.`, null, { [imaior]: 'encontrado' });
  },
};
