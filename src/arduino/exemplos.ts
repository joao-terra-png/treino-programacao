// Exemplos da página #/arduino (o primeiro é o padrão). Cada um traz os componentes ligados.
export interface ExemploArduino { nome: string; codigo: string; componentes: string }

const l = (...linhas: string[]) => linhas.join('\n') + '\n';

export const EXEMPLOS_ARDUINO: ExemploArduino[] = [
  {
    nome: 'Pisca-pisca (LED 13)',
    componentes: 'led D13 vermelho',
    codigo: l('void setup() {', '  pinMode(LED_BUILTIN, OUTPUT);', '}', '', 'void loop() {', '  digitalWrite(LED_BUILTIN, HIGH);', '  delay(500);',
      '  digitalWrite(LED_BUILTIN, LOW);', '  delay(500);', '}'),
  },
  {
    nome: 'Botão acende o LED',
    componentes: 'botao D2\nled D8 verde',
    codigo: l('const int BOTAO = 2;', 'const int LED = 8;', '', 'void setup() {', '  pinMode(BOTAO, INPUT_PULLUP);  // solto = HIGH, apertado = LOW',
      '  pinMode(LED, OUTPUT);', '}', '', 'void loop() {', '  bool apertado = digitalRead(BOTAO) == LOW;', '  digitalWrite(LED, apertado ? HIGH : LOW);', '}'),
  },
  {
    nome: 'Potenciômetro regula o brilho',
    componentes: 'pot A0\nled D9 amarelo',
    codigo: l('void setup() {', '  pinMode(9, OUTPUT);', '  Serial.begin(9600);', '}', '', 'void loop() {', '  int leitura = analogRead(A0);          // 0 a 1023',
      '  int brilho = map(leitura, 0, 1023, 0, 255);', '  analogWrite(9, brilho);                 // PWM de 0 a 255', '  Serial.println(leitura);',
      '  delay(50);', '}'),
  },
  {
    nome: 'Semáforo sem delay (millis)',
    componentes: 'led D12 vermelho\nled D11 amarelo\nled D10 verde',
    codigo: l('const int PINOS[] = {10, 11, 12};        // verde, amarelo, vermelho', 'const unsigned long TEMPO[] = {3000, 1000, 3000};',
      'int fase = 0;', 'unsigned long inicio = 0;', '', 'void setup() {', '  for (int p : PINOS) pinMode(p, OUTPUT);', '  digitalWrite(PINOS[0], HIGH);', '}', '',
      'void loop() {', '  if (millis() - inicio >= TEMPO[fase]) {', '    digitalWrite(PINOS[fase], LOW);', '    fase = (fase + 1) % 3;',
      '    digitalWrite(PINOS[fase], HIGH);', '    inicio = millis();', '  }', '}'),
  },
  {
    nome: 'Servo segue o potenciômetro',
    componentes: 'pot A0\nservo D9',
    codigo: l('#include <Servo.h>', '', 'Servo braco;', '', 'void setup() {', '  braco.attach(9);', '}', '', 'void loop() {',
      '  int angulo = map(analogRead(A0), 0, 1023, 0, 180);', '  braco.write(angulo);', '  delay(15);', '}'),
  },
  {
    nome: 'Termômetro no LCD',
    componentes: 'temperatura A0\nlcd D12 D11 D5 D4 D3 D2',
    codigo: l('#include <LiquidCrystal.h>', '', 'LiquidCrystal lcd(12, 11, 5, 4, 3, 2);', '', 'void setup() {', '  lcd.begin(16, 2);', '  lcd.print("Termometro");', '}', '',
      'void loop() {', '  float graus = analogRead(A0) * 500.0 / 1024;  // LM35: 10 mV por grau', '  lcd.setCursor(0, 1);', '  lcd.print(graus, 1);',
      '  lcd.print(" C   ");', '  delay(500);', '}'),
  },
  {
    nome: 'Sensor de distância e buzzer',
    componentes: 'ultrassom D7 D6\nbuzzer D8',
    codigo: l('const int TRIG = 7, ECHO = 6, BUZZER = 8;', '', 'void setup() {', '  pinMode(TRIG, OUTPUT);', '  pinMode(ECHO, INPUT);', '  Serial.begin(9600);', '}', '',
      'void loop() {', '  digitalWrite(TRIG, HIGH);', '  delayMicroseconds(10);', '  digitalWrite(TRIG, LOW);',
      '  long cm = pulseIn(ECHO, HIGH) / 58;      // 58 µs por centímetro (ida e volta)', '  Serial.print("Distancia: ");', '  Serial.println(cm);',
      '  if (cm < 30) tone(BUZZER, 2000 - cm * 40, 100);', '  delay(200);', '}'),
  },
  {
    nome: 'Plotter: duas ondas',
    componentes: '',
    codigo: l('float t = 0;', '', 'void setup() {', '  Serial.begin(9600);', '}', '', 'void loop() {', '  Serial.print("seno:");', '  Serial.print(100 * sin(t));',
      '  Serial.print(" cosseno:");', '  Serial.println(50 * cos(2 * t));', '  t += 0.1;', '  delay(20);', '}'),
  },
  {
    nome: 'Motor com ponte H',
    componentes: 'motor D5 D6 D7\npot A0',
    codigo: l('const int EN = 5, IN1 = 6, IN2 = 7;', '', 'void setup() {', '  pinMode(EN, OUTPUT);', '  pinMode(IN1, OUTPUT);', '  pinMode(IN2, OUTPUT);', '}', '',
      'void loop() {', '  int v = analogRead(A0) - 512;             // meio = parado', '  digitalWrite(IN1, v > 0);', '  digitalWrite(IN2, v < 0);',
      '  analogWrite(EN, constrain(abs(v) / 2, 0, 255));', '  delay(20);', '}'),
  },
];
