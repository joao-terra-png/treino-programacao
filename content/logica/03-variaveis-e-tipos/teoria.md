Uma **variável** é um espaço na memória com um **nome** e um **tipo**. O valor pode mudar durante a
execução (por isso "variável"), mas o tipo não.

## Os quatro tipos

| Tipo | Guarda | Exemplos | Valor inicial |
|---|---|---|---|
| `inteiro` | números sem parte decimal | `0`, `-7`, `2024` | `0` |
| `real` | números com parte decimal | `3.14`, `-0.5`, `2.0` | `0.0` |
| `caractere` | textos | `"Ana"`, `"a"`, `""` | `""` |
| `logico` | verdadeiro ou falso | `verdadeiro`, `falso` | `falso` |

Variáveis do mesmo tipo podem ser declaradas juntas: `a, b, c: inteiro`.

:::executar
```
algoritmo "tipos"
var
   idade: inteiro
   altura: real
   nome: caractere
   maior: logico
inicio
   idade <- 19
   altura <- 1.75
   nome <- "Bia"
   maior <- idade >= 18
   escreval(nome, " tem ", idade, " anos e ", altura, " m")
   escreval("É maior de idade? ", maior)
fimalgoritmo
```
:::

Os números reais usam **ponto** como separador decimal (`1.75`), como em quase todas as linguagens.

## Atribuição

`x <- expressão` calcula a expressão e guarda o resultado em `x`, apagando o valor anterior.
`x <- x + 1` faz sentido: "o novo `x` é o `x` antigo mais 1".

:::teste-de-mesa
Antes de conferir, complete a tabela: em cada linha, o novo valor da variável que mudou.

```
algoritmo "atribuicoes"
var
   a, b: inteiro
inicio
   a <- 5
   b <- a + 2
   a <- b * 2
   b <- b - a
   escreval(a, " ", b)
fimalgoritmo
```
:::

## Tipos combinam com valores

Guardar um texto numa variável inteira é um erro. Já um inteiro pode ir para uma variável `real` (vira
`5.0`). O contrário não: para guardar um real num inteiro é preciso decidir o que fazer com a parte
decimal, com `int(x)` (corta) ou `arredonda(x)`.

:::executar erro
```
algoritmo "erro-de-tipo"
var
   n: inteiro
inicio
   n <- 2.5
fimalgoritmo
```
:::

:::preveja
```
algoritmo "conversoes"
var
   r: real
   n: inteiro
inicio
   r <- 7
   n <- int(9.8)
   escreval(r)
   escreval(n)
   escreval(arredonda(9.8))
fimalgoritmo
```
```saida
7.0
9
10
```
:::

:::erro-comum Usar uma variável sem declarar
Toda variável precisa estar na seção `var`. Se o nome não estiver lá, o programa nem começa: o erro
aponta a linha onde o nome apareceu.
:::

:::comparacao Python
Em Python não se declara o tipo: ele é descoberto pelo valor (`idade = 19` cria um `int`). Mas o tipo existe
do mesmo jeito: `"19" + 1` dá erro. Em C e C#, como no pseudocódigo, o tipo é declarado: `int idade = 19;`.
:::
