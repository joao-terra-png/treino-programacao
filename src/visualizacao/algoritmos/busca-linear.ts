import type { Destaque, Passo, Visualizacao } from '../tipos.ts';

export const buscaLinear: Visualizacao = {
  id: 'busca-linear',
  titulo: 'Busca linear',
  resumo: 'Compara cada posição com o valor procurado até achar (ou até o vetor acabar).',
  entrada: { tipo: 'vetor', padrao: [7, 3, 9, 1, 8, 4], min: 0, max: 99, tamanhoMin: 1, tamanhoMax: 16, extra: { rotulo: 'Procurar', padrao: 8 } },
  codigos: {
    pseudocodigo: `pos <- -1                          ⟦ini⟧
para i de 0 ate n - 1 faca         ⟦laco⟧
   se v[i] = x entao               ⟦compara⟧
      pos <- i                     ⟦achou⟧
      interrompa                   ⟦achou⟧
   fimse
fimpara
escreval(pos)                      ⟦fim⟧`,
    c: `int pos = -1;                      ⟦ini⟧
for (int i = 0; i < n; i++) {      ⟦laco⟧
    if (v[i] == x) {               ⟦compara⟧
        pos = i;                   ⟦achou⟧
        break;                     ⟦achou⟧
    }
}
printf("%d\\n", pos);               ⟦fim⟧`,
    python: `pos = -1                           ⟦ini⟧
for i in range(n):                 ⟦laco⟧
    if v[i] == x:                  ⟦compara⟧
        pos = i                    ⟦achou⟧
        break                      ⟦achou⟧
print(pos)                         ⟦fim⟧`,
    csharp: `int pos = -1;                      ⟦ini⟧
for (int i = 0; i < n; i++)        ⟦laco⟧
{
    if (v[i] == x)                 ⟦compara⟧
    {
        pos = i;                   ⟦achou⟧
        break;                     ⟦achou⟧
    }
}
Console.WriteLine(pos);            ⟦fim⟧`,
  },
  *passos({ vetor = [], extra: x = 0 }) {
    const v = vetor;
    const n = v.length;
    let comparacoes = 0;
    let pos = -1;
    const vistos: Record<number, Destaque> = {};
    const passo = (linha: string, explicacao: string, i: number | null, extra: Record<number, Destaque> = {}): Passo => ({
      desenhos: [{
        tipo: 'vetor', modo: 'caixas', valores: v, destaques: { ...vistos, ...extra },
        ponteiros: i !== null && i < n ? [{ indice: i, rotulo: 'i' }] : [],
      }],
      linha, explicacao,
      variaveis: { n, x, ...(i !== null ? { i } : {}), pos },
      contadores: { comparações: comparacoes },
    });
    yield passo('ini', `Procurando ${x}. Começamos com pos = -1 ("ainda não achei").`, null);
    for (let i = 0; i < n; i++) {
      yield passo('laco', `i = ${i}.`, i);
      comparacoes++;
      const igual = v[i] === x;
      yield passo('compara', `v[${i}] = ${v[i]}. É igual a ${x}? ${igual ? 'Sim!' : 'Não.'}`, i, { [i]: 'comparando' });
      if (igual) {
        pos = i;
        yield passo('achou', `Achamos ${x} na posição ${i}: guardamos e saímos do laço.`, i, { [i]: 'encontrado' });
        break;
      }
      vistos[i] = 'apagado';
    }
    yield passo('fim', pos >= 0
      ? `Resultado: posição ${pos}, com ${comparacoes} ${comparacoes === 1 ? 'comparação' : 'comparações'}.`
      : `${x} não está no vetor: olhamos as ${n} posições (${comparacoes} comparações) e pos continuou -1.`, null, pos >= 0 ? { [pos]: 'encontrado' } : {});
  },
};
