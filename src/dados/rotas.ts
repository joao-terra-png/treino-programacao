// Rotas das páginas a partir dos dados guardados (progresso, submissões). Sem dependências: a tela
// inicial e as estatísticas usam sem puxar o conteúdo.

/** Trilha "virtual" dos problemas gerais (não tem trilha.json; o tópico é a primeira tag). */
export const TRILHA_PROBLEMAS = 'problemas';

export function rotaDaTrilha(trilha: string): string {
  return trilha === TRILHA_PROBLEMAS ? '/problemas' : `/trilha/${trilha}`;
}

export function rotaDoExercicio(l: { trilha: string; topico: string; exercicioId: string }): string {
  return l.trilha === TRILHA_PROBLEMAS ? `/problemas/${l.exercicioId}` : `/trilha/${l.trilha}/${l.topico}/${l.exercicioId}`;
}
