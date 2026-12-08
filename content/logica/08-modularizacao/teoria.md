**Modularizar** é dividir o algoritmo em partes menores com nome: os **subprogramas**. Cada parte resolve
um pedaço do problema, pode ser testada separadamente e usada várias vezes.

## Funções: devolvem um valor

```
funcao nome(parâmetros): tipo do resultado
var
   variáveis locais
inicio
   comandos
   retorne valor
fimfuncao
```

As funções ficam **depois da seção `var`** do programa e **antes do `inicio`** principal.

:::passo-a-passo
Repare no painel de variáveis: cada chamada ganha uma caixa própria, que some quando a função termina.

```
algoritmo "hipotenusa"
var
   a, b: real

funcao hip(x, y: real): real
var
   s: real
inicio
   s <- x * x + y * y
   retorne raizq(s)
fimfuncao

inicio
   leia(a)
   leia(b)
   escreval("Hipotenusa: ", hip(a, b))
fimalgoritmo
```
```entrada
3
4
```
:::

- `x` e `y` são **parâmetros**: recebem uma cópia dos valores passados na chamada (`a` e `b`).
- `s` é uma variável **local**: só existe dentro da função.
- `retorne` encerra a função e entrega o valor para quem chamou.

## Procedimentos: só fazem alguma coisa

Um **procedimento** não devolve valor; ele é chamado como um comando.

:::executar
```
algoritmo "moldura"
var
   titulo: caractere

procedimento linha(n: inteiro)
var
   i: inteiro
inicio
   para i de 1 ate n faca
      escreva("=")
   fimpara
   escreval()
fimprocedimento

inicio
   titulo <- "Relatório"
   linha(compr(titulo))
   escreval(titulo)
   linha(compr(titulo))
fimalgoritmo
```
:::

Parâmetros de tipos diferentes são separados por ponto e vírgula: `procedimento p(c: caractere; n: inteiro)`.

## Escopo

As variáveis da seção `var` do programa são **globais**: valem em todo lugar. As de dentro de um
subprograma (e os parâmetros) são **locais**. Se uma local tem o mesmo nome de uma global, dentro do
subprograma vale a local.

:::preveja
```
algoritmo "escopo"
var
   x: inteiro

procedimento muda(x: inteiro)
inicio
   x <- x + 100
   escreval("dentro: ", x)
fimprocedimento

inicio
   x <- 1
   muda(x)
   escreval("fora: ", x)
fimalgoritmo
```
```saida
dentro: 101
fora: 1
```
:::

O parâmetro `x` recebeu uma **cópia**: mudar a cópia não muda a variável de fora.

:::quiz
Por que vale a pena criar uma função `ehPrimo(n)` em vez de escrever o teste direto no programa?
- [x] Para dar nome à ideia e reaproveitar o teste em vários lugares.
- [x] Para poder testar a função sozinha, com vários valores.
- [ ] Porque o programa fica mais rápido.
---
Modularizar é sobre organização: nomes que explicam, reaproveitamento e partes testáveis. A velocidade,
em geral, é a mesma (às vezes um pouco menor, por causa das chamadas).
:::

:::comparacao Python
Em Python, função e procedimento são a mesma coisa (`def`); um "procedimento" é só uma função sem
`return`, que devolve `None`. Em C e C#, um procedimento é uma função com resultado `void`.
:::
