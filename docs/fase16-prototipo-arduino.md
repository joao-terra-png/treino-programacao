# Fase 16 — protótipo da compilação e simulação do Arduino (relatório)

A especificação pede um protótipo antes de construir a trilha. Este é o resultado.

## O que foi testado

Um `Arduino.h` de ~90 linhas em que cada função da API (`pinMode`, `digitalWrite`, `digitalRead`, `analogRead`,
`analogWrite`, `delay`, `millis`, `micros`, `tone`, `attachInterrupt`, `Serial`) é um *import* do WebAssembly (módulo
`arduino`), um `main()` escondido (`setup(); for (;;) { loop(); tick(); }`) e o sketch compilado como C++20 pelo **mesmo
clang do site** (`@yowasp/clang`, o do runner de C/C++), com as mesmas flags. Dois sketches: o pisca-pisca com `delay` e
`Serial`, e um semáforo com botão por **interrupção** e `millis` (sem `delay`).

| Medida | Resultado |
|---|---|
| Compilação (Node, clang já carregado) | 0,85 s; a primeira 2,6 s. Wasm de 2 KB |
| Modo rápido (relógio simulado, `delay` só avança o tempo) | 8 s simulados do semáforo em **19 ms**; o botão em 2500 ms dispara a interrupção exatamente em 2500 ms |
| Modo ao vivo (JSPI: `delay` espera de verdade) | pisca a 10× em 174 ms; o loop sem `delay` cede a vez a cada 2000 voltas e a página continua respondendo |
| JSPI disponível | Node 26 e Chrome 156 (painel do app): `WebAssembly.Suspending` e `promising` existem; no navegador, um evento da página foi atendido **enquanto** o wasm esperava |
| Erro de compilação | `sketch.ino:1:35: error: expected ';'…` (linha certa graças ao `#line`); a tradução para português é a do runner de C |

## Decisão proposta

**Simulação no nível da API com o clang do site** (o caminho principal da especificação):

- **Modo rápido** (síncrono): a correção, o validador e o "Rodar N segundos" usam relógio simulado. Determinístico, as entradas
  (botão apertado em t = 2500 ms, potenciômetro em 700) vêm de um roteiro, e as saídas viram um registro
  `{tempo, pino, valor}` + a saída serial. É isso que a correção "sequência de estados dos pinos ao longo do tempo" compara.
- **Modo ao vivo** (JSPI, Chrome/Edge): a placa na tela, com o `delay` esperando de verdade (velocidade ajustável) e o aluno
  apertando botões e girando o potenciômetro durante a execução. As interrupções e as entradas são entregues dentro da próxima
  chamada da API (como uma interrupção de verdade, entre instruções).
- **Sem JSPI** (Firefox e Safari hoje): o modo ao vivo vira "rodar 10 s e reproduzir", com as entradas marcadas antes.
  A correção funciona igual em qualquer navegador.
- **Sem `SharedArrayBuffer`**: o site não é *cross-origin isolated* (o GitHub Pages não manda os cabeçalhos COOP/COEP), então
  `Atomics.wait` não serve. O JSPI resolve sem mexer nisso.

**AVR de verdade (avr8js) fica de fora**, documentado: simularia o ATmega328P fielmente, mas exige compilar para AVR no navegador.
Os dois pacotes de avr-gcc em WebAssembly que existem hoje no npm são de 2026, de um mantenedor só, têm 33–55 MB e um é
AGPL (o outro tem licença "ver arquivo"). Não vale prender a trilha a eles; dá para rever depois.

## Diferenças em relação ao Arduino Uno (vão para a teoria)

- `int` tem 32 bits (no Uno, 16): `int x = 40000;` funciona aqui e transborda na placa. A teoria avisa e os exercícios usam `long`
  quando importa.
- A IDE do Arduino gera protótipos das funções; aqui também vamos gerar (uma passada simples no texto do sketch), senão chamar uma
  função definida mais abaixo daria erro.
- Tempo de cada instrução não é simulado: o que conta é `delay`/`millis`. Cada volta do `loop` "custa" 10 µs.

## Próximos passos, se aprovado

1. `src/arduino/`: `Arduino.h` completo (`String`, `Servo`, `LiquidCrystal`, `pulseIn` para o HC-SR04…), o núcleo da placa
   (pinos, PWM, ADC, interrupções, tom, serial) puro e testado, o worker e a correção.
2. Componentes com `@wokwi/elements` (MIT, web components sobre `lit`, carregados só na página do Arduino) ligados por pino num
   menu; monitor e plotter serial.
3. Lições e exercícios (setup/loop, saídas, entradas e debounce, analógico, PWM, serial, millis, interrupções, semáforo, servo,
   display, sensores, motores) e o monitor serial de uma placa de verdade pelo Web Serial.
