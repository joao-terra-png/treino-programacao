Um **algoritmo** é uma sequência finita de passos bem definidos para resolver um problema. Uma receita de
bolo é um algoritmo; o caminho que o GPS calcula também. Para o computador, cada passo precisa ser
**preciso** (sem ambiguidade) e o algoritmo precisa **terminar**.

Antes de escrever em C, Python ou C#, é comum descrever o algoritmo em **pseudocódigo**: uma linguagem
simples, em português, que deixa a lógica clara sem se preocupar com detalhes de uma linguagem real.
Aqui usamos o pseudocódigo no estilo do VisuAlg, que roda de verdade neste site.

## A estrutura de um programa

:::executar
```
algoritmo "boas-vindas"
var
   nome: caractere
inicio
   escreval("Qual é o seu nome?")
   leia(nome)
   escreval("Olá, ", nome, "! Bem-vindo à lógica de programação.")
fimalgoritmo
```
```entrada
Ana
```
:::

- `algoritmo "nome"` abre o programa (o nome é só um rótulo).
- `var` é a seção onde **declaramos** as variáveis: cada uma com um nome e um tipo.
- Entre `inicio` e `fimalgoritmo` ficam os comandos, executados **de cima para baixo**, um de cada vez.

Maiúsculas e acentos nas palavras-chave não importam (`início`, `INICIO` e `inicio` são iguais).
Comentários começam com `//`.

## Saída: `escreva` e `escreval`

`escreva(...)` mostra os valores na tela, **colados** um no outro. `escreval(...)` faz o mesmo e depois
pula de linha. Dá para misturar textos (entre aspas) e variáveis, separados por vírgula.

:::preveja
```
algoritmo "saida"
inicio
   escreva("Lógica")
   escreva(" de ")
   escreval("Programação")
   escreval("1 + 1 = ", 1 + 1)
   escreval("fim")
fimalgoritmo
```
```saida
Lógica de Programação
1 + 1 = 2
fim
```
:::

:::erro-comum Esquecer o espaço
`escreval("Total:", 10)` mostra `Total:10`. Os valores saem colados: o espaço tem de estar dentro do texto,
`"Total: "`.
:::

## Entrada: `leia`

`leia(x)` espera o usuário digitar um valor e guarda na variável `x`. Neste site, o que seria digitado vem
do campo **Entrada**: números podem estar separados por espaço ou um por linha.

:::passo-a-passo
Use os botões (ou as setas do teclado com o foco no quadro) para ver cada comando ser executado e as
variáveis mudarem.

```
algoritmo "dobro"
var
   n, d: inteiro
inicio
   leia(n)
   d <- n * 2
   escreval("O dobro de ", n, " é ", d)
fimalgoritmo
```
```entrada
21
```
:::

O símbolo `<-` é a **atribuição**: "`d` recebe `n * 2`". Ele é lido da direita para a esquerda: primeiro
calcula o valor, depois guarda na variável.

:::quiz
Qual destas descrições **não** serve como algoritmo para um computador?
- [ ] Some os dois números lidos e escreva o resultado.
- [x] Escolha um número grande e faça algumas contas com ele.
- [ ] Enquanto houver números, leia o próximo e some ao total.
---
"Grande" e "algumas contas" são ambíguos: um computador não sabe o que fazer. Cada passo de um algoritmo
precisa ser preciso.
:::

## Do pseudocódigo para uma linguagem de verdade

O mesmo algoritmo, em Python, fica assim. Repare que a ideia é a mesma: ler, calcular, escrever.

```python
n = int(input())
d = n * 2
print("O dobro de", n, "é", d)
```

Nos exercícios desta trilha, você pode responder em pseudocódigo ou em Python.
