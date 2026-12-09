// Preferências da interface (tema, papel de parede e sons), salvas no localStorage.
// O tema também é aplicado pelo script do index.html antes do primeiro desenho (sem piscar).
import { useSyncExternalStore } from 'react';

export type Tema = 'auto' | 'aero' | 'noite' | 'basico';

export interface Config {
  tema: Tema;
  /** id de FUNDOS */
  fundo: string;
  sons: boolean;
  volume: number;
}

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

const PADRAO: Config = { tema: 'auto', fundo: 'padrao', sons: false, volume: 0.6 };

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
