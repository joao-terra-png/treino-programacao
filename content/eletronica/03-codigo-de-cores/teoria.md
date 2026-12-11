Resistores pequenos não têm espaço para o valor escrito: ele vem em **faixas coloridas**. Com 4 faixas:

1. primeiro algarismo;
2. segundo algarismo;
3. **multiplicador** (quantos zeros);
4. **tolerância** (o quanto o valor real pode variar), afastada das outras.

| Cor | Algarismo | Multiplicador | Tolerância |
|---|---|---|---|
| preto | 0 | ×1 | |
| marrom | 1 | ×10 | ±1% |
| vermelho | 2 | ×100 | ±2% |
| laranja | 3 | ×1 k | |
| amarelo | 4 | ×10 k | |
| verde | 5 | ×100 k | ±0,5% |
| azul | 6 | ×1 M | ±0,25% |
| violeta | 7 | ×10 M | ±0,1% |
| cinza | 8 | | ±0,05% |
| branco | 9 | | |
| ouro | | ×0,1 | ±5% |
| prata | | ×0,01 | ±10% |

Exemplo: **amarelo, violeta, vermelho, ouro** = 4, 7, ×100 = 4700 Ω = **4,7 kΩ ± 5%**.

:::cores-resistor marrom preto vermelho ouro
Troque as faixas e veja o valor; ou digite um valor (`220`, `4k7`, `10k`) e veja as cores.
:::

## Cinco faixas

Resistores de precisão (1% ou melhor) têm **três** algarismos antes do multiplicador:
vermelho, vermelho, preto, **preto**, marrom = 220 × 1 = 220 Ω ± 1%.

## Tolerância e a série E12

Um resistor de 1 kΩ ± 5% pode ter de 950 a 1050 Ω. Por isso não se fabricam todos os valores: a **série E12**
(para 10%) tem 12 valores por década que cobrem tudo com folga:

**10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82** (e ×10, ×100, ×1000…).

Quando a conta dá 145 Ω, escolhe-se o valor comercial mais próximo (150 Ω), olhando o que acontece com a corrente.

:::quiz
Laranja, laranja, marrom, ouro:
- [ ] 3,3 kΩ
- [x] 330 Ω
- [ ] 33 Ω
---
3, 3 e marrom (×10): 33 × 10 = 330 Ω ± 5%.
:::

:::erro-comum Ler ao contrário
A faixa de tolerância (ouro ou prata) fica afastada, na ponta direita. Se a primeira faixa que você olhou é ouro, vire
o resistor: nenhum valor começa com ouro.
:::
