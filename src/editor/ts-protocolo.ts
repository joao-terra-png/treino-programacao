// Mensagens entre o editor e o worker do TypeScript (autocomplete da camada 2: JavaScript e o <script> do HTML).

/** Mesma versão do pacote npm (um teste confere): o worker baixa o compilador e os .d.ts do jsDelivr. */
export const TS_VERSAO = '6.0.3';
export const TS_BASE = `https://cdn.jsdelivr.net/npm/typescript@${TS_VERSAO}/lib/`;

interface Doc {
  codigo: string;
  /** HTML: só o conteúdo dos <script> conta (o resto vira espaço, com as mesmas posições). */
  html: boolean;
  modulos: Record<string, string>;
}

export type PedidoTs =
  | (Doc & { id: number; tipo: 'completar'; pos: number })
  | (Doc & { id: number; tipo: 'detalhe'; pos: number; nome: string })
  | (Doc & { id: number; tipo: 'info'; pos: number })
  | (Doc & { id: number; tipo: 'erros' });

export interface SugestaoTs { nome: string; tipo: string; ordem: string }
export interface DetalheTs { assinatura: string; doc: string }
export interface InfoTs extends DetalheTs { ini: number; fim: number }
export interface ErroTs { ini: number; fim: number; mensagem: string; aviso: boolean }

export type RespostaTs =
  | { id: number; ok: true; valor: SugestaoTs[] | DetalheTs | InfoTs | ErroTs[] | null }
  | { id: number; ok: false; erro: string };
