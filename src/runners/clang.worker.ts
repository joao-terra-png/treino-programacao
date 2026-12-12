/// <reference lib="webworker" />
// Runner de C e C++: clang/LLD (YoWASP) compilando para wasm32-wasi dentro do navegador.
// O programa gerado roda neste mesmo worker sobre uma camada WASI mínima (browser_wasi_shim).
// A compilação e a execução ficam em clang-nucleo.ts (também usado pelo validador no Node).
import { CLANG_VERSION, compilarClang, executarWasm, resultadoCompilacaoClang, type CompilacaoClang, type RunClang } from './clang-nucleo';
import { OutputBuffer, post, serve } from './worker-utils';
import { compilarArduino, executarArduino, type FontesArduino } from '../arduino/executar';
import arduinoH from '../arduino/c/Arduino.h?raw';
import servoH from '../arduino/c/Servo.h?raw';
import lcdH from '../arduino/c/LiquidCrystal.h?raw';
import nucleoCpp from '../arduino/c/nucleo.cpp?raw';
import roboH from '../arduino/c/Robo.h?raw';

const FONTES_ARDUINO: FontesArduino = { 'Arduino.h': arduinoH, 'Servo.h': servoH, 'LiquidCrystal.h': lcdH, 'Robo.h': roboH, 'nucleo.cpp': nucleoCpp };

const CLANG_URL = `https://cdn.jsdelivr.net/npm/@yowasp/clang@${CLANG_VERSION}/gen/bundle.js`;

let runClang: RunClang;
const dec = new TextDecoder();

// Última compilação: "Enviar" roda o mesmo código em vários casos de teste e o C++ leva segundos
// para compilar; com o cache ele compila uma vez só.
let ultima: { lang: string; code: string; c: CompilacaoClang } | null = null;

serve({
  async init() {
    post({ type: 'progress', progress: { message: 'Baixando o compilador C/C++ (clang)…', fraction: 0 } });
    const mod = (await import(/* @vite-ignore */ CLANG_URL)) as { runClang: RunClang };
    runClang = mod.runClang;
    // Compila um programa mínimo: força o download do clang e dos cabeçalhos (com progresso)
    // e "aquece" o compilador, para a primeira execução de verdade ser rápida.
    let stderr = '';
    try {
      await runClang(['clang', '-c', 'x.c', '-o', 'x.o'], { 'x.c': 'int x;' }, {
        stderr: (b) => { if (b) stderr += dec.decode(b); },
        fetchProgress: ({ totalLength, doneLength }) =>
          post({ type: 'progress', progress: { message: 'Baixando o compilador C/C++ (clang)…', fraction: totalLength ? doneLength / totalLength : 0 } }),
      });
    } catch (e) {
      throw new Error(`Falha ao iniciar o clang: ${stderr || String(e)}`);
    }
  },

  async run({ id, lang, code, stdin }) {
    if (lang === 'arduino') return rodarArduino(id, code, stdin);
    if (lang !== 'c' && lang !== 'cpp') throw new Error(`linguagem ${lang} não é deste runner`);
    let compileMs = 0;
    if (!ultima || ultima.lang !== lang || ultima.code !== code) {
      const c = await compilarClang(runClang, lang, code);
      ultima = { lang, code, c };
      compileMs = c.compileMs;
    }
    const c = ultima.c;
    if (!c.modulo) {
      post({ type: 'result', id, result: { ...resultadoCompilacaoClang(c), compileMs } });
      return;
    }
    const out = new OutputBuffer(id, 'stdout');
    const err = new OutputBuffer(id, 'stderr');
    const result = await executarWasm(
      c.modulo, stdin,
      { out: (s) => out.write(s), err: (s) => err.write(s), texto: () => ({ stdout: out.text, stderr: err.text }) },
      () => post({ type: 'running', id, compileMs }),
    );
    result.compileMs = compileMs;
    result.diagnostics = c.diagnostics;
    result.truncated = out.truncated || err.truncated;
    post({ type: 'result', id, result });
  },
});

// Arduino (Fase 16): o sketch compila contra o Arduino.h do site e roda no modo rápido (relógio simulado);
// stdin é o roteiro de entradas. O wasm volta junto para o modo ao vivo (src/arduino/aovivo.worker.ts).
let ultimoArduino: { code: string; c: Awaited<ReturnType<typeof compilarArduino>> } | null = null;

async function rodarArduino(id: number, code: string, stdin: string) {
  let compileMs = 0;
  if (!ultimoArduino || ultimoArduino.code !== code) {
    ultimoArduino = { code, c: await compilarArduino(runClang, code, FONTES_ARDUINO) };
    compileMs = ultimoArduino.c.compileMs;
  }
  const c = ultimoArduino.c;
  if (!c.modulo) {
    post({ type: 'result', id, result: { ...resultadoCompilacaoClang(c), compileMs } });
    return;
  }
  post({ type: 'running', id, compileMs });
  const result = await executarArduino(c.modulo, stdin);
  post({ type: 'result', id, result: { ...result, compileMs, diagnostics: c.diagnostics, ...(c.wasm ? { wasm: c.wasm } : {}) } });
}
