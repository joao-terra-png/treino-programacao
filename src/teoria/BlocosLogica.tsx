// Blocos da teoria da Fase 4: visualizar (algoritmo do registro), passo a passo / fluxograma,
// teste de mesa e tabela-verdade.
import { useMemo, useState } from 'react';
import { CodigoEstatico, Markdown } from '../components/Markdown';
import type { BlocoTeoria } from '../conteudo/teoria';
import { classificar, montarTabelaVerdade } from '../pseudo/tabela-verdade';
import { montarTesteDeMesa, valorCorreto } from '../pseudo/teste-de-mesa';
import { certosVerdade, compararVF, GradeMesa, GradeVerdade, useConferencia } from '../visualizacao/Grades';
import { PassoAPasso } from '../visualizacao/PassoAPasso';
import { VISUALIZACAO } from '../visualizacao/registro';
import { lerEntradaTexto, VisualizacaoAlgoritmo } from '../visualizacao/VisualizacaoAlgoritmo';
import { AvisoErro } from './AvisoErro';
import { som } from '../moldura/notificacoes';

type B<T extends BlocoTeoria['tipo']> = Extract<BlocoTeoria, { tipo: T }>;

export function BlocoVisualizar({ bloco }: { bloco: B<'visualizar'> }) {
  const vis = VISUALIZACAO.get(bloco.id);
  if (!vis) return <p className="erro">Visualização "{bloco.id}" não existe.</p>;
  return (
    <div className="bloco">
      <div className="bloco-titulo">🎬 {vis.titulo}</div>
      {bloco.texto ? <Markdown texto={bloco.texto} /> : <p className="muted" style={{ marginTop: 0 }}>{vis.resumo}</p>}
      <VisualizacaoAlgoritmo vis={vis} entradaInicial={lerEntradaTexto(vis, bloco.entrada)} />
    </div>
  );
}

export function BlocoPassoAPasso({ bloco }: { bloco: B<'passo-a-passo'> }) {
  return (
    <div className="bloco">
      <div className="bloco-titulo">{bloco.fluxograma ? '🔀 Fluxograma' : '👣 Passo a passo'}</div>
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <PassoAPasso codigo={bloco.codigo} entrada={bloco.entrada} modo={bloco.fluxograma ? 'fluxograma' : 'codigo'} />
    </div>
  );
}

/** Resumo depois de conferir: quantas certas, sem dizer o valor das erradas. */
function Retorno({ acertou, revelado, conferido, certas, total }: { acertou: boolean; revelado: boolean; conferido: boolean; certas: number; total: number }) {
  return (
    <div aria-live="polite">
      {acertou && <div className="retorno certo"><strong>Tudo certo!</strong></div>}
      {conferido && !acertou && !revelado && (
        <AvisoErro>{certas} de {total} {certas === 1 ? 'célula certa' : 'células certas'}; as erradas estão marcadas. Refaça a partir da primeira errada.</AvisoErro>
      )}
      {revelado && <div className="retorno revelado">As respostas estão na tabela (as que você já tinha acertado continuam em verde).</div>}
    </div>
  );
}

export function BlocoTesteDeMesa({ bloco }: { bloco: B<'teste-de-mesa'> }) {
  const mesa = useMemo(() => montarTesteDeMesa(bloco.codigo, bloco.entrada, bloco.colunas), [bloco]);
  if ('erro' in mesa) return <p className="erro">Teste de mesa: {mesa.erro}</p>;
  return <TesteDeMesaInterativo bloco={bloco} mesa={mesa} />;
}

function TesteDeMesaInterativo({ bloco, mesa }: { bloco: B<'teste-de-mesa'>; mesa: Exclude<ReturnType<typeof montarTesteDeMesa>, { erro: string }> }) {
  const certos = mesa.linhas.map((l) => l.valor);
  const c = useConferencia(certos, valorCorreto);
  const [certas, setCertas] = useState(0);
  const [verPassos, setVerPassos] = useState(false);
  const conferido = c.marcas.length > 0;
  return (
    <div className="bloco">
      <div className="bloco-titulo">📋 Teste de mesa</div>
      {bloco.texto && <Markdown texto={bloco.texto} />}
      <CodigoEstatico codigo={bloco.codigo} linguagem="pseudocodigo" />
      {bloco.entrada && <p className="muted" style={{ fontSize: 14 }}>Entrada: <code>{bloco.entrada.replaceAll('\n', ' ⏎ ')}</code></p>}
      <p className="muted" style={{ fontSize: 14 }}>
        Cada linha da tabela é um passo da execução: escreva o novo valor da variável, V ou F para a condição
        testada, ou o que o programa escreveu.
      </p>
      <GradeMesa mesa={mesa} respostas={c.respostas} marcas={c.marcas} aoMudar={c.mudar} travada={c.encerrado} />
      <div className="linha acoes">
        {!c.encerrado && <button className="botao primario" disabled={!c.preenchidas} onClick={() => setCertas(c.conferir())}>Conferir</button>}
        {!c.encerrado && c.tentativas > 0 && <button className="botao" onClick={() => { som('dica'); c.revelar(); }}>Revelar resposta</button>}
        {c.encerrado && <button className="botao" onClick={() => setVerPassos((v) => !v)}>{verPassos ? 'Esconder' : 'Ver'} o passo a passo</button>}
      </div>
      <Retorno acertou={c.acertou} revelado={c.revelado} conferido={conferido} certas={certas} total={certos.length} />
      {verPassos && <div style={{ marginTop: 12 }}><PassoAPasso codigo={bloco.codigo} entrada={bloco.entrada} modo="codigo" semEntrada /></div>}
    </div>
  );
}

const CLASSE = { tautologia: 'tautologia (sempre V)', contradicao: 'contradição (sempre F)', contingencia: 'contingência (às vezes V, às vezes F)' } as const;

export function BlocoTabelaVerdade({ bloco }: { bloco: B<'tabela-verdade'> }) {
  return (
    <div className="bloco">
      <div className="bloco-titulo">🔢 Tabela-verdade</div>
      {bloco.texto && <Markdown texto={bloco.texto} />}
      {bloco.modo === 'livre' ? <TabelaLivre inicial={bloco.expressao} />
        : bloco.modo === 'mostrar' ? <TabelaPronta expressao={bloco.expressao} />
        : <TabelaPreencher expressao={bloco.expressao} />}
    </div>
  );
}

function TabelaPronta({ expressao }: { expressao: string }) {
  const t = useMemo(() => montarTabelaVerdade(expressao), [expressao]);
  if ('erro' in t) return <p className="erro">{t.erro}</p>;
  return (
    <>
      <p style={{ marginTop: 0 }}><code>{expressao}</code></p>
      <GradeVerdade t={t} mostrar />
      <p className="muted" style={{ fontSize: 14 }}>Resultado: {CLASSE[classificar(t)]}.</p>
    </>
  );
}

function TabelaLivre({ inicial }: { inicial: string }) {
  const [texto, setTexto] = useState(inicial || 'nao (p e q)');
  const t = useMemo(() => (texto.trim() ? montarTabelaVerdade(texto) : null), [texto]);
  return (
    <>
      <label className="vis-campo">
        <span>Digite uma expressão (conectivos: <code>e</code>, <code>ou</code>, <code>nao</code>, <code>xou</code>, <code>-&gt;</code>, <code>&lt;-&gt;</code>)</span>
        <input value={texto} onChange={(e) => setTexto(e.target.value)} spellCheck={false} autoComplete="off" style={{ maxWidth: 480 }} />
      </label>
      <div style={{ marginTop: 10 }} aria-live="polite">
        {t && ('erro' in t
          ? <p className="erro">{t.erro}</p>
          : <><GradeVerdade t={t} mostrar /><p className="muted" style={{ fontSize: 14 }}>Resultado: {CLASSE[classificar(t)]}.</p></>)}
      </div>
    </>
  );
}

function TabelaPreencher({ expressao }: { expressao: string }) {
  const t = useMemo(() => montarTabelaVerdade(expressao), [expressao]);
  if ('erro' in t) return <p className="erro">{t.erro}</p>;
  return <TabelaPreencherGrade expressao={expressao} t={t} />;
}

function TabelaPreencherGrade({ expressao, t }: { expressao: string; t: Exclude<ReturnType<typeof montarTabelaVerdade>, { erro: string }> }) {
  const certos = certosVerdade(t);
  const c = useConferencia(certos, compararVF);
  const [certas, setCertas] = useState(0);
  return (
    <>
      <p style={{ marginTop: 0 }}>Complete a tabela de <code>{expressao}</code> (toque numa célula para alternar entre V e F):</p>
      <GradeVerdade t={t} respostas={c.respostas} marcas={c.marcas} aoMudar={c.mudar} travada={c.encerrado} />
      <div className="linha acoes">
        {!c.encerrado && <button className="botao primario" disabled={!c.preenchidas} onClick={() => setCertas(c.conferir())}>Conferir</button>}
        {!c.encerrado && c.tentativas > 0 && <button className="botao" onClick={() => { som('dica'); c.revelar(); }}>Revelar resposta</button>}
      </div>
      <Retorno acertou={c.acertou} revelado={c.revelado} conferido={c.marcas.length > 0} certas={certas} total={certos.length} />
    </>
  );
}
