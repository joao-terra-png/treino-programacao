import type { Passo, Visualizacao } from '../tipos.ts';

/** "Ana Bia - Caio - -" -> chegadas (nomes) e atendimentos ("-"). */
export function lerEventosFila(texto: string): string[] {
  return texto.split(/\s+/).filter(Boolean).slice(0, 20);
}

export const filaDeAtendimento: Visualizacao = {
  id: 'fila-de-atendimento',
  titulo: 'Fila de atendimento',
  resumo: 'Quem chega entra no fim da fila; quem é atendido sai do início: o primeiro a chegar é o primeiro a sair.',
  entrada: {
    tipo: 'texto', padrao: 'Ana Bia - Caio Davi - - Eva -', rotulo: 'Eventos',
    ajuda: 'um nome = alguém chega; "-" = o caixa atende (até 20 eventos)', max: 160,
  },
  codigos: {
    pseudocodigo: `para cada evento faca                  ⟦laco⟧
   se evento = "-" entao                 ⟦tipo⟧
      se inicio < fim entao              ⟦vazia⟧
         escreval("Atende ", fila[inicio])  ⟦atende⟧
         inicio <- inicio + 1            ⟦atende⟧
      fimse
   senao
      fila[fim] <- evento                ⟦chega⟧
      fim <- fim + 1                     ⟦chega⟧
   fimse
fimpara                                  ⟦final⟧`,
    c: `for (int k = 0; k < m; k++) {           ⟦laco⟧
    if (strcmp(ev[k], "-") == 0) {      ⟦tipo⟧
        if (inicio < fim) {             ⟦vazia⟧
            printf("Atende %s\\n", fila[inicio]);  ⟦atende⟧
            inicio++;                   ⟦atende⟧
        }
    } else {
        fila[fim++] = ev[k];            ⟦chega⟧
    }
}                                       ⟦final⟧`,
    python: `from collections import deque
fila = deque()
for ev in eventos:                      ⟦laco⟧
    if ev == "-":                       ⟦tipo⟧
        if fila:                        ⟦vazia⟧
            print("Atende", fila.popleft())  ⟦atende⟧
    else:
        fila.append(ev)                 ⟦chega⟧
                                        ⟦final⟧`,
    csharp: `var fila = new Queue<string>();
foreach (string ev in eventos)          ⟦laco⟧
{
    if (ev == "-")                      ⟦tipo⟧
    {
        if (fila.Count > 0)             ⟦vazia⟧
            Console.WriteLine($"Atende {fila.Dequeue()}");  ⟦atende⟧
    }
    else
    {
        fila.Enqueue(ev);               ⟦chega⟧
    }
}                                       ⟦final⟧`,
  },
  *passos({ texto = '' }) {
    const eventos = lerEventosFila(texto);
    const fila: string[] = [];
    const atendidos: string[] = [];
    const passo = (linha: string, explicacao: string, k: number | null, destaques: { inicio?: boolean; fim?: boolean } = {}): Passo => ({
      desenhos: [
        { tipo: 'vetor', titulo: 'Eventos', modo: 'caixas', valores: eventos, ponteiros: k !== null ? [{ indice: k, rotulo: 'evento' }] : [], destaques: k !== null ? { [k]: 'atual' } : {} },
        { tipo: 'fila', titulo: 'Fila', itens: [...fila], ...(destaques.inicio ? { destaqueInicio: 'ok' as const } : {}), ...(destaques.fim ? { destaqueFim: 'atual' as const } : {}) },
        { tipo: 'vetor', titulo: 'Atendidos (em ordem)', modo: 'caixas', valores: [...atendidos] },
      ],
      linha, explicacao,
      variaveis: { 'tamanho da fila': fila.length, ...(fila.length ? { 'início': `"${fila[0]}"` } : {}) },
      contadores: { chegadas: eventos.slice(0, (k ?? eventos.length - 1) + 1).filter((e) => e !== '-').length, atendimentos: atendidos.length },
    });
    for (let k = 0; k < eventos.length; k++) {
      const ev = eventos[k]!;
      if (ev === '-') {
        if (!fila.length) {
          yield passo('vazia', 'O caixa chamou, mas a fila está vazia: ninguém para atender.', k);
          continue;
        }
        yield passo('tipo', `O caixa vai atender quem está no início: ${fila[0]}.`, k, { inicio: true });
        atendidos.push(fila.shift()!);
        yield passo('atende', `${atendidos.at(-1)} foi atendido e saiu da fila.`, k);
      } else {
        fila.push(ev);
        yield passo('chega', `${ev} chegou e entrou no fim da fila.`, k, { fim: true });
      }
    }
    yield passo('final', fila.length
      ? `Fim dos eventos. Atendidos na ordem de chegada: ${atendidos.join(', ') || 'ninguém'}. Ainda esperando: ${fila.join(', ')}.`
      : `Fim dos eventos. Atendidos na ordem de chegada: ${atendidos.join(', ') || 'ninguém'}.`, null);
  },
};
