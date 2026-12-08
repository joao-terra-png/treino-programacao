import type { Destaque, Passo, Visualizacao } from '../tipos.ts';

export const inverterComPilha: Visualizacao = {
  id: 'inverter-com-pilha',
  titulo: 'Inverter um texto com uma pilha',
  resumo: 'Empilha cada letra e depois desempilha: o último a entrar é o primeiro a sair.',
  entrada: { tipo: 'texto', padrao: 'PILHA', rotulo: 'Texto', ajuda: 'até 12 caracteres', max: 12 },
  codigos: {
    pseudocodigo: `topo <- 0                              ⟦ini⟧
para i de 0 ate n - 1 faca             ⟦laco1⟧
   pilha[topo] <- s[i]                 ⟦empilha⟧
   topo <- topo + 1                    ⟦empilha⟧
fimpara
r <- ""                                ⟦meio⟧
enquanto topo > 0 faca                 ⟦laco2⟧
   topo <- topo - 1                    ⟦desempilha⟧
   r <- r + pilha[topo]                ⟦desempilha⟧
fimenquanto
escreval(r)                            ⟦fim⟧`,
    c: `int topo = 0;                          ⟦ini⟧
for (int i = 0; i < n; i++)            ⟦laco1⟧
    pilha[topo++] = s[i];              ⟦empilha⟧
int k = 0;                             ⟦meio⟧
while (topo > 0)                       ⟦laco2⟧
    r[k++] = pilha[--topo];            ⟦desempilha⟧
r[k] = '\\0';
printf("%s\\n", r);                     ⟦fim⟧`,
    python: `pilha = []                             ⟦ini⟧
for c in s:                            ⟦laco1⟧
    pilha.append(c)                    ⟦empilha⟧
r = ""                                 ⟦meio⟧
while pilha:                           ⟦laco2⟧
    r += pilha.pop()                   ⟦desempilha⟧
print(r)                               ⟦fim⟧`,
    csharp: `var pilha = new Stack<char>();          ⟦ini⟧
foreach (char c in s)                  ⟦laco1⟧
    pilha.Push(c);                     ⟦empilha⟧
string r = "";                         ⟦meio⟧
while (pilha.Count > 0)                ⟦laco2⟧
    r += pilha.Pop();                  ⟦desempilha⟧
Console.WriteLine(r);                  ⟦fim⟧`,
  },
  *passos({ texto = '' }) {
    const s = [...texto];
    const pilha: string[] = [];
    let r = '';
    let ops = 0;
    const passo = (linha: string, explicacao: string, i: number | null, d?: Destaque): Passo => ({
      desenhos: [
        { tipo: 'vetor', titulo: 'Texto', modo: 'caixas', valores: s, ponteiros: i !== null && i < s.length ? [{ indice: i, rotulo: 'i' }] : [], destaques: i !== null && i < s.length ? { [i]: 'atual' } : {} },
        { tipo: 'pilha', titulo: 'Pilha', itens: [...pilha], ...(d ? { destaque: d } : {}) },
        { tipo: 'vetor', titulo: 'Resultado', modo: 'caixas', valores: [...r] },
      ],
      linha, explicacao,
      variaveis: { ...(i !== null ? { i } : {}), topo: pilha.length, r: `"${r}"` },
      contadores: { 'operações na pilha': ops },
    });
    yield passo('ini', 'A pilha começa vazia (topo = 0).', null);
    for (let i = 0; i < s.length; i++) {
      pilha.push(s[i]!);
      ops++;
      yield passo('empilha', `Empilhamos "${s[i]}": ele fica no topo.`, i, 'atual');
    }
    yield passo('meio', 'Todas as letras estão na pilha. Agora desempilhamos, sempre pelo topo.', null);
    while (pilha.length) {
      const c = pilha.pop()!;
      r += c;
      ops++;
      yield passo('desempilha', `Desempilhamos "${c}" (o que estava no topo) e juntamos ao resultado.`, null, 'ok');
    }
    yield passo('fim', `Resultado: "${r}". A pilha devolveu as letras na ordem inversa.`, null);
  },
};
