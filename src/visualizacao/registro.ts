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

export const VISUALIZACOES: Visualizacao[] = [maiorElemento, buscaLinear, tabuada, inverterComPilha, filaDeAtendimento, bubbleSort];

export const VISUALIZACAO = new Map(VISUALIZACOES.map((v) => [v.id, v]));
