// Preferências da interface (tema, papel de parede, sons e editor), salvas no localStorage.
// O tema também é aplicado pelo script do index.html antes do primeiro desenho (sem piscar).
import { useSyncExternalStore } from 'react';

export type Tema = 'auto' | 'aero' | 'noite' | 'basico';

export interface Config {
  tema: Tema;
  /** id de FUNDOS */
  fundo: string;
  sons: boolean;
  volume: number;
  /** Cores do código (editor e blocos de código); "aero" segue o tema do site. */
  editorTema: TemaCodigo;
  editorFonte: FonteCodigo;
  /** px */
  editorTamanho: number;
  editorAlturaLinha: number;
  /** Espaços por nível de indentação (o pseudocódigo usa sempre 3, como no VisuAlg). */
  editorTab: 2 | 4;
  editorQuebra: boolean;
  /** Botão de mudo do player das visualizações. */
  visMudo: boolean;
  /** Modo Carreira (Fase 18): opcional; desligado, nada dele aparece na moldura. */
  carreira: boolean;
}

export type TemaCodigo = 'aero' | 'one-dark' | 'github-claro';
export type FonteCodigo = 'sistema' | 'jetbrains-mono' | 'fira-code' | 'cascadia-code';

export const TEMAS_CODIGO: { id: TemaCodigo; nome: string; descricao: string }[] = [
  { id: 'aero', nome: 'Aero', descricao: 'Segue o tema do site (claro no Aero, escuro no Aero Noite).' },
  { id: 'one-dark', nome: 'One Dark', descricao: 'Escuro, com cores suaves.' },
  { id: 'github-claro', nome: 'GitHub Claro', descricao: 'Claro, com o vermelho e o azul do GitHub.' },
];

export const FONTES_CODIGO: { id: FonteCodigo; nome: string; descricao: string; familia: string }[] = [
  { id: 'sistema', nome: 'Consolas', descricao: 'A do sistema (Consolas no Windows).', familia: '' },
  { id: 'jetbrains-mono', nome: 'JetBrains Mono', descricao: 'Letras altas e bem diferentes entre si.', familia: "'JetBrains Mono'" },
  { id: 'fira-code', nome: 'Fira Code', descricao: 'Com ligaduras: >= vira ≥ e != vira ≠ (só o desenho muda).', familia: "'Fira Code'" },
  { id: 'cascadia-code', nome: 'Cascadia Code', descricao: 'A do Terminal do Windows.', familia: "'Cascadia Code'" },
];

export const TEMAS: { id: Tema; nome: string; descricao: string }[] = [
  { id: 'auto', nome: 'Automático', descricao: 'Aero de dia, Aero Noite quando o sistema está no modo escuro.' },
  { id: 'aero', nome: 'Aero', descricao: 'Vidro azul-claro e conteúdo branco.' },
  { id: 'noite', nome: 'Aero Noite', descricao: 'Vidro fumê e conteúdo escuro.' },
  { id: 'basico', nome: 'Aero Básico', descricao: 'Sem transparência nem desfoque: mais leve e com mais contraste.' },
];

export const FUNDOS: { id: string; nome: string }[] = [
  { id: 'padrao', nome: 'Do tema' },
  { id: 'aurora', nome: 'Aurora' },
  { id: 'ceu-e-grama', nome: 'Céu e grama' },
  { id: 'gotas', nome: 'Gotas' },
  { id: 'aquario', nome: 'Aquário' },
  { id: 'orbes', nome: 'Orbes' },
  { id: 'aurora-noite', nome: 'Aurora noturna' },
  { id: 'cidade-noite', nome: 'Cidade à noite' },
  { id: 'nenhum', nome: 'Só o degradê' },
];

const PADRAO: Config = {
  tema: 'auto', fundo: 'padrao', sons: false, volume: 0.6,
  editorTema: 'aero', editorFonte: 'sistema', editorTamanho: 14, editorAlturaLinha: 1.55, editorTab: 4, editorQuebra: false,
  visMudo: false, carreira: false,
};

function ler(): Config {
  try {
    const salvo = localStorage.getItem('config');
    if (salvo) return { ...PADRAO, ...(JSON.parse(salvo) as Partial<Config>) };
    // Antes da Fase 7 só o tema era salvo, como "claro" ou "escuro".
    const antigo = localStorage.getItem('tema');
    if (antigo) return { ...PADRAO, tema: antigo === 'escuro' ? 'noite' : 'aero' };
  } catch { /* modo privado ou JSON estragado: padrão */ }
  return PADRAO;
}

let atual = ler();
const ouvintes = new Set<() => void>();

export function lerConfig(): Config {
  return atual;
}

const escuro = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
escuro?.addEventListener('change', () => { if (atual.tema === 'auto') aplicarConfig(); });

export function aplicarConfig(c: Config = atual) {
  const raiz = document.documentElement;
  // Automático vira "aero" ou "noite" aqui, assim o CSS não repete o tema escuro numa media query.
  raiz.dataset.tema = c.tema === 'auto' ? (escuro?.matches ? 'noite' : 'aero') : c.tema;
  // "padrao" deixa o papel de parede do tema (tokens.css); os outros sobrescrevem as variáveis.
  for (const [v, sufixo] of [['--papel', ''], ['--papel-celular', '-celular']] as const) {
    if (c.fundo === 'padrao') raiz.style.removeProperty(v);
    else raiz.style.setProperty(v, c.fundo === 'nenhum' ? 'none' : `url("${import.meta.env.BASE_URL}fundos/${c.fundo}${sufixo}.webp")`);
  }
  // Código: as cores trocam por atributo (tokens.css); fonte, tamanho e altura da linha por variáveis.
  raiz.dataset.temaCodigo = c.editorTema;
  const fonte = FONTES_CODIGO.find((f) => f.id === c.editorFonte);
  if (fonte?.familia) raiz.style.setProperty('--fonte-codigo', `${fonte.familia}, Consolas, monospace`);
  else raiz.style.removeProperty('--fonte-codigo');
  // Ligaduras só quando o aluno escolhe a Fira Code (decisão 23: desligadas por padrão).
  raiz.classList.toggle('ligaduras', c.editorFonte === 'fira-code');
  raiz.style.setProperty('--editor-tamanho', `${c.editorTamanho}px`);
  raiz.style.setProperty('--editor-altura-linha', String(c.editorAlturaLinha));
}

export function mudarConfig(mudanca: Partial<Config>) {
  atual = { ...atual, ...mudanca };
  try {
    localStorage.setItem('config', JSON.stringify(atual));
    localStorage.removeItem('tema');
  } catch { /* modo privado: vale só nesta visita */ }
  aplicarConfig();
  for (const f of ouvintes) f();
}

function assinar(f: () => void) {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

export function useConfig(): Config {
  return useSyncExternalStore(assinar, lerConfig);
}
