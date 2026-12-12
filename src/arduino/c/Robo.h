// Robo.h do Linha de Código: o robô da trilha de robótica (Fase 17), feito só com a API do Arduino. Os pinos são os
// de um kit comum com ponte H L298N; um robô de verdade ligado assim roda o mesmo sketch.
#pragma once
#include "Arduino.h"

#define ROBO_ENA 5          // velocidade do motor esquerdo (PWM)
#define ROBO_IN1 4          // sentido do motor esquerdo
#define ROBO_IN2 7
#define ROBO_ENB 6          // velocidade do motor direito (PWM)
#define ROBO_IN3 8          // sentido do motor direito
#define ROBO_IN4 9
#define ROBO_ENCODER_ESQ 2  // interrupção 0
#define ROBO_ENCODER_DIR 3  // interrupção 1
#define ROBO_PARACHOQUE 10  // LOW quando bate (INPUT_PULLUP)
#define ROBO_TRIG 11        // ultrassom
#define ROBO_ECHO 12
#define ROBO_CM_POR_PULSO 0.5105  // roda de 6,5 cm, 40 bordas por volta (20 furos lidos em CHANGE)
#define ROBO_BITOLA 12.0          // cm entre as rodas

// O encoder só conta furos, não sabe o sentido: quem sabe é o último comando do motor.
volatile long __roboPulsosEsq = 0, __roboPulsosDir = 0;
volatile int __roboSentidoEsq = 1, __roboSentidoDir = 1;
void __roboContarEsq() { __roboPulsosEsq += __roboSentidoEsq; }
void __roboContarDir() { __roboPulsosDir += __roboSentidoDir; }

class Robo {
  float ultimaLinha = 0;

  static void motor(int en, int a, int b, int v) {
    v = constrain(v, -255, 255);
    digitalWrite(a, v > 0 ? HIGH : LOW);
    digitalWrite(b, v < 0 ? HIGH : LOW);
    analogWrite(en, v < 0 ? -v : v);
  }

 public:
  /** Configura os pinos e os encoders. Chame no setup(). */
  void iniciar() {
    int saidas[] = {ROBO_ENA, ROBO_IN1, ROBO_IN2, ROBO_ENB, ROBO_IN3, ROBO_IN4, ROBO_TRIG};
    for (int p : saidas) pinMode(p, OUTPUT);
    pinMode(ROBO_ECHO, INPUT);
    pinMode(ROBO_PARACHOQUE, INPUT_PULLUP);
    pinMode(ROBO_ENCODER_ESQ, INPUT);
    pinMode(ROBO_ENCODER_DIR, INPUT);
    attachInterrupt(digitalPinToInterrupt(ROBO_ENCODER_ESQ), __roboContarEsq, CHANGE);
    attachInterrupt(digitalPinToInterrupt(ROBO_ENCODER_DIR), __roboContarDir, CHANGE);
    parar();
  }

  /** Velocidade de cada motor, de -255 (ré) a 255 (frente); 0 freia. */
  void motores(int esq, int dir) {
    if (esq) __roboSentidoEsq = esq > 0 ? 1 : -1;
    if (dir) __roboSentidoDir = dir > 0 ? 1 : -1;
    motor(ROBO_ENA, ROBO_IN1, ROBO_IN2, esq);
    motor(ROBO_ENB, ROBO_IN3, ROBO_IN4, dir);
  }

  void parar() { motores(0, 0); }

  /** Sensor de linha i (0 = esquerda, 4 = direita): branco ≈ 100, preto ≈ 900. */
  int linha(int i) { return analogRead(A0 + i); }
  bool naLinha(int i) { return linha(i) > 500; }
  bool viuLinha() { for (int i = 0; i < 5; i++) if (naLinha(i)) return true; return false; }

  /** Onde está a linha: -2 (toda na esquerda) a 2 (toda na direita), 0 = no meio. Sem linha, repete a última. */
  float posicaoDaLinha() {
    float soma = 0, peso = 0;
    for (int i = 0; i < 5; i++) {
      float w = linha(i) - 200;
      if (w < 0) w = 0;
      soma += w * (i - 2);
      peso += w;
    }
    if (peso >= 150) ultimaLinha = soma / peso;
    return ultimaLinha;
  }

  /** Distância à frente em cm (999 = nada até 4 m). */
  float distancia() {
    digitalWrite(ROBO_TRIG, LOW);
    delayMicroseconds(2);
    digitalWrite(ROBO_TRIG, HIGH);
    delayMicroseconds(10);
    digitalWrite(ROBO_TRIG, LOW);
    unsigned long us = pulseIn(ROBO_ECHO, HIGH, 30000);
    return us ? us / 58.0 : 999;
  }

  bool bateu() { return digitalRead(ROBO_PARACHOQUE) == LOW; }

  long pulsosEsq() { noInterrupts(); long v = __roboPulsosEsq; interrupts(); return v; }
  long pulsosDir() { noInterrupts(); long v = __roboPulsosDir; interrupts(); return v; }
  void zerarEncoders() { noInterrupts(); __roboPulsosEsq = 0; __roboPulsosDir = 0; interrupts(); }

  /** Anda `cm` (negativo = ré) contando os pulsos, desacelera no fim e para. */
  void andar(float cm, int vel = 150) {
    zerarEncoders();
    float alvo = fabs(cm);
    int s = cm < 0 ? -1 : 1;
    for (;;) {
      float feito = fabs((pulsosEsq() + pulsosDir()) / 2.0) * ROBO_CM_POR_PULSO;
      float falta = alvo - feito;
      if (falta <= 0.3) break;
      int v = falta < 6 ? max(70, (int)(vel * falta / 6)) : vel;
      motores(s * v, s * v);
      delay(2);
    }
    parar();
    delay(100);
  }

  /** Gira no lugar: graus positivos = para a esquerda (anti-horário). */
  void girar(float graus, int vel = 120) {
    zerarEncoders();
    float alvo = fabs(graus) * PI / 180 * ROBO_BITOLA / 2;
    int s = graus > 0 ? 1 : -1;
    for (;;) {
      float feito = (labs(pulsosEsq()) + labs(pulsosDir())) / 2.0 * ROBO_CM_POR_PULSO;
      float falta = alvo - feito;
      if (falta <= ROBO_CM_POR_PULSO / 2) break;  // o encoder só vê de meio em meio centímetro: para no pulso mais perto
      int v = falta < 3 ? max(70, (int)(vel * falta / 3)) : vel;
      motores(-s * v, s * v);
      delay(2);
    }
    parar();
    delay(100);
  }
};

Robo robo;
