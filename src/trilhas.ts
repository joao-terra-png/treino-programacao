// Trilhas planejadas (docs/ESPECIFICACAO.md). "fase" = fase do roadmap em que a trilha chega.
export interface TrilhaInfo {
  id: string;
  titulo: string;
  descricao: string;
  fase: number;
}

export const TRILHAS: TrilhaInfo[] = [
  { id: 'python', titulo: 'Python', descricao: 'Da sintaxe às classes, com exercícios corrigidos na hora.', fase: 1 },
  { id: 'csharp', titulo: 'C#', descricao: 'Tipos, coleções, orientação a objetos e LINQ.', fase: 2 },
  { id: 'problemas-gerais', titulo: 'Problemas gerais', descricao: 'Entrada e saída padrão, na linguagem que você escolher.', fase: 3 },
  { id: 'logica', titulo: 'Lógica de Programação', descricao: 'Fluxogramas, teste de mesa e tabelas-verdade.', fase: 4 },
  { id: 'c', titulo: 'C', descricao: 'Ponteiros, memória e structs, com visualização da memória.', fase: 5 },
  { id: 'aed', titulo: 'Algoritmos e Estruturas de Dados', descricao: 'Complexidade, estruturas, ordenação, árvores, grafos e PD.', fase: 5 },
  { id: 'web', titulo: 'Web', descricao: 'HTML, CSS, JavaScript, back-end simulado e SQL.', fase: 9 },
  { id: 'git', titulo: 'Git e GitHub', descricao: 'Terminal com git de verdade e grafo de commits ao vivo.', fase: 10 },
  { id: 'aoc', titulo: 'Arquitetura e Organização de Computadores', descricao: 'Dados, lógica digital, Verilog na DE0-CV e RISC-V.', fase: 12 },
  { id: 'eletronica', titulo: 'Eletrônica, Arduino e Robótica', descricao: 'Circuitos, sketches simulados e robô 2D.', fase: 15 },
];
