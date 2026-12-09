// Sons do tema Aero, sintetizados na hora com Web Audio: nenhum arquivo de áudio (nada a baixar nem a licenciar)
// e nada copiado do Windows. Timbre de "vidro": sinos com parciais inarmônicos e um eco curto.

export type Som = 'aceito' | 'concluido' | 'erro' | 'aviso' | 'notificacao' | 'dica' | 'clique' | 'abrir';

export const SONS: { id: Som; nome: string; quando: string }[] = [
  { id: 'aceito', nome: 'Aceito', quando: 'a solução passou em todos os testes' },
  { id: 'concluido', nome: 'Tópico concluído', quando: 'o último exercício de um tópico foi resolvido' },
  { id: 'erro', nome: 'Erro', quando: 'resposta errada, erro de compilação ou de execução' },
  { id: 'aviso', nome: 'Aviso', quando: 'tempo esgotado ou algo que precisa de atenção' },
  { id: 'notificacao', nome: 'Notificação', quando: 'um balão aparece (revisão do dia, progresso salvo)' },
  { id: 'dica', nome: 'Dica', quando: 'uma dica ou a resposta é revelada' },
  { id: 'clique', nome: 'Clique', quando: 'navegar entre páginas (bem baixinho)' },
  { id: 'abrir', nome: 'Abertura', quando: 'a primeira visita do dia' },
];

const SEMITOM: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Frequência de uma nota como "A4" ou "C#6" (lá 4 = 440 Hz). */
export function nota(n: string): number {
  const m = /^([A-G])(#?)(\d)$/.exec(n);
  if (!m) throw new Error(`nota inválida: ${n}`);
  const midi = 12 * (Number(m[3]) + 1) + (SEMITOM[m[1]!] ?? 0) + (m[2] ? 1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

interface Mesa { ctx: AudioContext; seco: GainNode; eco: GainNode }
let mesa: Mesa | null = null;

function abrirMesa(): Mesa {
  if (mesa) return mesa;
  const ctx = new AudioContext();
  const mestre = ctx.createGain();
  mestre.connect(ctx.destination);
  const seco = ctx.createGain();
  seco.connect(mestre);
  // Eco: ruído com decaimento exponencial como resposta ao impulso (sala pequena e clara).
  const conv = ctx.createConvolver();
  const dur = 1.6, taxa = ctx.sampleRate, buf = ctx.createBuffer(2, dur * taxa, taxa);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  }
  conv.buffer = buf;
  const molhado = ctx.createGain();
  molhado.gain.value = 0.32;
  conv.connect(molhado).connect(mestre);
  const eco = ctx.createGain();
  eco.connect(conv);
  mesa = { ctx, seco, eco };
  return mesa;
}

/** Envelope: sobe em `ataque`, cai exponencialmente até `t0 + dur`. */
function envelope(g: GainNode, t0: number, pico: number, ataque: number, dur: number) {
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(pico, t0 + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
}

function ligar(m: Mesa, no: AudioNode, eco: number) {
  no.connect(m.seco);
  if (eco > 0) {
    const g = m.ctx.createGain();
    g.gain.value = eco;
    no.connect(g).connect(m.eco);
  }
}

/** Sino de vidro: fundamental + parciais 2x e 2,76x (o "brilho" inarmônico). */
function sino(m: Mesa, t0: number, f: number, dur: number, vol: number, eco = 1) {
  for (const [mult, peso, fator] of [[1, 1, 1], [2, 0.28, 0.6], [2.76, 0.12, 0.35], [5.4, 0.04, 0.2]] as const) {
    const o = m.ctx.createOscillator(), g = m.ctx.createGain();
    o.frequency.value = f * mult;
    envelope(g, t0, vol * peso, 0.004, dur * fator);
    o.connect(g);
    ligar(m, g, eco);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
}

function tom(m: Mesa, t0: number, f: number, dur: number, vol: number, tipo: OscillatorType, ate?: number, corte = 2400, eco = 0.6) {
  const o = m.ctx.createOscillator(), g = m.ctx.createGain(), filtro = m.ctx.createBiquadFilter();
  o.type = tipo;
  o.frequency.setValueAtTime(f, t0);
  if (ate) o.frequency.exponentialRampToValueAtTime(ate, t0 + dur * 0.6);
  filtro.type = 'lowpass';
  filtro.frequency.value = corte;
  envelope(g, t0, vol, 0.01, dur);
  o.connect(filtro).connect(g);
  ligar(m, g, eco);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

/** Colchão de acordes com ataque lento (abertura e conclusão). */
function colchao(m: Mesa, t0: number, freqs: number[], dur: number, vol: number) {
  for (const f of freqs) for (const desafino of [-4, 4]) {
    const o = m.ctx.createOscillator(), g = m.ctx.createGain(), filtro = m.ctx.createBiquadFilter();
    o.type = 'triangle';
    o.frequency.value = f;
    o.detune.value = desafino;
    filtro.type = 'lowpass';
    filtro.frequency.setValueAtTime(600, t0);
    filtro.frequency.linearRampToValueAtTime(2200, t0 + dur * 0.5);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol / freqs.length, t0 + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(filtro).connect(g);
    ligar(m, g, 1);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
}

function clique(m: Mesa, t0: number, vol: number) {
  const n = m.ctx.sampleRate * 0.02, buf = m.ctx.createBuffer(1, n, m.ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4;
  const s = m.ctx.createBufferSource(), filtro = m.ctx.createBiquadFilter(), g = m.ctx.createGain();
  s.buffer = buf;
  filtro.type = 'bandpass';
  filtro.frequency.value = 3200;
  g.gain.value = vol;
  s.connect(filtro).connect(g);
  ligar(m, g, 0);
  s.start(t0);
}

const ROTEIROS: Record<Som, (m: Mesa, t: number, v: number) => void> = {
  // Arpejo maior subindo: "deu certo".
  aceito: (m, t, v) => ['C6', 'E6', 'G6', 'C7'].forEach((n, i) => sino(m, t + i * 0.075, nota(n), 1.1, v * (i === 3 ? 0.9 : 0.6))),
  concluido: (m, t, v) => {
    colchao(m, t, ['C4', 'G4', 'E5'].map(nota), 2.4, v * 0.35);
    ['G5', 'C6', 'E6', 'G6', 'C7', 'E7'].forEach((n, i) => sino(m, t + 0.1 + i * 0.09, nota(n), 1.4, v * 0.5));
  },
  // Dois tons graves e macios descendo: avisa sem assustar.
  erro: (m, t, v) => {
    tom(m, t, nota('E4'), 0.22, v * 0.5, 'triangle', undefined, 1400);
    tom(m, t + 0.16, nota('C4'), 0.38, v * 0.5, 'triangle', undefined, 1100);
  },
  aviso: (m, t, v) => sino(m, t, nota('A4'), 1.3, v * 0.75),
  notificacao: (m, t, v) => {
    tom(m, t, nota('G5'), 0.18, v * 0.4, 'sine', nota('A5'), 3000, 0.8);
    sino(m, t + 0.11, nota('D6'), 0.9, v * 0.5);
  },
  // Brilhinho: notas agudas da escala pentatônica, rápidas e baixas.
  dica: (m, t, v) => ['E6', 'G6', 'A6', 'C7', 'E7'].forEach((n, i) => sino(m, t + i * 0.045, nota(n), 0.6, v * 0.28)),
  clique: (m, t, v) => clique(m, t, v * 0.35),
  abrir: (m, t, v) => {
    colchao(m, t, ['F3', 'C4', 'A4', 'E5'].map(nota), 3.2, v * 0.45);
    ['C5', 'F5', 'A5', 'C6', 'E6', 'F6', 'A6'].forEach((n, i) => sino(m, t + 0.35 + i * 0.16, nota(n), 1.6, v * 0.32));
  },
};

/** Toca um som. `volume` de 0 a 1. Não faz nada se o navegador não tiver Web Audio. */
export function tocar(som: Som, volume = 0.6): void {
  if (typeof AudioContext === 'undefined' || volume <= 0) return;
  const m = abrirMesa();
  if (m.ctx.state === 'suspended') void m.ctx.resume();
  ROTEIROS[som](m, m.ctx.currentTime + 0.02, Math.min(1, volume));
}

// ---------- notas do player das visualizações ----------

/** Pentatônica de dó (sem notas que "brigam" entre si), de C4 a C6: passos seguidos soam como melodia. */
const ESCALA = ['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6'].map(nota);

/** Altura de 0 (menor valor) a 1 (maior) → frequência na escala. */
export function frequenciaDaAltura(altura: number): number {
  const k = Math.round(Math.min(1, Math.max(0, altura)) * (ESCALA.length - 1));
  return ESCALA[k]!;
}

/**
 * Uma nota por passo: comparar = tom curto e macio, trocar = sino, achar/terminar = sino uma oitava acima,
 * visitar = tom de triângulo. Com duas alturas (comparar a[j] e a[j+1]) as duas soam, a segunda logo depois.
 */
export function tocarNota(alturas: number[], tipo: 'comparar' | 'trocar' | 'achar' | 'visitar', volume = 0.6): void {
  if (typeof AudioContext === 'undefined' || volume <= 0 || !alturas.length) return;
  const m = abrirMesa();
  if (m.ctx.state === 'suspended') void m.ctx.resume();
  const t = m.ctx.currentTime + 0.02;
  const v = Math.min(1, volume) * 0.45;
  alturas.forEach((a, k) => {
    const f = frequenciaDaAltura(a), t0 = t + k * 0.06;
    if (tipo === 'trocar') sino(m, t0, f, 0.5, v, 0.4);
    else if (tipo === 'achar') sino(m, t0, f * 2, 0.7, v * 0.8, 0.6);
    else tom(m, t0, f, 0.18, v * 0.7, tipo === 'comparar' ? 'sine' : 'triangle', undefined, 2000, 0.3);
  });
}
