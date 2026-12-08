**Herança** cria uma classe nova a partir de outra: a classe **derivada** (filha) recebe tudo o que a classe
**base** (mãe) tem e pode acrescentar ou modificar comportamentos. **Polimorfismo** é poder tratar objetos
de classes diferentes pelo tipo da base — e cada um responder do seu jeito.

## Derivando uma classe

:::executar
```csharp
var a = new Aluno("Ana", 812345);
a.Apresentar();               // herdado de Pessoa
Console.WriteLine(a.Ra);      // só existe em Aluno

class Pessoa
{
    public string Nome { get; }
    public Pessoa(string nome) => Nome = nome;
    public void Apresentar() => Console.WriteLine($"Olá, eu sou {Nome}.");
}

class Aluno : Pessoa                         // Aluno "é uma" Pessoa
{
    public int Ra { get; }
    public Aluno(string nome, int ra) : base(nome)   // chama o construtor da base
    {
        Ra = ra;
    }
}
```
:::

- `class Aluno : Pessoa` declara a herança. C# só permite **uma** classe base.
- `: base(nome)` chama o construtor da base antes do corpo do construtor da derivada.
- Herança modela a relação **"é um"**: todo aluno é uma pessoa. Se a frase soa estranha
  ("um carro é um motor"?), provavelmente o certo é **composição** (o carro *tem* um motor).

## `virtual` e `override`

Para a derivada poder **trocar** a implementação de um método, a base o marca como `virtual`, e a derivada
o reescreve com `override`:

:::executar
```csharp
Animal[] bichos = { new Animal("genérico"), new Cachorro("Rex"), new Gato("Mimi") };
foreach (Animal b in bichos)
{
    Console.WriteLine($"{b.Nome}: {b.Som()}");
}

class Animal
{
    public string Nome { get; }
    public Animal(string nome) => Nome = nome;
    public virtual string Som() => "...";
}

class Cachorro : Animal
{
    public Cachorro(string nome) : base(nome) { }
    public override string Som() => "Au au!";
}

class Gato : Animal
{
    public Gato(string nome) : base(nome) { }
    public override string Som() => "Miau.";
}
```
:::

Esse é o polimorfismo: o vetor é de `Animal`, mas cada chamada `b.Som()` executa a versão do **tipo real**
do objeto, decidido durante a execução.

:::preveja
```csharp
Base x = new Derivada();
x.Falar();
x.Outro();

class Base
{
    public virtual void Falar() => Console.WriteLine("base falando");
    public void Outro() => Console.WriteLine("base outro");
}

class Derivada : Base
{
    public override void Falar() => Console.WriteLine("derivada falando");
    public new void Outro() => Console.WriteLine("derivada outro");
}
```
```saida
derivada falando
base outro
```
:::

`Outro` não é `virtual`: a derivada só **esconde** o método (`new`), e a variável do tipo `Base` continua
chamando a versão da base. Polimorfismo de verdade só com `virtual`/`override`.

:::erro-comum Esqueceu o `virtual` (ou o `override`)
Sem `virtual` na base, `override` na derivada não compila. Sem `override` na derivada, o compilador só
**avisa** (CS0114) e o método esconde o da base — e aí o polimorfismo não acontece, como no `Outro` acima.
:::

## `base.Metodo()`: reaproveitar a versão da mãe

:::executar
```csharp
var g = new Gerente("Bia", 8000, 2000);
Console.WriteLine(g.Descricao());
Console.WriteLine(g.Salario());

class Funcionario
{
    public string Nome { get; }
    protected decimal salarioBase;     // protected: visível nas derivadas

    public Funcionario(string nome, decimal salario)
    {
        Nome = nome;
        salarioBase = salario;
    }

    public virtual decimal Salario() => salarioBase;
    public virtual string Descricao() => $"{Nome}, funcionário";
}

class Gerente : Funcionario
{
    private decimal bonus;
    public Gerente(string nome, decimal salario, decimal bonus) : base(nome, salario) => this.bonus = bonus;

    public override decimal Salario() => base.Salario() + bonus;
    public override string Descricao() => base.Descricao() + " (gerente)";
}
```
:::

## `ToString` também é polimórfico

Toda classe deriva, no fim das contas, de `object`, que já tem `public virtual string ToString()`. Por isso
o `override string ToString()` do tópico 8 funciona — e por isso `Console.WriteLine(obj)` imprime o texto
certo para cada classe.

## Testando o tipo: `is` e padrões

:::executar
```csharp
List<Animal> lista = new() { new Cachorro(), new Gato(), new Cachorro() };
int caes = 0;
foreach (Animal a in lista)
{
    if (a is Cachorro c)        // testa o tipo e já converte
    {
        caes++;
        c.Abanar();
    }
}
Console.WriteLine($"{caes} cães");

class Animal { }
class Cachorro : Animal { public void Abanar() => Console.WriteLine("abanando o rabo"); }
class Gato : Animal { }
```
:::

Precisar testar o tipo com frequência costuma indicar que o comportamento deveria estar num método `virtual`.

:::lacuna
Complete a hierarquia para o programa imprimir as áreas.
```csharp
Forma[] formas = { new Quadrado(3), new Circulo(1) };
foreach (var f in formas) Console.WriteLine(f.Area().ToString("F2"));

class Forma
{
    public [[virtual]] double Area() => 0;
}

class Quadrado : [[Forma]]
{
    private double lado;
    public Quadrado(double lado) => this.lado = lado;
    public [[override]] double Area() => lado * lado;
}

class Circulo : Forma
{
    private double r;
    public Circulo(double r) => this.r = r;
    public override double Area() => Math.PI * r * r;
}
```
```saida
9.00
3.14
```
:::

:::quiz
Em `class B : A`, o que a palavra `base` permite?
- [ ] criar um objeto da classe `A` dentro de `B`
- [x] chamar o construtor ou a versão original de um método de `A`
- [ ] impedir que outras classes herdem de `B`
---
`: base(...)` no construtor e `base.Metodo()` dentro de um método acessam a classe mãe. Para impedir
herança existe `sealed`.
:::

:::comparacao Python
A ideia é a mesma, mas em Python todo método já é "virtual" e a chamada à mãe usa `super()`:
```python
class Gerente(Funcionario):
    def salario(self):
        return super().salario() + self.bonus
```
:::
