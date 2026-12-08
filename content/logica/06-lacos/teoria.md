Um **laço** repete um bloco de comandos. Há três formas, e todas podem resolver os mesmos problemas; a
escolha é sobre qual deixa o algoritmo mais claro.

## `enquanto`: testa antes

```
enquanto condição faca
   comandos
fimenquanto
```

A condição é testada **antes** de cada volta. Se for falsa logo de início, o corpo não roda nenhuma vez.

:::passo-a-passo
```
algoritmo "potencias"
var
   p: inteiro
inicio
   p <- 1
   enquanto p < 100 faca
      escreva(p, " ")
      p <- p * 2
   fimenquanto
   escreval()
fimalgoritmo
```
:::

:::erro-comum Laço infinito
Se nada dentro do laço muda a condição, ele nunca termina. Aqui o programa para sozinho depois de muitos
passos e avisa. Confira: a variável da condição muda a cada volta, e na direção certa?
:::

## `para`: contar de um valor até outro

```
para i de inicio ate fim [passo p] faca
   comandos
fimpara
```

É o laço com **contador**: `i` começa em `inicio`, o corpo roda e `i` aumenta de `p` em `p` (1, se não
disser) enquanto não passar de `fim`. Com passo negativo, conta para baixo.

:::visualizar tabuada
Dois `para` aninhados: para **cada** valor do laço de fora, o de dentro roda inteiro.
:::

## `repita ... ate`: testa depois

```
repita
   comandos
ate condição
```

O corpo roda **pelo menos uma vez**, e o laço **para** quando a condição fica verdadeira (o contrário do
`enquanto`). É natural para "pergunte até a resposta ser válida".

:::executar
```
algoritmo "validacao"
var
   nota: inteiro
inicio
   repita
      escreval("Digite uma nota de 0 a 10:")
      leia(nota)
   ate nota >= 0 e nota <= 10
   escreval("Nota aceita: ", nota)
fimalgoritmo
```
```entrada
12
-1
8
```
:::

## Contadores e acumuladores

Dois padrões aparecem em quase todo laço:

- **contador**: começa em 0 e soma 1 quando algo acontece (`c <- c + 1`);
- **acumulador**: começa no elemento neutro e junta cada valor (`soma <- soma + x`, começando em 0;
  `prod <- prod * x`, começando em 1).

:::visualizar maior-elemento
Outro padrão comum: guardar "o melhor até agora" e comparar com cada novo valor.
:::

:::preveja
```
algoritmo "soma-impares"
var
   i, s, c: inteiro
inicio
   s <- 0
   c <- 0
   para i de 1 ate 9 passo 2 faca
      s <- s + i
      c <- c + 1
   fimpara
   escreval(c, " ímpares, soma ", s)
fimalgoritmo
```
```saida
5 ímpares, soma 25
```
:::

`interrompa` sai do laço na hora, mesmo com a condição ainda verdadeira. Use com moderação: um laço com a
condição certa costuma ser mais fácil de entender.

:::quiz
Quantas vezes `escreval("oi")` roda?

```
i <- 10
enquanto i < 10 faca
   escreval("oi")
   i <- i + 1
fimenquanto
```
- [x] Nenhuma
- [ ] Uma
- [ ] Dez
---
O `enquanto` testa antes: `10 < 10` é falso logo de cara. Com `repita ... ate i >= 10`, o corpo rodaria uma vez.
:::
