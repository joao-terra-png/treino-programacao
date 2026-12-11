// Circuitos de portas lógicas: o modelo do editor clicável, o texto que vira rascunho/submissão/solução e a
// avaliação (valores ao vivo e tabela-verdade). Sem DOM: testes e validador usam direto.
//
// Texto (uma peça por linha; "@ x,y" é a posição no desenho, opcional):
//   entrada A @ 20,40
//   p1 = nand A B @ 140,60
//   saida S = p1 @ 300,60

export const PORTAS = ['and', 'or', 'not', 'nand', 'nor', 'xor', 'xnor'] as const;
export type Porta = (typeof PORTAS)[number];
export type TipoPeca = 'entrada' | 'saida' | Porta;

export interface Peca {
  /** Nome: das entradas e saídas é o que a correção compara; das portas, um id (p1, p2…). */
  id: string;
  tipo: TipoPeca;
  /** Quem liga em cada pino de entrada (ids; null = solto). Entrada: nenhum; saída e not: um; as outras: dois. */
  ligacoes: (string | null)[];
  x: number;
  y: number;
}

export interface Circuito { pecas: Peca[] }

export const PINOS: Record<TipoPeca, number> = { entrada: 0, saida: 1, not: 1, and: 2, or: 2, nand: 2, nor: 2, xor: 2, xnor: 2 };

export const NOME_PORTA: Record<Porta, string> = { and: 'E (AND)', or: 'OU (OR)', not: 'NÃO (NOT)', nand: 'NÃO-E (NAND)', nor: 'NÃO-OU (NOR)', xor: 'OU exclusivo (XOR)', xnor: 'XNOR' };

export class ErroCircuito extends Error {}

const NOME = /^[A-Za-z][\w]*$/;

/** Lê o texto do circuito. Peças sem posição ganham uma pelo nível (entradas à esquerda, saídas à direita). */
export function lerCircuito(texto: string): Circuito {
  const pecas: Peca[] = [];
  const semPosicao = new Set<Peca>();
  texto.split('\n').forEach((bruta, i) => {
    const l = bruta.replace(/#.*$/, '').trim();
    if (!l) return;
    const erro = (m: string) => new ErroCircuito(`linha ${i + 1}: ${m}`);
    const [corpo, pos] = l.split('@').map((s) => s.trim()) as [string, string | undefined];
    let x = 0, y = 0;
    if (pos !== undefined) {
      const m = /^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/.exec(pos);
      if (!m) throw erro('posição inválida (use "@ x,y")');
      x = Number(m[1]); y = Number(m[2]);
    }
    let p: Peca;
    let m: RegExpExecArray | null;
    if ((m = /^entrada\s+(\S+)$/i.exec(corpo))) p = { id: m[1]!, tipo: 'entrada', ligacoes: [], x, y };
    else if ((m = /^saida\s+(\S+)\s*=\s*(\S+)$/i.exec(corpo))) p = { id: m[1]!, tipo: 'saida', ligacoes: [m[2]! === '-' ? null : m[2]!], x, y };
    else if ((m = /^(\S+)\s*=\s*(\w+)((?:\s+\S+)*)$/.exec(corpo))) {
      const tipo = m[2]!.toLowerCase() as Porta;
      if (!PORTAS.includes(tipo)) throw erro(`porta "${m[2]}" desconhecida (use ${PORTAS.join(', ')})`);
      const args = m[3]!.trim().split(/\s+/).filter(Boolean).map((a) => (a === '-' ? null : a));
      if (args.length !== PINOS[tipo]) throw erro(`a porta ${tipo} tem ${PINOS[tipo]} entrada(s), mas recebeu ${args.length}`);
      p = { id: m[1]!, tipo, ligacoes: args, x, y };
    } else throw erro('use "entrada A", "p1 = and A B" ou "saida S = p1"');
    if (!NOME.test(p.id)) throw erro(`nome "${p.id}" inválido (letras, números e _)`);
    if (pecas.some((q) => q.id === p.id)) throw erro(`o nome "${p.id}" aparece duas vezes`);
    pecas.push(p);
    if (pos === undefined) semPosicao.add(p);
  });
  for (const p of pecas) {
    for (const l of p.ligacoes) {
      const fonte = l === null ? undefined : pecas.find((q) => q.id === l);
      if (l !== null && !fonte) throw new ErroCircuito(`"${p.id}" liga em "${l}", que não existe`);
      if (fonte?.tipo === 'saida') throw new ErroCircuito(`"${p.id}" liga na saída "${l}" (uma saída não alimenta nada)`);
    }
  }
  if (semPosicao.size) posicionar(pecas, semPosicao);
  return { pecas };
}

/** Posições pelo nível de cada peça (entradas na coluna 0, cada porta uma depois da sua entrada mais funda). */
function posicionar(pecas: Peca[], quais: Set<Peca>) {
  const nivel = new Map<string, number>();
  const por = new Map(pecas.map((p) => [p.id, p]));
  const prof = (p: Peca, pilha = new Set<string>()): number => {
    if (nivel.has(p.id)) return nivel.get(p.id)!;
    if (p.tipo === 'entrada' || pilha.has(p.id)) return 0;
    pilha.add(p.id);
    const n = 1 + Math.max(0, ...p.ligacoes.map((l) => (l && por.get(l) ? prof(por.get(l)!, pilha) : 0)));
    nivel.set(p.id, n);
    return n;
  };
  pecas.forEach((p) => prof(p));
  const maxNivel = Math.max(1, ...pecas.filter((p) => p.tipo !== 'saida').map((p) => nivel.get(p.id) ?? 0));
  for (const p of pecas) if (p.tipo === 'saida') nivel.set(p.id, maxNivel + 1);
  const porColuna = new Map<number, Peca[]>();
  for (const p of pecas) {
    const c = nivel.get(p.id) ?? 0;
    porColuna.set(c, [...(porColuna.get(c) ?? []), p]);
  }
  for (const [c, ps] of porColuna) {
    ps.forEach((p, i) => {
      if (!quais.has(p)) return;
      p.x = 30 + c * 120;
      p.y = 40 + i * 80;
    });
  }
}

export function circuitoParaTexto(c: Circuito): string {
  return c.pecas.map((p) => {
    const pos = ` @ ${Math.round(p.x)},${Math.round(p.y)}`;
    const ligs = p.ligacoes.map((l) => l ?? '-');
    if (p.tipo === 'entrada') return `entrada ${p.id}${pos}`;
    if (p.tipo === 'saida') return `saida ${p.id} = ${ligs[0]}${pos}`;
    return `${p.id} = ${p.tipo} ${ligs.join(' ')}${pos}`;
  }).join('\n');
}

const OPERACAO: Record<Porta, (a: number, b: number) => number> = {
  and: (a, b) => a & b, or: (a, b) => a | b, not: (a) => 1 - a, nand: (a, b) => 1 - (a & b),
  nor: (a, b) => 1 - (a | b), xor: (a, b) => a ^ b, xnor: (a, b) => 1 - (a ^ b),
};

export const entradasDe = (c: Circuito) => c.pecas.filter((p) => p.tipo === 'entrada').map((p) => p.id);
export const saidasDe = (c: Circuito) => c.pecas.filter((p) => p.tipo === 'saida').map((p) => p.id);
export const portasDe = (c: Circuito) => c.pecas.filter((p) => p.tipo !== 'entrada' && p.tipo !== 'saida');

/**
 * Valor de cada peça com as entradas dadas. Pino solto e laço (realimentação) dão erro: aqui só há circuitos
 * combinacionais. `tolerante` devolve null nas peças que não dá para calcular (o desenho ao vivo continua).
 */
export function avaliarCircuito(c: Circuito, entradas: Record<string, number>, tolerante = false): Map<string, 0 | 1 | null> {
  const por = new Map(c.pecas.map((p) => [p.id, p]));
  const valor = new Map<string, 0 | 1 | null>();
  const visitando = new Set<string>();
  const calc = (p: Peca): 0 | 1 | null => {
    if (valor.has(p.id)) return valor.get(p.id)!;
    if (visitando.has(p.id)) {
      if (tolerante) return null;
      throw new ErroCircuito(`"${p.id}" faz parte de um laço (a saída volta para a própria entrada): aqui os circuitos são combinacionais`);
    }
    visitando.add(p.id);
    let v: 0 | 1 | null;
    if (p.tipo === 'entrada') v = entradas[p.id] ? 1 : 0;
    else {
      const ins = p.ligacoes.map((l, k) => {
        if (l === null) {
          if (tolerante) return null;
          throw new ErroCircuito(p.tipo === 'saida' ? `a saída ${p.id} não está ligada` : `a porta ${p.id} (${p.tipo}) tem a entrada ${k + 1} solta`);
        }
        return calc(por.get(l)!);
      });
      if (ins.some((x) => x === null)) v = null;
      else v = p.tipo === 'saida' ? ins[0]! : (OPERACAO[p.tipo](ins[0]!, ins[1] ?? 0) as 0 | 1);
    }
    visitando.delete(p.id);
    valor.set(p.id, v);
    return v;
  };
  c.pecas.forEach(calc);
  return valor;
}

/** Tabela-verdade das saídas pedidas, na ordem das entradas pedidas (a primeira é o bit mais significativo). */
export function tabelaDoCircuito(c: Circuito, entradas: string[], saidas: string[]): Record<string, (0 | 1)[]> {
  for (const e of entradas) if (!c.pecas.some((p) => p.tipo === 'entrada' && p.id === e)) throw new ErroCircuito(`falta a entrada ${e}`);
  for (const s of saidas) if (!c.pecas.some((p) => p.tipo === 'saida' && p.id === s)) throw new ErroCircuito(`falta a saída ${s}`);
  const n = entradas.length;
  const t: Record<string, (0 | 1)[]> = Object.fromEntries(saidas.map((s) => [s, []]));
  for (let m = 0; m < 1 << n; m++) {
    const v = avaliarCircuito(c, Object.fromEntries(entradas.map((e, i) => [e, (m >> (n - 1 - i)) & 1])));
    for (const s of saidas) t[s]!.push(v.get(s) as 0 | 1);
  }
  return t;
}

/** Expressão de cada peça (para mostrar "S = (A·B)'" embaixo do desenho). */
export function expressaoDe(c: Circuito, id: string): string {
  const por = new Map(c.pecas.map((p) => [p.id, p]));
  const exp = (pid: string | null, prof: number): string => {
    if (pid === null) return '?';
    const p = por.get(pid);
    if (!p || prof > 30) return '?';
    if (p.tipo === 'entrada') return p.id;
    if (p.tipo === 'saida') return exp(p.ligacoes[0]!, prof + 1);
    const [a, b] = p.ligacoes.map((l) => exp(l, prof + 1));
    const simples = (s: string) => /^[\w]+'?$/.test(s);
    const par = (s: string) => (simples(s) ? s : `(${s})`);
    switch (p.tipo) {
      case 'not': return `${par(a!)}'`;
      case 'and': return `${par(a!)}·${par(b!)}`;
      case 'or': return `${a} + ${b}`;
      case 'xor': return `${par(a!)} ⊕ ${par(b!)}`;
      case 'nand': return `(${par(a!)}·${par(b!)})'`;
      case 'nor': return `(${a} + ${b})'`;
      case 'xnor': return `(${par(a!)} ⊕ ${par(b!)})'`;
    }
  };
  return exp(id, 0);
}
