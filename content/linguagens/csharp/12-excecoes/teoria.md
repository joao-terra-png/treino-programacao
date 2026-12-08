Uma **exceção** é a forma de um programa avisar que algo deu errado e ele não sabe continuar: um texto que
não é número, uma divisão por zero, um índice fora do vetor. Se ninguém **trata** a exceção, o programa
termina e mostra a mensagem.

:::executar erro
```csharp
Console.WriteLine("antes");
int[] v = new int[3];
v[10] = 1;
Console.WriteLine("depois");   // nunca roda
```
:::

Repare na mensagem: o tipo da exceção (`IndexOutOfRangeException`), o texto e o caminho das chamadas até
a linha do erro.

## `try` / `catch`

O código que pode falhar vai no `try`; o tratamento, no `catch`. Se uma exceção acontecer no `try`, o resto
dele é pulado e o `catch` correspondente roda; depois, o programa **continua** normalmente.

:::executar
```csharp
string[] entradas = { "10", "abc", "0", "5" };
foreach (string s in entradas)
{
    try
    {
        int n = int.Parse(s);
        Console.WriteLine($"100 / {n} = {100 / n}");
    }
    catch (FormatException)
    {
        Console.WriteLine($"'{s}' não é um número");
    }
    catch (DivideByZeroException)
    {
        Console.WriteLine("não dá para dividir por zero");
    }
}
Console.WriteLine("terminou");
```
:::

- Vários `catch` são testados **em ordem**; roda o primeiro cujo tipo combina.
- `catch (Exception e)` pega **qualquer** exceção — por isso deve vir por último.
- A variável (`e`) dá acesso aos detalhes: `e.Message`, `e.GetType().Name`.

:::preveja
```csharp
try
{
    Console.WriteLine("A");
    object o = "texto";
    int x = (int)o;
    Console.WriteLine("B");
}
catch (InvalidCastException e)
{
    Console.WriteLine("C " + e.GetType().Name);
}
Console.WriteLine("D");
```
```saida
A
C InvalidCastException
D
```
:::

## Exceções comuns

| Exceção | Quando acontece |
|---|---|
| `FormatException` | `int.Parse("abc")` |
| `OverflowException` | `int.Parse("99999999999")`, conta em `checked` que estoura |
| `DivideByZeroException` | divisão **inteira** por zero (`double` dá `∞`) |
| `IndexOutOfRangeException` | índice fora de um array |
| `ArgumentOutOfRangeException` | índice fora de uma `List`, `Substring` fora da string |
| `NullReferenceException` | usar um membro de algo que é `null` |
| `KeyNotFoundException` | ler uma chave que não existe num `Dictionary` |
| `InvalidOperationException` | operação que não faz sentido agora (`Max()` de lista vazia…) |

## `finally`

O bloco `finally` roda **sempre** — com ou sem exceção, e até se o `try` der `return`. Serve para liberar
recursos (fechar arquivo, conexão…).

:::preveja
```csharp
Console.WriteLine(Testar("12"));
Console.WriteLine(Testar("xx"));

static int Testar(string s)
{
    try
    {
        return int.Parse(s);
    }
    catch (FormatException)
    {
        return -1;
    }
    finally
    {
        Console.WriteLine($"fim de {s}");
    }
}
```
```saida
fim de 12
12
fim de xx
-1
```
:::

## Lançando exceções: `throw`

O seu código também pode (e deve) lançar exceções quando recebe algo inválido. Isso é melhor que
devolver um valor "mágico" (-1, 0) que quem chamou pode esquecer de conferir.

:::executar
```csharp
var c = new Conta();
c.Depositar(100);
try
{
    c.Sacar(30);
    c.Sacar(500);
    Console.WriteLine("não chega aqui");
}
catch (InvalidOperationException e)
{
    Console.WriteLine($"Erro: {e.Message}");
}
Console.WriteLine($"Saldo: {c.Saldo}");

class Conta
{
    public decimal Saldo { get; private set; }

    public void Depositar(decimal v)
    {
        if (v <= 0) throw new ArgumentOutOfRangeException(nameof(v), "o depósito precisa ser positivo");
        Saldo += v;
    }

    public void Sacar(decimal v)
    {
        if (v > Saldo) throw new InvalidOperationException($"saldo insuficiente para sacar {v}");
        Saldo -= v;
    }
}
```
:::

## Exceções próprias

Para erros do **seu** domínio, crie uma classe que deriva de `Exception`. Quem chama pode tratar
especificamente esse caso:

:::executar
```csharp
try
{
    Matricular("Ana", 4);
    Matricular("Bia", 0);
}
catch (MatriculaException e)
{
    Console.WriteLine($"Matrícula recusada: {e.Message} (semestre {e.Semestre})");
}

static void Matricular(string nome, int semestre)
{
    if (semestre < 1 || semestre > 10) throw new MatriculaException("semestre inválido", semestre);
    Console.WriteLine($"{nome} matriculada no {semestre}º semestre");
}

class MatriculaException : Exception
{
    public int Semestre { get; }
    public MatriculaException(string mensagem, int semestre) : base(mensagem) => Semestre = semestre;
}
```
:::

:::lacuna
Complete o tratamento para que o programa imprima a mensagem em vez de terminar com erro.
```csharp
var lista = new List<int> { 1, 2, 3 };
[[try]]
{
    Console.WriteLine(lista[5]);
}
[[catch]] (ArgumentOutOfRangeException)
{
    Console.WriteLine("posição inválida");
}
```
```saida
posição inválida
```
:::

:::erro-comum Engolir exceções
`catch (Exception) { }` vazio esconde **qualquer** erro, inclusive bugs seus, e o programa segue com dados
errados. Trate só o que você sabe tratar, com o tipo mais específico possível. E para validar entrada do
usuário prefira `TryParse` a `try { Parse } catch` — erro esperado não é exceção.
:::

:::quiz
Num `try` com `catch (Exception)` e depois `catch (FormatException)`, o que acontece?
- [ ] o `catch (FormatException)` trata os erros de formato e o outro, o resto
- [x] não compila: o segundo `catch` nunca seria alcançado
- [ ] os dois `catch` rodam, em ordem
---
`FormatException` deriva de `Exception`, então o primeiro `catch` já pegaria tudo. O compilador acusa o
erro CS0160. Ponha sempre os tipos **mais específicos primeiro**.
:::

:::comparacao Python
Em Python é `try` / `except` / `finally` e `raise`; em C# é `try` / `catch` / `finally` e `throw`.
```python
try:
    n = int(s)
except ValueError:
    print("não é número")
```
:::

:::comparacao C
C não tem exceções: as funções sinalizam erro pelo valor de retorno (`-1`, `NULL`) ou pela variável
`errno`, e quem chama precisa conferir cada uma.
:::
