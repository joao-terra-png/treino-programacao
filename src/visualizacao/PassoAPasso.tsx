// Execução passo a passo de um programa em pseudocódigo: linha atual, variáveis (uma caixa por chamada
// de função), saída e, no modo fluxograma, o nó aceso. Com "Eu sigo o fluxo", antes de cada condição o
// aluno responde se ela é verdadeira ou falsa: só avança acertando.
import { useMemo, useState } from 'react';
import { rastrear, type Evento } from '../pseudo/execucao';
import { gerarFluxograma } from '../pseudo/fluxograma';
import { DesenhoFluxograma } from './Fluxograma';
import { notaDoEvento } from './sonorizar';
import { Controles, Explicacao, PainelCodigo, PainelVariaveis, useTeclasVisualizacao } from './Visualizador';

const VF = (b: boolean) => (b ? 'verdadeira' : 'falsa');

export function explicarEvento(e: Evento): string {
  switch (e.tipo) {
    case 'inicio': return 'O programa começa. Toda variável começa com um valor inicial: 0, 0.0, "" (texto vazio) ou falso.';
    case 'fim': return 'Fim do programa.';
    case 'leia': return `leia: ${e.variavel} recebe ${e.valor}, o próximo valor da entrada.`;
    case 'atrib': return `${e.texto.replace(/<-/g, '←')}: ${e.variavel} passa a valer ${e.valor}.`;
    case 'escreva': return e.texto.trim() ? `escreva: aparece "${e.texto.replace(/\n$/, '')}" na saída.` : 'escreval(): só pula de linha na saída.';
    case 'chamada': return `Chamando ${e.nome}(${e.args}): uma nova caixa de variáveis é criada para ela.`;
    case 'retorno': return `${e.nome} terminou${e.valor !== undefined ? ` e devolveu ${e.valor}` : ''}; a caixa de variáveis dela some.`;
    case 'condicao': {
      const c = `A condição ${e.texto} é ${VF(e.resultado)}`;
      switch (e.comando) {
        case 'se': return `${c}: ${e.resultado ? 'executa o bloco do "entao"' : 'pula para o "senao" (ou para depois do "fimse")'}.`;
        case 'enquanto': return `${c}: ${e.resultado ? 'entra (ou continua) no laço' : 'o laço termina'}.`;
        case 'para': return `${c}: ${e.resultado ? 'executa o corpo do "para"' : 'o "para" termina'}.`;
        case 'repita': return `${c}: ${e.resultado ? 'o "repita" termina' : 'volta para o começo do "repita"'}.`;
        case 'escolha': return `${c}: ${e.resultado ? 'executa este caso' : 'testa o próximo caso'}.`;
      }
    }
  }
}

interface Props {
  codigo: string;
  entrada: string;
  /** "fluxograma" mostra o desenho (e o modo "Eu sigo o fluxo"); "codigo" só o código. */
  modo: 'codigo' | 'fluxograma';
  /** Esconde o campo da entrada (quando quem usa já tem um). */
  semEntrada?: boolean;
}

export function PassoAPasso({ codigo, entrada: entradaInicial, modo, semEntrada = false }: Props) {
  const [entrada, setEntrada] = useState(entradaInicial);
  const [aplicada, setAplicada] = useState(entradaInicial);
  const rastro = useMemo(() => rastrear(codigo, aplicada), [codigo, aplicada]);
  const fluxo = useMemo(() => (modo === 'fluxograma' && rastro.programa ? gerarFluxograma(rastro.programa) : null), [modo, rastro]);
  const linhas = useMemo(() => codigo.replace(/\n$/, '').split('\n'), [codigo]);
  const [i, setI] = useState(0);
  const [desafio, setDesafio] = useState(false);
  const [respondidos, setRespondidos] = useState<Set<number>>(new Set());
  const [errou, setErrou] = useState(false);
  const [acertos, setAcertos] = useState(0);

  const eventos = rastro.eventos;
  const total = eventos.length;
  const prox = eventos[i + 1];
  const perguntar = desafio && prox?.tipo === 'condicao' && !prox.funcao && !respondidos.has(i + 1);
  const irPara = (n: number) => { setErrou(false); setI(Math.max(0, Math.min(total - 1, n))); };
  const teclas = useTeclasVisualizacao(i, total, irPara, !perguntar);

  if (rastro.erro?.tipo === 'sintaxe') {
    return <p className="erro">Erro de sintaxe na linha {rastro.erro.linha}: {rastro.erro.mensagem}</p>;
  }
  const ev = eventos[Math.min(i, total - 1)]!;
  const anterior = i > 0 ? eventos[i - 1] : undefined;
  const ultimo = i === total - 1;

  const responder = (v: boolean) => {
    if (prox?.tipo !== 'condicao') return;
    if (v === prox.resultado) {
      setRespondidos((s) => new Set(s).add(i + 1));
      setAcertos((a) => a + 1);
      setErrou(false);
      setI(i + 1);
    } else setErrou(true);
  };

  return (
    <div className="vis" tabIndex={0} onKeyDown={teclas} aria-label="Execução passo a passo">
      {!semEntrada && (
        <form className="vis-entrada" onSubmit={(e) => { e.preventDefault(); setAplicada(entrada); setI(0); setRespondidos(new Set()); setAcertos(0); }}>
          <label className="vis-campo" style={{ flex: 1, minWidth: 160 }}>
            <span>Entrada</span>
            <textarea className="entrada" rows={Math.min(4, Math.max(1, entrada.split('\n').length))} value={entrada}
              onChange={(e) => setEntrada(e.target.value)} spellCheck={false} />
          </label>
          <button className="botao pequeno" type="submit" disabled={entrada === aplicada}>Usar esta entrada</button>
        </form>
      )}
      <Controles i={i} total={total} irPara={irPara} podeAvancar={!perguntar} nota={(k) => notaDoEvento(eventos[k])} />
      {fluxo && (
        <label className="vis-desafio">
          <input type="checkbox" checked={desafio} onChange={(e) => { setDesafio(e.target.checked); setErrou(false); }} />
          <span style={{ flex: '1 1 200px' }}>Eu sigo o fluxo: antes de cada decisão, eu digo se a condição é verdadeira ou falsa</span>
          {desafio && acertos > 0 && <span className="etiqueta ok">{acertos} {acertos === 1 ? 'acerto' : 'acertos'}</span>}
        </label>
      )}
      <Explicacao>
        <span className="muted">Linha {ev.linha}{ev.funcao ? ` (em ${ev.funcao})` : ''}: </span>{explicarEvento(ev)}
        {ultimo && rastro.erro && <div className="erro" style={{ marginTop: 6 }}>{rastro.erro.tipo === 'limite' ? 'Parou: ' : `Erro na linha ${rastro.erro.linha}: `}{rastro.erro.mensagem}</div>}
      </Explicacao>
      {perguntar && prox?.tipo === 'condicao' && (
        <div className="vis-pergunta" role="group" aria-label="Para onde o fluxo vai?">
          <span>A condição <code>{prox.texto}</code> é…</span>
          <button className="botao pequeno" onClick={() => responder(true)}>Verdadeira (V)</button>
          <button className="botao pequeno" onClick={() => responder(false)}>Falsa (F)</button>
          {errou && <span className="erro" role="alert">Ainda não: confira os valores das variáveis.</span>}
        </div>
      )}
      <div className="vis-principal">
        <div className="vis-area">
          {fluxo
            ? <DesenhoFluxograma f={fluxo} ativo={ev.funcao ? undefined : ev.no} />
            : <PainelCodigo opcoes={[{ id: 'pseudocodigo', rotulo: 'Pseudocódigo', linhas, realce: 'pseudocodigo' }]} destacadas={[ev.linha - 1]} linguagem="pseudocodigo" />}
        </div>
        <div className="vis-lado">
          {fluxo && <PainelCodigo opcoes={[{ id: 'pseudocodigo', rotulo: 'Pseudocódigo', linhas, realce: 'pseudocodigo' }]} destacadas={[ev.linha - 1]} linguagem="pseudocodigo" />}
          {ev.quadros?.map((q, k) => {
            const ant = anterior?.quadros?.[k];
            const valores = Object.fromEntries(q.vars.map((v) => [v.nome, v.valor]));
            return (
              <PainelVariaveis key={k} titulo={k === 0 ? 'Variáveis' : `Variáveis de ${q.nome}`} atual={valores}
                anterior={ant && ant.nome === q.nome ? Object.fromEntries(ant.vars.map((v) => [v.nome, v.valor])) : undefined} />
            );
          })}
          <div>
            <div className="vis-subtitulo">Saída</div>
            <pre className="saida vis-saida">{ev.saida || <span className="muted">(nada ainda)</span>}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}
