// Correções da lógica digital: "expressao" (contra a função e o custo mínimo), "circuito" e "fsm" (contra a
// solução de referência, pelo comportamento). Um caso só; o resultado tem a forma da correção pela saída, então
// histórico, estatísticas e backup funcionam sem mudança (a submissão guarda o texto, linguagem "digital").
import type { ResultadoCorrecao, Veredito } from '../conteudo/correcao.ts';
import type { Exercicio } from '../conteudo/schema.ts';
import { custoSOP, diferencaDaFuncao, lerExpressao, lerFuncao, minimizarSOP, somaDeProdutos } from './booleana.ts';
import { entradasDe, lerCircuito, portasDe, saidasDe, tabelaDoCircuito } from './circuito.ts';
import { diferencaDeComportamento, lerFsm, problemasDaFsm } from './fsm.ts';

function resultado(veredito: Veredito, entrada: string, obtido: string, mensagem: string, esperado = ''): ResultadoCorrecao {
  return {
    veredito, naoExecutados: 0, timeMs: 0, diagnostics: [],
    casos: [{ indice: 0, oculto: false, veredito, entrada, esperado, obtido, stderr: mensagem, timeMs: 0 }],
  };
}

const erroDe = (e: unknown) => (e instanceof Error ? e.message : String(e));
const combinacao = (nomes: string[], m: number) => nomes.map((v, i) => `${v} = ${(m >> (nomes.length - 1 - i)) & 1}`).join(', ');

export function corrigirExpressao(ex: Pick<Exercicio, 'funcao' | 'variaveis' | 'minimizar'>, resposta: string): ResultadoCorrecao {
  const f = lerFuncao(ex.funcao ?? '', ex.variaveis);
  const entrada = `F(${f.nomes.join(', ')}) = ${ex.funcao}`;
  const r = (v: Veredito, msg: string) => resultado(v, entrada, resposta.trim(), msg);
  let ast;
  try { ast = lerExpressao(resposta); } catch (e) { return r('compile_error', erroDe(e)); }
  try {
    const d = diferencaDaFuncao(ast, f);
    if (d) return r('resposta_errada', `Com ${combinacao(f.nomes, d.mintermo)} (mintermo ${d.mintermo}), F vale ${d.esperado}, mas a sua expressão dá ${d.obtido}.`);
  } catch (e) { return r('compile_error', erroDe(e)); }
  if (ex.minimizar !== false) {
    const custo = custoSOP(ast);
    if (!custo) return r('resposta_errada', 'A expressão está certa, mas escreva como soma de produtos (termos como AB\' somados), sem parênteses nem ⊕.');
    const min = minimizarSOP(f.nomes.length, f.uns, f.dcs);
    if (custo.termos > min.termos || (custo.termos === min.termos && custo.literais > min.literais)) {
      return r('resposta_errada', `A expressão está certa, mas não é a mínima: a sua tem ${custo.termos} termo(s) e ${custo.literais} literal(is); dá para fazer com ${min.termos} termo(s) e ${min.literais} literal(is).`);
    }
  }
  return r('aceito', '');
}

/** O mínimo da função (para mostrar depois de acertar). */
export function expressaoMinima(ex: Pick<Exercicio, 'funcao' | 'variaveis'>): string {
  const f = lerFuncao(ex.funcao ?? '', ex.variaveis);
  return somaDeProdutos(minimizarSOP(f.nomes.length, f.uns, f.dcs).melhor, f.nomes);
}

export function corrigirCircuito(ex: Pick<Exercicio, 'solucao' | 'portas' | 'maxPortas'>, texto: string): ResultadoCorrecao {
  const sol = lerCircuito(ex.solucao.digital ?? '');
  const entradas = entradasDe(sol), saidas = saidasDe(sol);
  const entrada = `Entradas ${entradas.join(', ')} → saídas ${saidas.join(', ')}`;
  let c;
  try { c = lerCircuito(texto); } catch (e) { return resultado('compile_error', entrada, '', erroDe(e)); }
  const portas = portasDe(c);
  const obtido = `${portas.length} porta(s): ${portas.map((p) => p.tipo.toUpperCase()).join(', ') || 'nenhuma'}`;
  const r = (v: Veredito, msg: string) => resultado(v, entrada, obtido, msg);
  const proibida = ex.portas ? portas.find((p) => !ex.portas!.includes(p.tipo as never)) : undefined;
  if (proibida) return r('resposta_errada', `Neste exercício só valem portas ${ex.portas!.map((p) => p.toUpperCase()).join(', ')} (a ${proibida.id} é ${proibida.tipo.toUpperCase()}).`);
  if (ex.maxPortas !== undefined && portas.length > ex.maxPortas) return r('resposta_errada', `Use no máximo ${ex.maxPortas} portas (o seu tem ${portas.length}).`);
  let tabela, esperada;
  try {
    esperada = tabelaDoCircuito(sol, entradas, saidas);
    tabela = tabelaDoCircuito(c, entradas, saidas);
  } catch (e) { return r('resposta_errada', erroDe(e)); }
  for (let m = 0; m < 1 << entradas.length; m++) {
    for (const s of saidas) {
      if (tabela[s]![m] !== esperada[s]![m]) {
        return r('resposta_errada', `Com ${combinacao(entradas, m)}, a saída ${s} deveria ser ${esperada[s]![m]}, mas o seu circuito dá ${tabela[s]![m]}.`);
      }
    }
  }
  return r('aceito', '');
}

export function corrigirFsm(ex: Pick<Exercicio, 'solucao'>, texto: string): ResultadoCorrecao {
  const sol = lerFsm(ex.solucao.digital ?? '');
  const entrada = `Máquina de ${sol.tipo === 'moore' ? 'Moore' : 'Mealy'}, entradas ${sol.entradas.join(' ')}`;
  let m;
  try { m = lerFsm(texto); } catch (e) { return resultado('compile_error', entrada, '', erroDe(e)); }
  const obtido = `${m.estados.length} estado(s), ${m.transicoes.length} transição(ões)`;
  const r = (v: Veredito, msg: string) => resultado(v, entrada, obtido, msg);
  const problemas = problemasDaFsm(m);
  if (problemas.length) return r('resposta_errada', `A máquina está incompleta:\n• ${problemas.slice(0, 5).join('\n• ')}`);
  const d = diferencaDeComportamento(sol, m);
  if (typeof d === 'string') return r('resposta_errada', d);
  if (d) {
    const seq = d.entradas.length ? `Com as entradas ${d.entradas.join(' ')} (a partir do estado inicial)` : 'Logo no estado inicial';
    return r('resposta_errada', `${seq}, a última saída deveria ser ${d.esperado}, mas a da sua máquina é ${d.obtido}.`);
  }
  return r('aceito', '');
}

