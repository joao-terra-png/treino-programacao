C# é uma linguagem **compilada** e de **tipagem estática**: toda variável tem um tipo, decidido antes
de o programa rodar. O compilador (aqui, o Roslyn rodando no seu navegador) confere os tipos e recusa
o programa inteiro se algo não bater — o erro aparece sublinhado no editor antes de qualquer linha executar.

## O primeiro programa

:::executar
```csharp
Console.WriteLine("Olá, C#!");
int ano = 2026;
Console.WriteLine("Estamos em " + ano);
```
:::

Esse estilo, com as instruções soltas no arquivo, se chama *top-level statements* (instruções de nível
superior). O compilador embrulha tudo num método `Main` para você.

:::nota O jeito clássico: class Program e Main
Em livros, no Visual Studio e em muitas listas de exercício você vai ver o programa assim — é exatamente
equivalente e também funciona aqui:
```csharp
using System;

class Program
{
    static void Main()
    {
        Console.WriteLine("Olá, C#!");
    }
}
```
Neste site, `using System;`, `System.Collections.Generic`, `System.Linq` e `System.Text` já vêm incluídos.
:::

## Declarando variáveis

Uma variável é declarada com **tipo e nome**; o valor inicial é opcional, mas a variável precisa receber
um valor antes de ser lida.

:::executar
```csharp
int idade = 19;               // inteiro (32 bits)
double altura = 1.75;         // real (ponto flutuante)
decimal preco = 19.90m;       // real exato, para dinheiro (sufixo m)
bool aprovado = true;         // true ou false
char inicial = 'J';           // UM caractere, entre aspas simples
string nome = "João";         // texto, entre aspas duplas

Console.WriteLine($"{nome} ({inicial}) tem {idade} anos e {altura} m.");
Console.WriteLine($"Preço: {preco}, aprovado: {aprovado}");
```
:::

O `$` antes das aspas cria uma **string interpolada**: o que está entre `{ }` é avaliado e inserido no texto.

| Tipo | Guarda | Exemplo |
|---|---|---|
| `int` | inteiros de −2 147 483 648 a 2 147 483 647 | `42` |
| `long` | inteiros de 64 bits | `9_000_000_000L` |
| `double` | reais com ≈ 15 dígitos (binário) | `3.14` |
| `decimal` | reais exatos com 28 dígitos (base 10) | `0.1m` |
| `bool` | verdadeiro ou falso | `true` |
| `char` | um caractere Unicode | `'a'` |
| `string` | texto (sequência de `char`) | `"abc"` |

:::erro-comum Aspas simples × aspas duplas
`'a'` é um `char`; `"a"` é uma `string`. Escrever `char c = "a";` ou `string s = 'abc';` dá erro de
compilação. Em Python tanto faz; em C# (e em C) não.
:::

## `var`: o compilador deduz o tipo

:::executar
```csharp
var x = 10;        // int
var y = 2.5;       // double
var s = "texto";   // string
Console.WriteLine(x.GetType().Name + " " + y.GetType().Name + " " + s.GetType().Name);
```
:::

`var` **não** é tipagem dinâmica: o tipo é fixado na declaração e não muda mais.

:::executar erro
Tente trocar o tipo de uma variável já declarada:
```csharp
var contador = 0;
contador = "um";
```
:::

## Operadores e divisão inteira

:::preveja
O que este programa imprime?
```csharp
int a = 17, b = 5;
Console.WriteLine(a / b);
Console.WriteLine(a % b);
Console.WriteLine(a / 2.0);
Console.WriteLine((double)a / b);
```
```saida
3
2
8.5
3.4
```
:::

- Entre dois `int`, `/` é **divisão inteira** (descarta a parte fracionária) e `%` é o resto.
- Basta um dos lados ser `double` para a conta ser real: `a / 2.0` ou `(double)a / b`.
- `(double)a` é um **cast** (conversão explícita).

:::comparacao Python
Em Python, `/` sempre dá real e a divisão inteira tem operador próprio (`//`). Em C#, quem decide é o
**tipo** dos operandos:
```python
print(17 / 5)    # 3.4
print(17 // 5)   # 3
```
:::

:::quiz
Qual é o valor de `x` depois de `double x = 7 / 2;`?
- [ ] `3.5`
- [x] `3`
- [ ] dá erro de compilação
---
`7 / 2` é calculado **primeiro**, entre dois `int`: dá `3`. Só depois o `3` é convertido para `double`
(`3.0`, impresso como `3`). Para obter `3.5`, um dos operandos precisa ser real: `7 / 2.0`.
:::

## Conversões entre números

Converter de um tipo "menor" para um "maior" (`int` → `long`, `int` → `double`) é automático
(*implícito*). O contrário pode perder informação, então exige um cast:

:::executar
```csharp
int i = 300;
long grande = i;            // implícito
double d = 9.99;
int truncado = (int)d;      // explícito: corta a parte fracionária -> 9
byte b = (byte)i;           // 300 não cabe num byte (0..255): sobra 300 - 256 = 44
Console.WriteLine($"{grande} {truncado} {b}");
Console.WriteLine(Math.Round(d));   // arredonda: 10
```
:::

:::lacuna
Complete para calcular a média real de três notas inteiras.
```csharp
int n1 = 7, n2 = 8, n3 = 10;
double media = (n1 + n2 + n3) / [[3.0|3d|(double)3]];
Console.WriteLine(media.ToString("F2"));
```
```saida
8.33
```
:::

## Constantes e o estouro de `int`

:::executar
```csharp
const double Pi = 3.14159;
double raio = 2;
Console.WriteLine(Pi * raio * raio);

int maximo = int.MaxValue;
Console.WriteLine(maximo);
Console.WriteLine(maximo + 1);   // dá a volta: estouro silencioso!
long semEstouro = (long)maximo + 1;
Console.WriteLine(semEstouro);
```
:::

:::erro-comum Estouro de `int` não avisa
Por padrão, `int.MaxValue + 1` vira `int.MinValue` sem erro nenhum. Contas com números grandes
(fatoriais, produtos, somas de muitos valores) pedem `long` — ou `checked { … }` para o programa
lançar `OverflowException` em vez de dar um resultado errado.
:::

:::comparacao C
Os tipos numéricos de C# lembram os de C, mas com tamanhos **fixos** em qualquer máquina
(`int` é sempre 32 bits, `long` é sempre 64) e sem variáveis "lixo": ler uma variável que nunca
recebeu valor é erro de compilação.
```c
int x;
printf("%d\n", x);   /* em C compila e imprime lixo */
```
:::

## Operadores de atribuição

:::preveja
```csharp
int n = 10;
n += 5;
n *= 2;
n--;
Console.WriteLine(n);
Console.WriteLine(n++ + " " + n);
Console.WriteLine(++n);
```
```saida
29
29 30
31
```
:::

`n++` devolve o valor **antes** de somar; `++n` soma e devolve o valor novo.
