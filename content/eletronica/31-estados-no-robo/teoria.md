Um robô de verdade faz coisas **em etapas**: seguir a linha, achar o obstáculo, contornar, voltar à linha. A máquina de
estados da lição "Máquinas de estado" organiza isso: uma variável diz em que etapa ele está, e o `loop` faz o trabalho
daquela etapa e testa as **transições** (sensores e tempo).

```arduino
enum Estado { SEGUINDO, DESVIANDO, PARADO };
Estado estado = SEGUINDO;
```

:::robo
Segue a linha (P) e, quando o ultrassom vê algo a menos de 20 cm, espera 2 s parado e volta a seguir. Coloque uma caixa
no caminho no editor da página Robótica para testar outros casos.
```arduino
#include <Robo.h>

enum Estado { SEGUINDO, ESPERANDO };
Estado estado = SEGUINDO;
unsigned long desde = 0;

void setup() {
  Serial.begin(9600);
  robo.iniciar();
}

void loop() {
  if (estado == SEGUINDO) {
    float ajuste = 60 * robo.posicaoDaLinha();
    robo.motores(130 + ajuste, 130 - ajuste);
    if (robo.distancia() < 20) {
      estado = ESPERANDO;
      desde = millis();
      Serial.println("obstáculo: esperando");
    }
  } else {
    robo.parar();
    if (millis() - desde > 2000) {
      estado = SEGUINDO;
      Serial.println("seguindo de novo");
    }
  }
  delay(10);
}
```
```arena
arena 200 80
inicio 10 40 0
linha 10 40 190 40
caixa 150 25 15 30
tempo 8s
```
:::

## Bloquear ou não bloquear

`robo.andar` e `robo.girar` **bloqueiam**: o programa só continua quando eles terminam. Isso é ótimo para sequências
fixas (contornar uma caixa), mas durante elas o robô não lê os outros sensores. Para reagir a tudo ao mesmo tempo,
use estados com `millis()` (como o `ESPERANDO` acima), sem `delay` longo.

:::quiz
O robô está no estado RE (dando ré por 1 s). Onde fica o teste "já passou 1 s"?
- [ ] no `setup`
- [x] dentro do `if (estado == RE)`, a cada passada do `loop`
- [ ] depois de um `delay(1000)`
---
Cada estado testa as suas transições a cada volta do loop. Com `delay(1000)` também funciona, mas o robô fica cego
durante esse segundo.
:::
