// Cliente do modo embutido do simulador DE0-CV (protocolo "de0: 1", docs/EMBED.md do simulador): comandos por
// postMessage para o iframe, respostas casadas pelo id, eventos (ready, sintese, console) para quem escutar.
// O simulador só aceita a página-mãe de origens da lista dele (joao-terra-png.github.io, localhost, 127.0.0.1).
import { ORIGEM_SIMULADOR } from './link';
import type { ResultadoCorrecao } from '../conteudo/correcao';
import { arquivosDoCodigo, paraSimulador, resultadoDosVetores, resultadoSemCircuito, type RespostaCarregar, type RespostaVetores, type Vetor } from './correcao';

export { arquivosDoCodigo };

export interface Mensagem { de0: 1; type: string; id?: string; ok?: boolean; erro?: string; [campo: string]: unknown }

export class SimuladorDe0 {
  private seq = 0;
  private pendentes = new Map<string, (m: Mensagem) => void>();
  private ouvintes = new Set<(m: Mensagem) => void>();
  private aoPronto!: () => void;
  /** Resolve no evento "ready" (o simulador carregou e aceita comandos). */
  pronto = new Promise<void>((res) => { this.aoPronto = res; });

  constructor(private frame: HTMLIFrameElement) {
    window.addEventListener('message', this.aoMensagem);
  }

  private aoMensagem = (ev: MessageEvent) => {
    if (ev.source !== this.frame.contentWindow || ev.origin !== ORIGEM_SIMULADOR) return;
    const m = ev.data as Mensagem | null;
    if (!m || m.de0 !== 1) return;
    if (m.id !== undefined) {
      this.pendentes.get(m.id)?.(m);
      this.pendentes.delete(m.id);
      return;
    }
    if (m.type === 'ready') this.aoPronto();
    for (const f of this.ouvintes) f(m);
  };

  /** Escuta os eventos (sintese, console, arquivoAlterado…); devolve a função que para de escutar. */
  aoEvento(f: (m: Mensagem) => void): () => void {
    this.ouvintes.add(f);
    return () => this.ouvintes.delete(f);
  }

  /** Manda um comando e espera a resposta (os comandos rodam em ordem, um de cada vez, no simulador). */
  async comando<T extends Mensagem = Mensagem>(type: string, args: Record<string, unknown> = {}): Promise<T> {
    await this.pronto;
    const id = `lc${++this.seq}`;
    return new Promise<T>((resolve) => {
      this.pendentes.set(id, (m) => resolve(m as T));
      this.frame.contentWindow?.postMessage({ de0: 1, id, type, ...args }, ORIGEM_SIMULADOR);
    });
  }

  destruir() {
    window.removeEventListener('message', this.aoMensagem);
    this.pendentes.clear();
    this.ouvintes.clear();
  }
}

/** Carrega o projeto na placa (sintetiza) e, se `executar`, deixa rodando em tempo real. */
export function carregarNaPlaca(c: SimuladorDe0, codigo: string, nome: string, executar: boolean): Promise<RespostaCarregar & Mensagem> {
  return c.comando<RespostaCarregar & Mensagem>('carregarProjeto', { arquivos: arquivosDoCodigo(codigo), top: 'top', nome, executar });
}

/** Correção "verilog": sintetiza e roda os vetores na placa. */
export async function corrigirNaPlaca(c: SimuladorDe0, codigo: string, nome: string, vetores: Vetor[]): Promise<ResultadoCorrecao> {
  const t0 = performance.now();
  const r = await carregarNaPlaca(c, codigo, nome, false);
  if (!r.ok) return resultadoSemCircuito(vetores, { mensagem: r.erro ?? 'O simulador recusou o projeto.' });
  if (!r.sintetizado) return resultadoSemCircuito(vetores, { erros: r.erros ?? [] });
  const v = await c.comando<RespostaVetores & Mensagem>('rodarVetores', { reiniciar: true, vetores: vetores.map(paraSimulador) });
  return resultadoDosVetores(vetores, v, Math.round(performance.now() - t0));
}
