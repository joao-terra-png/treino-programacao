Condicionais escolhem **qual** código roda, de acordo com uma condição do tipo `bool`.

## `if`, `else if` e `else`

:::executar
```csharp
int nota = int.Parse(Console.ReadLine());

if (nota >= 9)
{
    Console.WriteLine("A");
}
else if (nota >= 7)
{
    Console.WriteLine("B");
}
else if (nota >= 5)
{
    Console.WriteLine("C");
}
else
{
    Console.WriteLine("Reprovado");
}
```
```entrada
7
```
:::

- A condição fica **entre parênteses** e precisa ser `bool`.
- As chaves `{ }` delimitam o bloco. Com uma instrução só, elas são opcionais — mas usá-las sempre evita
  surpresas.
- Os testes são feitos em ordem; o primeiro verdadeiro ganha e os outros são pulados.

:::comparacao Python
Python usa `elif` e indentação; C# usa `else if` e chaves (a indentação é só para quem lê).
```python
if nota >= 9:
    print("A")
elif nota >= 7:
    print("B")
else:
    print("C")
```
:::

## Comparação e lógica

| Operador | Significa |
|---|---|
| `==`, `!=` | igual, diferente |
| `<`, `<=`, `>`, `>=` | ordem |
| `&&` | E (as duas precisam ser verdadeiras) |
| `\|\|` | OU (basta uma) |
| `!` | NÃO |

:::preveja
```csharp
int x = 7;
bool a = x > 5 && x < 10;
bool b = x % 2 == 0 || x == 7;
bool c = !(x >= 7);
Console.WriteLine($"{a} {b} {c}");
```
```saida
True True False
```
:::

`&&` e `||` são **de curto-circuito**: se a primeira parte já decide o resultado, a segunda nem é
avaliada. Isso permite escrever `if (d != 0 && n / d > 2)` sem medo de dividir por zero.

:::erro-comum `=` não é `==`
`=` atribui e `==` compara. Em C, `if (x = 5)` compila (e está quase sempre errado); em C# é **erro de
compilação**, porque `x = 5` é um `int`, e o `if` exige `bool`:
```csharp
int x = 3;
if (x = 5) { }   // erro CS0029: não é possível converter int em bool
```
:::

:::executar erro
```csharp
int x = 3;
if (x = 5)
{
    Console.WriteLine("cinco");
}
```
:::

## Comparando strings

Em C#, `==` entre strings compara o **conteúdo** (diferente de Java). Para ignorar maiúsculas e minúsculas,
use `Equals` com `StringComparison.OrdinalIgnoreCase`:

:::executar
```csharp
string resposta = Console.ReadLine();
if (resposta == "sim")
    Console.WriteLine("exatamente sim");
if (resposta.Equals("SIM", StringComparison.OrdinalIgnoreCase))
    Console.WriteLine("sim, de algum jeito");
```
```entrada
Sim
```
:::

## O operador ternário `? :`

Uma expressão que vale uma coisa ou outra — útil para escolher um **valor**:

:::executar
```csharp
int n = int.Parse(Console.ReadLine());
string paridade = n % 2 == 0 ? "par" : "ímpar";
Console.WriteLine($"{n} é {paridade}");
```
```entrada
14
```
:::

:::lacuna
Complete para imprimir o maior de dois números.
```csharp
int a = 8, b = 13;
int maior = a > b [[?]] a [[:]] b;
Console.WriteLine(maior);
```
```saida
13
```
:::

## `switch`

Para comparar **um** valor com várias opções fixas, o `switch` fica mais limpo que uma escada de `if`s.
Cada `case` termina com `break` (em C# é obrigatório: não existe "cair" no próximo caso).

:::executar
```csharp
int dia = int.Parse(Console.ReadLine());
switch (dia)
{
    case 1:
    case 7:
        Console.WriteLine("fim de semana");
        break;
    case 2:
    case 3:
    case 4:
    case 5:
    case 6:
        Console.WriteLine("dia útil");
        break;
    default:
        Console.WriteLine("dia inválido");
        break;
}
```
```entrada
7
```
:::

### `switch` como expressão (C# 8+)

Quando cada caso só produz um valor, a **expressão `switch`** é mais curta. Os casos podem ser
**padrões**: comparações (`< 0`), combinações (`>= 1 and <= 5`) e o descarte `_` ("qualquer outro").

:::executar
```csharp
int temp = int.Parse(Console.ReadLine());
string sensacao = temp switch
{
    < 0 => "congelante",
    >= 0 and < 15 => "frio",
    >= 15 and < 25 => "agradável",
    _ => "quente",
};
Console.WriteLine(sensacao);
```
```entrada
18
```
:::

:::quiz
Qual destas condições é verdadeira **exatamente** quando `ano` é bissexto (divisível por 4, mas não por 100,
a não ser que seja divisível por 400)?
- [ ] `ano % 4 == 0 || ano % 100 != 0 && ano % 400 == 0`
- [x] `(ano % 4 == 0 && ano % 100 != 0) || ano % 400 == 0`
- [ ] `ano % 4 == 0 && ano % 400 == 0`
---
`&&` tem precedência maior que `||`, mas os parênteses deixam a intenção clara: "divisível por 4 e não
por 100" **ou** "divisível por 400". A primeira opção diz que todo múltiplo de 4 é bissexto (1900 não é).
:::

:::nota Bloco e escopo
Uma variável declarada dentro das chaves de um `if` só existe ali dentro. Se precisar dela depois,
declare antes do `if`:
```csharp
string categoria;
if (idade < 18) categoria = "menor";
else categoria = "adulto";
Console.WriteLine(categoria);
```
O compilador confere que `categoria` recebe valor em **todos** os caminhos antes de ser lida.
:::
