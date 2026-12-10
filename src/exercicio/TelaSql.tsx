// Tela dos exercícios de SQL (correcao "sql"): enunciado + tabelas do banco | editor + resultado.
// "Executar" mostra o que a consulta devolve; "Conferir" compara com a solução no banco do enunciado;
// "Enviar" compara também nas variações ocultas e registra a submissão (linguagem "sql").
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Exercicio } from '../conteudo/schema';
import type { ResultadoCorrecao } from '../conteudo/correcao';
import { casosSql, corrigirSql } from '../conteudo/correcao-sql';
import { Markdown } from '../components/Markdown';
import { Dificuldade } from '../components/Dificuldade';
import { SaidaExecucao } from '../components/SaidaExecucao';
import { Carregando, useExecucao } from '../components/useExecucao';
import { Editor, type EditorHandle } from '../editor/Editor';
import { Dicas, Solucao } from './Ajuda';
import { PainelResultado } from './PainelResultado';
import { codigoInicialDe } from './modelos';
import type { ContextoExercicio } from './TelaExercicio';
import {
  apagarRascunho, db, registrarDicas, registrarLugar, registrarSolucaoVista, registrarSubmissao, salvarRascunho, useConsulta,
} from '../dados/db';
import { faltamParaSolucao } from '../dados/progresso';
import { run } from '../runners';
import type { RunResult } from '../runners/types';
import { avisarEnvio } from '../moldura/notificacoes';

interface Coluna { nome: string; tipo: string; chave: boolean; ref: string | null }

// Colunas de cada tabela, com a chave primária e as estrangeiras (pragmas do SQLite como tabelas).
const ESTRUTURA = `SELECT m.name, p.name, p.type, p.pk, f."table" || '.' || f."to"
FROM sqlite_master m JOIN pragma_table_info(m.name) p
LEFT JOIN pragma_foreign_key_list(m.name) f ON f."from" = p.name
WHERE m.type = 'table' AND m.name NOT LIKE 'sqlite_%'
ORDER BY m.rowid, p.cid;`;

/** As tabelas do banco do exercício: colunas, chaves e, sob demanda, as linhas. */
export function PainelBanco({ banco }: { banco: string }) {
  const [tabelas, setTabelas] = useState<Map<string, Coluna[]> | null>(null);
  const [erro, setErro] = useState('');
  const [linhas, setLinhas] = useState<Record<string, string>>({});
  const preparo = `.banco ${banco}`;

  useEffect(() => {
    run('sql', ESTRUTURA, preparo, 5000).then((r) => {
      if (r.status !== 'ok') { setErro(r.stderr); return; }
      const m = new Map<string, Coluna[]>();
      for (const [t, nome, tipo, pk, ref] of r.tabelas?.[0]?.linhas ?? []) {
        if (!m.has(String(t))) m.set(String(t), []);
        m.get(String(t))!.push({ nome: String(nome), tipo: String(tipo), chave: Number(pk) > 0, ref: ref === null ? null : String(ref) });
      }
      setTabelas(m);
    }, (e: unknown) => setErro(`Não foi possível carregar o SQLite: ${e instanceof Error ? e.message : String(e)}`));
  }, [preparo]);

  const verLinhas = async (t: string) => {
    const r = await run('sql', `SELECT * FROM "${t}";`, preparo, 5000);
    setLinhas((l) => ({ ...l, [t]: r.stdout || r.stderr }));
  };

  if (erro) return <p className="erro">{erro}</p>;
  if (!tabelas) return <p className="muted">Abrindo o banco…</p>;
  return (
    <div className="banco">
      {[...tabelas].map(([t, colunas]) => (
        <details key={t} className="caso">
          <summary><code>{t}</code><span className="muted" style={{ fontSize: 13 }}>{colunas.map((c) => c.nome).join(', ')}</span></summary>
          <div className="corpo" style={{ display: 'block' }}>
            <table>
              <thead><tr><th scope="col">Coluna</th><th scope="col">Tipo</th><th scope="col">Chave</th></tr></thead>
              <tbody>
                {colunas.map((c) => (
                  <tr key={c.nome}>
                    <td><code>{c.nome}</code></td>
                    <td>{c.tipo || '—'}</td>
                    <td>{c.chave && 'primária'}{c.chave && c.ref && ' · '}{c.ref && <>→ <code>{c.ref}</code></>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {linhas[t] === undefined
              ? <button className="botao pequeno" style={{ marginTop: 6 }} onClick={() => void verLinhas(t)}>Ver as linhas</button>
              : <pre className="saida" style={{ marginTop: 6 }}>{linhas[t]}</pre>}
          </div>
        </details>
      ))}
    </div>
  );
}

interface Props { ex: Exercicio; contexto: ContextoExercicio; rascunho: string | undefined }

export function TelaSql({ ex, contexto, rascunho }: Props) {
  const { local, anterior, proximo, rotaDe } = contexto;
  const editor = useRef<EditorHandle>(null);
  const codigo = useRef(rascunho ?? codigoInicialDe(ex, 'sql'));
  const salvar = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inicio = useRef(Date.now());
  const [aba, setAba] = useState<'enunciado' | 'codigo'>('enunciado');
  const [ocupado, setOcupado] = useState<null | 'executar' | 'teste' | 'envio'>(null);
  const [resultado, setResultado] = useState<{ tipo: 'correcao'; envio: boolean; r: ResultadoCorrecao } | { tipo: 'livre'; r: RunResult } | null>(null);
  const exec = useExecucao('sql');
  const progresso = useConsulta(() => db.progresso.get(ex.id), [ex.id]);
  const tentativas = useConsulta(() => db.submissoes.where('exercicioId').equals(ex.id).count(), [ex.id]);
  const faltam = faltamParaSolucao(progresso, ex.tentativasParaSolucao);
  const ocultas = (ex.variacoes ?? []).length;

  useEffect(() => {
    void registrarLugar({ rota: rotaDe(ex), titulo: ex.titulo, contexto: contexto.descricao });
    return () => clearTimeout(salvar.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const aoMudar = (c: string) => {
    codigo.current = c;
    clearTimeout(salvar.current);
    salvar.current = setTimeout(() => void salvarRascunho(ex.id, 'sql', c), 400);
  };

  const executar = async () => {
    if (ocupado) return;
    setAba('codigo');
    setOcupado('executar');
    try {
      const r = await exec.executar(codigo.current, casosSql(ex)[0]!.entrada, ex.tempoLimiteMs);
      if (r) setResultado({ tipo: 'livre', r });
    } finally {
      setOcupado(null);
    }
  };

  const conferir = async (envio: boolean) => {
    if (ocupado) return;
    setAba('codigo');
    setOcupado(envio ? 'envio' : 'teste');
    try {
      if (!(await exec.preparar())) return;
      const enviado = codigo.current;
      const r = await corrigirSql(ex, enviado, run, envio);
      setResultado({ tipo: 'correcao', envio, r });
      if (envio) {
        const agora = Date.now();
        await registrarSubmissao(local, { linguagem: 'sql', codigo: enviado, resultado: r, tempoGastoMs: agora - inicio.current });
        void avisarEnvio(r, ex.titulo, local);
        inicio.current = agora;
      }
    } finally {
      setOcupado(null);
    }
  };

  // Atalhos também com o foco fora do editor.
  const atalhos = useRef({ rodar: () => {}, enviar: () => {} });
  atalhos.current = { rodar: () => void conferir(false), enviar: () => void conferir(true) };
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.key !== 'Enter' || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      if (e.shiftKey) atalhos.current.enviar(); else atalhos.current.rodar();
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);

  const restaurar = () => {
    if (!confirm('Voltar ao código inicial? O que você escreveu será apagado.')) return;
    editor.current?.definir(codigoInicialDe(ex, 'sql'));
    void apagarRascunho(ex.id, 'sql');
  };

  const aceitoAgora = resultado?.tipo === 'correcao' && resultado.envio && resultado.r.veredito === 'aceito';
  const nomeBanco = ex.banco ? <>banco <code>{ex.banco}</code></> : 'banco vazio';

  return (
    <div>
      <nav className="migalhas" aria-label="Você está em">{contexto.migalhas}</nav>
      <div className="linha" style={{ margin: '8px 0 12px' }}>
        <h1 style={{ margin: 0, fontSize: 24 }}>{ex.titulo}</h1>
        <Dificuldade d={ex.dificuldade} />
        {progresso?.resolvido && <span className="etiqueta ok">✓ resolvido</span>}
        <span className="espaco" />
        {!!tentativas && <Link className="botao pequeno" to={`/historico/${ex.id}`} title="Seu código em cada envio">Histórico ({tentativas})</Link>}
        {anterior && <Link className="botao pequeno" to={rotaDe(anterior)} title={anterior.titulo}>← Anterior</Link>}
        {proximo && <Link className="botao pequeno" to={rotaDe(proximo)} title={proximo.titulo}>Próximo →</Link>}
      </div>

      <div className="abas" role="tablist">
        <button role="tab" aria-selected={aba === 'enunciado'} onClick={() => setAba('enunciado')}>Enunciado</button>
        <button role="tab" aria-selected={aba === 'codigo'} onClick={() => setAba('codigo')}>Consulta</button>
      </div>

      <div className="exercicio tabelas-sql">
        <section className="painel cartao" data-ativo={aba === 'enunciado'} aria-label="Enunciado">
          <Markdown texto={ex.enunciado} />
          {ex.banco && (
            <>
              <h2 style={{ fontSize: 17, marginTop: 20 }}>Tabelas do {nomeBanco}</h2>
              <PainelBanco banco={ex.banco} />
            </>
          )}
          <p className="muted" style={{ fontSize: 14 }}>
            A correção compara o resultado com o da solução no {nomeBanco}{ocultas > 0 && ` e em mais ${ocultas} versão(ões) com outros dados, no envio`}.
            Os nomes das colunas não contam; a ordem das linhas só conta quando o enunciado pede uma ordem.
          </p>
          <Dicas dicas={ex.dicas} vistas={progresso?.dicasVistas ?? 0} aoVer={(n) => void registrarDicas(local, n)} />
          <Solucao codigo={ex.solucao.sql ?? ''} linguagem="sql" faltam={faltam}
            resolvido={progresso?.resolvido ?? false} vista={progresso?.viuSolucao ?? false}
            aoVer={() => void registrarSolucaoVista(local)}
            aoCopiar={(c) => { editor.current?.definir(c); setAba('codigo'); }} />
          <button className="botao primario so-celular" style={{ marginTop: 20, width: '100%' }} onClick={() => setAba('codigo')}>
            Escrever a consulta →
          </button>
        </section>

        <section className="painel painel-codigo" data-ativo={aba === 'codigo'} aria-label="Consulta">
          <Editor ref={editor} valorInicial={codigo.current} linguagem="sql" rotulo="Código SQL"
            aoMudar={aoMudar} aoRodar={() => void conferir(false)} aoEnviar={() => void conferir(true)}
            diagnosticos={resultado?.r.diagnostics} alturaMin="200px" alturaMax="50vh" />
          <div className="linha" style={{ marginTop: 8 }}>
            <button className="botao" onClick={() => void executar()} disabled={!!ocupado}>
              {ocupado === 'executar' ? 'Executando…' : 'Executar'}
            </button>
            <button className="botao" onClick={() => void conferir(false)} disabled={!!ocupado} aria-keyshortcuts="Control+Enter">
              {ocupado === 'teste' ? 'Conferindo…' : 'Conferir'}
            </button>
            <button className="botao primario" onClick={() => void conferir(true)} disabled={!!ocupado} aria-keyshortcuts="Control+Shift+Enter">
              {ocupado === 'envio' ? 'Enviando…' : 'Enviar'}
            </button>
            <span className="muted so-desktop" style={{ fontSize: 13 }}>
              <kbd>Ctrl</kbd>+<kbd>Enter</kbd> confere · <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Enter</kbd> envia
            </span>
            <span className="espaco" />
            <button className="botao pequeno" onClick={restaurar}>Código inicial</button>
          </div>
          {exec.carregando && <Carregando progresso={exec.carregando} />}
          {exec.erroCarga && <p className="erro">{exec.erroCarga}</p>}
          {resultado?.tipo === 'correcao' && <PainelResultado r={resultado.r} envio={resultado.envio} />}
          {resultado?.tipo === 'livre' && <SaidaExecucao r={resultado.r} />}
          {aceitoAgora && (
            <div className="retorno certo linha" style={{ marginTop: 8 }}>
              <span>Exercício resolvido!</span>
              <span className="espaco" />
              {proximo
                ? <Link className="botao sucesso" to={rotaDe(proximo)}>Próximo →</Link>
                : <Link className="botao sucesso" to={contexto.voltar.rota}>{contexto.voltar.texto}</Link>}
            </div>
          )}
          {ex.banco && (
            <details className="so-celular" style={{ marginTop: 12 }}>
              <summary>Tabelas do banco</summary>
              <PainelBanco banco={ex.banco} />
            </details>
          )}
        </section>
      </div>
    </div>
  );
}
