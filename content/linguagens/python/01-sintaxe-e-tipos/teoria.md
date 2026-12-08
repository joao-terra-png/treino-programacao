Python é uma linguagem **interpretada** e de **tipagem dinâmica**: você não declara o tipo das
variáveis, e o mesmo nome pode guardar valores de tipos diferentes ao longo do programa.
O código roda de cima para baixo, uma linha por vez.

## Variáveis e atribuição

Uma variável nasce na primeira atribuição. O nome fica à esquerda do `=` e o valor à direita.

:::executar
Rode o código, mude os valores e rode de novo (Ctrl+Enter dentro do editor também funciona).
```python
idade = 19
nome = "Ana"
altura = 1.68
estuda = True
print(nome, idade, altura, estuda)
print(type(idade), type(nome), type(altura), type(estuda))
```
:::

Nomes de variáveis usam letras minúsculas e `_` entre as palavras (`nota_final`, não `notaFinal`).
Eles diferenciam maiúsculas de minúsculas: `nota` e `Nota` são variáveis diferentes.

## Os tipos básicos

| Tipo | Exemplos | Para quê |
|---|---|---|
| `int` | `0`, `-7`, `2026` | números inteiros (sem limite de tamanho!) |
| `float` | `3.14`, `-0.5`, `1e9` | números com parte fracionária |
| `str` | `"olá"`, `'x'`, `""` | texto |
| `bool` | `True`, `False` | verdadeiro ou falso |

:::comparacao C
Em C o tipo é declarado e fixo, e um `int` tem tamanho limitado (normalmente 32 bits):
```c
int idade = 19;
float altura = 1.68f;
char nome[] = "Ana";
```
Em Python, `2 ** 100` funciona e dá um inteiro exato de 31 dígitos; em C ele estoura.
:::

## Operadores aritméticos

| Operador | Significado | Exemplo | Resultado |
|---|---|---|---|
| `+ - *` | soma, subtração, multiplicação | `7 * 2` | `14` |
| `/` | divisão (sempre dá `float`) | `7 / 2` | `3.5` |
| `//` | divisão inteira (arredonda para baixo) | `7 // 2` | `3` |
| `%` | resto da divisão | `7 % 2` | `1` |
| `**` | potência | `2 ** 10` | `1024` |

A precedência é a da matemática: primeiro `**`, depois `* / // %`, por último `+ -`.
Na dúvida, use parênteses.

:::preveja
Antes de revelar, escreva o que este programa imprime.
```python
print(7 / 2)
print(7 // 2)
print(-7 // 2)
print(2 + 3 * 4 ** 2)
```
```saida
3.5
3
-4
50
```
:::

:::quiz
Qual é o tipo do resultado de `10 / 5`?
- [ ] `int`, porque a divisão é exata
- [x] `float`
- [ ] depende dos valores
---
O operador `/` **sempre** devolve `float` em Python 3: `10 / 5` vale `2.0`. Para obter um `int`, use `//`.
:::

## Conversões entre tipos

`int()`, `float()`, `str()` e `bool()` convertem valores. Isso é essencial para ler números,
porque tudo o que vem do teclado chega como texto (`str`).

:::executar
```python
texto = "42"
numero = int(texto)
print(numero + 1)
print(texto + "1")
print(float("2.5") * 2)
print(str(10) + " anos")
print(int(3.99))
```
:::

:::erro-comum Somar texto com número
`"Idade: " + 19` dá `TypeError`: Python não converte sozinho. Use `"Idade: " + str(19)`, ou
deixe o `print` separar os valores com vírgula: `print("Idade:", 19)`.
:::

:::executar erro
Este código tem o erro acima. Rode, leia a mensagem e conserte.
```python
idade = 19
print("Idade: " + idade)
```
:::

## Completar a lacuna

:::lacuna
Complete para calcular quantas horas e minutos completos cabem em 135 minutos.
```python
total = 135
horas = total [[//]] 60
minutos = total [[%]] 60
print(horas, minutos)
```
```saida
2 15
```
:::

## Comentários e indentação

Tudo depois de `#` é comentário. A **indentação** (espaços no começo da linha) faz parte da
sintaxe: ela define os blocos de `if`, `for`, funções etc. Use sempre 4 espaços.

:::nota Lendo valores
Nos exercícios, a entrada vem pelo `input()`, que devolve uma `str`. Por isso o padrão
`n = int(input())`. O próximo tópico mostra a entrada e a saída em detalhe.
:::
