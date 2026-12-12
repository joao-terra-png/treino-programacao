Em vez de virar tudo ou nada, o controle **proporcional** vira **na medida do erro**. O erro aqui é a posição da linha
embaixo dos sensores: `robo.posicaoDaLinha()` faz a **média ponderada** das cinco leituras, de −2 (linha toda na
esquerda) a 2 (toda na direita):

```
erro = Σ wᵢ · (i − 2) / Σ wᵢ,   com wᵢ = leituraᵢ − 200 (0 se negativo)
```

O ajuste soma numa roda e tira da outra:

```arduino
float erro = robo.posicaoDaLinha();
float ajuste = Kp * erro;
robo.motores(base + ajuste, base - ajuste);
```

## O PID

| Termo | Calcula | Para que serve |
| --- | --- | --- |
| **P** | `Kp · erro` | corrige proporcional ao erro de agora |
| **I** | `Ki · Σ erro · dt` | tira o erro que sobra (uma roda mais fraca, uma curva longa) |
| **D** | `Kd · (erro − erroAnterior) / dt` | reage à **velocidade** do erro: freia a correção antes de passar do ponto |

Mexa nos ganhos e veja o caminho e o erro mudarem na hora (este bloco roda o controlador direto na página, sem compilar).
O robô começa fora da linha. Suba o `Kp` para 150: o erro passa a trocar de sinal a toda hora (o robô balança em
volta da linha). Agora suba o `Kd` para 4 e veja o gráfico acalmar.

:::pid kp=60 ki=0 kd=0 base=150
```arena
arena 240 100
inicio 10 44 25
linha 10 50 15 55 20 59.7 25 64.1 30 67.9 35 71 40 73.3 45 74.6 50 75 55 74.3 60 72.7 65 70.2 70 66.9 75 62.9 80 58.4 85 53.5 90 48.5 95 43.6 100 38.9 105 34.7 110 31.1 115 28.2 120 26.2 125 25.2 130 25.1 135 26 140 27.9 145 30.7 150 34.2 155 38.4 160 43 165 47.9 170 52.9 175 57.8 180 62.4 185 66.4 190 69.8 195 72.5 200 74.2 205 75 210 74.7 215 73.5 220 71.4 225 68.4 230 64.6
tempo 10s
```
:::

## Ajustando os ganhos

Um roteiro que funciona na prática (o mesmo dos robôs de competição):

1. Zere `Ki` e `Kd`. Aumente o `Kp` até o robô seguir a linha **balançando**.
2. Aumente o `Kd` até o balanço sumir.
3. Só se sobrar um erro constante (o robô sempre um pouco para um lado), coloque um `Ki` pequeno.
4. Aumente a `base` e volte ao passo 1: mais rápido, o robô precisa de ganhos maiores.

:::erro-comum A integral sem limite
Se o robô fica muito tempo fora da linha, a soma do I cresce sem parar e, quando ele volta, a correção é enorme
(*windup*). Limite a soma (`constrain`) ou zere quando o erro trocar de sinal.
:::

:::quiz
O robô segue a linha mas oscila de um lado para o outro sem parar. O que ajustar primeiro?
- [ ] diminuir a base para 0
- [x] aumentar o Kd (ou diminuir um pouco o Kp)
- [ ] aumentar o Ki
---
O balanço é o P passando do ponto. O D reage à velocidade com que o erro muda e freia a correção antes de cruzar a
linha; um Kp menor também balança menos (mas corrige mais devagar).
:::
