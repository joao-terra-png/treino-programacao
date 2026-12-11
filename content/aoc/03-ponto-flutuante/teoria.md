Inteiros não guardam `3,14` nem `6,02 × 10²³`. Para isso existe o **ponto flutuante**: uma notação científica
em binário, padronizada pela norma **IEEE 754**. O `float` de C (e de quase todas as linguagens) tem 32 bits.

## Notação científica em binário

Assim como `−625 = −6,25 × 10²`, todo número binário pode ser escrito com um só algarismo antes da vírgula:

```
−6,25 = −110,01₂ = −1,1001₂ × 2²
```

Em binário o algarismo antes da vírgula é **sempre 1** (a não ser no zero), então nem precisa ser guardado: é o
**1 implícito**. O `float` guarda três campos:

| campo | bits | o que guarda |
|---|---|---|
| sinal | 31 | 0 = positivo, 1 = negativo |
| expoente | 30–23 (8 bits) | o expoente **+ 127** (o "viés"): 2 vira 129 |
| fração | 22–0 (23 bits) | os bits depois da vírgula (`1001000…`) |

```
−6,25 → sinal 1 | expoente 129 = 1000 0001 | fração 1001 0000 0000 0000 0000 000
      = 1 10000001 10010000000000000000000 = 0xC0C80000
```

:::ieee754 -6.25
Digite um número ou clique nos bits. As cores separam sinal, expoente e fração; a linha "Valor" mostra a conta
`(−1)ˢ × 1,fração × 2^(expoente − 127)`.
:::

O viés de 127 deixa o expoente sempre positivo na memória, e assim comparar dois `float` positivos é quase
comparar dois inteiros.

## Precisão e arredondamento

São só 23 bits de fração (≈ 7 algarismos decimais). Muitos números "redondos" em decimal são dízimas em binário:
`0,1 = 0,000110011001100…₂`. O `float` guarda o mais próximo e o erro aparece:

:::executar
```python
import struct

def como_float(x):
    return struct.unpack('f', struct.pack('f', x))[0]

print(como_float(0.1))            # o float mais próximo de 0,1
print(0.1 + 0.2 == 0.3)           # (em double, 64 bits, o problema é o mesmo)
print(como_float(16777216.0), como_float(16777217.0))   # 2²⁴ + 1 não cabe
```
:::

A norma arredonda para o **mais próximo** (no empate, para o que termina em 0). Consequências práticas: nunca
compare `float` com `==` depois de contas; compare `fabs(a − b) < tolerância`. E não use `float` para dinheiro.

:::quiz
Por que `16777217` vira `16777216` num `float`?
- [ ] Porque passa do maior `float`
- [x] Porque precisaria de 24 bits depois do 1 implícito, e a fração tem 23
- [ ] Porque é ímpar
---
`16777217 = 2²⁴ + 1 = 1,000…0001₂ × 2²⁴`, com o último 1 na 24ª casa depois da vírgula. Não cabe e é
arredondado. Inteiros até 2²⁴ cabem todos.
:::

## Casos especiais

Os expoentes `0` e `255` (todos os bits 0 ou todos 1) são reservados:

| expoente | fração | significado |
|---|---|---|
| 0 | 0 | **zero** (há `+0` e `−0`) |
| 0 | ≠ 0 | **subnormal**: `0,fração × 2⁻¹²⁶`, sem o 1 implícito, para números muito pequenos |
| 255 | 0 | **infinito** (`1.0f / 0` dá `+inf`) |
| 255 | ≠ 0 | **NaN** ("not a number": `0.0 / 0`, `sqrt(-1)`) |

:::ieee754 1e-40
Este número é menor que o menor `float` normal (≈ 1,18 × 10⁻³⁸): virou subnormal. Clique nos bits do expoente
para ver infinito e NaN.
:::

:::erro-comum NaN não é igual a nada
`x == x` é **falso** quando `x` é NaN. É o jeito clássico de testar: `if (x != x)` (ou `isnan(x)`).
:::
