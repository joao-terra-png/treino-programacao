// Técnicas: dois ponteiros, janela deslizante, soma de prefixos, guloso (seleção de atividades, troco guloso)
// e programação dinâmica com a tabela preenchendo célula a célula (troco, mochila 0/1, LCS).
import type { Desenho, Destaque, Passo, Visualizacao } from '../tipos.ts';

const GRUPO = 'Técnicas e programação dinâmica';

const caixas = (titulo: string, valores: (string | number)[], destaques: Record<number, Destaque> = {}, ponteiros: { indice: number; rotulo: string }[] = []): Desenho =>
  ({ tipo: 'vetor', modo: 'caixas', titulo, valores, destaques, ponteiros });

// ---------------------------------------------------------------- dois ponteiros

export const doisPonteiros: Visualizacao = {
  id: 'dois-ponteiros',
  grupo: GRUPO,
  titulo: 'Dois ponteiros: par com soma x',
  resumo: 'Num vetor ordenado, i começa no início e j no fim: soma pequena anda i, soma grande anda j. O(n) em vez de O(n²).',
  entrada: { tipo: 'vetor', padrao: [1, 3, 4, 6, 8, 11, 13, 15], min: 0, max: 99, tamanhoMin: 2, tamanhoMax: 14, extra: { rotulo: 'Soma x', padrao: 17 } },
  codigos: {
    pseudocodigo: `i <- 0; j <- n - 1                       ⟦inicio⟧
enquanto i < j faca                       ⟦laco⟧
   s <- v[i] + v[j]                       ⟦soma⟧
   se s = x entao interrompa              ⟦achou⟧
   senao se s < x entao i <- i + 1        ⟦anda-i⟧
   senao j <- j - 1                       ⟦anda-j⟧
fimenquanto                               ⟦fim⟧`,
    c: `int i = 0, j = n - 1;                     ⟦inicio⟧
while (i < j) {                           ⟦laco⟧
    int s = v[i] + v[j];                  ⟦soma⟧
    if (s == x) break;                    ⟦achou⟧
    else if (s < x) i++;                  ⟦anda-i⟧
    else j--;                             ⟦anda-j⟧
}                                         ⟦fim⟧`,
    python: `i, j = 0, n - 1                           ⟦inicio⟧
while i < j:                              ⟦laco⟧
    s = v[i] + v[j]                       ⟦soma⟧
    if s == x:                            ⟦achou⟧
        break
    elif s < x:
        i += 1                            ⟦anda-i⟧
    else:
        j -= 1                            ⟦anda-j,fim⟧`,
    csharp: `int i = 0, j = n - 1;                     ⟦inicio⟧
while (i < j)                             ⟦laco⟧
{
    int s = v[i] + v[j];                  ⟦soma⟧
    if (s == x) break;                    ⟦achou⟧
    else if (s < x) i++;                  ⟦anda-i⟧
    else j--;                             ⟦anda-j⟧
}                                         ⟦fim⟧`,
  },
  *passos(e) {
    const v = [...(e.vetor ?? [])].sort((a, b) => a - b);
    const x = e.extra ?? 17;
    let i = 0, j = v.length - 1, passos = 0;
    const foto = (linha: string, explicacao: string, d: Destaque = 'comparando', extra: Partial<Passo> = {}): Passo => ({
      desenhos: [caixas('v (ordenado)', v, i < j ? { [i]: d, [j]: d } : {}, i < j ? [{ indice: i, rotulo: 'i' }, { indice: j, rotulo: 'j' }] : [])],
      linha, explicacao, variaveis: { i, j, x }, contadores: { 'somas testadas': passos }, ...extra,
    });
    yield foto('inicio', `Procura dois números que somem ${x}. i no começo, j no fim.`);
    while (i < j) {
      const s = v[i]! + v[j]!;
      passos++;
      if (s === x) { yield foto('achou', `${v[i]} + ${v[j]} = ${x}: achou!`, 'encontrado', { marco: `passo ${passos}`, variaveis: { i, j, x, s } }); return; }
      if (s < x) {
        yield foto('anda-i', `${v[i]} + ${v[j]} = ${s} < ${x}: precisa de mais. v[i] não forma par com ninguém (o maior que sobra é v[j]), então i avança.`, 'comparando', { marco: `passo ${passos}`, variaveis: { i, j, x, s } });
        i++;
      } else {
        yield foto('anda-j', `${v[i]} + ${v[j]} = ${s} > ${x}: passou. v[j] não forma par com ninguém (o menor que sobra é v[i]), então j recua.`, 'comparando', { marco: `passo ${passos}`, variaveis: { i, j, x, s } });
        j--;
      }
    }
    yield foto('fim', `i encontrou j: não há par com soma ${x}. ${passos} somas em vez de ${(v.length * (v.length - 1)) / 2}.`);
  },
};

// ---------------------------------------------------------------- janela deslizante

export const janelaDeslizante: Visualizacao = {
  id: 'janela-deslizante',
  grupo: GRUPO,
  titulo: 'Janela deslizante: maior soma de k seguidos',
  resumo: 'Ao andar a janela uma posição, soma quem entra e subtrai quem sai: cada janela custa O(1), o total O(n).',
  entrada: { tipo: 'vetor', padrao: [4, 2, 12, 3, 8, 1, 9, 6, 2], min: -99, max: 99, tamanhoMin: 1, tamanhoMax: 14, extra: { rotulo: 'k', padrao: 3 } },
  codigos: {
    pseudocodigo: `soma <- v[0] + ... + v[k - 1]             ⟦inicio⟧
melhor <- soma
para i de k ate n - 1 faca                 ⟦laco⟧
   soma <- soma + v[i] - v[i - k]          ⟦desliza⟧
   se soma > melhor entao melhor <- soma   ⟦melhor⟧
fimpara                                    ⟦fim⟧`,
    c: `int soma = 0;
for (int i = 0; i < k; i++) soma += v[i];  ⟦inicio⟧
int melhor = soma;
for (int i = k; i < n; i++) {              ⟦laco⟧
    soma += v[i] - v[i - k];               ⟦desliza⟧
    if (soma > melhor) melhor = soma;      ⟦melhor⟧
}                                          ⟦fim⟧`,
    python: `soma = sum(v[:k])                          ⟦inicio⟧
melhor = soma
for i in range(k, n):                      ⟦laco⟧
    soma += v[i] - v[i - k]                ⟦desliza⟧
    melhor = max(melhor, soma)             ⟦melhor,fim⟧`,
    csharp: `int soma = v.Take(k).Sum();                ⟦inicio⟧
int melhor = soma;
for (int i = k; i < n; i++)                ⟦laco⟧
{
    soma += v[i] - v[i - k];               ⟦desliza⟧
    melhor = Math.Max(melhor, soma);       ⟦melhor⟧
}                                          ⟦fim⟧`,
  },
  *passos(e) {
    const v = e.vetor ?? [];
    const k = Math.max(1, Math.min(v.length, e.extra ?? 3));
    let soma = v.slice(0, k).reduce((a, b) => a + b, 0);
    let melhor = soma, ini = 0, melhorIni = 0, janela = 1;
    const foto = (linha: string, explicacao: string, sai: number | null, extra: Partial<Passo> = {}): Passo => {
      const d: Record<number, Destaque> = {};
      for (let t = ini; t < ini + k; t++) d[t] = 'atual';
      if (sai !== null) d[sai] = 'apagado';
      if (sai !== null) d[ini + k - 1] = 'ok';
      return {
        desenhos: [caixas(`v (janela de ${k})`, v, d, [{ indice: ini, rotulo: 'início' }, { indice: ini + k - 1, rotulo: 'fim' }])],
        linha, explicacao, variaveis: { soma, melhor, 'melhor começa em': melhorIni }, ...extra,
      };
    };
    yield foto('inicio', `Primeira janela, posições 0 a ${k - 1}: soma ${soma}.`, null, { marco: `janela 1` });
    for (let i = k; i < v.length; i++) {
      soma += v[i]! - v[i - k]!;
      ini++;
      janela++;
      const melhorou = soma > melhor;
      if (melhorou) { melhor = soma; melhorIni = ini; }
      yield foto(melhorou ? 'melhor' : 'desliza', `Entra ${v[i]}, sai ${v[i - k]}: soma = ${soma}${melhorou ? ' — melhor até agora' : ''}.`, i - k, { marco: `janela ${janela}` });
    }
    yield foto('fim', `Maior soma: ${melhor}, na janela que começa em ${melhorIni}.`, null);
  },
};

// ---------------------------------------------------------------- soma de prefixos

export const somaPrefixos: Visualizacao = {
  id: 'soma-de-prefixos',
  grupo: GRUPO,
  titulo: 'Soma de prefixos',
  resumo: 'p[i] = soma dos i primeiros. Depois, a soma de qualquer trecho v[a..b] é p[b + 1] − p[a], em O(1).',
  entrada: { tipo: 'vetor', padrao: [3, 1, 4, 1, 5, 9, 2, 6], min: -99, max: 99, tamanhoMin: 1, tamanhoMax: 14, extra: { rotulo: 'Trechos de tamanho', padrao: 3 } },
  codigos: {
    pseudocodigo: `p[0] <- 0                                   ⟦inicio⟧
para i de 0 ate n - 1 faca                  ⟦monta⟧
   p[i + 1] <- p[i] + v[i]                  ⟦monta⟧
fimpara
// soma de v[a..b] (inclusive):
soma <- p[b + 1] - p[a]                     ⟦consulta⟧`,
    c: `p[0] = 0;                                   ⟦inicio⟧
for (int i = 0; i < n; i++)                 ⟦monta⟧
    p[i + 1] = p[i] + v[i];                 ⟦monta⟧
/* soma de v[a..b]: */
int soma = p[b + 1] - p[a];                 ⟦consulta⟧`,
    python: `p = [0] * (n + 1)                           ⟦inicio⟧
for i in range(n):                          ⟦monta⟧
    p[i + 1] = p[i] + v[i]                  ⟦monta⟧
# soma de v[a..b]:
soma = p[b + 1] - p[a]                      ⟦consulta⟧`,
    csharp: `var p = new int[n + 1];                     ⟦inicio⟧
for (int i = 0; i < n; i++)                 ⟦monta⟧
    p[i + 1] = p[i] + v[i];                 ⟦monta⟧
// soma de v[a..b]:
int soma = p[b + 1] - p[a];                 ⟦consulta⟧`,
  },
  *passos(e) {
    const v = e.vetor ?? [];
    const k = Math.max(1, Math.min(v.length, e.extra ?? 3));
    const p: (number | string)[] = Array(v.length + 1).fill('-');
    const foto = (linha: string, explicacao: string, dv: Record<number, Destaque>, dp: Record<number, Destaque>, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [caixas('p (prefixos)', [...p], dp), caixas('v', v, dv)],
      linha, explicacao, ...extra,
    });
    p[0] = 0;
    yield foto('inicio', 'p[0] = 0: a soma de nenhum elemento.', {}, { 0: 'ok' });
    for (let i = 0; i < v.length; i++) {
      p[i + 1] = (p[i] as number) + v[i]!;
      yield foto('monta', `p[${i + 1}] = p[${i}] + v[${i}] = ${p[i]} + ${v[i]} = ${p[i + 1]}.`, { [i]: 'comparando' }, { [i]: 'comparando', [i + 1]: 'ok' }, { marco: `prefixo ${i + 1}` });
    }
    for (let a = 0; a + k <= v.length; a++) {
      const b = a + k - 1;
      const dv: Record<number, Destaque> = {};
      for (let t = a; t <= b; t++) dv[t] = 'atual';
      yield foto('consulta', `Soma de v[${a}..${b}] = p[${b + 1}] − p[${a}] = ${p[b + 1]} − ${p[a]} = ${(p[b + 1] as number) - (p[a] as number)}, sem somar de novo.`, dv, { [a]: 'comparando', [b + 1]: 'comparando' }, { variaveis: { a, b, soma: (p[b + 1] as number) - (p[a] as number) } });
    }
  },
};

// ---------------------------------------------------------------- seleção de atividades (guloso)

export const selecaoAtividades: Visualizacao = {
  id: 'selecao-de-atividades',
  grupo: GRUPO,
  titulo: 'Guloso: seleção de atividades',
  resumo: 'Para caber o maior número de atividades sem sobreposição, escolha sempre a que termina primeiro entre as compatíveis.',
  entrada: { tipo: 'texto', padrao: '1-4 3-5 0-6 5-7 3-9 5-9 6-10 8-11 8-12 2-14 12-16', rotulo: 'Atividades início-fim', ajuda: 'Intervalos como 1-4 (começa em 1, termina em 4), até 12.', max: 120 },
  codigos: {
    pseudocodigo: `ordena as atividades pelo fim               ⟦ordena⟧
ultimoFim <- -infinito
para cada atividade (ini, fim) nessa ordem faca   ⟦laco⟧
   se ini >= ultimoFim entao                ⟦testa⟧
      escolhe a atividade                   ⟦escolhe⟧
      ultimoFim <- fim                      ⟦escolhe⟧
   fimse
fimpara                                     ⟦fim⟧`,
    c: `qsort(a, n, sizeof(Ativ), por_fim);         ⟦ordena⟧
int ultimo = -1, total = 0;
for (int k = 0; k < n; k++)                 ⟦laco⟧
    if (a[k].ini >= ultimo) {               ⟦testa⟧
        total++;                            ⟦escolhe⟧
        ultimo = a[k].fim;                  ⟦escolhe⟧
    }                                       ⟦fim⟧`,
    python: `ativs.sort(key=lambda a: a[1])              ⟦ordena⟧
ultimo, escolhidas = -1, []
for ini, fim in ativs:                      ⟦laco⟧
    if ini >= ultimo:                       ⟦testa⟧
        escolhidas.append((ini, fim))       ⟦escolhe⟧
        ultimo = fim                        ⟦escolhe,fim⟧`,
    csharp: `ativs.Sort((x, y) => x.fim.CompareTo(y.fim)); ⟦ordena⟧
int ultimo = -1;
foreach (var (ini, fim) in ativs)           ⟦laco⟧
    if (ini >= ultimo)                      ⟦testa⟧
    {
        escolhidas.Add((ini, fim));         ⟦escolhe⟧
        ultimo = fim;                       ⟦escolhe⟧
    }                                       ⟦fim⟧`,
  },
  *passos(e) {
    const ativs = (e.texto ?? '').split(/[\s,;]+/).map((t) => /^(\d{1,2})-(\d{1,2})$/.exec(t)).filter((m): m is RegExpExecArray => !!m)
      .map((m) => [Number(m[1]), Number(m[2])] as [number, number]).filter(([a, b]) => a < b).slice(0, 12);
    const ord = ativs.map((a, k) => ({ a, k })).sort((p, q) => p.a[1] - q.a[1] || p.k - q.k).map((x) => x.a);
    const situacao: string[] = ord.map(() => '');
    const escolhidas: string[] = [];
    let ultimo = -1;
    const nome = ([a, b]: [number, number]) => `${a}-${b}`;
    const foto = (linha: string, explicacao: string, atual: number | null, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [
        caixas('Escolhidas', escolhidas),
        {
          tipo: 'tabela', titulo: 'Atividades em ordem de fim', colunas: ['início', 'fim', 'situação'], linhas: ord.map((_, k) => String(k + 1)),
          celulas: ord.map(([a, b], k) => [String(a), String(b), situacao[k]!]),
          destaques: ord.flatMap((_, k) => (k === atual ? [{ l: k, c: 2, d: 'atual' as Destaque }] : situacao[k] === 'escolhida' ? [{ l: k, c: 2, d: 'ok' as Destaque }] : [])),
        },
      ],
      linha, explicacao, variaveis: { 'último fim': ultimo < 0 ? '-' : ultimo }, ...extra,
    });
    yield foto('ordena', `${ord.length} atividades, ordenadas pelo horário de fim.`, null);
    for (const [k, at] of ord.entries()) {
      if (at[0] >= ultimo) {
        situacao[k] = 'escolhida';
        escolhidas.push(nome(at));
        ultimo = at[1];
        yield foto('escolhe', `${nome(at)} começa em ${at[0]}, depois do último fim: escolhe. Terminar cedo deixa mais tempo para as outras.`, k, { marco: `atividade ${k + 1}` });
      } else {
        situacao[k] = 'conflito';
        yield foto('testa', `${nome(at)} começa em ${at[0]}, antes de ${ultimo}: sobrepõe, descarta.`, k, { marco: `atividade ${k + 1}` });
      }
    }
    yield foto('fim', `${escolhidas.length} atividades: ${escolhidas.join(', ')}.`, null);
  },
};

// ---------------------------------------------------------------- troco: guloso × programação dinâmica

const MODOS_TROCO = ['programação dinâmica', 'guloso'];

export const troco: Visualizacao = {
  id: 'troco',
  grupo: GRUPO,
  titulo: 'Troco: guloso × programação dinâmica',
  resumo: 'Menor número de moedas para dar um valor. O guloso (sempre a maior moeda) falha com moedas como 1, 3, 4; a PD acerta sempre.',
  entrada: { tipo: 'vetor', padrao: [1, 3, 4], min: 1, max: 50, tamanhoMin: 1, tamanhoMax: 6, extra: { rotulo: 'Valor', padrao: 6 }, escolha: { rotulo: 'Método', opcoes: MODOS_TROCO } },
  codigos: {
    pseudocodigo: `// programação dinâmica
dp[0] <- 0                                   ⟦inicio⟧
para v de 1 ate valor faca                   ⟦laco⟧
   dp[v] <- infinito
   para cada moeda c <= v faca               ⟦moeda⟧
      dp[v] <- min(dp[v], dp[v - c] + 1)     ⟦moeda⟧
fimpara                                      ⟦fim⟧
// guloso: enquanto resta > 0, usa a maior moeda <= resta   ⟦guloso⟧`,
    c: `dp[0] = 0;                                   ⟦inicio⟧
for (int v = 1; v <= valor; v++) {           ⟦laco⟧
    dp[v] = INF;
    for (int k = 0; k < m; k++)              ⟦moeda⟧
        if (c[k] <= v && dp[v - c[k]] + 1 < dp[v])   ⟦moeda⟧
            dp[v] = dp[v - c[k]] + 1;
}                                            ⟦fim⟧
/* guloso: while (resta > 0) usa a maior moeda <= resta */   ⟦guloso⟧`,
    python: `dp = [0] + [INF] * valor                     ⟦inicio⟧
for v in range(1, valor + 1):                ⟦laco⟧
    for c in moedas:                         ⟦moeda⟧
        if c <= v:
            dp[v] = min(dp[v], dp[v - c] + 1)    ⟦moeda,fim⟧
# guloso: while resta > 0: usa a maior moeda <= resta   ⟦guloso⟧`,
    csharp: `dp[0] = 0;                                   ⟦inicio⟧
for (int v = 1; v <= valor; v++)             ⟦laco⟧
{
    dp[v] = INF;
    foreach (int c in moedas)                ⟦moeda⟧
        if (c <= v) dp[v] = Math.Min(dp[v], dp[v - c] + 1);   ⟦moeda⟧
}                                            ⟦fim⟧
// guloso: while (resta > 0) usa a maior moeda <= resta   ⟦guloso⟧`,
  },
  *passos(e) {
    const moedas = [...new Set(e.vetor ?? [1])].sort((a, b) => a - b);
    const valor = Math.max(1, Math.min(30, e.extra ?? 6));
    if ((e.escolha ?? 0) === 1) {
      let resta = valor;
      const usadas: number[] = [];
      const foto = (explicacao: string, extra: Partial<Passo> = {}): Passo => ({
        desenhos: [caixas('Moedas usadas', usadas), caixas('Moedas disponíveis', moedas)], linha: 'guloso', explicacao, variaveis: { resta }, contadores: { moedas: usadas.length }, ...extra,
      });
      yield foto(`Guloso: dar ${valor} usando sempre a maior moeda que cabe.`);
      while (resta > 0) {
        const c = [...moedas].reverse().find((m) => m <= resta);
        if (c === undefined) { yield foto(`Resta ${resta} e nenhuma moeda cabe: o guloso não consegue.`); return; }
        resta -= c;
        usadas.push(c);
        yield foto(`A maior moeda que cabe é ${c}; resta ${resta}.`, { marco: `moeda ${usadas.length}` });
      }
      yield foto(`Guloso: ${usadas.length} moedas (${usadas.join(' + ')}). Compare com a programação dinâmica.`);
      return;
    }
    const dp: (number | null)[] = Array(valor + 1).fill(null);
    const de: (number | null)[] = Array(valor + 1).fill(null);
    const mostra = () => dp.map((x) => (x === null ? '-' : x === Infinity ? '∞' : x));
    const foto = (linha: string, explicacao: string, d: Record<number, Destaque>, extra: Partial<Passo> = {}): Passo => ({
      desenhos: [caixas('dp[v] = menor número de moedas para v', mostra(), d)], linha, explicacao, ...extra,
    });
    dp[0] = 0;
    yield foto('inicio', 'dp[0] = 0: para dar 0, nenhuma moeda.', { 0: 'ok' });
    for (let v = 1; v <= valor; v++) {
      dp[v] = Infinity;
      for (const c of moedas) {
        if (c > v) continue;
        const cand = dp[v - c]! + 1;
        const melhora = cand < dp[v]!;
        if (melhora) { dp[v] = cand; de[v] = c; }
        yield foto('moeda', `dp[${v}] com a moeda ${c}: dp[${v - c}] + 1 = ${cand === Infinity ? '∞' : cand}${melhora ? ' — melhor até agora' : ''}.`, { [v]: 'atual', [v - c]: 'comparando' }, { variaveis: { v, c } });
      }
      yield foto('laco', `dp[${v}] = ${dp[v] === Infinity ? '∞ (impossível)' : dp[v]}.`, { [v]: 'ok' }, { marco: `valor ${v}`, variaveis: { v } });
    }
    const usadas: number[] = [];
    for (let v = valor; v > 0 && de[v] !== null; v -= de[v]!) usadas.push(de[v]!);
    yield foto('fim', dp[valor] === Infinity ? `Não dá para formar ${valor} com essas moedas.` : `dp[${valor}] = ${dp[valor]}: ${usadas.join(' + ')}.`, { [valor]: 'encontrado' }, { variaveis: { resultado: dp[valor] === Infinity ? '∞' : dp[valor]! } });
  },
};

// ---------------------------------------------------------------- mochila 0/1

export const mochila: Visualizacao = {
  id: 'mochila',
  grupo: GRUPO,
  titulo: 'Mochila 0/1 (programação dinâmica)',
  resumo: 'dp[i][c] = maior valor usando os i primeiros itens com capacidade c: ou deixa o item i, ou leva (se couber). O(n·W).',
  entrada: { tipo: 'texto', padrao: '7 1:1 3:4 4:5 5:7', rotulo: 'Capacidade e itens peso:valor', ajuda: 'Primeiro a capacidade (até 12), depois até 6 itens peso:valor.', max: 80 },
  codigos: {
    pseudocodigo: `para i de 1 ate n faca                          ⟦linha⟧
   para c de 0 ate W faca                       ⟦celula⟧
      dp[i][c] <- dp[i - 1][c]          // deixa ⟦deixa⟧
      se peso[i] <= c entao                     ⟦leva⟧
         dp[i][c] <- max(dp[i][c], dp[i - 1][c - peso[i]] + valor[i])   ⟦leva⟧
fimpara                                         ⟦fim⟧`,
    c: `for (int i = 1; i <= n; i++)                   ⟦linha⟧
    for (int c = 0; c <= W; c++) {             ⟦celula⟧
        dp[i][c] = dp[i - 1][c];               ⟦deixa⟧
        if (peso[i] <= c && dp[i - 1][c - peso[i]] + valor[i] > dp[i][c])   ⟦leva⟧
            dp[i][c] = dp[i - 1][c - peso[i]] + valor[i];                   ⟦leva⟧
    }                                          ⟦fim⟧`,
    python: `for i in range(1, n + 1):                      ⟦linha⟧
    for c in range(W + 1):                     ⟦celula⟧
        dp[i][c] = dp[i - 1][c]                ⟦deixa⟧
        if peso[i] <= c:                       ⟦leva⟧
            dp[i][c] = max(dp[i][c], dp[i - 1][c - peso[i]] + valor[i])   ⟦leva,fim⟧`,
    csharp: `for (int i = 1; i <= n; i++)                   ⟦linha⟧
    for (int c = 0; c <= W; c++)               ⟦celula⟧
    {
        dp[i, c] = dp[i - 1, c];               ⟦deixa⟧
        if (peso[i] <= c)                      ⟦leva⟧
            dp[i, c] = Math.Max(dp[i, c], dp[i - 1, c - peso[i]] + valor[i]);   ⟦leva⟧
    }                                          ⟦fim⟧`,
  },
  *passos(e) {
    const toks = (e.texto ?? '').split(/[\s,;]+/).filter(Boolean);
    const W = Math.max(1, Math.min(12, Number(toks[0]) || 7));
    const itens = toks.slice(1).map((t) => /^(\d{1,2}):(\d{1,3})$/.exec(t)).filter((m): m is RegExpExecArray => !!m).map((m) => [Number(m[1]), Number(m[2])] as [number, number]).filter(([p]) => p > 0).slice(0, 6);
    const n = itens.length;
    const dp: (number | null)[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: W + 1 }, () => (i === 0 ? 0 : null)));
    const foto = (linha: string, explicacao: string, dest: { l: number; c: number; d: Destaque }[], extra: Partial<Passo> = {}): Passo => ({
      desenhos: [{
        tipo: 'tabela', titulo: 'dp[i][c] (linha i: os i primeiros itens; coluna c: capacidade)', colunas: Array.from({ length: W + 1 }, (_, c) => String(c)),
        linhas: ['0 itens', ...itens.map(([p, v], k) => `${k + 1} (p${p}, v${v})`)], celulas: dp.map((l) => l.map((x) => (x === null ? '' : String(x)))), destaques: dest,
      }],
      linha, explicacao, ...extra,
    });
    yield foto('linha', `Capacidade ${W}, ${n} itens. Linha 0: sem itens, valor 0 em qualquer capacidade.`, []);
    for (let i = 1; i <= n; i++) {
      const [p, v] = itens[i - 1]!;
      for (let c = 0; c <= W; c++) {
        const deixa = dp[i - 1]![c]!;
        const leva = p <= c ? dp[i - 1]![c - p]! + v : -1;
        dp[i]![c] = Math.max(deixa, leva);
        const dest: { l: number; c: number; d: Destaque }[] = [{ l: i, c, d: 'atual' }, { l: i - 1, c, d: 'comparando' }];
        if (p <= c) dest.push({ l: i - 1, c: c - p, d: 'comparando' });
        yield foto(p <= c ? 'leva' : 'deixa', p <= c
          ? `dp[${i}][${c}]: deixa o item ${i} → ${deixa}; leva (peso ${p}) → dp[${i - 1}][${c - p}] + ${v} = ${leva}. Fica ${dp[i]![c]}.`
          : `dp[${i}][${c}]: o item ${i} (peso ${p}) não cabe em ${c}; copia de cima: ${deixa}.`, dest, { variaveis: { i, c } });
      }
      yield foto('linha', `Linha ${i} pronta.`, [], { marco: `linha ${i}` });
    }
    const escolhidos: number[] = [];
    const caminho: { l: number; c: number; d: Destaque }[] = [];
    for (let i = n, c = W; i > 0; i--) {
      caminho.push({ l: i, c, d: 'ok' });
      if (dp[i]![c] !== dp[i - 1]![c]) { escolhidos.unshift(i); c -= itens[i - 1]![0]; }
    }
    yield foto('fim', `Melhor valor: ${dp[n]![W]}. Voltando pela tabela (mudou em relação à linha de cima = levou): itens ${escolhidos.join(', ') || 'nenhum'}.`, caminho, { variaveis: { resultado: dp[n]![W]! } });
  },
};

// ---------------------------------------------------------------- LCS

export const lcs: Visualizacao = {
  id: 'lcs',
  grupo: GRUPO,
  titulo: 'Maior subsequência comum (LCS)',
  resumo: 'dp[i][j] = LCS dos prefixos a[0..i) e b[0..j): letras iguais somam 1 à diagonal; senão, o maior entre cima e esquerda.',
  entrada: { tipo: 'texto', padrao: 'ABCBDAB BDCABA', rotulo: 'Duas palavras', ajuda: 'Duas palavras separadas por espaço (até 8 letras cada).', max: 20 },
  codigos: {
    pseudocodigo: `para i de 1 ate m faca                            ⟦linha⟧
   para j de 1 ate n faca                         ⟦celula⟧
      se a[i - 1] = b[j - 1] entao                ⟦igual⟧
         dp[i][j] <- dp[i - 1][j - 1] + 1         ⟦igual⟧
      senao
         dp[i][j] <- max(dp[i - 1][j], dp[i][j - 1])   ⟦diferente⟧
fimpara                                           ⟦fim⟧`,
    c: `for (int i = 1; i <= m; i++)                     ⟦linha⟧
    for (int j = 1; j <= n; j++)                 ⟦celula⟧
        if (a[i - 1] == b[j - 1])                ⟦igual⟧
            dp[i][j] = dp[i - 1][j - 1] + 1;     ⟦igual⟧
        else
            dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]);   ⟦diferente,fim⟧`,
    python: `for i in range(1, m + 1):                        ⟦linha⟧
    for j in range(1, n + 1):                    ⟦celula⟧
        if a[i - 1] == b[j - 1]:                 ⟦igual⟧
            dp[i][j] = dp[i - 1][j - 1] + 1      ⟦igual⟧
        else:
            dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])   ⟦diferente,fim⟧`,
    csharp: `for (int i = 1; i <= m; i++)                     ⟦linha⟧
    for (int j = 1; j <= n; j++)                 ⟦celula⟧
        if (a[i - 1] == b[j - 1])                ⟦igual⟧
            dp[i, j] = dp[i - 1, j - 1] + 1;     ⟦igual⟧
        else
            dp[i, j] = Math.Max(dp[i - 1, j], dp[i, j - 1]);   ⟦diferente,fim⟧`,
  },
  *passos(e) {
    const [a = 'ABCBDAB', b = 'BDCABA'] = (e.texto ?? '').toUpperCase().split(/\s+/).filter(Boolean).map((p) => p.slice(0, 8));
    const m = a.length, n = b.length;
    const dp: (number | null)[][] = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 || j === 0 ? 0 : null)));
    const foto = (linha: string, explicacao: string, dest: { l: number; c: number; d: Destaque }[], extra: Partial<Passo> = {}): Passo => ({
      desenhos: [{
        tipo: 'tabela', titulo: `dp[i][j] para "${a}" (linhas) e "${b}" (colunas)`, colunas: ['∅', ...b], linhas: ['∅', ...a],
        celulas: dp.map((l) => l.map((x) => (x === null ? '' : String(x)))), destaques: dest,
      }],
      linha, explicacao, ...extra,
    });
    yield foto('linha', 'Linha e coluna 0: com uma palavra vazia, a LCS tem tamanho 0.', []);
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (a[i - 1] === b[j - 1]) {
          dp[i]![j] = dp[i - 1]![j - 1]! + 1;
          yield foto('igual', `${a[i - 1]} = ${b[j - 1]}: diagonal + 1 = ${dp[i]![j]}.`, [{ l: i, c: j, d: 'atual' }, { l: i - 1, c: j - 1, d: 'ok' }], { variaveis: { i, j } });
        } else {
          dp[i]![j] = Math.max(dp[i - 1]![j]!, dp[i]![j - 1]!);
          yield foto('diferente', `${a[i - 1]} ≠ ${b[j - 1]}: o maior entre cima (${dp[i - 1]![j]}) e esquerda (${dp[i]![j - 1]}) = ${dp[i]![j]}.`, [{ l: i, c: j, d: 'atual' }, { l: i - 1, c: j, d: 'comparando' }, { l: i, c: j - 1, d: 'comparando' }], { variaveis: { i, j } });
        }
      }
      yield foto('linha', `Linha ${i} (${a.slice(0, i)}) pronta.`, [], { marco: `linha ${i}` });
    }
    let i = m, j = n, s = '';
    const caminho: { l: number; c: number; d: Destaque }[] = [];
    while (i > 0 && j > 0) {
      if (a[i - 1] === b[j - 1]) { caminho.push({ l: i, c: j, d: 'encontrado' }); s = a[i - 1] + s; i--; j--; }
      else if (dp[i - 1]![j]! >= dp[i]![j - 1]!) i--;
      else j--;
    }
    yield foto('fim', `LCS de tamanho ${dp[m]![n]}: "${s}" (voltando da última célula; as letras iguais estão marcadas).`, caminho, { variaveis: { resultado: s } });
  },
};

export const VISUALIZACOES_TECNICAS: Visualizacao[] = [doisPonteiros, janelaDeslizante, somaPrefixos, selecaoAtividades, troco, mochila, lcs];
