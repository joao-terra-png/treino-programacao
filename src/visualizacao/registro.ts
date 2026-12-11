// Todas as visualizações de algoritmos, pelo id usado em ":::visualizar <id>" e em #/visualizacoes/<id>.
// Para criar uma, escreva o gerador em algoritmos/ (veja o README, "Adicionar uma visualização") e
// acrescente aqui.
import type { Visualizacao } from './tipos.ts';
import { maiorElemento } from './algoritmos/maior-elemento.ts';
import { buscaLinear } from './algoritmos/busca-linear.ts';
import { bubbleSort } from './algoritmos/bubble-sort.ts';
import { inverterComPilha } from './algoritmos/inverter-com-pilha.ts';
import { filaDeAtendimento } from './algoritmos/fila-de-atendimento.ts';
import { tabuada } from './algoritmos/tabuada.ts';
import { VISUALIZACOES_MEMORIA } from './algoritmos/memoria-c.ts';
import { VISUALIZACOES_ORDENACAO } from './algoritmos/ordenacao.ts';
import { VISUALIZACOES_LINEARES } from './algoritmos/lineares.ts';
import { buscaBinaria } from './algoritmos/busca-binaria.ts';
import { VISUALIZACOES_RECURSAO } from './algoritmos/recursao.ts';
import { VISUALIZACOES_HASHING } from './algoritmos/hashing.ts';
import { VISUALIZACOES_ARVORES } from './algoritmos/arvores.ts';
import { VISUALIZACOES_GRAFOS } from './algoritmos/grafos.ts';
import { VISUALIZACOES_TECNICAS } from './algoritmos/tecnicas.ts';
import { VISUALIZACOES_SEQUENCIAIS } from './algoritmos/sequenciais.ts';

export const VISUALIZACOES: Visualizacao[] = [
  maiorElemento, buscaLinear, tabuada, inverterComPilha, filaDeAtendimento,
  buscaBinaria, bubbleSort, ...VISUALIZACOES_ORDENACAO, ...VISUALIZACOES_LINEARES, ...VISUALIZACOES_MEMORIA,
  ...VISUALIZACOES_RECURSAO, ...VISUALIZACOES_HASHING, ...VISUALIZACOES_ARVORES, ...VISUALIZACOES_GRAFOS, ...VISUALIZACOES_TECNICAS,
  ...VISUALIZACOES_SEQUENCIAIS,
];

export const VISUALIZACAO = new Map(VISUALIZACOES.map((v) => [v.id, v]));

/** Ordenações por comparação que podem correr lado a lado (mesma entrada: 1 a 99). */
export const CORREDORES = ['bubble-sort', 'selection-sort', 'insertion-sort', 'shell-sort', 'merge-sort', 'quick-sort', 'heap-sort'];
