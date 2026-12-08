Para guardar muitos valores do mesmo tipo, C# oferece o **array** (vetor, de tamanho fixo) e a
**`List<T>`** (lista, que cresce e encolhe).

## Arrays

:::executar
```csharp
int[] notas = new int[4];          // 4 posições, todas valendo 0
notas[0] = 7;
notas[3] = 10;
Console.WriteLine(string.Join(" ", notas));

string[] dias = { "seg", "ter", "qua" };   // criação com valores
Console.WriteLine(dias.Length);            // tamanho: 3
Console.WriteLine(dias[dias.Length - 1]);  // último: "qua"
```
:::

- Os índices vão de **0** até **`Length - 1`**.
- O tamanho é fixo: um array criado com 4 posições terá sempre 4.
- `string.Join(" ", v)` junta os elementos num texto, separados por espaço — ótimo para imprimir.

:::erro-comum Índice fora dos limites
Acessar `v[v.Length]` (ou um índice negativo) lança `IndexOutOfRangeException`. O erro clássico é
`for (int i = 0; i <= v.Length; i++)`: o `<=` passa uma vez a mais.
:::

:::executar erro
```csharp
int[] v = { 10, 20, 30 };
for (int i = 0; i <= v.Length; i++)
{
    Console.WriteLine(v[i]);
}
```
:::

## Lendo um vetor da entrada

:::executar
```csharp
int n = int.Parse(Console.ReadLine());
int[] v = new int[n];
for (int i = 0; i < n; i++)
{
    v[i] = int.Parse(Console.ReadLine());
}
int soma = 0;
foreach (int x in v) soma += x;
Console.WriteLine($"soma {soma}, média {(double)soma / n:F2}");
```
```entrada
3
4
8
6
```
:::

## Arrays são referências

Uma variável de array guarda uma **referência** para os dados. Atribuir um array a outra variável **não
copia** os elementos: as duas apontam para o mesmo vetor.

:::preveja
```csharp
int[] a = { 1, 2, 3 };
int[] b = a;
b[0] = 99;
Console.WriteLine(a[0]);

int[] c = (int[])a.Clone();
c[1] = 50;
Console.WriteLine(a[1]);
```
```saida
99
2
```
:::

O mesmo vale ao passar um array para um método: o método consegue alterar os elementos do array original.

## Métodos úteis da classe `Array`

:::executar
```csharp
int[] v = { 5, 2, 9, 1, 7 };
Array.Sort(v);
Console.WriteLine(string.Join(",", v));
Array.Reverse(v);
Console.WriteLine(string.Join(",", v));
Console.WriteLine(Array.IndexOf(v, 7));   // posição do 7 (-1 se não achar)
Console.WriteLine($"min {v.Min()}, max {v.Max()}, soma {v.Sum()}");
```
:::

## Matrizes

C# tem matrizes "de verdade" (`int[,]`, retangulares) e vetores de vetores (`int[][]`). Para começar, a
retangular é a mais simples:

:::executar
```csharp
int[,] m = new int[2, 3];
for (int i = 0; i < m.GetLength(0); i++)        // linhas
{
    for (int j = 0; j < m.GetLength(1); j++)    // colunas
    {
        m[i, j] = (i + 1) * 10 + j;
        Console.Write($"{m[i, j],4}");
    }
    Console.WriteLine();
}
```
:::

## `List<T>`: a lista que cresce

`T` é o tipo dos elementos: `List<int>`, `List<string>`, `List<double>`…

:::executar
```csharp
List<string> nomes = new List<string>();
nomes.Add("Bia");
nomes.Add("Ana");
nomes.Add("Caio");
nomes.Insert(0, "Davi");       // insere na posição 0
Console.WriteLine(string.Join(", ", nomes));
Console.WriteLine(nomes.Count);   // Count, não Length!

nomes.Remove("Ana");           // remove pelo valor
nomes.RemoveAt(0);             // remove pela posição
nomes.Sort();
Console.WriteLine(string.Join(", ", nomes));
Console.WriteLine(nomes.Contains("Caio"));
Console.WriteLine(nomes.IndexOf("Caio"));
```
:::

| Array | `List<T>` |
|---|---|
| tamanho fixo | cresce com `Add`, encolhe com `Remove` |
| `v.Length` | `lista.Count` |
| `Array.Sort(v)` | `lista.Sort()` |
| `new int[5]` ou `{ 1, 2 }` | `new List<int>()` ou `new List<int> { 1, 2 }` |

:::comparacao Python
A `List<T>` é a parente mais próxima da lista do Python, mas só aceita elementos do tipo `T`:
```python
nomes = ["Bia", "Ana"]
nomes.append("Caio")    # nomes.Add("Caio")
len(nomes)              # nomes.Count
nomes.sort()            # nomes.Sort()
```
:::

:::lacuna
Complete para guardar só os números positivos numa lista.
```csharp
int[] v = { 3, -1, 0, 8, -5, 2 };
List<int> positivos = new [[List<int>]]();
foreach (int x in v)
{
    if (x > 0) positivos.[[Add]](x);
}
Console.WriteLine(positivos.[[Count]]);
```
```saida
3
```
:::

:::erro-comum Remover dentro do `foreach`
Mudar uma lista enquanto um `foreach` a percorre lança `InvalidOperationException`
("Collection was modified"). Percorra de trás para frente com `for`, ou use `lista.RemoveAll(x => x < 0)`.
:::

:::executar
```csharp
var v = new List<int> { 3, -1, 0, 8, -5, 2 };
for (int i = v.Count - 1; i >= 0; i--)
{
    if (v[i] < 0) v.RemoveAt(i);
}
Console.WriteLine(string.Join(" ", v));
```
:::

:::quiz
Depois de `var l = new List<int> { 4, 5, 6 }; l.Remove(5); l.Add(5); l.RemoveAt(0);`, o que sobra em `l`?
- [ ] `4, 5`
- [x] `6, 5`
- [ ] `5, 6`
---
`Remove(5)` tira o **valor** 5 → `4, 6`; `Add(5)` põe no fim → `4, 6, 5`; `RemoveAt(0)` tira a
**posição** 0 → `6, 5`.
:::
