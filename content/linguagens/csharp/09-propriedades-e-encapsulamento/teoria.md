**Encapsular** é esconder os detalhes internos de um objeto e oferecer uma interface que não deixa ninguém
colocá-lo num estado inválido. Em C#, a ferramenta principal são as **propriedades**.

## O problema dos campos públicos

:::executar
```csharp
var c = new Conta();
c.Saldo = -1000;          // nada impede!
Console.WriteLine(c.Saldo);

class Conta
{
    public decimal Saldo;
}
```
:::

## Modificadores de acesso

| Modificador | Quem enxerga |
|---|---|
| `public` | qualquer código |
| `private` | só a própria classe (padrão dos membros) |
| `protected` | a classe e as classes derivadas (herança, próximo tópico) |
| `internal` | o mesmo projeto (padrão das classes) |

:::executar erro
```csharp
var c = new Conta();
c.saldo = 50;

class Conta
{
    private decimal saldo;
}
```
:::

## Propriedades: `get` e `set`

Uma **propriedade** parece um campo para quem usa (`c.Saldo`), mas por dentro executa código: o `get` roda
na leitura e o `set` na escrita (com o valor novo em `value`).

:::executar
```csharp
var p = new Produto();
p.Preco = 25;
p.Preco = -3;             // ignorado pelo set
Console.WriteLine(p.Preco);

class Produto
{
    private decimal preco;          // campo privado (o "dado de verdade")

    public decimal Preco            // propriedade pública
    {
        get { return preco; }
        set
        {
            if (value >= 0) preco = value;
        }
    }
}
```
:::

:::comparacao Python
É o equivalente ao `@property` do Python, com a diferença de que em C# esse é o jeito **normal** de expor
dados de uma classe:
```python
class Produto:
    @property
    def preco(self): return self._preco

    @preco.setter
    def preco(self, valor):
        if valor >= 0: self._preco = valor
```
:::

## Propriedades automáticas

Quando o `get` e o `set` não fazem nada de especial, o compilador cria o campo escondido para você:

:::executar
```csharp
var a = new Aluno { Nome = "Ana", Ra = 812345 };   // inicializador de objeto
Console.WriteLine($"{a.Nome} - {a.Ra}");

class Aluno
{
    public string Nome { get; set; } = "";
    public int Ra { get; set; }
}
```
:::

`new Aluno { Nome = "Ana", Ra = 812345 }` é um **inicializador de objeto**: chama o construtor sem
parâmetros e depois atribui as propriedades.

## Só leitura por fora: `private set`

O caso mais comum: todo mundo pode **ler**, mas só a própria classe pode **mudar** — e só pelos métodos
que garantem as regras.

:::executar
```csharp
var c = new Conta("Ana");
c.Depositar(100);
c.Sacar(30);
c.Sacar(500);
Console.WriteLine($"{c.Titular}: {c.Saldo:F2}");

class Conta
{
    public string Titular { get; }               // só get: definida no construtor e pronto
    public decimal Saldo { get; private set; }   // lida por todos, alterada só aqui dentro

    public Conta(string titular) => Titular = titular;

    public void Depositar(decimal v)
    {
        if (v > 0) Saldo += v;
    }

    public bool Sacar(decimal v)
    {
        if (v <= 0 || v > Saldo) return false;
        Saldo -= v;
        return true;
    }
}
```
:::

:::executar erro
```csharp
var c = new Conta();
c.Saldo = 1000000;

class Conta
{
    public decimal Saldo { get; private set; }
}
```
:::

## Propriedades calculadas

Uma propriedade pode não guardar nada e só calcular a partir de outras:

:::preveja
```csharp
var t = new Temperatura { Celsius = 25 };
Console.WriteLine(t.Fahrenheit);
t.Celsius = -40;
Console.WriteLine(t.Fahrenheit);
Console.WriteLine(t.Congelando);

class Temperatura
{
    public double Celsius { get; set; }
    public double Fahrenheit => Celsius * 9 / 5 + 32;
    public bool Congelando => Celsius <= 0;
}
```
```saida
77
-40
True
```
:::

## Membros `static`: da classe, não do objeto

Um membro `static` pertence à **classe** inteira: existe uma cópia só, compartilhada por todos os objetos.
Ele é acessado pelo nome da classe.

:::executar
```csharp
var a = new Pedido();
var b = new Pedido();
var c = new Pedido();
Console.WriteLine($"{a.Numero} {b.Numero} {c.Numero}");
Console.WriteLine($"Total criado: {Pedido.Criados}");

class Pedido
{
    public static int Criados { get; private set; }   // um contador para todos
    public int Numero { get; }                         // um número por pedido

    public Pedido()
    {
        Criados++;
        Numero = Criados;
    }
}
```
:::

`Math.Sqrt`, `Console.WriteLine` e `int.Parse` são métodos `static`: você não cria um objeto `Math` para usá-los.

:::lacuna
Complete a propriedade, que deve aceitar só notas entre 0 e 10 (fora disso, mantém a nota anterior).
```csharp
var a = new Avaliacao();
a.Nota = 8.5;
a.Nota = 12;
Console.WriteLine(a.Nota);

class Avaliacao
{
    private double nota;
    public double Nota
    {
        [[get]] => nota;
        set
        {
            if ([[value]] >= 0 && value <= 10) nota = value;
        }
    }
}
```
```saida
8.5
```
:::

:::quiz
Qual declaração permite que **qualquer código leia** `Total`, mas só a própria classe altere?
- [ ] `private int Total { get; set; }`
- [ ] `public int Total;`
- [x] `public int Total { get; private set; }`
- [ ] `public static int Total { get; set; }`
---
O modificador da propriedade (`public`) vale para o `get`; o `private set` restringe só a escrita.
:::

:::nota `readonly` e `const`
- `const` é um valor fixo conhecido na compilação: `const double Pi = 3.14159;`.
- Um campo `readonly` só pode receber valor na declaração ou no construtor — bom para dados que não mudam
  depois que o objeto nasce.
:::
