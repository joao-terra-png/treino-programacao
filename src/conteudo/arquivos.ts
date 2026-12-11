// Exercícios com vários arquivos (C com .h/.c, C# com uma classe por arquivo, Verilog com módulos e testbench).
// Os arquivos andam juntos num texto só, com uma linha de marca antes de cada um:
//
//   // ===== arquivo: pilha.h (pronto) =====
//   ...
//   // ===== arquivo: main.c =====
//   ...
//
// Assim o rascunho, a submissão, o histórico, o backup e as estatísticas continuam guardando uma string, e o
// mesmo texto vai para os runners (clang-nucleo.ts separa; o Runner.cs do C# tem a mesma regex). "(pronto)" marca
// um arquivo que o aluno só lê. Importado pelo validador no Node: sem imports.

export interface Arquivo {
  nome: string;
  texto: string;
  /** Arquivo pronto: o editor abre só para leitura. */
  pronto?: boolean;
}

/** A marca: `// ===== arquivo: nome.ext =====` (com " (pronto)" opcional depois do nome). */
export const MARCA = /^\/\/ ===== arquivo: ([\w./-]+?)( \(pronto\))? =====\r?$/;

/** É um pacote de arquivos? (a primeira linha é uma marca) */
export function ehPacote(codigo: string): boolean {
  return MARCA.test(codigo.slice(0, codigo.indexOf('\n') >>> 0));
}

/** Separa o pacote nos arquivos; texto sem marca na primeira linha = null (exercício de um arquivo só). */
export function separarArquivos(codigo: string): Arquivo[] | null {
  if (!ehPacote(codigo)) return null;
  const arquivos: Arquivo[] = [];
  let atual: { nome: string; pronto: boolean; linhas: string[] } | null = null;
  const fechar = () => {
    if (!atual) return;
    // A linha vazia entre um arquivo e a marca do próximo é do formato, não do arquivo.
    if (atual.linhas.length && atual.linhas[atual.linhas.length - 1] === '') atual.linhas.pop();
    arquivos.push({ nome: atual.nome, texto: atual.linhas.join('\n'), ...(atual.pronto ? { pronto: true } : {}) });
  };
  for (const linha of codigo.split('\n')) {
    const m = MARCA.exec(linha);
    if (m) {
      fechar();
      atual = { nome: m[1]!, pronto: !!m[2], linhas: [] };
    } else {
      atual!.linhas.push(linha);
    }
  }
  fechar();
  return arquivos;
}

/** O contrário de separarArquivos. */
export function juntarArquivos(arquivos: Arquivo[]): string {
  return arquivos.map((a) => `// ===== arquivo: ${a.nome}${a.pronto ? ' (pronto)' : ''} =====\n${a.texto}`).join('\n\n');
}

/** Problemas de um pacote (nomes repetidos, extensão errada, pasta): o schema e o validador usam. */
export function problemasDoPacote(arquivos: Arquivo[], extensoes: string[]): string[] {
  const problemas: string[] = [];
  const vistos = new Set<string>();
  for (const a of arquivos) {
    if (vistos.has(a.nome)) problemas.push(`arquivo repetido: ${a.nome}`);
    vistos.add(a.nome);
    if (a.nome.includes('/')) problemas.push(`${a.nome}: sem pastas, só o nome do arquivo`);
    if (!extensoes.some((e) => a.nome.endsWith(e))) problemas.push(`${a.nome}: use ${extensoes.join(', ')}`);
  }
  if (arquivos.every((a) => a.pronto)) problemas.push('pelo menos um arquivo precisa ser editável');
  return problemas;
}

/** Extensões aceitas por linguagem nos pacotes. */
export const EXTENSOES_PACOTE: Record<string, string[]> = {
  c: ['.c', '.h'],
  cpp: ['.cpp', '.h', '.hpp'],
  csharp: ['.cs'],
  verilog: ['.sv', '.v', '.svh', '.hex', '.mem'],
};

/**
 * Pacote do aluno com os arquivos prontos trocados pelos do exercício: o editor não deixa mexer neles, mas o
 * rascunho é só texto (e a correção não deve depender de alguém ter editado o pacote à mão).
 */
export function comProntosOriginais(codigo: string, inicial: string): string {
  const meus = separarArquivos(codigo);
  const originais = separarArquivos(inicial);
  if (!meus || !originais) return codigo;
  const prontos = new Map(originais.filter((a) => a.pronto).map((a) => [a.nome, a]));
  if (!prontos.size) return codigo;
  const resto = meus.filter((a) => !prontos.has(a.nome));
  // Mantém a ordem do exercício.
  const ordem = originais.map((o) => prontos.get(o.nome) ?? resto.find((a) => a.nome === o.nome)).filter((a): a is Arquivo => !!a);
  return juntarArquivos([...ordem, ...resto.filter((a) => !ordem.includes(a))]);
}
