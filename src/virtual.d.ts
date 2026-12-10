// Módulo gerado no build pelo plugin indiceConteudo (vite.config.ts).
declare module 'virtual:indice-conteudo' {
  const indice: {
    /** id da trilha → título e tópicos; cada exercício é [id, título]. */
    trilhas: Record<string, { titulo: string; topicos: { id: string; titulo: string; exercicios: [string, string][] }[] }>;
    /** [id, título, primeira tag] */
    problemas: [string, string, string][];
  };
  export default indice;
}

// sql.js não traz tipos: só a função que inicia o SQLite (o resto está em src/runners/sql-nucleo.ts).
declare module 'sql.js' {
  const iniciar: (opcoes?: { locateFile?: (arquivo: string) => string }) => Promise<import('./runners/sql-nucleo').SqlJs>;
  export default iniciar;
}
