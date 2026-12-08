Um **método** dá nome a um pedaço de código que recebe valores (parâmetros) e pode devolver um resultado.
Em C#, todo método declara o **tipo de retorno** e o **tipo de cada parâmetro**.

## Declarando e chamando

:::executar
```csharp
Console.WriteLine(Quadrado(7));
Console.WriteLine(Media(8, 5.5));
Saudar("Ana");

static int Quadrado(int x)
{
    return x * x;
}

static double Media(double a, double b)
{
    return (a + b) / 2;
}

static void Saudar(string nome)   // void: não devolve nada
{
    Console.WriteLine($"Olá, {nome}!");
}
```
:::

- `static int Quadrado(int x)`: devolve um `int` e recebe um `int`.
- `return` devolve o valor e **encerra** o método.
- `void` indica que o método não devolve nada (só faz alguma coisa).
- Com *top-level statements*, os métodos podem ficar no fim do arquivo, depois das instruções.

:::nota Na forma clássica
Dentro de `class Program`, os métodos ficam ao lado do `Main`. Como `Main` é `static`, os métodos que ele
chama diretamente também precisam ser `static`:
```csharp
class Program
{
    static int Quadrado(int x) => x * x;

    static void Main()
    {
        Console.WriteLine(Quadrado(7));
    }
}
```
`=> x * x` é o **corpo de expressão**: um atalho para `{ return x * x; }`.
:::

:::erro-comum Nem todo caminho devolve um valor
Um método com tipo de retorno precisa de `return` em **todos** os caminhos. Isto não compila:
```csharp
static string Sinal(int n)
{
    if (n > 0) return "positivo";
    else if (n < 0) return "negativo";
}   // erro CS0161: nem todos os caminhos de código retornam um valor
```
:::

:::executar erro
```csharp
Console.WriteLine(Sinal(0));

static string Sinal(int n)
{
    if (n > 0) return "positivo";
    else if (n < 0) return "negativo";
}
```
:::

## Passagem por valor

Os parâmetros recebem **cópias** dos valores. Alterar o parâmetro não muda a variável de quem chamou:

:::preveja
```csharp
int x = 10;
Dobrar(x);
Console.WriteLine(x);

static void Dobrar(int n)
{
    n = n * 2;
    Console.WriteLine(n);
}
```
```saida
20
10
```
:::

## `ref` e `out`

Para um método **alterar** a variável de quem chamou, use `ref` (a variável já tem valor) ou `out`
(o método é obrigado a atribuir). As duas palavras aparecem também na chamada.

:::executar
```csharp
int a = 3, b = 8;
Trocar(ref a, ref b);
Console.WriteLine($"a={a} b={b}");

DividirInteiro(17, 5, out int q, out int r);
Console.WriteLine($"17 = 5 * {q} + {r}");

static void Trocar(ref int x, ref int y)
{
    int aux = x;
    x = y;
    y = aux;
}

static void DividirInteiro(int a, int b, out int quociente, out int resto)
{
    quociente = a / b;
    resto = a % b;
}
```
:::

`int.TryParse(texto, out int n)`, do tópico anterior, usa exatamente esse mecanismo.

:::comparacao C
Em C, para alterar a variável de quem chamou você passa um **ponteiro** (`&a`) e usa `*x` dentro da função.
O `ref` de C# faz o mesmo sem ponteiros explícitos.
```c
void trocar(int *x, int *y) { int aux = *x; *x = *y; *y = aux; }
trocar(&a, &b);
```
:::

## Sobrecarga

Vários métodos podem ter o **mesmo nome**, desde que os parâmetros sejam diferentes. O compilador escolhe
pela chamada:

:::executar
```csharp
Console.WriteLine(Util.Maior(3, 9));
Console.WriteLine(Util.Maior(3, 9, 4));
Console.WriteLine(Util.Maior(2.5, 1.5));

static class Util
{
    public static int Maior(int a, int b) => a > b ? a : b;
    public static int Maior(int a, int b, int c) => Maior(Maior(a, b), c);
    public static double Maior(double a, double b) => a > b ? a : b;
}
```
:::

:::erro-comum Sobrecarga com *top-level statements*
Os métodos escritos soltos depois das instruções de nível superior são, na verdade, **funções locais** do
`Main` gerado — e funções locais não podem ter o mesmo nome. Para sobrecarregar, coloque os métodos numa
classe (como a `Util` acima, ou na `class Program` do jeito clássico) e chame com `Util.Maior(…)`.
:::

:::executar erro
```csharp
Console.WriteLine(Maior(3, 9, 4));

static int Maior(int a, int b) => a > b ? a : b;
static int Maior(int a, int b, int c) => Maior(Maior(a, b), c);
```
:::

## Parâmetros opcionais e argumentos nomeados

:::executar
```csharp
Console.WriteLine(Formatar(3.14159));
Console.WriteLine(Formatar(3.14159, 4));
Console.WriteLine(Formatar(2.5, prefixo: "R$ "));

static string Formatar(double valor, int casas = 2, string prefixo = "")
{
    return prefixo + valor.ToString("F" + casas);
}
```
:::

:::lacuna
Complete o método que diz se um número é par.
```csharp
Console.WriteLine(EhPar(10));
Console.WriteLine(EhPar(7));

static [[bool]] EhPar(int n)
{
    [[return]] n % 2 == 0;
}
```
```saida
True
False
```
:::

:::quiz
Qual assinatura serve para um método que recebe um nome e uma idade e não devolve nada?
- [ ] `static string Cadastrar(nome, idade)`
- [x] `static void Cadastrar(string nome, int idade)`
- [ ] `static Cadastrar(string nome, int idade)`
---
O tipo de retorno é obrigatório (`void` quando não há retorno) e cada parâmetro precisa do seu tipo.
:::

## Recursão

Um método pode chamar a si mesmo — desde que exista um **caso base** que encerre as chamadas.

:::preveja
```csharp
Console.WriteLine(Fatorial(5));
Console.WriteLine(Potencia(2, 10));

static long Fatorial(int n) => n <= 1 ? 1 : n * Fatorial(n - 1);

static long Potencia(long b, int e)
{
    if (e == 0) return 1;
    return b * Potencia(b, e - 1);
}
```
```saida
120
1024
```
:::

Sem caso base, as chamadas se empilham até a **pilha de chamadas estourar**:

:::executar erro
```csharp
Console.WriteLine(Contar(1));

static int Contar(int n) => Contar(n + 1);
```
:::
