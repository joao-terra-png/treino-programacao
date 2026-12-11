// Ferramenta montada a partir de um "cenário" (simulador + programa/endereços + opções): os blocos da teoria
// (:::datapath, :::pipeline, :::cache, :::desempenho) e o painel de resposta dos exercícios "simulacao". Pedaço lazy.
import type { ReactNode } from 'react';
import { Markdown } from '../components/Markdown';
import type { BlocoTeoria, TipoOrganizacao } from '../conteudo/teoria';
import type { ConfigCache } from './cache';
import {
  CalculadoraAmdahl, CalculadoraCpu, CalculadoraMix, CaminhoDeDados, ComPrograma, Desempenho, DiagramaPipeline, SimuladorCache,
} from './Ferramentas';
import { configCache, opcoesPipeline, type Opcoes } from './perguntas';

export interface Cenario { simulador: TipoOrganizacao; codigo: string; enderecos: string; opcoes: Opcoes }

function config(o: Opcoes): Partial<ConfigCache> {
  try { return configCache(o); } catch { return {}; }
}

/** A ferramenta de um cenário; `editavel` mostra o editor do programa (teoria). */
export function FerramentaDoCenario({ c, editavel }: { c: Cenario; editavel: boolean }) {
  const o = c.opcoes;
  const comPrograma = (f: (codigo: string) => ReactNode) => (editavel && c.codigo ? <ComPrograma inicial={c.codigo}>{f}</ComPrograma> : f(c.codigo));
  switch (c.simulador) {
    case 'datapath':
      return comPrograma((codigo) => <CaminhoDeDados codigo={codigo} {...(typeof o.passo === 'number' ? { passoInicial: o.passo } : {})} />);
    case 'pipeline':
      return comPrograma((codigo) => <DiagramaPipeline codigo={codigo} opcoesIniciais={opcoesPipeline(o)} />);
    case 'cache': {
      const programa = !!c.codigo.trim() && (o.fonte === 'programa' || !c.enderecos);
      const cfg = config(o);
      if (programa) return comPrograma((codigo) => <SimuladorCache codigo={codigo} fonteInicial="programa" configInicial={cfg} />);
      return <SimuladorCache enderecosIniciais={c.enderecos} configInicial={cfg} />;
    }
    case 'desempenho':
      switch (o.modo) {
        case 'cpu': return <CalculadoraCpu />;
        case 'mix': return <CalculadoraMix {...(typeof o.mix === 'string' ? { inicial: o.mix } : {})} />;
        case 'amdahl': return <CalculadoraAmdahl {...(typeof o.fracao === 'number' ? { fracao: o.fracao } : {})} {...(typeof o.fator === 'number' ? { fator: o.fator } : {})} />;
        case 'comparar': return comPrograma((codigo) => <Desempenho codigo={codigo} />);
        default: return <Desempenho />;
      }
  }
}

type BlocoOrg = Extract<BlocoTeoria, { tipo: TipoOrganizacao }>;

const TITULO: Record<TipoOrganizacao, string> = {
  datapath: '⎔ Caminho de dados', pipeline: '▤ Pipeline de 5 estágios', cache: '▦ Simulador de cache', desempenho: '⏱ Desempenho',
};

export function BlocoOrganizacao({ bloco }: { bloco: BlocoOrg }) {
  return (
    <div className="bloco">
      <div className="bloco-titulo">{TITULO[bloco.tipo]}</div>
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <FerramentaDoCenario editavel c={{ simulador: bloco.tipo, codigo: bloco.codigo, enderecos: bloco.enderecos, opcoes: bloco.opcoes }} />
    </div>
  );
}
