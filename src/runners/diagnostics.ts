import type { Diagnostic } from './types';

/**
 * Lê as mensagens do clang ("main.c:3:15: error: ...") e devolve os erros/avisos dos arquivos do aluno.
 * Com vários arquivos (`varios`), cada diagnóstico leva o nome do arquivo. Notas e linhas de contexto são ignoradas.
 */
export function parseClangDiagnostics(text: string, file: string | string[]): Diagnostic[] {
  const out: Diagnostic[] = [];
  const nomes = Array.isArray(file) ? file : [file];
  const esc = nomes.map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const re = new RegExp(`^(?:\\./)?(${esc}):(\\d+):(\\d+): (fatal error|error|warning): (.*)$`);
  for (const line of text.split(/\r?\n/)) {
    const m = re.exec(line);
    if (!m) continue;
    out.push({
      line: Number(m[2]),
      col: Number(m[3]),
      severity: m[4] === 'warning' ? 'warning' : 'error',
      message: m[5]!,
      ...(Array.isArray(file) ? { arquivo: m[1]! } : {}),
    });
  }
  return out;
}

/** Explica em português o motivo de uma interrupção (trap) do WebAssembly. */
export function explainWasmTrap(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('unreachable'))
    return 'Comportamento indefinido detectado: acesso por ponteiro nulo, índice fora do vetor, divisão por zero ou overflow de inteiro com sinal.';
  if (m.includes('call stack') || m.includes('too much recursion') || m.includes('stack overflow'))
    return 'Estouro de pilha: recursão infinita ou profunda demais?';
  if (m.includes('out of bounds') || m.includes('index out of bounds'))
    return 'Acesso inválido à memória (endereço fora da memória do programa).';
  if (m.includes('divide by zero') || m.includes('division by zero')) return 'Divisão inteira por zero.';
  if (m.includes('integer overflow')) return 'Overflow de inteiro.';
  return `Erro em tempo de execução: ${message}`;
}

/** Tenta achar a função do aluno onde o programa parou, a partir da pilha do JavaScript. */
export function trapFunction(stack: string | undefined): string | null {
  if (!stack) return null;
  // Chrome: "at nome (wasm://...)"; Firefox: "nome@wasm://..."
  const re = /(?:at\s+([\w$.]+)\s+\(wasm:|^([\w$.]+)@wasm:)/gm;
  for (let m; (m = re.exec(stack)); ) {
    let name = (m[1] ?? m[2] ?? '').replace(/^.*\./, '');
    if (name === '__original_main' || name === '__main_argc_argv') name = 'main';
    if (!name || name.startsWith('__') || name.startsWith('_start') || name === 'abort') continue;
    return name;
  }
  return null;
}
