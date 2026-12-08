Uma função dá nome a um pedaço de código: você escreve uma vez e usa quantas vezes quiser.
Funções deixam o programa mais curto, mais fácil de testar e de entender.

## Definindo e chamando

:::executar
```python
def area_retangulo(base, altura):
    """Devolve a área de um retângulo."""
    return base * altura

print(area_retangulo(3, 4))
a = area_retangulo(10, 2.5)
print(a + 1)
```
:::

- `def` cria a função; `base` e `altura` são os **parâmetros**.
- `return` devolve um valor e **encerra** a função na hora.
- A string logo abaixo do `def` é a *docstring*: documentação da função.

:::erro-comum `print` não é `return`
Uma função que só faz `print(x)` mostra o valor na tela, mas devolve `None`. Então
`total = soma(2, 3) + 1` quebra com `TypeError`. Se o resultado vai ser usado em uma conta,
a função precisa de `return`.
:::

:::preveja
```python
def f(x):
    print("calculando", x)
    return x * 2

def g(x):
    print(x * 2)

y = f(5)
z = g(5)
print(y, z)
```
```saida
calculando 5
10
10 None
```
:::

## Valores padrão e argumentos nomeados

Parâmetros podem ter um valor padrão. Na chamada, dá para passar argumentos pelo nome, em qualquer ordem.

:::executar
```python
def saudacao(nome, cumprimento="Olá", pontuacao="!"):
    return f"{cumprimento}, {nome}{pontuacao}"

print(saudacao("Ana"))
print(saudacao("Bia", "Bom dia"))
print(saudacao("Caio", pontuacao="..."))
```
:::

## Vários retornos

`return a, b` devolve uma **tupla**, que pode ser desempacotada na chamada.

:::lacuna
Complete a função que devolve o menor e o maior de dois números.
```python
def ordena(a, b):
    if a <= b:
        [[return]] a, b
    return b, a

menor, maior = [[ordena]](8, 3)
print(menor, maior)
```
```saida
3 8
```
:::

## Escopo

Variáveis criadas dentro de uma função são **locais**: só existem durante a chamada. A função
consegue ler variáveis de fora, mas atribuir a um nome cria uma variável local nova.

:::quiz
O que este programa imprime?
```python
x = 10
def muda():
    x = 99
muda()
print(x)
```
- [x] `10`
- [ ] `99`
- [ ] dá erro
---
`x = 99` dentro da função cria um `x` **local**; o `x` de fora continua 10. (Existe `global x`,
mas evite: prefira receber valores por parâmetro e devolver com `return`.)
:::

:::comparacao C
Em C, a função declara os tipos dos parâmetros e do retorno, e só devolve um valor
(para "devolver" dois, usa ponteiros):
```c
int area_retangulo(int base, int altura) {
    return base * altura;
}
```
:::

:::nota Funções são valores
Em Python, uma função é um objeto como outro qualquer: dá para guardar numa variável ou passar
para outra função, como em `sorted(nomes, key=len)`.
:::
