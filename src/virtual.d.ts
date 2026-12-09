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
