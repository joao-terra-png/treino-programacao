**LINQ** (*Language Integrated Query*) é um conjunto de métodos para **consultar e transformar coleções**:
filtrar, mapear, ordenar, agrupar e resumir, encadeando operações em vez de escrever laços. Funciona com
arrays, listas, dicionários, strings… — qualquer `IEnumerable<T>`.

## Lambdas: funções numa linha

Os métodos do LINQ recebem **funções** como parâmetro, escritas como *lambdas*: `x => x * 2` é "a função
que recebe `x` e devolve `x * 2`".

:::executar
```csharp
Func<int, int> dobro = x => x * 2;
Func<int, bool> ehPar = x => x % 2 == 0;
Func<string, string, string> juntar = (a, b) => a + "-" + b;
Console.WriteLine(dobro(21));
Console.WriteLine(ehPar(7));
Console.WriteLine(juntar("C", "Sharp"));
```
:::

## Filtrar, transformar, ordenar

:::executar
```csharp
int[] numeros = { 5, 12, 8, 3, 20, 7, 14 };

var pares = numeros.Where(n => n % 2 == 0);          // filtra
var quadrados = numeros.Select(n => n * n);          // transforma cada um
var ordenados = numeros.OrderBy(n => n);             // ordena (crescente)
var resultado = numeros
    .Where(n => n > 5)
    .OrderByDescending(n => n)
    .Select(n => $"<{n}>");

Console.WriteLine(string.Join(" ", pares));
Console.WriteLine(string.Join(" ", quadrados));
Console.WriteLine(string.Join(" ", ordenados));
Console.WriteLine(string.Join(" ", resultado));
```
:::

:::comparacao Python
`Where` e `Select` fazem o papel das compreensões de lista:
```python
r = [f"<{n}>" for n in sorted(numeros, reverse=True) if n > 5]
```
```csharp
var r = numeros.Where(n => n > 5).OrderByDescending(n => n).Select(n => $"<{n}>").ToList();
```
:::

:::preveja
```csharp
var palavras = new List<string> { "uva", "banana", "kiwi", "abacaxi", "figo" };
var r = palavras.Where(p => p.Length == 4).Select(p => p.ToUpper()).OrderBy(p => p);
Console.WriteLine(string.Join(",", r));
```
```saida
FIGO,KIWI
```
:::

## Resumindo: agregações

:::executar
```csharp
double[] notas = { 7.5, 9, 4, 6.5, 10 };
Console.WriteLine($"quantas: {notas.Length}, acima de 6: {notas.Count(n => n >= 6)}");
Console.WriteLine($"soma {notas.Sum()}, média {notas.Average():F2}");
Console.WriteLine($"menor {notas.Min()}, maior {notas.Max()}");
Console.WriteLine($"alguma 10? {notas.Any(n => n == 10)}  todas ≥ 4? {notas.All(n => n >= 4)}");
Console.WriteLine($"primeira abaixo de 5: {notas.First(n => n < 5)}");
```
:::

:::erro-comum Agregação de sequência vazia
`Max()`, `Min()`, `Average()` e `First()` lançam `InvalidOperationException` numa sequência **vazia**.
Confira com `Any()` antes, ou use `FirstOrDefault()` (que devolve o valor padrão: `0`, `null`…).
:::

:::executar erro
```csharp
var vazia = new List<int>();
Console.WriteLine(vazia.Where(x => x > 0).Max());
```
:::

## Objetos: ordenar por campo, `ThenBy`, `Take`

LINQ brilha com listas de objetos. `record` é um jeito curto de declarar uma classe só de dados (com
`ToString` e comparação de igualdade prontos):

:::executar
```csharp
var alunos = new List<Aluno>
{
    new("Ana", "Computação", 8.5),
    new("Bia", "Física", 9.5),
    new("Caio", "Computação", 6.0),
    new("Davi", "Computação", 9.5),
    new("Eva", "Física", 7.0),
};

var top3 = alunos.OrderByDescending(a => a.Nota).ThenBy(a => a.Nome).Take(3);
foreach (var a in top3) Console.WriteLine($"{a.Nome} {a.Nota}");

Aluno melhorFisica = alunos.Where(a => a.Curso == "Física").MaxBy(a => a.Nota);
Console.WriteLine(melhorFisica);

List<string> nomes = alunos.Select(a => a.Nome).ToList();   // ToList "materializa" o resultado
Console.WriteLine(nomes.Count);

record Aluno(string Nome, string Curso, double Nota);
```
:::

## Agrupando: `GroupBy`

`GroupBy` separa os elementos em grupos com a mesma chave; cada grupo tem a `Key` e os elementos.

:::executar
```csharp
var vendas = new[]
{
    (Produto: "café", Categoria: "bebida", Valor: 12.0),
    (Produto: "pão", Categoria: "padaria", Valor: 7.5),
    (Produto: "suco", Categoria: "bebida", Valor: 9.0),
    (Produto: "bolo", Categoria: "padaria", Valor: 25.0),
    (Produto: "chá", Categoria: "bebida", Valor: 6.0),
};

var porCategoria = vendas
    .GroupBy(v => v.Categoria)
    .Select(g => new { Categoria = g.Key, Total = g.Sum(v => v.Valor), Itens = g.Count() })
    .OrderByDescending(x => x.Total);

foreach (var c in porCategoria)
    Console.WriteLine($"{c.Categoria}: {c.Itens} itens, total {c.Total:F2}");
```
:::

`new { Categoria = …, Total = … }` cria um objeto de **tipo anônimo** — prático para resultados
intermediários de consultas.

:::lacuna
Complete a consulta que imprime, em ordem alfabética, os nomes com mais de 3 letras, em maiúsculas.
```csharp
string[] nomes = { "Ana", "Bruno", "Caio", "Li", "Beatriz" };
var r = nomes.[[Where]](n => n.Length > 3).[[Select]](n => n.ToUpper()).[[OrderBy]](n => n);
Console.WriteLine(string.Join(" ", r));
```
```saida
BEATRIZ BRUNO CAIO
```
:::

## Execução adiada

Uma consulta LINQ não roda quando é **declarada**, e sim quando é **percorrida** (`foreach`, `ToList`,
`Count`…). Se a coleção mudar antes disso, o resultado muda junto:

:::preveja
```csharp
var lista = new List<int> { 1, 2, 3 };
var grandes = lista.Where(x => x > 1);
lista.Add(10);
Console.WriteLine(grandes.Count());
var fixo = lista.Where(x => x > 1).ToList();
lista.Add(20);
Console.WriteLine(fixo.Count);
```
```saida
3
3
```
:::

:::quiz
O que `new[] { 3, 1, 2 }.Select(x => x * 10).Where(x => x > 15).Sum()` devolve?
- [ ] `6`
- [x] `50`
- [ ] `60`
---
`Select` dá `30, 10, 20`; `Where` mantém `30, 20`; `Sum` dá `50`.
:::

:::nota Sintaxe de consulta
LINQ também tem uma sintaxe parecida com SQL, que o compilador traduz para os mesmos métodos:
```csharp
var r = from a in alunos
        where a.Nota >= 7
        orderby a.Nome
        select a.Nome;
```
Ela é útil em consultas com vários `join`; no dia a dia, a sintaxe de métodos é a mais usada.
:::
