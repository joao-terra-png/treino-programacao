// Índice leve do conteúdo: só os caminhos dos arquivos, sem carregar nada nem importar o zod.
// Fica separado de carregar.ts para a tela inicial não puxar o schema para o pedaço principal.

export const trilhasJson = import.meta.glob<unknown>('/content/**/trilha.json', { import: 'default' });

/** id da trilha = nome da pasta que tem o trilha.json (ex.: content/linguagens/python -> "python"). */
export const pastaDaTrilha = new Map<string, string>();
for (const caminho of Object.keys(trilhasJson)) {
  const pasta = caminho.slice(0, -'/trilha.json'.length);
  pastaDaTrilha.set(pasta.slice(pasta.lastIndexOf('/') + 1), pasta);
}

const problemasJson = import.meta.glob('/content/problemas/problemas.json');

/** Trilhas que já têm conteúdo (sem baixar nada). "problemas" = problemas gerais. */
export function trilhaDisponivel(id: string): boolean {
  return id === 'problemas' ? Object.keys(problemasJson).length > 0 : pastaDaTrilha.has(id);
}
