// Validação estrutural de todo o conteúdo (schema + regras entre arquivos), sem executar nada.
// Usada pelo teste do schema (arquivos via import.meta.glob) e pelo validador do CI (via fs).
import {
  ArquivoExerciciosSchema, TrilhaSchema, formatarErroZod, idDoTopico,
  type Exercicio, type TopicoInfo, type TrilhaConteudo,
} from './schema.ts';
import { lerTeoria, type BlocoTeoria } from './teoria.ts';

/** Mínimo de exercícios por tópico (docs/ESPECIFICACAO.md, "Conteúdo inicial das linguagens"). */
export const MIN_EXERCICIOS = 4;

/** Arquivos de uma trilha como lidos do disco (ainda sem validar). */
export interface TrilhaBruta {
  /** Nome da pasta da trilha (ex.: "python"). */
  id: string;
  /** Caminho para as mensagens (ex.: "content/linguagens/python"). */
  caminho: string;
  trilha: unknown;
  /** Subpastas da trilha, com os arquivos que existirem nelas. */
  pastas: Record<string, { teoria?: string; exercicios?: unknown }>;
}

export interface TopicoValidado {
  info: TopicoInfo;
  id: string;
  caminho: string;
  blocos: BlocoTeoria[];
  exercicios: Exercicio[];
}

export interface TrilhaValidada {
  id: string;
  caminho: string;
  trilha: TrilhaConteudo;
  topicos: TopicoValidado[];
}

export function validarEstrutura(brutas: TrilhaBruta[]): { trilhas: TrilhaValidada[]; erros: string[] } {
  const erros: string[] = [];
  const trilhas: TrilhaValidada[] = [];
  const idsExercicios = new Map<string, string>();

  for (const b of brutas) {
    const t = TrilhaSchema.safeParse(b.trilha);
    if (!t.success) {
      erros.push(`${b.caminho}/trilha.json:\n${formatarErroZod(t.error)}`);
      continue;
    }
    const validada: TrilhaValidada = { id: b.id, caminho: b.caminho, trilha: t.data, topicos: [] };
    const listadas = new Set(t.data.topicos.map((tp) => tp.pasta));
    for (const pasta of Object.keys(b.pastas)) {
      if (!listadas.has(pasta)) erros.push(`${b.caminho}/${pasta}: pasta não listada em trilha.json`);
    }
    const idsTopicos = new Set<string>();

    for (const info of t.data.topicos) {
      const caminho = `${b.caminho}/${info.pasta}`;
      const id = idDoTopico(info.pasta);
      if (idsTopicos.has(id)) erros.push(`${caminho}: outro tópico já usa o id "${id}"`);
      idsTopicos.add(id);
      const arquivos = b.pastas[info.pasta];
      if (!arquivos) { erros.push(`${caminho}: pasta não encontrada`); continue; }

      let blocos: BlocoTeoria[] = [];
      if (arquivos.teoria === undefined) erros.push(`${caminho}/teoria.md: arquivo não encontrado`);
      else {
        try { blocos = lerTeoria(arquivos.teoria, t.data.linguagem); }
        catch (e) { erros.push(`${caminho}/teoria.md: ${e instanceof Error ? e.message : String(e)}`); }
      }

      let exercicios: Exercicio[] = [];
      if (arquivos.exercicios === undefined) erros.push(`${caminho}/exercicios.json: arquivo não encontrado`);
      else {
        const r = ArquivoExerciciosSchema.safeParse(arquivos.exercicios);
        if (!r.success) erros.push(`${caminho}/exercicios.json:\n${formatarErroZod(r.error)}`);
        else {
          exercicios = r.data.exercicios;
          if (exercicios.length < MIN_EXERCICIOS) {
            erros.push(`${caminho}/exercicios.json: só ${exercicios.length} exercícios (mínimo ${MIN_EXERCICIOS})`);
          }
          if (new Set(exercicios.map((e) => e.dificuldade)).size < 2) {
            erros.push(`${caminho}/exercicios.json: varie a dificuldade (todos são "${exercicios[0]?.dificuldade}")`);
          }
          for (const ex of exercicios) {
            const outro = idsExercicios.get(ex.id);
            if (outro) erros.push(`${caminho}/exercicios.json: id "${ex.id}" repetido (já usado em ${outro})`);
            idsExercicios.set(ex.id, caminho);
          }
        }
      }
      validada.topicos.push({ info, id, caminho, blocos, exercicios });
    }
    trilhas.push(validada);
  }
  return { trilhas, erros };
}
