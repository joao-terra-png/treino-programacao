// O sketch vira C++ como na IDE do Arduino: #include "Arduino.h" no começo e protótipos das funções antes da
// primeira definição (assim dá para chamar uma função escrita mais abaixo). O #line mantém as linhas do aluno.

const NAO_FUNCAO = /^(if|for|while|switch|do|else|return|struct|class|enum|union|namespace|typedef|extern|template)\b/;

/** Troca comentários, strings, caracteres e linhas de pré-processador por espaços (mesmo tamanho). */
export function semComentarios(codigo: string): string {
  let r = '';
  let i = 0;
  const n = codigo.length;
  let inicioDeLinha = true;
  while (i < n) {
    const c = codigo[i]!;
    const d = codigo[i + 1];
    if (inicioDeLinha && c === '#') {
      // Pré-processador até o fim da linha (com continuação por \).
      while (i < n && !(codigo[i] === '\n' && codigo[i - 1] !== '\\')) { r += codigo[i] === '\n' ? '\n' : ' '; i++; }
      continue;
    }
    if (c === '/' && d === '/') { while (i < n && codigo[i] !== '\n') { r += ' '; i++; } continue; }
    if (c === '/' && d === '*') {
      r += '  '; i += 2;
      while (i < n && !(codigo[i] === '*' && codigo[i + 1] === '/')) { r += codigo[i] === '\n' ? '\n' : ' '; i++; }
      if (i < n) { r += '  '; i += 2; }
      continue;
    }
    if (c === '"' || c === "'") {
      r += ' '; i++;
      while (i < n && codigo[i] !== c && codigo[i] !== '\n') { if (codigo[i] === '\\') { r += ' '; i++; } r += ' '; i++; }
      if (i < n) { r += codigo[i] === '\n' ? '\n' : ' '; i++; }
      continue;
    }
    r += c;
    if (c === '\n') inicioDeLinha = true;
    else if (c !== ' ' && c !== '\t' && c !== '\r') inicioDeLinha = false;
    i++;
  }
  return r;
}

/** Tira os valores padrão dos parâmetros ("int n = 3" → "int n"): o protótipo e a definição não podem repetir. */
function semPadroes(params: string): string {
  const partes: string[] = [];
  let prof = 0, atual = '';
  for (const c of params) {
    if (c === '(' || c === '<' || c === '[') prof++;
    else if (c === ')' || c === '>' || c === ']') prof--;
    if (c === ',' && prof === 0) { partes.push(atual); atual = ''; } else atual += c;
  }
  partes.push(atual);
  return partes.map((p) => p.replace(/=.*$/s, '').trim()).filter(Boolean).join(', ');
}

export interface Prototipos { prototipos: string[]; linha: number }

/** Os protótipos a gerar e a linha (começando em 0) da primeira definição de função. */
export function acharPrototipos(codigo: string): Prototipos {
  const limpo = semComentarios(codigo);
  const prototipos: string[] = [];
  let linha = -1;
  let prof = 0, parens = 0, inicio = 0;
  for (let i = 0; i < limpo.length; i++) {
    const c = limpo[i]!;
    if (c === '(') parens++;
    else if (c === ')') parens--;
    else if (c === ';' && prof === 0 && parens === 0) inicio = i + 1;
    else if (c === '{') {
      if (prof === 0 && parens === 0) {
        const cab = limpo.slice(inicio, i).trim().replace(/\s+/g, ' ');
        const m = /^(.*?)\b([A-Za-z_]\w*)\s*\(([^()]*)\)\s*(const)?$/.exec(cab);
        if (m && !m[1]!.includes('=') && !NAO_FUNCAO.test(cab) && m[1]!.trim() && !/\b(return|new|delete)\b/.test(m[1]!)) {
          const nome = m[2]!;
          if (linha < 0) linha = limpo.slice(0, inicio + (limpo.slice(inicio, i).length - limpo.slice(inicio, i).trimStart().length)).split('\n').length - 1;
          if (nome !== 'setup' && nome !== 'loop') prototipos.push(`${m[1]!.trim()} ${nome}(${semPadroes(m[3]!)});`);
        }
      }
      prof++;
    } else if (c === '}') {
      prof--;
      if (prof === 0) inicio = i + 1;
    }
  }
  return { prototipos, linha };
}

/** O sketch pronto para o clang (arquivo sketch.cpp; os erros apontam "sketch.ino" com as linhas do aluno). */
export function sketchParaCpp(codigo: string): string {
  const { prototipos, linha } = acharPrototipos(codigo);
  const cab = '#include "Arduino.h"\n#line 1 "sketch.ino"\n';
  if (!prototipos.length || linha < 0) return cab + codigo;
  const linhas = codigo.split('\n');
  return cab + [...linhas.slice(0, linha), ...prototipos, `#line ${linha + 1} "sketch.ino"`, ...linhas.slice(linha)].join('\n');
}
