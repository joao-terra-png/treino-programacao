// Validação estrutural de todo o conteúdo (schema + regras entre arquivos), sem executar nada.
// Usada pelo teste do schema (arquivos via import.meta.glob) e pelo validador do CI (via fs).
import {
  ArquivoChamadosSchema, ArquivoExerciciosSchema, LINGUAGENS, TrilhaSchema, formatarErroZod, idDoTopico,
  type Chamado, type Exercicio, type TopicoInfo, type TrilhaConteudo,
} from './schema.ts';
import { lerTeoria, type BlocoTeoria } from './teoria.ts';

/** Mínimo de exercícios por tópico (docs/ESPECIFICACAO.md, "Conteúdo inicial das linguagens"). */
export const MIN_EXERCICIOS = 4;
/** Mínimo de problemas gerais (mesma seção da especificação). */
export const MIN_PROBLEMAS = 15;
/** Linguagens que todo problema geral precisa aceitar. */
export const LINGUAGENS_PROBLEMAS = ['python', 'c', 'cpp', 'csharp'] as const satisfies readonly (typeof LINGUAGENS)[number][];
/** Onde ficam os problemas gerais. */
export const CAMINHO_PROBLEMAS = 'content/problemas/problemas.json';
/** Onde ficam os chamados do Modo Carreira. */
export const CAMINHO_CHAMADOS = 'content/carreira/chamados.json';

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

export interface EstruturaValidada {
  trilhas: TrilhaValidada[];
  /** Problemas gerais (vazio se o arquivo não foi passado ou é inválido). */
  problemas: Exercicio[];
  /** Chamados do Modo Carreira (vazio se o arquivo não foi passado ou é inválido). */
  chamados: Chamado[];
  erros: string[];
}

/**
 * Valida as trilhas e, se passado, o arquivo dos problemas gerais (JSON já lido, ainda sem validar).
 * Os ids de exercício precisam ser únicos no site todo (são a chave do progresso).
 */
export function validarEstrutura(brutas: TrilhaBruta[], problemasBrutos?: unknown, chamadosBrutos?: unknown): EstruturaValidada {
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
      if (info.guia) {
        if (arquivos.exercicios !== undefined) erros.push(`${caminho}/exercicios.json: um guia ("guia": true) não tem exercícios`);
      } else if (arquivos.exercicios === undefined) erros.push(`${caminho}/exercicios.json: arquivo não encontrado`);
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

  let problemas: Exercicio[] = [];
  if (problemasBrutos !== undefined) {
    const r = ArquivoExerciciosSchema.safeParse(problemasBrutos);
    if (!r.success) erros.push(`${CAMINHO_PROBLEMAS}:\n${formatarErroZod(r.error)}`);
    else {
      problemas = r.data.exercicios;
      if (problemas.length < MIN_PROBLEMAS) erros.push(`${CAMINHO_PROBLEMAS}: só ${problemas.length} problemas (mínimo ${MIN_PROBLEMAS})`);
      for (const p of problemas) {
        const outro = idsExercicios.get(p.id);
        if (outro) erros.push(`${CAMINHO_PROBLEMAS}: id "${p.id}" repetido (já usado em ${outro})`);
        idsExercicios.set(p.id, CAMINHO_PROBLEMAS);
        if (!p.tags.length) erros.push(`${CAMINHO_PROBLEMAS}: "${p.id}" precisa de pelo menos uma tag`);
        // "Resolvidos na linguagem que eu escolher": todo problema aceita as linguagens de programação
        // (o pseudocódigo é opcional) e é corrigido pela saída.
        if (p.correcao !== 'saida') erros.push(`${CAMINHO_PROBLEMAS}: "${p.id}" precisa ter correção pela saída`);
        const faltam = LINGUAGENS_PROBLEMAS.filter((l) => !p.linguagens.includes(l));
        if (faltam.length) erros.push(`${CAMINHO_PROBLEMAS}: "${p.id}" precisa aceitar todas as linguagens (faltam ${faltam.join(', ')})`);
      }
    }
  }
  let chamados: Chamado[] = [];
  if (chamadosBrutos !== undefined) {
    const r = ArquivoChamadosSchema.safeParse(chamadosBrutos);
    if (!r.success) erros.push(`${CAMINHO_CHAMADOS}:\n${formatarErroZod(r.error)}`);
    else {
      chamados = r.data.chamados;
      // Um chamado por problema: o chamado é o problema (mesmo progresso), dois seriam o mesmo serviço.
      const ids = new Set<string>();
      const usados = new Set<string>();
      for (const c of chamados) {
        if (ids.has(c.id)) erros.push(`${CAMINHO_CHAMADOS}: id "${c.id}" repetido`);
        ids.add(c.id);
        if (!problemas.some((p) => p.id === c.problema)) erros.push(`${CAMINHO_CHAMADOS}: "${c.id}" aponta para o problema "${c.problema}", que não existe`);
        if (usados.has(c.problema)) erros.push(`${CAMINHO_CHAMADOS}: o problema "${c.problema}" está em mais de um chamado`);
        usados.add(c.problema);
      }
    }
  }
  return { trilhas, problemas, chamados, erros };
}
