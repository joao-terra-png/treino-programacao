// Trilhas planejadas (docs/ESPECIFICACAO.md). "fase" = fase do roadmap em que a trilha chega.
export interface TrilhaInfo {
  id: string;
  titulo: string;
  descricao: string;
  fase: number;
  /** Nome curto (barra de tarefas, mapa) e sigla do azulejo; a cor é o token --linha-<id>. */
  curto: string;
  sigla: string;
}

export const TRILHAS: TrilhaInfo[] = [
  { id: 'python', titulo: 'Python', descricao: 'Da sintaxe às classes, com exercícios corrigidos na hora.', fase: 1, curto: 'Python', sigla: 'Py' },
  { id: 'csharp', titulo: 'C#', descricao: 'Tipos, coleções, orientação a objetos e LINQ.', fase: 2, curto: 'C#', sigla: 'C#' },
  { id: 'problemas', titulo: 'Problemas gerais', descricao: 'Entrada e saída padrão, na linguagem que você escolher.', fase: 3, curto: 'Problemas', sigla: 'P' },
  { id: 'logica', titulo: 'Lógica de Programação', descricao: 'Fluxogramas, teste de mesa e tabelas-verdade.', fase: 4, curto: 'Lógica', sigla: 'L' },
  { id: 'c', titulo: 'C', descricao: 'Ponteiros, memória e structs, com visualização da memória.', fase: 5, curto: 'C', sigla: 'C' },
  { id: 'aed', titulo: 'Algoritmos e Estruturas de Dados', descricao: 'Complexidade, estruturas, ordenação, árvores, grafos e PD.', fase: 5, curto: 'AED', sigla: 'AED' },
  { id: 'web', titulo: 'Web', descricao: 'HTML, CSS, JavaScript, back-end simulado e SQL.', fase: 9, curto: 'Web', sigla: 'W' },
  { id: 'git', titulo: 'Git e GitHub', descricao: 'Terminal com git de verdade e grafo de commits ao vivo.', fase: 10, curto: 'Git', sigla: 'Git' },
  { id: 'aoc', titulo: 'Arquitetura e Organização de Computadores', descricao: 'Dados, lógica digital, Verilog na DE0-CV e RISC-V.', fase: 12, curto: 'AOC', sigla: 'AOC' },
  { id: 'eletronica', titulo: 'Eletrônica, Arduino e Robótica', descricao: 'Circuitos, sketches simulados e robô 2D.', fase: 15, curto: 'Eletrônica', sigla: 'E' },
];

/** Ordem de estudo sugerida (mapa, barra de tarefas): a lógica primeiro, os problemas gerais por último. */
export const ORDEM_DE_ESTUDO = ['logica', 'python', 'csharp', 'c', 'aed', 'aoc', 'eletronica', 'web', 'git', 'problemas'];
