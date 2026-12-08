Uma **expressão** combina valores, variáveis e operadores e produz um resultado. O tipo do resultado
depende dos operadores.

## Aritméticos

| Operador | Faz | Exemplo | Resultado |
|---|---|---|---|
| `+ - *` | soma, subtração, multiplicação | `7 * 3` | `21` |
| `/` | divisão (sempre **real**) | `7 / 2` | `3.5` |
| `div` | quociente inteiro | `7 div 2` | `3` |
| `mod` (ou `%`) | resto da divisão inteira | `7 mod 2` | `1` |
| `^` | potência | `2 ^ 10` | `1024.0` |

`div` e `mod` andam juntos: `a = (a div b) * b + (a mod b)`. São muito usados para separar dígitos e
testar divisibilidade (`n mod 2 = 0` → par).

:::preveja
```
algoritmo "divisoes"
inicio
   escreval(17 / 5)
   escreval(17 div 5)
   escreval(17 mod 5)
   escreval(4 mod 7)
fimalgoritmo
```
```saida
3.4
3
2
4
```
:::

## Relacionais

Comparam dois valores e dão um resultado **lógico**: `=` (igual), `<>` (diferente), `<`, `>`, `<=`, `>=`.

:::erro-comum `=` não é atribuição
No pseudocódigo, `=` compara e `<-` atribui. `se x = 3 entao` está certo; `x = 3` sozinho numa linha
é um erro. (Em C, Python e C#, a comparação é `==` e a atribuição é `=`.)
:::

## Lógicos

| Operador | Resultado V quando |
|---|---|
| `nao a` | `a` é F |
| `a e b` | `a` e `b` são V |
| `a ou b` | pelo menos um é V |
| `a xou b` | exatamente um é V |

Os conectivos lógicos ganham um tópico só deles mais adiante, com tabelas-verdade.

## Precedência

Sem parênteses, a ordem é: `^`; depois `*`, `/`, `div`, `mod`; depois `+` e `-`; depois as comparações;
depois `nao`; depois `e`; e por último `ou`. Na dúvida, use parênteses: eles deixam a intenção clara.

:::preveja
```
algoritmo "precedencia"
inicio
   escreval(2 + 3 * 4)
   escreval((2 + 3) * 4)
   escreval(10 - 4 - 3)
   escreval(1 + 1 = 2 e 3 > 5)
fimalgoritmo
```
```saida
14
20
3
falso
```
:::

:::quiz
Quanto vale `20 - 6 div 4 * 2`?
- [ ] 7
- [x] 18
- [ ] 6.0
---
`div` e `*` vêm antes do `-` e são feitos da esquerda para a direita: `6 div 4` é 1, `1 * 2` é 2, e
`20 - 2` é 18.
:::

## Funções prontas

| Função | Faz | Exemplo |
|---|---|---|
| `abs(x)` | valor absoluto | `abs(-3)` → `3` |
| `raizq(x)` | raiz quadrada | `raizq(16)` → `4.0` |
| `quad(x)` | quadrado | `quad(5)` → `25` |
| `int(x)` | parte inteira | `int(7.9)` → `7` |
| `arredonda(x)` | arredonda | `arredonda(7.6)` → `8` |
| `compr(s)` | tamanho do texto | `compr("casa")` → `4` |
| `maiusc(s)`, `minusc(s)` | maiúsculas/minúsculas | `maiusc("oi")` → `"OI"` |

:::lacuna
Complete para escrever o último dígito e o número sem ele (para `n = 2024`: `4` e `202`).

```
algoritmo "digito"
var
   n: inteiro
inicio
   n <- 2024
   escreval(n [[mod]] 10)
   escreval(n [[div]] 10)
fimalgoritmo
```
```saida
4
202
```
:::

## Uma prévia da lógica booleana

:::tabela-verdade mostrar
Esta é a tabela-verdade de `nao p ou q`: uma linha para cada combinação de valores de `p` e `q`.

```expressao
nao p ou q
```
:::
