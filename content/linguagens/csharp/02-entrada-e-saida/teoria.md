Quase todo exercício lê dados da **entrada padrão** (o que você digitaria no teclado) e escreve na
**saída padrão** (o console). Em C# as duas coisas passam pela classe `Console`.

## Escrevendo: `Write` e `WriteLine`

:::preveja
```csharp
Console.Write("a");
Console.Write("b");
Console.WriteLine("c");
Console.WriteLine();
Console.WriteLine("fim");
```
```saida
abc

fim
```
:::

`WriteLine` pula para a próxima linha depois de escrever; `Write` não. `Console.WriteLine()` sem nada
imprime só a quebra de linha.

## Lendo: `Console.ReadLine()` devolve **texto**

`ReadLine()` lê **uma linha inteira** e devolve uma `string` — mesmo que o usuário tenha digitado um número.
Para fazer conta, é preciso converter:

:::executar
```csharp
string nome = Console.ReadLine();
int idade = int.Parse(Console.ReadLine());
double altura = double.Parse(Console.ReadLine());
Console.WriteLine($"{nome} faz {idade + 1} anos no ano que vem e mede {altura * 100} cm.");
```
```entrada
Bia
19
1.62
```
:::

Mude a entrada acima e rode de novo. O que acontece se a idade for `dezenove`?

:::executar erro
```csharp
int n = int.Parse("12a");
Console.WriteLine(n);
```
:::

| Para converter… | Use |
|---|---|
| texto → `int` | `int.Parse(s)` ou `Convert.ToInt32(s)` |
| texto → `double` | `double.Parse(s)` |
| texto → `decimal` | `decimal.Parse(s)` |
| número → texto | `n.ToString()` ou interpolação `$"{n}"` |
| `double` → `int` | `(int)x` (trunca) ou `(int)Math.Round(x)` |

:::comparacao Python
É a mesma ideia do `int(input())` do Python: a entrada sempre chega como texto.
```python
idade = int(input())
```
:::

## Vários valores na mesma linha: `Split`

Quando a entrada é `3 4 5`, uma linha só, separe os pedaços com `Split` e converta cada um:

:::executar
```csharp
string[] partes = Console.ReadLine().Split(' ');
int a = int.Parse(partes[0]);
int b = int.Parse(partes[1]);
int c = int.Parse(partes[2]);
Console.WriteLine(a + b + c);
```
```entrada
3 4 5
```
:::

Um atalho muito usado (com LINQ, que veremos no fim da trilha) converte todos de uma vez:

:::executar
```csharp
int[] v = Console.ReadLine().Split(' ', StringSplitOptions.RemoveEmptyEntries).Select(int.Parse).ToArray();
Console.WriteLine($"{v.Length} números, soma {v.Sum()}");
```
```entrada
10   20 30    40
```
:::

`StringSplitOptions.RemoveEmptyEntries` ignora os pedaços vazios que aparecem quando há espaços repetidos.

:::lacuna
Complete para ler `largura altura` numa linha só e imprimir a área.
```csharp
string[] p = Console.ReadLine().[[Split]](' ');
double largura = double.Parse(p[[[0]]]);
double altura = double.Parse(p[1]);
Console.WriteLine(largura * altura);
```
:::

## Formatando números

Dentro da interpolação, depois de `:` vem o **formato**, e depois de `,` a **largura** do campo:

:::executar
```csharp
double preco = 1234.5;
int codigo = 7;
Console.WriteLine($"{preco:F2}");      // 2 casas: 1234.50
Console.WriteLine($"{preco:N2}");      // com separador de milhar: 1,234.50
Console.WriteLine($"{codigo:D3}");     // inteiro com 3 dígitos: 007
Console.WriteLine($"{0.256:P1}");      // porcentagem: 25.6 %
Console.WriteLine($"[{codigo,5}]");    // alinhado à direita em 5 colunas
Console.WriteLine($"[{"abc",-6}]");    // alinhado à esquerda em 6 colunas
Console.WriteLine(preco.ToString("F1"));
```
:::

:::preveja
```csharp
double media = 7.0 / 3;
Console.WriteLine($"Média: {media:F2}");
Console.WriteLine($"{5:D2}:{9:D2}");
```
```saida
Média: 2.33
05:09
```
:::

:::erro-comum Ponto ou vírgula? A cultura do computador
Aqui no site os números usam **ponto** decimal (`3.5`), como nos exercícios. Mas num Windows em português,
`double.Parse("3.5")` pode devolver **35** e `$"{x:F2}"` escrever `3,50`, porque o .NET segue a cultura
do sistema. Para ter sempre o ponto, use a cultura invariante:
```csharp
using System.Globalization;

double x = double.Parse("3.5", CultureInfo.InvariantCulture);
Console.WriteLine(x.ToString("F2", CultureInfo.InvariantCulture));
```
(ou, no começo do programa, `CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;`).
:::

## Conversão que pode falhar: `TryParse`

`int.Parse` lança uma exceção com texto inválido. `int.TryParse` só **tenta**: devolve `true` ou
`false` e entrega o número por um parâmetro `out`.

:::executar
```csharp
string[] entradas = { "42", "-7", "3.5", "abc", "" };
foreach (string s in entradas)
{
    if (int.TryParse(s, out int n))
        Console.WriteLine($"\"{s}\" -> {n}");
    else
        Console.WriteLine($"\"{s}\" não é um inteiro");
}
```
:::

:::quiz
`Console.ReadLine()` devolve o quê quando a entrada **acabou** (não há mais linhas)?
- [ ] uma string vazia `""`
- [x] `null`
- [ ] lança uma exceção
---
Ela devolve `null`. Uma linha vazia (o usuário só apertou Enter) devolve `""`. Por isso dá para ler
"até o fim da entrada" com `while ((linha = Console.ReadLine()) != null) { … }`.
:::

:::executar
Lendo números até a entrada acabar:
```csharp
string linha;
int soma = 0, quantos = 0;
while ((linha = Console.ReadLine()) != null)
{
    soma += int.Parse(linha);
    quantos++;
}
Console.WriteLine($"{quantos} números, soma {soma}");
```
```entrada
5
8
13
```
:::

:::comparacao C
Em C, `scanf` lê e converte ao mesmo tempo, guiado pelo formato; em C# a leitura (`ReadLine`) e a
conversão (`Parse`) são passos separados.
```c
int a, b;
scanf("%d %d", &a, &b);
printf("%.2f\n", (a + b) / 2.0);
```
:::
