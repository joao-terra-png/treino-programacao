Uma entrada digital lê **HIGH** (perto de 5 V) ou **LOW** (perto de 0 V), e quase não puxa corrente. Um botão sozinho
só liga o pino a um lado: com ele solto, o pino fica **flutuando**, sem tensão definida, e lê HIGH e LOW ao acaso
(basta aproximar a mão).

A solução é um resistor que segura o pino num nível quando o botão está solto.

## Pull-up

Resistor do pino para o **+5 V**; botão do pino para o **terra**:

- solto: sem corrente, o resistor não derruba tensão e o pino lê **HIGH**;
- apertado: o botão liga o pino ao terra e ele lê **LOW** (o resistor limita a corrente: 5 V / 10 kΩ = 0,5 mA).

A lógica fica invertida (apertado = LOW), mas é a forma mais comum: o Arduino tem pull-ups **internos** (uns 20 a 50 kΩ)
ligados por `pinMode(pino, INPUT_PULLUP)`.

:::eletrico pecas=R,S,V,W,G,N
Clique no botão (a chave S1) e veja o Pino ir de 5 V para 0 V.
```circuito
V V1 4,4 4,12 5
G 4,12
W 4,4 12,4
R R1 12,4 12,8 10k
N Pino 12,8
S S1 12,8 12,12 aberta
W 12,12 4,12
```
:::

## Pull-down

Resistor do pino para o **terra**; botão do pino para o **+5 V**: solto = LOW, apertado = HIGH (a lógica "direta").

:::eletrico pecas=R,S,V,W,G,N
```circuito
V V1 4,4 4,12 5
G 4,12
W 4,4 12,4
S S1 12,4 12,8 aberta
N Pino 12,8
R R1 12,8 12,12 10k
W 12,12 4,12
```
:::

## Qual valor?

- **Pequeno demais** (220 Ω): funciona, mas gasta dezenas de mA enquanto o botão está apertado.
- **Grande demais** (10 MΩ): quase não segura o pino; ruído e a corrente de fuga da entrada atrapalham.
- **4,7 kΩ a 10 kΩ** é o meio-termo clássico.

:::erro-comum Botão sem resistor
Botão do pino ao terra sem pull-up: solto, o pino flutua; e um botão ligando +5 V direto ao terra (por engano de
montagem) é um curto-circuito. O resistor resolve as duas coisas.
:::

:::quiz
Com `INPUT_PULLUP` e o botão ligado entre o pino e o GND, o que `digitalRead` devolve com o botão apertado?
- [ ] HIGH
- [x] LOW
- [ ] varia ao acaso
---
Apertado, o botão liga o pino ao terra: LOW. Solto, o pull-up interno segura em HIGH.
:::
