export const porcento = (x: number) => `${Math.round(x * 100)}%`;

export const umaCasa = (x: number) => x.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** 3725000 -> "1 h 2 min"; 40000 -> "1 min"; 0 -> "0 min". */
export function duracao(ms: number): string {
  const min = Math.round(ms / 60_000);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return min % 60 ? `${h} h ${min % 60} min` : `${h} h`;
}

export function dataHora(t: number): string {
  return new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** "hoje", "ontem", "há 5 dias". */
export function haQuanto(t: number, agora: number): string {
  const dias = Math.floor((new Date(agora).setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 86_400_000);
  if (dias <= 0) return 'hoje';
  if (dias === 1) return 'ontem';
  return `há ${dias} dias`;
}

/** plural(1, 'envio') -> "1 envio"; plural(3, 'envio novo', 'envios novos') -> "3 envios novos". */
export function plural(n: number, um: string, varios = `${um}s`): string {
  return `${n} ${n === 1 ? um : varios}`;
}
