Além de `List<T>`, o namespace `System.Collections.Generic` tem coleções para cada necessidade. Todas são
**genéricas**: você diz o tipo dos elementos entre `< >`, e o compilador garante que só entra esse tipo.

## `Dictionary<TKey, TValue>`: chave → valor

Um dicionário associa **chaves únicas** a valores, com busca muito rápida pela chave.

:::executar
```csharp
var idades = new Dictionary<string, int>();
idades["Ana"] = 19;             // cria
idades["Bia"] = 22;
idades["Ana"] = 20;             // atualiza (a chave já existe)
idades.Add("Caio", 18);         // Add lança exceção se a chave já existir

Console.WriteLine(idades["Bia"]);
Console.WriteLine(idades.Count);
Console.WriteLine(idades.ContainsKey("Davi"));

foreach (var par in idades)     // cada item é um KeyValuePair<string, int>
{
    Console.WriteLine($"{par.Key} tem {par.Value} anos");
}
idades.Remove("Bia");
Console.WriteLine(string.Join(", ", idades.Keys));
```
:::

:::erro-comum Ler uma chave que não existe
`idades["Davi"]` lança `KeyNotFoundException`. Confira antes com `ContainsKey`, ou use `TryGetValue`, que
tenta ler e diz se conseguiu:
```csharp
if (idades.TryGetValue("Davi", out int idade))
    Console.WriteLine(idade);
else
    Console.WriteLine("não cadastrado");
```
:::

### O padrão de contagem

:::executar
```csharp
string texto = "o rato roeu a roupa do rei de roma o rato";
var contagem = new Dictionary<string, int>();
foreach (string p in texto.Split(' '))
{
    if (contagem.ContainsKey(p)) contagem[p]++;
    else contagem[p] = 1;
}
foreach (var (palavra, vezes) in contagem)   // desconstrução do par
{
    if (vezes > 1) Console.WriteLine($"{palavra}: {vezes}");
}
```
:::

:::comparacao Python
É o `dict` do Python, com tipos fixos. `contagem.get(p, 0) + 1` vira
`contagem.GetValueOrDefault(p) + 1` em C#:
```python
contagem = {}
for p in texto.split():
    contagem[p] = contagem.get(p, 0) + 1
```
:::

:::preveja
```csharp
var d = new Dictionary<char, int>();
foreach (char c in "banana")
{
    d[c] = d.GetValueOrDefault(c) + 1;
}
Console.WriteLine($"{d['a']} {d['n']} {d.Count}");
```
```saida
3 2 3
```
:::

## `HashSet<T>`: conjunto sem repetição

:::executar
```csharp
var vistos = new HashSet<int>();
foreach (int x in new[] { 3, 1, 3, 2, 1, 5 })
{
    if (!vistos.Add(x))                       // Add devolve false se já estava lá
        Console.WriteLine($"{x} repetido");
}
Console.WriteLine(vistos.Count);

var a = new HashSet<string> { "C", "Python", "C#" };
var b = new HashSet<string> { "C#", "Java" };
a.IntersectWith(b);                            // fica só o que está nos dois
Console.WriteLine(string.Join(" ", a));
Console.WriteLine(b.Contains("Java"));
```
:::

## Ordenadas: `SortedDictionary` e `SortedSet`

Iguais ao `Dictionary` e ao `HashSet`, mas mantêm os elementos **em ordem** (pela chave):

:::executar
```csharp
var notas = new SortedDictionary<string, double> { ["Caio"] = 7, ["Ana"] = 9, ["Bia"] = 8 };
foreach (var (nome, nota) in notas) Console.WriteLine($"{nome} {nota}");

var numeros = new SortedSet<int> { 5, 1, 9, 1, 3 };
Console.WriteLine(string.Join(" ", numeros));
Console.WriteLine($"{numeros.Min} {numeros.Max}");
```
:::

## `Queue<T>` (fila) e `Stack<T>` (pilha)

- **Fila** (FIFO): o primeiro a entrar é o primeiro a sair. `Enqueue` / `Dequeue` / `Peek`.
- **Pilha** (LIFO): o último a entrar é o primeiro a sair. `Push` / `Pop` / `Peek`.

:::preveja
```csharp
var fila = new Queue<string>();
fila.Enqueue("Ana");
fila.Enqueue("Bia");
fila.Enqueue("Caio");
Console.WriteLine(fila.Dequeue());

var pilha = new Stack<string>();
pilha.Push("Ana");
pilha.Push("Bia");
pilha.Push("Caio");
Console.WriteLine(pilha.Pop());
Console.WriteLine($"{fila.Count} {pilha.Peek()}");
```
```saida
Ana
Caio
2 Bia
```
:::

| Precisa de… | Use |
|---|---|
| sequência com índice | `List<T>` |
| achar valor pela chave | `Dictionary<K, V>` |
| saber se já viu | `HashSet<T>` |
| tudo isso, em ordem | `SortedDictionary<K, V>`, `SortedSet<T>` |
| atender por ordem de chegada | `Queue<T>` |
| desfazer, parênteses, recursão "na mão" | `Stack<T>` |
| sempre pegar o de menor prioridade | `PriorityQueue<T, P>` |

## Escrevendo código genérico

Você também pode criar **métodos** e **classes** genéricos. `where T : IComparable<T>` restringe `T` aos
tipos que sabem se comparar:

:::executar
```csharp
Console.WriteLine(Util.Maior(3, 9));
Console.WriteLine(Util.Maior("abacate", "banana"));

var p = new Par<string, int>("idade", 20);
Console.WriteLine(p);

static class Util
{
    public static T Maior<T>(T a, T b) where T : IComparable<T> => a.CompareTo(b) >= 0 ? a : b;
}

class Par<A, B>
{
    public A Primeiro { get; }
    public B Segundo { get; }
    public Par(A primeiro, B segundo) { Primeiro = primeiro; Segundo = segundo; }
    public override string ToString() => $"({Primeiro}, {Segundo})";
}
```
:::

:::lacuna
Complete para agrupar os nomes pela primeira letra.
```csharp
string[] nomes = { "Ana", "Bia", "Alice", "Bruno", "Caio" };
var grupos = new Dictionary<char, List<string>>();
foreach (string n in nomes)
{
    char letra = n[0];
    if (!grupos.[[ContainsKey]](letra)) grupos[letra] = new List<string>();
    grupos[letra].[[Add]](n);
}
foreach (var (letra, lista) in grupos)
    Console.WriteLine($"{letra}: {string.Join(", ", lista)}");
```
```saida
A: Ana, Alice
B: Bia, Bruno
C: Caio
```
:::

:::quiz
Você precisa registrar quais RAs já entregaram um trabalho e responder rápido "o RA X já entregou?".
Qual coleção combina melhor?
- [ ] `List<int>`
- [x] `HashSet<int>`
- [ ] `Queue<int>`
- [ ] `Stack<int>`
---
`HashSet<int>.Contains` responde em tempo praticamente constante; `List<int>.Contains` precisa percorrer a
lista inteira. Fila e pilha não servem para busca.
:::
