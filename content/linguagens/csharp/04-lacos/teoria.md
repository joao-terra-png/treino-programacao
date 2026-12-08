Laços repetem um bloco de código. C# tem quatro: `while`, `do … while`, `for` e `foreach`.

## `while`: repete enquanto a condição for verdadeira

:::executar
```csharp
int n = 1;
while (n <= 5)
{
    Console.WriteLine(n);
    n++;
}
Console.WriteLine($"Saiu com n = {n}");
```
:::

A condição é testada **antes** de cada volta; se começar falsa, o corpo nunca roda.

## `do … while`: roda pelo menos uma vez

:::executar
```csharp
int numero;
do
{
    numero = int.Parse(Console.ReadLine());
    Console.WriteLine($"leu {numero}");
} while (numero != 0);
Console.WriteLine("fim");
```
```entrada
4
9
0
5
```
:::

Repare que o `5` nunca é lido: o laço termina ao ler o `0`.

## `for`: contador embutido

O `for` junta as três partes de um laço com contador: **início**; **condição**; **passo**.

:::executar
```csharp
for (int i = 0; i < 5; i++)
{
    Console.Write(i + " ");
}
Console.WriteLine();

for (int i = 10; i > 0; i -= 3)
{
    Console.Write(i + " ");
}
Console.WriteLine();
```
:::

:::preveja
```csharp
int soma = 0;
for (int i = 1; i <= 4; i++)
{
    soma += i * i;
}
Console.WriteLine(soma);
```
```saida
30
```
:::

:::comparacao Python
O `for` de Python percorre uma sequência (`range`); o `for` de C# é o mesmo de C: inicialização,
condição e incremento.
```python
for i in range(0, 5):      # for (int i = 0; i < 5; i++)
    print(i)
for i in range(10, 0, -3): # for (int i = 10; i > 0; i -= 3)
    print(i)
```
:::

## `foreach`: percorrer uma coleção

Para visitar cada elemento de um vetor, lista ou string, sem se preocupar com índices:

:::executar
```csharp
string[] frutas = { "maçã", "banana", "uva" };
foreach (string f in frutas)
{
    Console.WriteLine(f.ToUpper());
}
foreach (char c in "oi!")
{
    Console.WriteLine((int)c);
}
```
:::

:::erro-comum A variável do `foreach` é só leitura
Dentro de `foreach (int x in v)`, fazer `x = 0;` é erro de compilação: `x` é uma cópia de cada
elemento, não o elemento em si. Para alterar o vetor, use um `for` com índice: `v[i] = 0;`.
:::

## `break` e `continue`

- `break` sai do laço na hora.
- `continue` pula o resto desta volta e vai para a próxima.

:::preveja
```csharp
for (int i = 1; i <= 10; i++)
{
    if (i % 3 == 0) continue;
    if (i > 7) break;
    Console.Write(i + " ");
}
Console.WriteLine("|");
```
```saida
1 2 4 5 7 |
```
:::

## Acumuladores e contadores

Padrões que aparecem em quase todo exercício: uma variável que **soma**, outra que **conta** e outra que
guarda o **melhor até agora**.

:::executar
```csharp
int n = int.Parse(Console.ReadLine());
int soma = 0, pares = 0, maior = int.MinValue;
for (int i = 0; i < n; i++)
{
    int x = int.Parse(Console.ReadLine());
    soma += x;
    if (x % 2 == 0) pares++;
    if (x > maior) maior = x;
}
Console.WriteLine($"soma={soma} pares={pares} maior={maior}");
```
```entrada
4
7
-2
10
3
```
:::

:::lacuna
Complete o laço que imprime a contagem regressiva `5 4 3 2 1`.
```csharp
for (int i = [[5]]; i >= 1; [[i--|i -= 1|--i]])
{
    Console.Write(i + " ");
}
```
```saida
5 4 3 2 1
```
:::

## Laços aninhados

:::executar
```csharp
for (int linha = 1; linha <= 4; linha++)
{
    for (int col = 1; col <= linha; col++)
    {
        Console.Write("*");
    }
    Console.WriteLine();
}
```
:::

:::quiz
Quantas vezes a palavra `oi` é impressa?
```csharp
for (int i = 0; i < 3; i++)
    for (int j = i; j < 3; j++)
        Console.WriteLine("oi");
```
- [ ] 3
- [x] 6
- [ ] 9
---
Para `i = 0`, `j` vai de 0 a 2 (3 vezes); para `i = 1`, 2 vezes; para `i = 2`, 1 vez: 3 + 2 + 1 = 6.
:::

:::erro-comum Laço infinito
Se a condição nunca fica falsa — por exemplo, esquecer o `n++` num `while` —, o programa não termina.
Aqui no site, o tempo limite encerra a execução e mostra o que foi impresso até então.
:::

:::executar erro
```csharp
int i = 0;
while (i < 3)
{
    Console.WriteLine(i);
}
```
:::
