Uma **classe** é um molde que junta dados (**atributos**) e comportamentos (**métodos**).
Cada valor criado a partir da classe é um **objeto** (ou **instância**).

## Definindo uma classe

:::executar
```python
class Conta:
    def __init__(self, titular, saldo=0):
        self.titular = titular      # atributos do objeto
        self.saldo = saldo

    def depositar(self, valor):
        self.saldo += valor

    def sacar(self, valor):
        if valor > self.saldo:
            return False
        self.saldo -= valor
        return True

c = Conta("Ana", 100)
c.depositar(50)
print(c.sacar(500), c.saldo)
d = Conta("Bia")
print(d.titular, d.saldo)
```
:::

- `__init__` é o **construtor**: roda quando o objeto é criado (`Conta("Ana", 100)`).
- `self` é o próprio objeto. O Python passa sozinho: `c.depositar(50)` vira `Conta.depositar(c, 50)`.
- Cada objeto tem seus próprios atributos: mexer em `c` não muda `d`.

:::erro-comum Esquecer o `self`
`def depositar(valor):` dá `TypeError: takes 1 positional argument but 2 were given`, e
`saldo += valor` (sem `self.`) mexe numa variável local que nem existe. Dentro dos métodos,
os atributos sempre vêm com `self.`.
:::

## Representando como texto: `__str__`

:::preveja
```python
class Ponto:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __str__(self):
        return f"({self.x}, {self.y})"

    def __add__(self, outro):
        return Ponto(self.x + outro.x, self.y + outro.y)

p = Ponto(1, 2) + Ponto(10, 20)
print(p)
print(p.x)
```
```saida
(11, 22)
11
```
:::

Métodos com dois sublinhados dos dois lados (*dunder*) dão poderes especiais à classe:
`__str__` para o `print`, `__add__` para o `+`, `__eq__` para o `==`, `__lt__` para ordenar, `__len__` para o `len`.

## Herança

Uma classe pode **herdar** de outra e mudar (sobrescrever) só o que for diferente.
`super()` chama a versão da classe mãe.

:::executar
```python
class Animal:
    def __init__(self, nome):
        self.nome = nome

    def falar(self):
        return "..."

    def apresentar(self):
        return f"{self.nome} diz {self.falar()}"

class Cachorro(Animal):
    def falar(self):
        return "au au"

class Gato(Animal):
    def __init__(self, nome, vidas=7):
        super().__init__(nome)
        self.vidas = vidas

    def falar(self):
        return "miau"

for a in [Animal("Bicho"), Cachorro("Rex"), Gato("Mimi")]:
    print(a.apresentar())
```
:::

Repare que `apresentar` foi escrito uma vez só, em `Animal`, mas chama o `falar` certo de cada
objeto: isso é **polimorfismo**.

:::quiz
Dado `class B(A)`, o que é verdade?
- [x] Um objeto de `B` tem os métodos de `A` que `B` não sobrescreveu.
- [ ] Mudar um atributo de um objeto de `B` muda o mesmo atributo em todos os objetos de `A`.
- [x] `isinstance(B(), A)` é `True`.
---
`B` herda tudo de `A` e pode sobrescrever. Um objeto de `B` também **é um** `A` (por isso o
`isinstance` dá `True`). Atributos definidos com `self.` são de cada objeto, não compartilhados.
:::

## Propriedades

`@property` transforma um método num atributo calculado, só de leitura (ou com validação no *setter*):

:::lacuna
Complete para que `area` funcione como atributo.
```python
class Retangulo:
    def __init__(self, base, altura):
        self.base = base
        self.altura = altura

    [[@property]]
    def area(self):
        return self.base * self.altura

r = Retangulo(3, 4)
print(r.[[area]])
```
```saida
12
```
:::

:::comparacao C#
Em C#, os atributos são declarados, e há modificadores de acesso (`private`, `public`):
```csharp
class Conta {
    public string Titular { get; }
    private decimal saldo;
    public Conta(string titular) { Titular = titular; }
}
```
Python não tem `private`: por convenção, um nome começando com `_` (como `_saldo`) indica
"uso interno, não mexa de fora".
:::
