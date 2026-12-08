O **teste de mesa** é executar o algoritmo "no papel", como se você fosse o computador: linha por linha,
anotando numa tabela o valor de cada variável sempre que ele muda. É a melhor forma de entender um
algoritmo que você não escreveu e de achar o erro num que você escreveu.

## Como montar a tabela

1. Uma coluna para cada variável (e, se ajudar, uma para as condições e outra para a saída).
2. Siga o código **na ordem em que ele executa**, não na ordem em que está escrito: num laço, você volta
   para cima várias vezes.
3. A cada atribuição ou `leia`, anote o **novo** valor na coluna da variável.
4. A cada condição (`se`, `enquanto`, `para`, `ate`), anote se ela deu V ou F: é isso que decide o caminho.
5. A cada `escreva`, anote o que saiu.

Neste site, cada linha da tabela é **um passo**, com a linha do código e o comando executado. Você
preenche só a célula que mudou.

:::teste-de-mesa
Comece por este. A entrada é `3`.

```
algoritmo "soma-ate-n"
var
   n, i, s: inteiro
inicio
   leia(n)
   s <- 0
   i <- 1
   enquanto i <= n faca
      s <- s + i
      i <- i + 1
   fimenquanto
   escreval(s)
fimalgoritmo
```
```entrada
3
```
:::

Ao conferir, as células erradas ficam marcadas, mas o valor certo não aparece: refaça a partir da
**primeira** errada, porque um erro costuma arrastar todos os seguintes.

## Quando o teste de mesa salva

:::nota Achar o erro
O algoritmo abaixo deveria contar quantos números de 1 a 10 são múltiplos de 3, mas escreve 4. Faça o
teste de mesa mentalmente (ou use o passo a passo) e procure o problema.
:::

:::passo-a-passo
```
algoritmo "multiplos"
var
   i, c: inteiro
inicio
   c <- 0
   i <- 0
   enquanto i <= 10 faca
      se i mod 3 = 0 entao
         c <- c + 1
      fimse
      i <- i + 1
   fimenquanto
   escreval(c)
fimalgoritmo
```
:::

O `i` começa em **0**, e `0 mod 3 = 0`: o zero foi contado. Começando em 1, o resultado fica 3.

## Acompanhando só o que importa

Em algoritmos maiores, a tabela pode acompanhar só algumas variáveis. Aqui, só `a`, `b` e as condições
do algoritmo de Euclides (o máximo divisor comum de 30 e 12):

:::teste-de-mesa a, b, condição
```
algoritmo "euclides"
var
   a, b, r: inteiro
inicio
   a <- 30
   b <- 12
   enquanto b <> 0 faca
      r <- a mod b
      a <- b
      b <- r
   fimenquanto
   escreval(a)
fimalgoritmo
```
:::

:::quiz
No teste de mesa de um `para i de 1 ate 3 faca`, qual é o valor de `i` quando o laço termina?
- [ ] 3
- [x] 4
- [ ] 1
---
Depois da volta com `i = 3`, o `i` aumenta para 4; aí o teste `i <= 3` dá F e o laço acaba. O teste de mesa
mostra esse último valor que o código "não usa".
:::

:::comparacao C
Em C, o `printf` no meio do código faz o papel do teste de mesa automático (e um depurador, como o do VS
Code, mostra as variáveis a cada linha). Mas fazer no papel primeiro treina o raciocínio que esses
recursos só confirmam.
:::
