// Arenas prontas da página #/robotica, cada uma com um sketch que cumpre os objetivos (scripts/validar-conteudo.mjs
// roda todos, como as soluções dos exercícios).
export interface ExemploRobo { nome: string; arena: string; sketch: string }

const LINHA_OVAL = 'linha 70 25 85 25 100 25 115 25 130 25 139 26 148 30 155 35 160 42 164 51 165 60 164 69 160 78 155 85 148 90 139 94 130 95 115 95 100 95 85 95 70 95 61 94 53 90 45 85 40 78 36 69 35 60 36 51 40 43 45 35 53 30 61 26 70 25';

export const EXEMPLOS_ROBO: ExemploRobo[] = [
  {
    nome: 'Seguir a linha',
    arena: `arena 200 120\ninicio 70 25 0\n${LINHA_OVAL}\ntempo 20s\nobjetivo linha 90\nobjetivo batidas 0\n`,
    sketch: `#include <Robo.h>

// Controle proporcional: quanto mais longe a linha está do meio, mais forte a curva.
float Kp = 60;
int base = 150;

void setup() {
  robo.iniciar();
}

void loop() {
  float erro = robo.posicaoDaLinha();  // -2 (linha na esquerda) a 2 (na direita)
  float ajuste = Kp * erro;
  robo.motores(base + ajuste, base - ajuste);
  delay(10);
}
`,
  },
  {
    nome: 'Desviar de obstáculos',
    arena: 'arena 200 120\ninicio 20 60 0\ncaixa 70 45 20 30\ncaixa 130 0 20 35\ncaixa 130 85 20 35\ncaixa 170 50 15 20\ntempo 20s\nobjetivo batidas 0\n',
    sketch: `#include <Robo.h>

void setup() {
  Serial.begin(9600);
  robo.iniciar();
}

void loop() {
  float d = robo.distancia();
  Serial.println(d);
  if (d < 30) {
    robo.parar();
    robo.girar(-70);  // vira para a direita e tenta de novo
  } else {
    robo.motores(140, 140);
  }
  delay(20);
}
`,
  },
  {
    nome: 'Labirinto',
    arena: 'arena 160 120\ninicio 20 20 0\nparede 40 0 40 80\nparede 40 80 80 80\nparede 120 80 160 80\nparede 80 0 80 80\nparede 120 40 120 120\nchegada 140 20 12\ntempo 60s\nobjetivo chegar\nobjetivo batidas 0\n',
    sketch: `#include <Robo.h>

// Regra da mão esquerda com um sensor só: em cada casa (40 cm), olha para a esquerda,
// depois para a frente, depois para a direita, e anda para o primeiro lado livre.
bool livre() { return robo.distancia() > 25; }

// A odometria erra um pouco a cada movimento: com uma parede na frente, dá para acertar a posição.
void acertar() {
  float d = robo.distancia();
  if (d < 25) robo.andar(d - 12);  // no meio da casa a parede fica a 12 cm da frente do robô
}

void setup() {
  robo.iniciar();
}

void loop() {
  acertar();
  robo.girar(90);
  if (!livre()) {
    robo.girar(-90);
    if (!livre()) {
      robo.girar(-90);
      if (!livre()) robo.girar(-90);
    }
  }
  robo.andar(40);
}
`,
  },
  {
    nome: 'Estacionar',
    arena: 'arena 200 120\ninicio 30 30 0\nparede 135 65 135 105\nparede 175 65 175 105\nvaga 140 70 30 30 90\ntempo 20s\nobjetivo estacionar\nobjetivo batidas 0\n',
    sketch: `#include <Robo.h>

// Odometria: os encoders contam quanto cada roda andou.
void setup() {
  robo.iniciar();
  robo.andar(125);
  robo.girar(90);
  robo.andar(55);
}

void loop() {}
`,
  },
  {
    nome: 'Coletar objetos',
    arena: 'arena 200 120\ninicio 30 30 0\nobjeto 70 30\nobjeto 70 90\nobjeto 150 90\ncaixa 100 40 20 30\ntempo 30s\nobjetivo coletar\nobjetivo batidas 0\n',
    sketch: `#include <Robo.h>

void setup() {
  robo.iniciar();
  robo.andar(40);   // primeiro objeto
  robo.girar(90);
  robo.andar(60);   // segundo
  robo.girar(-90);
  robo.andar(80);   // terceiro
}

void loop() {}
`,
  },
];

/** Pista em onda do bloco :::pid quando ele não traz a sua: com só o P o robô balança nas curvas. */
export const ARENA_PID = `arena 240 100
inicio 10 50 45
linha 10 50 15 55 20 59.7 25 64.1 30 67.9 35 71 40 73.3 45 74.6 50 75 55 74.3 60 72.7 65 70.2 70 66.9 75 62.9 80 58.4 85 53.5 90 48.5 95 43.6 100 38.9 105 34.7 110 31.1 115 28.2 120 26.2 125 25.2 130 25.1 135 26 140 27.9 145 30.7 150 34.2 155 38.4 160 43 165 47.9 170 52.9 175 57.8 180 62.4 185 66.4 190 69.8 195 72.5 200 74.2 205 75 210 74.7 215 73.5 220 71.4 225 68.4 230 64.6
tempo 10s
`;
