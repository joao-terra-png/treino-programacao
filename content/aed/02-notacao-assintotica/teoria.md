Contar operações exatas dá fórmulas como `3n² + 5n + 12`. Para `n` grande, o que importa é o termo que
cresce mais rápido (`n²`); constantes e termos menores dependem da máquina e somem na comparação. A
**notação assintótica** formaliza essa ideia.

## O, Ω e Θ

- **f(n) = O(g(n))** — *no máximo* da ordem de g: existem `c > 0` e `n₀` com `f(n) ≤ c·g(n)` para todo `n ≥ n₀`.
  É um **limite superior**.
- **f(n) = Ω(g(n))** — *pelo menos* da ordem de g: `f(n) ≥ c·g(n)` a partir de algum `n₀`. **Limite inferior**.
- **f(n) = Θ(g(n))** — as duas coisas: **exatamente** da ordem de g.

Exemplo: `3n² + 5n + 12 ≤ 4n²` para `n ≥ 7`, então é `O(n²)`; e `≥ 3n²` sempre, então é `Ω(n²)`. Logo, `Θ(n²)`.

:::nota O e pior caso não são a mesma coisa
"O" é sobre funções; "pior caso" é sobre entradas. O pior caso do insertion sort é Θ(n²) e o melhor caso é
Θ(n). Por isso dizemos "o insertion sort é O(n²)" (vale para toda entrada) mas não "é Θ(n²)" sem dizer o caso.
:::

## As funções que mais aparecem

:::complexidade
Marque e desmarque as funções, aumente `n` e troque para a escala logarítmica. Repare que para `n` pequeno a
ordem pode até se inverter — a notação assintótica fala do que acontece **a partir de algum n₀**.
:::

| Nome | Função | Exemplo |
|---|---|---|
| constante | 1 | acessar `v[i]` |
| logarítmica | log n | busca binária |
| linear | n | busca linear, maior elemento |
| n log n | n log n | merge sort, heap sort |
| quadrática | n² | insertion, selection, bubble |
| exponencial | 2ⁿ | testar todos os subconjuntos |

## Qual a complexidade deste código?

Regras práticas: laços em sequência **somam** (fica o maior); laços aninhados **multiplicam**; um laço em que a
variável dobra ou cai pela metade dá `log n`.

:::quiz
```c
for (i = 0; i < n; i++) x++;
for (j = 0; j < n; j++)
    for (k = 0; k < 100; k++) y++;
```
- [x] Θ(n)
- [ ] Θ(n²)
- [ ] Θ(100n²)
---
O primeiro laço é n; o segundo é `100·n` (o de dentro tem tamanho fixo). Somando: `101n = Θ(n)`.
:::

:::quiz
```c
for (i = 0; i < n; i++)
    for (j = 1; j < n; j = j * 2) x++;
```
- [ ] Θ(n²)
- [x] Θ(n log n)
- [ ] Θ(log n)
- [ ] Θ(n)
---
O de fora roda n vezes; o de dentro, log₂ n vezes (j dobra). Aninhados: multiplica.
:::

:::quiz
```c
int i = n;
while (i > 0) {
    for (int j = 0; j < i; j++) x++;
    i = i / 2;
}
```
- [ ] Θ(n log n)
- [x] Θ(n)
- [ ] Θ(log n)
---
O laço de dentro faz `n + n/2 + n/4 + … < 2n` operações no total. Cuidado: "dois laços aninhados" nem sempre é
multiplicação de n por alguma coisa — some o que cada volta realmente faz.
:::

:::quiz
`f(n) = n² + 1000n`. Qual afirmação é **falsa**?
- [ ] f(n) = O(n³)
- [ ] f(n) = Θ(n²)
- [x] f(n) = O(n)
- [ ] f(n) = Ω(n)
---
O é limite superior: `n²` não fica abaixo de `c·n` para nenhum `c` fixo. Já `O(n³)` é verdade (só que pouco
informativo) e `Ω(n)` também.
:::

## Por que isso importa

:::complexidade n nlogn n2 2n
Abra "Quanto tempo isso dá?" e escolha `n = 1 000 000`. Um algoritmo `n²` leva horas; um `n log n`, uma fração
de segundo. Nenhum computador mais rápido salva um algoritmo de crescimento ruim.
:::

:::erro-comum Esquecer o custo das funções da biblioteca
`for (i = 0; i < strlen(s); i++)` chama `strlen` (que é O(n)) a **cada volta**: o laço vira O(n²). Calcule o
tamanho uma vez antes do laço.
:::
