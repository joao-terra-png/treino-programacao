// Tela dos exercícios "simulacao" (AOC parte 3): o cenário (programa, endereços, opções) e as perguntas cujas respostas
// o simulador calcula (src/organizacao/perguntas.ts). Ao acertar (ou pedir a resposta), o simulador abre no cenário.
import { useMemo } from 'react';
import { CodigoEstatico } from '../components/Markdown';
import type { Exercicio } from '../conteudo/schema';
import { riscv } from '../riscv/index';
import { FerramentaDoCenario } from '../organizacao/Blocos';
import { nomeDoMapeamento } from '../organizacao/cache';
import { PREDICOES } from '../organizacao/pipeline';
import { compararResposta, configCache, mostrarCerta, opcoesPipeline, respostasSimulacao } from '../organizacao/perguntas';
import type { ContextoExercicio } from './TelaExercicio';
import { TelaPerguntas } from './TelaPerguntas';
import '../styles/processador.css';
import { CenarioEletronica, PainelEletronica } from '../eletronica/Blocos';
import { ehEletronica } from '../organizacao/perguntas';

const NOME = { datapath: 'Caminho de dados', pipeline: 'Pipeline', cache: 'Cache', desempenho: 'Desempenho', circuito: 'Circuito', cores: 'Código de cores', protoboard: 'Protoboard' } as const;

function Cenario({ ex }: { ex: Exercicio }) {
  const o = ex.opcoes ?? {};
  const entrada = ex.entrada ?? '';
  if (ehEletronica(ex.simulador)) return <CenarioEletronica simulador={ex.simulador} entrada={entrada} />;
  switch (ex.simulador) {
    case 'pipeline': {
      const p = opcoesPipeline(o);
      return (
        <>
          <p className="muted"><b>Pipeline:</b> forwarding {p.forwarding ? 'ligado' : 'desligado'} · desvios: {PREDICOES[p.predicao].toLowerCase()}.</p>
          <CodigoEstatico codigo={entrada} linguagem="riscv" />
        </>
      );
    }
    case 'datapath':
      return (
        <>
          <p className="muted">As perguntas são sobre a {typeof o.passo === 'number' ? `instrução número ${o.passo} executada` : 'última instrução'} do programa.</p>
          <CodigoEstatico codigo={entrada} linguagem="riscv" />
        </>
      );
    case 'cache': {
      const c = configCache(o);
      return (
        <>
          <p className="muted"><b>Cache:</b> {c.tamanho} bytes, blocos de {c.bloco} bytes, {nomeDoMapeamento(c)}, {c.substituicao}, {c.escrita}.</p>
          {o.fonte === 'programa'
            ? <><p className="muted">Acessos: os loads e stores do programa, na ordem em que executam.</p><CodigoEstatico codigo={entrada} linguagem="riscv" /></>
            : <p>Endereços acessados, em ordem (E: = escrita): <code>{entrada.trim().split(/\s+/).join(' ')}</code></p>}
        </>
      );
    }
    default: return null;
  }
}

export function TelaSimulacao({ ex, contexto, rascunho }: { ex: Exercicio; contexto: ContextoExercicio; rascunho: string | undefined }) {
  const r = useMemo(() => respostasSimulacao(ex, riscv), [ex]);
  if ('erro' in r || !ex.simulador) return <p className="erro">Exercício com problema: {'erro' in r ? r.erro : 'falta o simulador'}</p>;
  if (ehEletronica(ex.simulador)) {
    const sim = ex.simulador;
    return (
      <TelaPerguntas ex={ex} contexto={contexto} rascunho={rascunho} linguagem="circuito" certas={r.certas} rotulos={r.rotulos}
        comparar={compararResposta} mostrar={mostrarCerta} etiqueta={`Simulação: ${NOME[sim].toLowerCase()}`}
        descricao={`${ex.titulo} (${NOME[sim]})`} placeholder="resposta"
        ajuda={sim === 'protoboard' ? 'Responda sim ou não.' : sim === 'cores' ? 'Números com vírgula ou ponto; cores separadas por espaço (marrom preto vermelho ouro).' : 'Números com vírgula ou ponto (1,5), na unidade pedida, sem escrevê-la.'}
        dicaErro={sim === 'circuito' ? 'Refaça a conta: lei de Ohm em cada peça e as leis de Kirchhoff nos nós e nas malhas.' : 'Confira com a tabela da teoria.'}
        painelRotulo={sim === 'circuito' ? 'o circuito no simulador' : sim === 'cores' ? 'o código de cores' : 'a protoboard'}
        painel={() => <PainelEletronica simulador={sim} entrada={ex.entrada ?? ''} />}
        cabecalho={<Cenario ex={ex} />} />
    );
  }
  const cenario = { simulador: ex.simulador, codigo: ex.opcoes?.fonte === 'programa' || ex.simulador !== 'cache' ? ex.entrada ?? '' : '', enderecos: ex.simulador === 'cache' ? ex.entrada ?? '' : '', opcoes: ex.opcoes ?? {} };
  return (
    <TelaPerguntas ex={ex} contexto={contexto} rascunho={rascunho} linguagem="riscv" certas={r.certas} rotulos={r.rotulos}
      comparar={compararResposta} mostrar={mostrarCerta} etiqueta={`Simulação: ${NOME[ex.simulador].toLowerCase()}`}
      descricao={`${ex.titulo} (${NOME[ex.simulador]})`} placeholder="resposta"
      ajuda="Números com vírgula ou ponto (1,5); listas separadas por espaço (H M M H para acertos e falhas). Porcentagens sem o %, se quiser."
      dicaErro="Refaça a conta no papel, ciclo a ciclo ou acesso a acesso."
      painelRotulo="o simulador com este cenário"
      painel={() => <FerramentaDoCenario c={cenario} editavel={false} />}
      cabecalho={<Cenario ex={ex} />} />
  );
}
