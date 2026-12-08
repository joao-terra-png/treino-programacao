No tópico anterior, a classe `Forma` tinha um `Area()` que devolvia `0` — um valor sem sentido, só para
existir algo a sobrescrever. **Classes abstratas** e **interfaces** resolvem isso: declaram *o que* precisa
existir, sem dizer *como*.

## Classes abstratas

Uma classe `abstract` **não pode ser instanciada**; ela existe para ser base. Um método `abstract` não tem
corpo, e toda derivada concreta é **obrigada** a implementá-lo.

:::executar
```csharp
Forma[] formas = { new Quadrado(2), new Circulo(1) };
foreach (Forma f in formas)
{
    Console.WriteLine(f.Descricao());
}

abstract class Forma
{
    public abstract double Area();                  // sem corpo: cada forma calcula a sua
    public string Descricao() => $"{GetType().Name} com área {Area():F2}";   // método concreto comum
}

class Quadrado : Forma
{
    private double lado;
    public Quadrado(double lado) => this.lado = lado;
    public override double Area() => lado * lado;
}

class Circulo : Forma
{
    private double r;
    public Circulo(double r) => this.r = r;
    public override double Area() => Math.PI * r * r;
}
```
:::

:::executar erro
Uma classe abstrata não pode ser criada com `new`:
```csharp
var f = new Forma();

abstract class Forma
{
    public abstract double Area();
}
```
:::

:::executar erro
E esquecer de implementar um método abstrato também é erro:
```csharp
var q = new Quadrado();

abstract class Forma
{
    public abstract double Area();
}

class Quadrado : Forma { }
```
:::

## Interfaces

Uma **interface** é um **contrato**: só lista métodos e propriedades que uma classe promete ter. Por
convenção, o nome começa com `I`. Uma classe pode implementar **várias** interfaces (mas herda de uma classe só).

:::executar
```csharp
List<IPagavel> contas = new()
{
    new Fatura("internet", 99.90m),
    new Salario("Ana", 3000m),
    new Fatura("luz", 150.10m),
};
decimal total = 0;
foreach (IPagavel p in contas)
{
    Console.WriteLine($"{p.Descricao}: {p.Valor():F2}");
    total += p.Valor();
}
Console.WriteLine($"Total: {total:F2}");

interface IPagavel
{
    string Descricao { get; }
    decimal Valor();
}

class Fatura : IPagavel
{
    private decimal valor;
    public string Descricao { get; }
    public Fatura(string d, decimal v) { Descricao = d; valor = v; }
    public decimal Valor() => valor;
}

class Salario : IPagavel
{
    private decimal bruto;
    public string Descricao { get; }
    public Salario(string nome, decimal bruto) { Descricao = $"salário de {nome}"; this.bruto = bruto; }
    public decimal Valor() => bruto * 0.89m;   // desconto de 11%
}
```
:::

`Fatura` e `Salario` não têm nada em comum na hierarquia, mas as duas **cumprem o contrato** `IPagavel` e por
isso entram na mesma lista.

| Classe abstrata | Interface |
|---|---|
| pode ter campos, construtores e métodos prontos | só o contrato (métodos, propriedades) |
| a classe herda de **uma** só | a classe implementa **quantas quiser** |
| relação "**é um**" com código em comum | relação "**sabe fazer**" (é comparável, é pagável…) |
| `abstract` + `override` | implementação direta, sem `override` |

## Interfaces da biblioteca: `IComparable<T>`

O `List<T>.Sort()` sabe ordenar números e strings porque esses tipos implementam `IComparable<T>`. Para
ordenar os **seus** objetos, implemente a interface: `CompareTo` devolve negativo (este vem antes), zero
(empate) ou positivo (este vem depois).

:::executar
```csharp
var alunos = new List<Aluno> { new("Caio", 7.5), new("Ana", 9), new("Bia", 7.5) };
alunos.Sort();
foreach (var a in alunos) Console.WriteLine($"{a.Nome} {a.Nota}");

class Aluno : IComparable<Aluno>
{
    public string Nome { get; }
    public double Nota { get; }
    public Aluno(string nome, double nota) { Nome = nome; Nota = nota; }

    public int CompareTo(Aluno outro)
    {
        int c = outro.Nota.CompareTo(Nota);          // nota maior primeiro
        return c != 0 ? c : Nome.CompareTo(outro.Nome); // empate: ordem alfabética
    }
}
```
:::

Também dá para passar a regra de comparação na hora, com uma **lambda** — sem mexer na classe:

:::executar
```csharp
var palavras = new List<string> { "banana", "kiwi", "abacaxi", "uva" };
palavras.Sort((a, b) => a.Length.CompareTo(b.Length));   // pelo tamanho
Console.WriteLine(string.Join(" ", palavras));
```
:::

:::preveja
```csharp
Console.WriteLine(3.CompareTo(5) < 0);
Console.WriteLine("b".CompareTo("a") > 0);
Console.WriteLine(10.CompareTo(10));
```
```saida
True
True
0
```
:::

:::lacuna
Complete para que `Circulo` cumpra o contrato.
```csharp
IForma f = new Circulo(2);
Console.WriteLine(f.Perimetro().ToString("F2"));

[[interface]] IForma
{
    double Perimetro();
}

class Circulo : [[IForma]]
{
    private double r;
    public Circulo(double r) => this.r = r;
    public double [[Perimetro]]() => 2 * Math.PI * r;
}
```
```saida
12.57
```
:::

:::quiz
Qual declaração **não** compila?
- [ ] `class A : B, IComparable<A>` (B é uma classe)
- [ ] `class A : IX, IY, IZ`
- [x] `class A : B, C` (B e C são classes)
- [ ] `abstract class A : IX`
---
C# não tem herança múltipla de classes: uma classe base no máximo, seguida de quantas interfaces quiser.
:::

:::comparacao Python
Python tem classes abstratas no módulo `abc`, mas não tem interfaces: lá vale o *duck typing* ("se tem o
método, serve"). Em C#, o compilador **confere** que a classe cumpre o contrato.
```python
from abc import ABC, abstractmethod

class Forma(ABC):
    @abstractmethod
    def area(self): ...
```
:::
