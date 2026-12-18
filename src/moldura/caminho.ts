// Caminho mostrado na barra de endereço da janela, a partir da rota e do índice do conteúdo.
import { indice } from '../conteudo/indice-conteudo';

export interface Segmento {
  rotulo: string;
  rota: string;
}

const FIXAS: Record<string, string> = {
  problemas: 'Problemas gerais', estatisticas: 'Estatísticas', visualizacoes: 'Visualizações',
  laboratorio: 'Laboratório', configuracoes: 'Configurações', historico: 'Estatísticas', git: 'Guia de Git', riscv: 'Simulador RISC-V',
  processador: 'Processador e memória',
  circuitos: 'Simulador de circuitos',
  arduino: 'Arduino',
  robotica: 'Robótica',
  carreira: 'Modo Carreira',
};

export function caminhoDe(pathname: string): Segmento[] {
  const partes = pathname.split('/').filter(Boolean).map(decodeURIComponent);
  const [raiz, a, b, c] = partes;
  if (!raiz) return [{ rotulo: 'Início', rota: '/' }];
  if (raiz === 'trilha' && a) {
    const t = indice.trilhas[a];
    const seg: Segmento[] = [{ rotulo: t?.titulo ?? a, rota: `/trilha/${a}` }];
    const tp = t?.topicos.find((x) => x.id === b);
    if (b) seg.push({ rotulo: tp?.titulo ?? b, rota: `/trilha/${a}/${b}` });
    if (c) seg.push({ rotulo: tp?.exercicios.find(([id]) => id === c)?.[1] ?? c, rota: `/trilha/${a}/${b}/${c}` });
    return seg;
  }
  const primeiro = { rotulo: FIXAS[raiz] ?? raiz, rota: raiz === 'historico' ? '/estatisticas' : `/${raiz}` };
  if (!a) return [primeiro];
  if (raiz === 'carreira') {
    const seg = [primeiro, { rotulo: 'Chamado', rota: `/carreira/${a}` }];
    return b ? [...seg, { rotulo: 'Atendimento', rota: pathname }] : seg;
  }
  if (raiz === 'problemas') return [primeiro, { rotulo: indice.problemas.find(([id]) => id === a)?.[1] ?? a, rota: pathname }];
  return [primeiro, { rotulo: raiz === 'historico' ? 'Histórico' : 'Visualização', rota: pathname }];
}
