// Tela dos exercícios de correção especial: teste de mesa e tabela-verdade. Não há editor: o aluno
// preenche a tabela, e cada "Enviar" vira uma submissão (linguagem "pseudocodigo", com a tabela enviada
// como texto) para o progresso e as estatísticas funcionarem igual aos outros exercícios.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CodigoEstatico, Markdown } from '../components/Markdown';
import { Dificuldade } from '../components/Dificuldade';
import type { ResultadoCorrecao } from '../conteudo/correcao';
import type { Exercicio } from '../conteudo/schema';
import {
  db, registrarDicas, registrarLugar, registrarSolucaoVista, registrarSubmissao, salvarRascunho, useConsulta,
} from '../dados/db';
import { faltamParaSolucao } from '../dados/progresso';
import { montarTabelaVerdade, type TabelaVerdade } from '../pseudo/tabela-verdade';
import { montarTesteDeMesa, valorCorreto, type TesteDeMesa } from '../pseudo/teste-de-mesa';
import { aplicarNovoValor, certosVerdade, compararVF, GradeMesa, GradeVerdade, type Marca, type NovoValor } from '../visualizacao/Grades';
import { PassoAPasso } from '../visualizacao/PassoAPasso';
import { Dicas } from './Ajuda';
import type { ContextoExercicio } from './TelaExercicio';
import { avisarEnvio } from '../moldura/notificacoes';

type Modelo =
  | { tipo: 'teste-de-mesa'; mesa: TesteDeMesa; certos: string[] }
  | { tipo: 'tabela-verdade'; t: TabelaVerdade; certos: string[] };

function montar(ex: Exercicio): Modelo | { erro: string } {
  if (ex.correcao === 'teste-de-mesa') {
    const mesa = montarTesteDeMesa(ex.algoritmo ?? '', ex.entrada ?? '', ex.colunas);
    return 'erro' in mesa ? mesa : { tipo: 'teste-de-mesa', mesa, certos: mesa.linhas.map((l) => l.valor) };
  }
  const t = montarTabelaVerdade(ex.expressao ?? '');
  return 'erro' in t ? t : { tipo: 'tabela-verdade', t, certos: certosVerdade(t) };
}

/** A tabela enviada como texto (vai no histórico e no zip das soluções). */
export function tabelaComoTexto(m: Modelo, respostas: string[], ex: Exercicio): string {
  const r = (k: number) => respostas[k]?.trim() || '?';
  if (m.tipo === 'teste-de-mesa') {
    return [
      `// Teste de mesa: ${ex.titulo}`,
      ...(ex.entrada ? [`// entrada: ${ex.entrada.replaceAll('\n', ' ⏎ ')}`] : []),
      '// linha | comando | coluna = resposta',
      ...m.mesa.linhas.map((l, k) => `// ${l.linha} | ${l.comando} | ${l.coluna} = ${r(k)}`),
      '',
      ex.algoritmo ?? '',
    ].join('\n');
  }
  const nc = m.t.colunas.length;
  return [
    `// Tabela-verdade de: ${ex.expressao}`,
    `// ${m.t.variaveis.join(' ')} | ${m.t.colunas.join(' | ')}`,
    ...m.t.linhas.map((l, i) => `// ${l.variaveis.map((v) => (v ? 'V' : 'F')).join(' ')} | ${l.colunas.map((_, c) => r(i * nc + c)).join(' | ')}`),
  ].join('\n');
}

function lerRascunhoTabela(rascunho: string | undefined, n: number): string[] {
  try {
    const v: unknown = rascunho ? JSON.parse(rascunho) : null;
    if (Array.isArray(v) && v.length === n && v.every((x) => typeof x === 'string')) return v as string[];
  } catch { /* rascunho antigo ou de outro formato */ }
  return Array.from({ length: n }, () => '');
}

export function TelaTabela({ ex, contexto, rascunho }: { ex: Exercicio; contexto: ContextoExercicio; rascunho: string | undefined }) {
  const m = useMemo(() => montar(ex), [ex]);
  if ('erro' in m) return <p className="erro">Exercício com problema: {m.erro}</p>;
  return <TelaTabelaModelo ex={ex} contexto={contexto} rascunho={rascunho} m={m} />;
}

function TelaTabelaModelo({ ex, contexto, rascunho, m }: { ex: Exercicio; contexto: ContextoExercicio; rascunho: string | undefined; m: Modelo }) {
  const { local, anterior, proximo, rotaDe } = contexto;
  const compara = m.tipo === 'teste-de-mesa' ? valorCorreto : compararVF;
  const [respostas, setRespostas] = useState(() => lerRascunhoTabela(rascunho, m.certos.length));
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [ultimo, setUltimo] = useState<{ certas: number; aceito: boolean } | null>(null);
  const [verPassos, setVerPassos] = useState(false);
  const inicio = useRef(Date.now());
  const mexeu = useRef(false);
  const progresso = useConsulta(() => db.progresso.get(ex.id), [ex.id]);
  const tentativas = useConsulta(() => db.submissoes.where('exercicioId').equals(ex.id).count(), [ex.id]);
  const faltam = faltamParaSolucao(progresso, ex.tentativasParaSolucao);

  useEffect(() => {
    void registrarLugar({ rota: rotaDe(ex), titulo: ex.titulo, contexto: contexto.descricao });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rascunho: salva meio segundo depois da última mudança feita pelo aluno.
  useEffect(() => {
    if (!mexeu.current) return;
    const t = setTimeout(() => void salvarRascunho(ex.id, 'pseudocodigo', JSON.stringify(respostas)), 500);
    return () => clearTimeout(t);
  }, [respostas, ex.id]);

  const mudar = (k: number, v: NovoValor) => {
    mexeu.current = true;
    setRespostas((r) => r.map((x, j) => (j === k ? aplicarNovoValor(v, x) : x)));
    setMarcas((ms) => ms.map((x, j) => (j === k ? undefined : x)));
    setUltimo(null);
  };

  const enviar = async () => {
    setEnviando(true);
    const ok = m.certos.map((c, k) => compara(c, respostas[k] ?? ''));
    const certas = ok.filter(Boolean).length;
    const aceito = certas === m.certos.length;
    const r: ResultadoCorrecao = {
      veredito: aceito ? 'aceito' : 'resposta_errada',
      casos: ok.map((v, k) => ({
        indice: k, oculto: false, veredito: v ? 'aceito' : 'resposta_errada', entrada: '', esperado: '', obtido: respostas[k] ?? '', stderr: '', timeMs: 0,
      })),
      naoExecutados: 0, timeMs: 0, diagnostics: [],
    };
    setMarcas(ok.map((v) => (v ? 'certa' : 'errada')));
    setUltimo({ certas, aceito });
    try {
      await registrarSubmissao(local, { linguagem: 'pseudocodigo', codigo: tabelaComoTexto(m, respostas, ex), resultado: r, tempoGastoMs: Date.now() - inicio.current });
      void avisarEnvio(r, ex.titulo, local);
    } finally {
      setEnviando(false);
    }
  };

  const verResposta = () => {
    void registrarSolucaoVista(local);
    setRespostas(m.certos);
    setMarcas(m.certos.map((c, k) => (compara(c, respostas[k] ?? '') ? 'certa' : 'revelada')));
    setUltimo(null);
  };

  const resolvido = progresso?.resolvido ?? false;
  const preenchidas = respostas.filter((r) => r.trim()).length;

  return (
    <div>
      <nav className="migalhas" aria-label="Você está em">{contexto.migalhas}</nav>
      <div className="linha" style={{ margin: '8px 0 12px' }}>
        <h1 style={{ margin: 0, fontSize: 24 }}>{ex.titulo}</h1>
        <Dificuldade d={ex.dificuldade} />
        <span className="etiqueta">{m.tipo === 'teste-de-mesa' ? 'Teste de mesa' : 'Tabela-verdade'}</span>
        {resolvido && <span className="etiqueta ok">✓ resolvido</span>}
        <span className="espaco" />
        {!!tentativas && <Link className="botao pequeno" to={`/historico/${ex.id}`} title="Suas respostas em cada envio">Histórico ({tentativas})</Link>}
        {anterior && <Link className="botao pequeno" to={rotaDe(anterior)} title={anterior.titulo}>← Anterior</Link>}
        {proximo && <Link className="botao pequeno" to={rotaDe(proximo)} title={proximo.titulo}>Próximo →</Link>}
      </div>

      <section className="cartao" style={{ maxWidth: 1000 }}>
        <Markdown texto={ex.enunciado} />
        {m.tipo === 'teste-de-mesa' && (
          <>
            <CodigoEstatico codigo={ex.algoritmo ?? ''} linguagem="pseudocodigo" />
            {ex.entrada && <p className="muted" style={{ fontSize: 14 }}>Entrada: <code>{ex.entrada.replaceAll('\n', ' ⏎ ')}</code></p>}
            <p className="muted" style={{ fontSize: 14 }}>
              Cada linha é um passo da execução: escreva o novo valor da variável, V ou F para a condição testada, ou o que o
              programa escreveu. Textos sem aspas; números reais com ponto ou vírgula.
            </p>
            <GradeMesa mesa={m.mesa} respostas={respostas} marcas={marcas} aoMudar={mudar} travada={enviando} />
          </>
        )}
        {m.tipo === 'tabela-verdade' && (
          <>
            <p>Expressão: <code>{ex.expressao}</code> <span className="muted" style={{ fontSize: 14 }}>(toque numa célula para alternar entre V e F)</span></p>
            <GradeVerdade t={m.t} respostas={respostas} marcas={marcas} aoMudar={mudar} travada={enviando} />
          </>
        )}
        <div className="linha" style={{ marginTop: 12 }}>
          <button className="botao primario" onClick={() => void enviar()} disabled={enviando || !preenchidas}>{enviando ? 'Enviando…' : 'Enviar'}</button>
          <span className="muted" style={{ fontSize: 13 }}>{preenchidas} de {m.certos.length} preenchidas</span>
        </div>
        <div aria-live="polite">
          {ultimo && !ultimo.aceito && (
            <div className="retorno errado">
              <strong>Ainda não.</strong> {ultimo.certas} de {m.certos.length} certas; as erradas estão marcadas em vermelho.
              {m.tipo === 'teste-de-mesa' && ' Refaça a partir da primeira errada: um erro costuma arrastar os seguintes.'}
            </div>
          )}
          {ultimo?.aceito && (
            <div className="retorno certo linha">
              <span>Exercício resolvido!</span>
              <span className="espaco" />
              {proximo
                ? <Link className="botao sucesso" to={rotaDe(proximo)}>Próximo →</Link>
                : <Link className="botao sucesso" to={contexto.voltar.rota}>{contexto.voltar.texto}</Link>}
            </div>
          )}
        </div>

        <Dicas dicas={ex.dicas} vistas={progresso?.dicasVistas ?? 0} aoVer={(n) => void registrarDicas(local, n)} />

        <section style={{ marginTop: 20 }}>
          <h2 style={{ fontSize: 17 }}>Resposta</h2>
          {faltam > 0 && !resolvido
            ? <p className="muted" style={{ fontSize: 14 }}>Libera quando você acertar ou depois de mais {faltam} {faltam === 1 ? 'envio' : 'envios'}.</p>
            : (
              <div className="linha">
                {!resolvido && <button className="botao pequeno" onClick={verResposta}>Preencher com a resposta</button>}
                {m.tipo === 'teste-de-mesa' && (
                  <button className="botao pequeno" onClick={() => setVerPassos((v) => !v)}>{verPassos ? 'Esconder' : 'Ver'} a execução passo a passo</button>
                )}
                {!resolvido && <span className="muted" style={{ fontSize: 13 }}>Fica registrado que você viu a resposta.</span>}
              </div>
            )}
          {verPassos && m.tipo === 'teste-de-mesa' && (
            <div style={{ marginTop: 12 }}><PassoAPasso codigo={ex.algoritmo ?? ''} entrada={ex.entrada ?? ''} modo="codigo" semEntrada /></div>
          )}
        </section>
      </section>
    </div>
  );
}
