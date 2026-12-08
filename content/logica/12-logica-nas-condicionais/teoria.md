Tudo da lógica booleana aparece no código como **condições compostas**: em `se`, `enquanto` e `ate`. Este
tópico junta as duas metades da trilha.

## Traduzindo uma regra

"Ano bissexto: divisível por 4 e não por 100, ou divisível por 400." Com `p` = divisível por 4,
`q` = divisível por 100 e `r` = divisível por 400, a regra é `(p e nao q) ou r`:

:::fluxograma
```
algoritmo "bissexto"
var
   a: inteiro
inicio
   leia(a)
   se (a mod 4 = 0 e a mod 100 <> 0) ou a mod 400 = 0 entao
      escreval(a, " é bissexto")
   senao
      escreval(a, " é comum")
   fimse
fimalgoritmo
```
```entrada
1900
```
:::

:::erro-comum Parênteses que mudam o sentido
`a mod 4 = 0 e (a mod 100 <> 0 ou a mod 400 = 0)` parece igual, mas não é a mesma expressão. Neste caso
específico dá o mesmo resultado (todo divisível por 400 também é por 4), mas em geral o `e` e o `ou` não se
reagrupam livremente. Na dúvida, monte a tabela-verdade das duas versões.
:::

## Testar todos os casos

A tabela-verdade da condição diz quais combinações existem. Para cada linha possível, escolha uma entrada
de teste: assim nenhum caminho fica sem testar.

:::tabela-verdade mostrar
```expressao
(p e nao q) ou r
```
:::

Linhas como "r V e p F" (divisível por 400 sem ser por 4) são impossíveis na prática; as outras viram
testes: 2024 (p V, q F), 2023 (tudo F), 1900 (p e q V, r F) e 2000 (tudo V).

## Curto-circuito

Se a primeira parte de um `e` é F, o resultado já é F; se a primeira parte de um `ou` é V, já é V. Muitas
linguagens (C, Python, C#) nem calculam a segunda parte nesses casos. Isso permite proteger uma expressão
perigosa:

```c
if (d != 0 && n / d > 2) { ... }  // em C: se d for 0, a divisão nem é feita
```

:::nota No pseudocódigo daqui
O interpretador desta trilha também faz curto-circuito em `e` e `ou`, como C e Python.
:::

## Simplificando condições

:::teste-de-mesa
Uma condição composta no laço: ele para assim que qualquer parte do `e` fica falsa. Faça o teste de mesa.

```
algoritmo "busca"
var
   i, achou: inteiro
inicio
   i <- 1
   achou <- 0
   enquanto i <= 10 e achou = 0 faca
      se i * i > 20 entao
         achou <- i
      fimse
      i <- i + 1
   fimenquanto
   escreval(achou)
fimalgoritmo
```
:::

:::quiz
Qual condição é equivalente a `nao (idade >= 18 e temCnh)`?
- [ ] `idade < 18 e nao temCnh`
- [x] `idade < 18 ou nao temCnh`
- [ ] `idade <= 18 ou nao temCnh`
---
De Morgan: o `e` vira `ou` e cada parte é negada. A negação de `idade >= 18` é `idade < 18` (não `<=`).
:::

:::visualizar busca-linear
A busca linear usa uma condição composta: continua **enquanto** não acabou o vetor **e** não achou.
:::
