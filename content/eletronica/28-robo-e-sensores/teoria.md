O robô desta trilha é o mais comum nas aulas e competições: **duas rodas com motor** (tração diferencial) e uma roda boba
na frente, ligadas a uma **ponte H** (lição "Motores DC e ponte H"). Ele é programado com o mesmo Arduino da trilha, e a
biblioteca `Robo.h` esconde os pinos:

| Função | O que faz |
| --- | --- |
| `robo.iniciar()` | configura os pinos (no `setup`) |
| `robo.motores(esq, dir)` | velocidade de cada roda, de −255 (ré) a 255; 0 freia |
| `robo.parar()` | os dois motores em 0 |
| `robo.linha(i)` | sensor de linha `i` (0 = esquerda, 4 = direita): branco ≈ 100, preto ≈ 900 |
| `robo.naLinha(i)`, `robo.viuLinha()` | o sensor `i` (ou algum) está no preto |
| `robo.distancia()` | ultrassom na frente, em cm (999 = nada até 4 m) |
| `robo.bateu()` | o para-choque está apertado |
| `robo.pulsosEsq()`, `robo.pulsosDir()` | pulsos dos encoders (lição "Odometria") |
| `robo.andar(cm)`, `robo.girar(graus)` | andam contando os pulsos e param |

## Tração diferencial

Rodas iguais = reta; uma mais rápida = curva para o lado da mais lenta; uma para a frente e outra para trás = **gira no
lugar**. Abaixo de uns 30 de PWM o motor não vence o atrito (a "zona morta") e a roda não sai do lugar.

:::robo
O robô anda, mede a distância e para perto da parede. Rode e use o replay: arraste a barra do tempo e veja os sensores
de cada instante.
```arduino
#include <Robo.h>

void setup() {
  Serial.begin(9600);
  robo.iniciar();
}

void loop() {
  float d = robo.distancia();
  Serial.println(d);
  if (d > 20) robo.motores(150, 150);
  else robo.parar();
  delay(20);
}
```
```arena
arena 200 80
inicio 20 40 0
parede 160 0 160 80
caixa 60 0 20 15
tempo 6s
```
:::

## Os sensores

- **Linha**: cinco pares LED infravermelho + fototransistor apontados para o chão, 6 cm à frente do centro. O branco
  reflete (leitura baixa no `analogRead`), a fita preta absorve (leitura alta).
- **Ultrassom** (HC-SR04): mede o tempo do eco, como na lição "Sensores". O feixe abre uns 20°, então ele vê o
  obstáculo mais perto dentro desse cone.
- **Para-choque**: uma chave fim de curso com `INPUT_PULLUP` (LOW quando bate).
- **Encoders**: um disco com furos em cada roda; cada furo que passa gera uma borda numa interrupção.

:::erro-comum Laço sem chamar a API
`while (robo.distancia() > 12) {}` funciona (cada leitura avança o tempo), mas `while (!terminou) {}` com uma variável
que só muda dentro do loop trava o programa: nada chama a API, o tempo não anda e o robô nunca se mexe de novo. Use o
`loop()` e variáveis de estado.
:::

:::quiz
`robo.motores(200, -200)` faz o robô…
- [ ] andar reto
- [ ] fazer uma curva aberta para a direita
- [x] girar no lugar para a direita
---
A roda esquerda vai para a frente e a direita para trás com a mesma força: o robô gira em volta do próprio centro, no
sentido horário.
:::
