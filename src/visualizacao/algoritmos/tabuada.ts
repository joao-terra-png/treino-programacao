import type { Passo, Visualizacao } from '../tipos.ts';

export const tabuada: Visualizacao = {
  id: 'tabuada',
  titulo: 'Tabuada com laços aninhados',
  resumo: 'O laço de fora escolhe a linha; o de dentro percorre as colunas. Para cada linha, o de dentro roda inteiro.',
  entrada: { tipo: 'numeros', campos: [{ rotulo: 'Linhas', padrao: 4, min: 1, max: 10 }, { rotulo: 'Colunas', padrao: 5, min: 1, max: 10 }] },
  codigos: {
    pseudocodigo: `para i de 1 ate linhas faca            ⟦externo⟧
   para j de 1 ate colunas faca        ⟦interno⟧
      escreva((i * j):4)               ⟦celula⟧
   fimpara
   escreval()                          ⟦quebra⟧
fimpara                                ⟦fim⟧`,
    c: `for (int i = 1; i <= linhas; i++) {    ⟦externo⟧
    for (int j = 1; j <= colunas; j++) ⟦interno⟧
        printf("%4d", i * j);          ⟦celula⟧
    printf("\\n");                      ⟦quebra⟧
}                                      ⟦fim⟧`,
    python: `for i in range(1, linhas + 1):         ⟦externo⟧
    for j in range(1, colunas + 1):    ⟦interno⟧
        print(f"{i * j:4}", end="")    ⟦celula⟧
    print()                            ⟦quebra,fim⟧`,
    csharp: `for (int i = 1; i <= linhas; i++)      ⟦externo⟧
{
    for (int j = 1; j <= colunas; j++) ⟦interno⟧
        Console.Write($"{i * j,4}");   ⟦celula⟧
    Console.WriteLine();               ⟦quebra⟧
}                                      ⟦fim⟧`,
  },
  *passos({ numeros = [4, 5] }) {
    const [linhas = 4, colunas = 5] = numeros;
    const celulas = Array.from({ length: linhas }, () => Array.from({ length: colunas }, () => ''));
    let multiplicacoes = 0;
    const passo = (linha: string, explicacao: string, i?: number, j?: number): Passo => ({
      desenhos: [{
        tipo: 'tabela',
        colunas: Array.from({ length: colunas }, (_, c) => `j=${c + 1}`),
        linhas: Array.from({ length: linhas }, (_, l) => `i=${l + 1}`),
        celulas: celulas.map((l) => [...l]),
        destaques: i !== undefined && j !== undefined ? [{ l: i - 1, c: j - 1, d: 'atual' }] : [],
      }],
      linha, explicacao,
      variaveis: { linhas, colunas, ...(i !== undefined ? { i } : {}), ...(j !== undefined ? { j } : {}) },
      contadores: { multiplicações: multiplicacoes },
    });
    for (let i = 1; i <= linhas; i++) {
      yield passo('externo', `Laço de fora: linha i = ${i}.`, i);
      for (let j = 1; j <= colunas; j++) {
        multiplicacoes++;
        celulas[i - 1]![j - 1] = String(i * j);
        yield passo('celula', `i = ${i}, j = ${j}: escrevemos ${i} × ${j} = ${i * j}.`, i, j);
      }
      yield passo('quebra', `O laço de dentro acabou (j passou de ${colunas}): pulamos de linha.`, i);
    }
    yield passo('fim', `Pronto: ${linhas} × ${colunas} = ${multiplicacoes} multiplicações (o laço de dentro rodou ${linhas} vezes inteiro).`);
  },
};
