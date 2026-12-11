// Endereço do simulador DE0-CV (github.com/joao-terra-png/simulador-de0-cv) e o link de projeto "#p=…", no mesmo
// formato do botão "Compartilhar link" dele (js/share.js): JSON { v: 1, n: nome, f: { caminho: texto } } comprimido
// com deflate-raw, em base64url sem "=", com o prefixo "z" (ou "j" sem compressão). Importado pelo validador.

export const URL_SIMULADOR = 'https://joao-terra-png.github.io/simulador-de0-cv/';
/** A origem do simulador: os comandos só vão para ela e só as mensagens dela são aceitas. */
export const ORIGEM_SIMULADOR = 'https://joao-terra-png.github.io';
/** Limite do simulador para um link (caracteres somados dos arquivos). */
export const MAX_TEXTO_LINK = 400_000;

const b64url = (bytes: Uint8Array) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

async function passar(bytes: Uint8Array, fluxo: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  return new Uint8Array(await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(fluxo)).arrayBuffer());
}

/** O código que vai depois de "#p=". */
export async function codigoDoProjeto(nome: string, arquivos: Record<string, string>): Promise<string> {
  const total = Object.values(arquivos).reduce((s, t) => s + t.length, 0);
  if (total > MAX_TEXTO_LINK) throw new Error('Projeto grande demais para um link: use o .zip.');
  const json = new TextEncoder().encode(JSON.stringify({ v: 1, n: nome.slice(0, 80), f: arquivos }));
  return 'z' + b64url(await passar(json, new CompressionStream('deflate-raw')));
}

/** Link que abre o projeto no simulador (uso normal, com todos os painéis). */
export async function linkDoProjeto(nome: string, arquivos: Record<string, string>): Promise<string> {
  return `${URL_SIMULADOR}#p=${await codigoDoProjeto(nome, arquivos)}`;
}

/** O contrário (só para os testes conferirem o formato). */
export async function lerCodigoDoProjeto(codigo: string): Promise<{ v: number; n: string; f: Record<string, string> }> {
  const b = atob(codigo.slice(1).replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(b, (c) => c.charCodeAt(0));
  const json = codigo[0] === 'z' ? await passar(bytes, new DecompressionStream('deflate-raw')) : bytes;
  return JSON.parse(new TextDecoder().decode(json)) as { v: number; n: string; f: Record<string, string> };
}
