Uma **classe** é um molde: descreve que **dados** (campos) e que **comportamentos** (métodos) um tipo de
coisa tem. Um **objeto** é uma instância concreta, criada com `new`. C# é orientada a objetos desde a
base: `string`, `List<T>` e `Console` são classes.

## Primeira classe

:::executar
```csharp
Retangulo r = new Retangulo(3, 4);
Console.WriteLine(r.Area());
r.Largura = 10;
Console.WriteLine(r.Area());

Retangulo q = new Retangulo(2, 2);
Console.WriteLine($"{q.Area()} {q.Perimetro()}");

class Retangulo
{
    public double Largura;     // campos: os dados de cada objeto
    public double Altura;

    public Retangulo(double largura, double altura)   // construtor
    {
        Largura = largura;
        Altura = altura;
    }

    public double Area()       // métodos: o comportamento
    {
        return Largura * Altura;
    }

    public double Perimetro() => 2 * (Largura + Altura);
}
```
:::

- Cada objeto tem **seus próprios** valores de `Largura` e `Altura`.
- O **construtor** tem o nome da classe, não tem tipo de retorno e roda no `new`.
- `public` deixa o membro acessível de fora da classe (o tópico seguinte mostra por que esconder os campos).
- Com *top-level statements*, as classes ficam **depois** das instruções do programa.

## `this`

Dentro da classe, `this` é o próprio objeto. Ele resolve a ambiguidade quando um parâmetro tem o mesmo nome
de um campo:

:::executar
```csharp
var p = new Ponto(3, 4);
Console.WriteLine(p.DistanciaOrigem());
Console.WriteLine(p.DistanciaAte(new Ponto(0, 4)));

class Ponto
{
    public double x, y;

    public Ponto(double x, double y)
    {
        this.x = x;     // campo x = parâmetro x
        this.y = y;
    }

    public double DistanciaAte(Ponto outro)
    {
        double dx = x - outro.x, dy = y - outro.y;
        return Math.Sqrt(dx * dx + dy * dy);
    }

    public double DistanciaOrigem() => DistanciaAte(new Ponto(0, 0));
}
```
:::

## `ToString`: como o objeto vira texto

Todo objeto tem um método `ToString()`, usado pelo `Console.WriteLine` e pela interpolação. Por padrão ele
imprime o nome da classe; para algo útil, **sobrescreva** (`override`):

:::preveja
```csharp
var a = new Aluno("Ana", 9.5);
var b = new Aluno("Caio", 6);
Console.WriteLine(a);
Console.WriteLine($"Melhor: {(a.Nota > b.Nota ? a : b)}");

class Aluno
{
    public string Nome;
    public double Nota;
    public Aluno(string nome, double nota) { Nome = nome; Nota = nota; }
    public override string ToString() => $"{Nome} ({Nota:F1})";
}
```
```saida
Ana (9.5)
Melhor: Ana (9.5)
```
:::

## Objetos são referências

Uma variável do tipo de uma classe guarda uma **referência** para o objeto, como acontecia com os arrays.
Duas variáveis podem apontar para o **mesmo** objeto:

:::preveja
```csharp
var c1 = new Contador();
var c2 = c1;
c1.Incrementar();
c2.Incrementar();
Console.WriteLine(c1.Valor);

var c3 = new Contador();
c3.Incrementar();
Console.WriteLine(c3.Valor);
Console.WriteLine(c1 == c2);
Console.WriteLine(c1 == c3);

class Contador
{
    public int Valor;
    public void Incrementar() => Valor++;
}
```
```saida
2
1
True
False
```
:::

`==` entre objetos de uma classe compara **referências** (se são o mesmo objeto), não o conteúdo.
Campos não inicializados começam com o valor padrão do tipo: `0`, `false`, `null`.

:::erro-comum `NullReferenceException`
Uma variável de classe que não recebeu um objeto vale `null`. Usar um membro dela lança
`NullReferenceException` — o erro mais comum de C#.
:::

:::executar erro
```csharp
Aluno a = null;
Console.WriteLine(a.Nome);

class Aluno { public string Nome = "?"; }
```
:::

## Vários construtores

Uma classe pode ter vários construtores (sobrecarga). Com `: this(...)`, um construtor reaproveita outro:

:::executar
```csharp
var h1 = new Horario(9, 30);
var h2 = new Horario(14);
Console.WriteLine($"{h1} e {h2}");

class Horario
{
    public int H, M;
    public Horario(int h, int m) { H = h; M = m; }
    public Horario(int h) : this(h, 0) { }
    public override string ToString() => $"{H:D2}:{M:D2}";
}
```
:::

:::lacuna
Complete a classe para o programa funcionar.
```csharp
var c = new Circulo(2);
Console.WriteLine(c.Area().ToString("F2"));

class Circulo
{
    public double Raio;
    public [[Circulo]](double raio)
    {
        [[Raio]] = raio;
    }
    public [[double]] Area() => Math.PI * Raio * Raio;
}
```
```saida
12.57
```
:::

:::quiz
O que é verdade sobre um construtor em C#?
- [ ] precisa ser declarado com o tipo de retorno `void`
- [x] tem o mesmo nome da classe e roda quando o objeto é criado com `new`
- [ ] toda classe precisa declarar pelo menos um
---
O construtor não tem tipo de retorno. Se a classe não declara nenhum, o compilador cria um construtor
vazio, sem parâmetros (o `new Contador()` acima usa esse).
:::

:::comparacao Python
Em Python, o construtor é o `__init__`, o objeto aparece como `self` (explícito) e os atributos são criados
na hora da atribuição. Em C#, os campos são **declarados** na classe, com tipo, e `this` é implícito.
```python
class Retangulo:
    def __init__(self, largura, altura):
        self.largura = largura
        self.altura = altura

    def area(self):
        return self.largura * self.altura
```
:::

:::comparacao C
Uma `struct` de C só agrupa dados; as funções que trabalham com ela ficam do lado de fora e recebem a
struct como parâmetro. A classe junta dados e funções (métodos) no mesmo lugar.
:::
