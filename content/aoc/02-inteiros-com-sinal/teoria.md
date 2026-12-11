Com `n` bits escrevemos `2ⁿ` padrões. Para números **sem sinal** eles valem de `0` a `2ⁿ − 1`. Para ter
negativos, os processadores usam o **complemento de dois**.

## Complemento de dois

O bit mais significativo passa a valer **negativo**: em 8 bits ele vale `−128` em vez de `+128`.

```
1111 1010 = −128 + 64 + 32 + 16 + 8 + 2 = −6
0000 0110 = +6
```

Com `n` bits o intervalo é de `−2ⁿ⁻¹` a `2ⁿ⁻¹ − 1` (em 8 bits, de −128 a 127). Todo número que começa com `1`
é negativo. Para achar `−x`: **inverta todos os bits e some 1**.

```
 6 = 0000 0110
inverte 1111 1001
   +1  1111 1010 = −6
```

:::bases -6
Escolha 8 bits e veja `−6`: o mesmo padrão vale 250 sem sinal e −6 com sinal. Clique no bit 7 para ver o
sinal mudar. A conta embaixo mostra o peso negativo do bit mais alto.
:::

A grande vantagem: **a soma é a mesma** com e sem sinal. O circuito somador não precisa saber se os números
têm sinal; só quem lê o resultado interpreta. Subtrair é somar o complemento: `a − b = a + (~b + 1)`.

:::quiz
Em 8 bits com sinal, quanto vale `1000 0000`?
- [ ] 0
- [ ] −0
- [x] −128
- [ ] 128
---
Só o bit de peso −128 está ligado. Não existe "−0" no complemento de dois, por isso há um negativo a mais que
positivos (−128 a 127).
:::

## Overflow

Se o resultado não cabe em `n` bits, os bits de cima se perdem e o número "dá a volta":

```
  0111 1111   (127)
+ 0000 0001   (1)
= 1000 0000   (−128 com sinal!)
```

Na soma com sinal há **overflow** quando os dois operandos têm o mesmo sinal e o resultado tem o sinal
contrário. Somar um positivo com um negativo nunca dá overflow.

:::preveja
O que este programa imprime? (`signed char` tem 8 bits com sinal.)
```c
#include <stdio.h>

int main(void) {
    signed char a = 100, b = 50;
    signed char s = a + b;
    unsigned char u = 200 + 100;
    printf("%d %d\n", s, u);
    return 0;
}
```
```saida
-106 44
```
:::

`100 + 50 = 150`, que em 8 bits é `1001 0110` = `150 − 256 = −106`. Sem sinal, `300 − 256 = 44`.

:::erro-comum Overflow em C é comportamento indefinido
Em C o overflow de `int` **com sinal** é *undefined behavior*: o compilador pode supor que nunca acontece. Neste
site os programas em C rodam com o UBSan, que para o programa com uma explicação. Com `unsigned` a volta é
garantida (aritmética módulo 2ⁿ).
:::

## Extensão de sinal

Para passar um número de 8 para 16 ou 32 bits sem mudar o valor, **repete-se o bit de sinal** à esquerda:

```
 −6 em 8 bits:            1111 1010
 −6 em 16 bits: 1111 1111 1111 1010
 +6 em 16 bits: 0000 0000 0000 0110
```

É o que a instrução `lb` do RISC-V faz ao carregar um byte com sinal (`lbu` completa com zeros). E é o que
acontece com os imediatos de 12 bits de `addi`: `addi a0, a0, -1` guarda `1111 1111 1111` e o processador
estende para 32 bits.

## Deslocamentos

Deslocar à esquerda `k` posições multiplica por `2ᵏ` (entram zeros à direita). À direita há dois jeitos:

- **lógico** (`>>` em `unsigned`, `srl` no RISC-V): entram zeros — divide por `2ᵏ` números sem sinal;
- **aritmético** (`>>` em `int` na prática, `sra`): entra o bit de sinal — divide números com sinal
  arredondando para baixo (`−7 >> 1 = −4`).

:::executar
```c
#include <stdio.h>

int main(void) {
    int x = -16;
    unsigned int u = (unsigned int)x;
    printf("u << 2 = %u (multiplica por 4, módulo 2^32)\n", u << 2);
    printf("x >> 2 = %d (aritmético)\n", x >> 2);
    printf("u >> 2 = %u (lógico)\n", u >> 2);
    printf("-7 >> 1 = %d, -7 / 2 = %d\n", -7 >> 1, -7 / 2);
    return 0;
}
```
:::

Repare na última linha: o deslocamento arredonda para baixo (−4) e a divisão de C trunca para zero (−3).
