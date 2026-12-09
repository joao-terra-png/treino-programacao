// Consultas ao índice gerado no build (títulos e contagens, sem os testes).
import indice from 'virtual:indice-conteudo';

export { indice };

/** Total de exercícios de uma trilha ("problemas" = problemas gerais). */
export function totalDaTrilha(trilha: string): number {
  if (trilha === 'problemas') return indice.problemas.length;
  return indice.trilhas[trilha]?.topicos.reduce((n, t) => n + t.exercicios.length, 0) ?? 0;
}

export interface Resultado {
  rota: string;
  titulo: string;
  /** Onde fica (trilha ▶ tópico). */
  onde: string;
  trilha: string;
  tipo: 'trilha' | 'topico' | 'exercicio' | 'problema';
}

const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

let todos: (Resultado & { chave: string })[] | undefined;
function lista() {
  if (todos) return todos;
  todos = [];
  for (const [id, t] of Object.entries(indice.trilhas)) {
    todos.push({ rota: `/trilha/${id}`, titulo: t.titulo, onde: 'Trilha', trilha: id, tipo: 'trilha', chave: '' });
    for (const tp of t.topicos) {
      todos.push({ rota: `/trilha/${id}/${tp.id}`, titulo: tp.titulo, onde: t.titulo, trilha: id, tipo: 'topico', chave: '' });
      for (const [ex, titulo] of tp.exercicios)
        todos.push({ rota: `/trilha/${id}/${tp.id}/${ex}`, titulo, onde: `${t.titulo} ▸ ${tp.titulo}`, trilha: id, tipo: 'exercicio', chave: '' });
    }
  }
  for (const [id, titulo, tag] of indice.problemas)
    todos.push({ rota: `/problemas/${id}`, titulo, onde: `Problemas gerais${tag ? ` ▸ ${tag}` : ''}`, trilha: 'problemas', tipo: 'problema', chave: '' });
  for (const r of todos) r.chave = semAcento(`${r.titulo} ${r.onde}`);
  return todos;
}

/** Busca sem acento e por palavras (todas precisam aparecer); títulos que começam com a busca vêm antes. */
export function buscar(texto: string, limite = 8): Resultado[] {
  const palavras = semAcento(texto).split(/\s+/).filter(Boolean);
  if (!palavras.length) return [];
  const achados = lista().filter((r) => palavras.every((p) => r.chave.includes(p)));
  const peso = (r: Resultado) => (semAcento(r.titulo).startsWith(palavras[0]!) ? 0 : 1) + (r.tipo === 'exercicio' || r.tipo === 'problema' ? 0.5 : 0);
  return achados.sort((a, b) => peso(a) - peso(b)).slice(0, limite);
}
