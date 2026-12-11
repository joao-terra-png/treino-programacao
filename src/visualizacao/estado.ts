// Exercícios "qual o estado depois de…?" (correcao: "estado"): a resposta sai do gerador da visualização,
// no primeiro passo com o marco pedido. Puro: usado pela tela, pelos testes e pelo validador.
import { todosOsPassos, type Desenho, type Entrada, type Passo, type Visualizacao } from './tipos.ts';

export interface PerguntaEstado {
  /** Marco do gerador (ex.: "passada 2"); o schema exige nos exercícios de estado. */
  marco?: string | undefined;
  /** Em vez do desenho, o valor de uma variável do passo (ex.: "meio"). */
  campo?: string;
  /** Qual desenho do passo (padrão: o primeiro vetor, lista, pilha ou fila). */
  desenho?: number;
  /** Texto da pergunta (padrão: "Depois de <marco>"). */
  texto?: string;
}

/** Valores de um desenho como lista de textos (vetor, lista sem o sentinela, pilha da base ao topo, fila, árvore em pré-ordem). */
export function valoresDoDesenho(d: Desenho): string[] | null {
  switch (d.tipo) {
    case 'vetor': return d.valores.map(String);
    case 'lista': return d.nos.filter((_, i) => !(d.sentinela && i === 0)).map((n) => n.valor);
    case 'pilha': return [...d.itens];
    case 'fila': return [...d.itens];
    case 'arvore': {
      // Pré-ordem (determina a forma de uma árvore de busca); na rubro-negra, com a cor: 10P 5V.
      const por = new Map(d.nos.map((n) => [n.id, n]));
      const r: string[] = [];
      const visita = (id: string | null) => {
        const n = id === null ? undefined : por.get(id);
        if (!n) return;
        const cor = n.cor === 'vermelho' ? 'V' : n.cor === 'preto' ? 'P' : '';
        r.push(...n.valor.split(/\s+/).filter(Boolean).map((v) => v + cor));
        n.filhos.forEach(visita);
      };
      d.raizes.forEach(visita);
      return r;
    }
    default: return null;
  }
}

function desenhoDaPergunta(p: Passo, q: PerguntaEstado): Desenho | undefined {
  if (q.desenho !== undefined) return p.desenhos[q.desenho];
  return p.desenhos.find((d) => valoresDoDesenho(d) !== null);
}

export interface RespostasEstado {
  /** Resposta certa de cada pergunta (lista de valores). */
  certas: string[][];
  rotulos: string[];
  /** Passo inicial (para mostrar o estado de partida no enunciado). */
  inicial: Passo;
  /** Índice do passo de cada marco (para abrir a visualização ali). */
  indices: number[];
}

export function respostasEstado(vis: Visualizacao, entrada: Entrada, perguntas: PerguntaEstado[]): RespostasEstado | { erro: string } {
  const passos = todosOsPassos(vis, entrada);
  const certas: string[][] = [];
  const rotulos: string[] = [];
  const indices: number[] = [];
  for (const q of perguntas) {
    if (!q.marco) return { erro: 'pergunta sem "marco"' };
    const i = passos.findIndex((p) => p.marco === q.marco);
    if (i < 0) {
      const existentes = [...new Set(passos.map((p) => p.marco).filter(Boolean))];
      return { erro: `marco "${q.marco}" não acontece com esta entrada (marcos: ${existentes.join(', ') || 'nenhum'})` };
    }
    const p = passos[i]!;
    if (q.campo !== undefined) {
      const v = p.variaveis?.[q.campo];
      if (v === undefined) return { erro: `no marco "${q.marco}" não há a variável "${q.campo}"` };
      certas.push([String(v)]);
      rotulos.push(q.texto ?? `Valor de ${q.campo} depois de: ${q.marco}`);
    } else {
      const d = desenhoDaPergunta(p, q);
      const vs = d ? valoresDoDesenho(d) : null;
      if (!vs) return { erro: `no marco "${q.marco}" não há vetor, lista, pilha, fila ou árvore${q.desenho !== undefined ? ` no desenho ${q.desenho}` : ''}` };
      certas.push(vs.filter((x) => x !== ''));
      rotulos.push(q.texto ?? `Depois de: ${q.marco}`);
    }
    indices.push(i);
  }
  return { certas, rotulos, inicial: passos[0]!, indices };
}

/** Separa a resposta do aluno em valores (espaços, vírgulas ou ponto e vírgula; setas da lista também). */
export function lerValores(texto: string): string[] {
  return texto.split(/[\s,;]+|→|->|⇄/).map((x) => x.trim()).filter(Boolean);
}

/** Certo se tiver os mesmos valores na mesma ordem (sem diferenciar maiúsculas; aspas ignoradas). */
export function compararEstado(certa: string[], resposta: string): boolean {
  const norm = (x: string) => x.replace(/^["']|["']$/g, '').toLowerCase();
  const r = lerValores(resposta).map(norm);
  return r.length === certa.length && certa.every((c, k) => norm(c) === r[k]);
}
