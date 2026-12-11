Dentro do computador tudo é **bit**: 0 ou 1, uma tensão baixa ou alta num fio. Números, letras, imagens e as
próprias instruções do programa são sequências de bits. Esta trilha começa entendendo como um número vira bits.

:::nota Como esta trilha funciona
Os quatro primeiros tópicos (representação de dados) têm exercícios em C ou Python. Os de lógica digital usam
editores de circuito, mapas de Karnaugh e máquinas de estados. Os de RISC-V usam o simulador, com a mesma placa
e os mesmos endereços dos labs da disciplina.
:::

## Notação posicional

No decimal cada posição vale uma potência de 10: `347 = 3·10² + 4·10¹ + 7·10⁰`. No **binário** (base 2) só há
os algarismos 0 e 1 e cada posição vale uma potência de 2:

```
1011₂ = 1·2³ + 0·2² + 1·2¹ + 1·2⁰ = 8 + 0 + 2 + 1 = 11
```

O bit da direita é o **menos significativo** (LSB, vale 1) e o da esquerda, o **mais significativo** (MSB).
Com `n` bits dá para escrever `2ⁿ` valores: de `0` a `2ⁿ − 1`. Oito bits formam um **byte** (0 a 255).

:::bases 0b1011
Digite um número em decimal, `0x…` (hexa), `0b…` (binário) ou `0o…` (octal), ou clique nos bits para trocá-los.
Veja a soma das potências de 2 embaixo.
:::

## Decimal → binário: divisões sucessivas

Divida por 2 e anote o resto até o quociente chegar a 0; os restos, **de baixo para cima**, são os bits:

```
13 ÷ 2 = 6 resto 1   ← LSB
 6 ÷ 2 = 3 resto 0
 3 ÷ 2 = 1 resto 1
 1 ÷ 2 = 0 resto 1   ← MSB      13 = 1101₂
```

O mesmo vale para qualquer base `b`: divida por `b` e leia os restos de baixo para cima.

:::preveja
O que este programa imprime? (Ele faz as divisões sucessivas e guarda os restos num vetor.)
```c
#include <stdio.h>

int main(void) {
    int n = 26, bits[32], k = 0;
    while (n > 0) {
        bits[k++] = n % 2;
        n /= 2;
    }
    for (int i = k - 1; i >= 0; i--) printf("%d", bits[i]);
    printf("\n");
    return 0;
}
```
```saida
11010
```
:::

## Hexadecimal e octal

Binário é comprido. **Hexadecimal** (base 16, algarismos `0–9` e `A–F`) é o jeito curto: cada algarismo hexa
corresponde a **exatamente 4 bits**, então a conversão é só agrupar de 4 em 4, a partir da direita:

```
1101 0110 1111₂ = D 6 F₁₆ = 0xD6F
```

| hexa | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | A | B | C | D | E | F |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| binário | 0000 | 0001 | 0010 | 0011 | 0100 | 0101 | 0110 | 0111 | 1000 | 1001 | 1010 | 1011 | 1100 | 1101 | 1110 | 1111 |

O **octal** (base 8) agrupa de 3 em 3 bits: `110 101₂ = 65₈`. É menos comum hoje (aparece nas permissões de
arquivos do Linux, como `chmod 755`). Em C e Python, `0x1F` é hexa e `0b101` binário (em C, `0b` é do C23; o
octal em C é com um zero na frente, `017`, e em Python com `0o17`).

:::executar
```python
n = 2026
print(bin(n), oct(n), hex(n))        # as conversões prontas do Python
print(int('11111101010', 2), int('7ea', 16))   # e de volta
print(f'{n:b} {n:o} {n:X} {n:08b}')  # formatando sem o prefixo
```
:::

:::quiz
Quantos algarismos hexadecimais tem um número de 32 bits?
- [ ] 4
- [x] 8
- [ ] 16
- [ ] 32
---
Cada algarismo hexa são 4 bits: `32 / 4 = 8`. Por isso endereços e instruções de 32 bits aparecem como
`0x00A50533`.
:::

## Bits, bytes e potências de 2

Vale decorar algumas potências: `2¹⁰ = 1024` (≈ mil, "K"), `2¹⁶ = 65536`, `2²⁰` ≈ um milhão ("M"), `2³²` ≈ 4,3
bilhões. Um número de 32 bits sem sinal vai de 0 a `2³² − 1 = 4 294 967 295`.

:::erro-comum Esquecer os zeros à esquerda
`0x0F` e `0xF` são o mesmo número, mas quando falamos de um **byte** os 8 bits importam: `0x0F = 0000 1111`.
Ao agrupar de 4 em 4, comece **pela direita** e complete com zeros à esquerda.
:::
