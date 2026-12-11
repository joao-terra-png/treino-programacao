// Máquinas de estados finitos (Moore e Mealy): o modelo que o diagrama e a tabela editam, o texto que vira
// rascunho/submissão/solução, a simulação e a comparação de comportamento (a correção). Sem DOM.
//
// Texto:
//   moore                 (ou mealy)
//   entradas 0 1
//   estado A 0 @ 80,60    (na Moore, a saída do estado; na Mealy, só o nome; "@ x,y" é opcional)
//   estado B 1
//   inicio A
//   A 0 -> A              (na Mealy: "A 1 -> B / 1", a saída da transição)
//   A 1 -> B

export interface Estado { nome: string; saida: string; x: number; y: number }
export interface Transicao { de: string; entrada: string; para: string; saida: string }

export interface Maquina {
  tipo: 'moore' | 'mealy';
  entradas: string[];
  estados: Estado[];
  inicio: string;
  transicoes: Transicao[];
}

export class ErroFsm extends Error {}

const SIMBOLO = /^[\w.-]+$/;

export function lerFsm(texto: string): Maquina {
  const m: Maquina = { tipo: 'moore', entradas: [], estados: [], inicio: '', transicoes: [] };
  const semPos: Estado[] = [];
  texto.split('\n').forEach((bruta, i) => {
    const l = bruta.replace(/#.*$/, '').trim();
    if (!l) return;
    const erro = (msg: string) => new ErroFsm(`linha ${i + 1}: ${msg}`);
    let r: RegExpExecArray | null;
    if (/^(moore|mealy)$/i.test(l)) m.tipo = l.toLowerCase() as 'moore' | 'mealy';
    else if ((r = /^entradas\s+(.+)$/i.exec(l))) m.entradas = r[1]!.split(/\s+/);
    else if ((r = /^inicio\s+(\S+)$/i.exec(l))) m.inicio = r[1]!;
    else if ((r = /^estado\s+(\S+)(?:\s+([^@\s]+))?\s*(?:@\s*(-?[\d.]+)\s*[, ]\s*(-?[\d.]+))?$/i.exec(l))) {
      if (m.estados.some((e) => e.nome === r![1])) throw erro(`o estado ${r[1]} aparece duas vezes`);
      const e = { nome: r[1]!, saida: r[2] ?? '', x: Number(r[3] ?? 0), y: Number(r[4] ?? 0) };
      m.estados.push(e);
      if (r[3] === undefined) semPos.push(e);
    } else if ((r = /^(\S+)\s+(\S+)\s*->\s*(\S+)(?:\s*\/\s*(\S+))?$/.exec(l))) {
      m.transicoes.push({ de: r[1]!, entrada: r[2]!, para: r[3]!, saida: r[4] ?? '' });
    } else throw erro('use "moore", "entradas 0 1", "estado A 0", "inicio A" ou "A 1 -> B"');
  });
  for (const s of [...m.entradas, ...m.estados.map((e) => e.nome)]) if (!SIMBOLO.test(s)) throw new ErroFsm(`nome "${s}" inválido`);
  if (!m.entradas.length) throw new ErroFsm('faltou a linha "entradas" (ex.: "entradas 0 1")');
  if (!m.estados.length) throw new ErroFsm('a máquina não tem estados');
  if (!m.inicio) m.inicio = m.estados[0]!.nome;
  if (!m.estados.some((e) => e.nome === m.inicio)) throw new ErroFsm(`o estado inicial ${m.inicio} não existe`);
  for (const t of m.transicoes) {
    if (!m.estados.some((e) => e.nome === t.de)) throw new ErroFsm(`transição de ${t.de}, que não é um estado`);
    if (!m.estados.some((e) => e.nome === t.para)) throw new ErroFsm(`transição para ${t.para}, que não é um estado`);
    if (!m.entradas.includes(t.entrada)) throw new ErroFsm(`a entrada "${t.entrada}" não está na lista (${m.entradas.join(' ')})`);
  }
  posicionarEmCirculo(semPos, m.estados);
  return m;
}

/** Estados sem posição ficam num círculo (o diagrama tem 400 × 260). */
export function posicionarEmCirculo(quais: Estado[], todos: Estado[]) {
  const n = todos.length;
  todos.forEach((e, i) => {
    if (!quais.includes(e)) return;
    const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
    e.x = Math.round(200 + (n > 1 ? 140 : 0) * Math.cos(ang));
    e.y = Math.round(130 + (n > 1 ? 90 : 0) * Math.sin(ang));
  });
}

export function fsmParaTexto(m: Maquina): string {
  const linhas = [m.tipo, `entradas ${m.entradas.join(' ')}`];
  for (const e of m.estados) linhas.push(`estado ${e.nome}${m.tipo === 'moore' && e.saida ? ` ${e.saida}` : ''} @ ${Math.round(e.x)},${Math.round(e.y)}`);
  linhas.push(`inicio ${m.inicio}`);
  for (const t of m.transicoes) linhas.push(`${t.de} ${t.entrada} -> ${t.para}${m.tipo === 'mealy' && t.saida ? ` / ${t.saida}` : ''}`);
  return linhas.join('\n');
}

export const transicao = (m: Maquina, de: string, entrada: string) => m.transicoes.find((t) => t.de === de && t.entrada === entrada);

/** O que falta para a máquina estar completa (uma transição por estado e entrada, sem repetir). */
export function problemasDaFsm(m: Maquina): string[] {
  const p: string[] = [];
  for (const e of m.estados) {
    for (const x of m.entradas) {
      const n = m.transicoes.filter((t) => t.de === e.nome && t.entrada === x).length;
      if (n === 0) p.push(`falta a transição de ${e.nome} com a entrada ${x}`);
      if (n > 1) p.push(`${e.nome} tem ${n} transições com a entrada ${x} (a máquina precisa ser determinística)`);
    }
    if (m.tipo === 'moore' && !e.saida) p.push(`o estado ${e.nome} não tem saída`);
  }
  if (m.tipo === 'mealy') for (const t of m.transicoes) if (!t.saida) p.push(`a transição ${t.de} --${t.entrada}--> ${t.para} não tem saída`);
  return p;
}

/** Simula uma sequência de entradas: estados visitados e saídas (Moore: a do estado depois de cada entrada). */
export function simular(m: Maquina, entradas: string[]): { estados: string[]; saidas: string[] } {
  let atual = m.inicio;
  const estados = [atual];
  const saidas: string[] = [];
  for (const x of entradas) {
    const t = transicao(m, atual, x);
    if (!t) throw new ErroFsm(`falta a transição de ${atual} com a entrada ${x}`);
    saidas.push(m.tipo === 'mealy' ? t.saida : m.estados.find((e) => e.nome === t.para)!.saida);
    atual = t.para;
    estados.push(atual);
  }
  return { estados, saidas };
}

/**
 * Compara o comportamento (não os nomes nem o número de estados): busca em largura nos pares de estados.
 * Devolve a menor sequência de entradas em que as saídas diferem, ou null se as máquinas são equivalentes.
 */
export function diferencaDeComportamento(esperada: Maquina, obtida: Maquina): { entradas: string[]; esperado: string; obtido: string } | string | null {
  if (esperada.tipo !== obtida.tipo) return `a máquina precisa ser de ${esperada.tipo === 'moore' ? 'Moore' : 'Mealy'}`;
  const falta = esperada.entradas.find((x) => !obtida.entradas.includes(x));
  if (falta !== undefined) return `faltou a entrada "${falta}" na lista de entradas`;
  const saidaMoore = (mq: Maquina, s: string) => mq.estados.find((e) => e.nome === s)!.saida;
  if (esperada.tipo === 'moore' && saidaMoore(esperada, esperada.inicio) !== saidaMoore(obtida, obtida.inicio)) {
    return { entradas: [], esperado: saidaMoore(esperada, esperada.inicio), obtido: saidaMoore(obtida, obtida.inicio) };
  }
  const vistos = new Set<string>();
  const fila: [string, string, string[]][] = [[esperada.inicio, obtida.inicio, []]];
  while (fila.length) {
    const [a, b, caminho] = fila.shift()!;
    const chave = `${a}\0${b}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    for (const x of esperada.entradas) {
      const ta = transicao(esperada, a, x)!;
      const tb = transicao(obtida, b, x);
      const seq = [...caminho, x];
      if (!tb) return `falta a transição de ${b} com a entrada ${x}`;
      const sa = esperada.tipo === 'mealy' ? ta.saida : saidaMoore(esperada, ta.para);
      const sb = esperada.tipo === 'mealy' ? tb.saida : saidaMoore(obtida, tb.para);
      if (sa !== sb) return { entradas: seq, esperado: sa, obtido: sb };
      fila.push([ta.para, tb.para, seq]);
    }
  }
  return null;
}
