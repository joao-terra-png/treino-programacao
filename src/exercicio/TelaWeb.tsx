// Tela dos exercícios Web (correcao "dom"): enunciado | editor de HTML + prévia ao vivo + verificações.
// "Conferir" roda as verificações visíveis; "Enviar" roda todas e registra a submissão (como nos outros exercícios).
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Exercicio } from '../conteudo/schema';
import { VEREDITO_TEXTO, type ResultadoCorrecao } from '../conteudo/correcao';
import { corrigirDom } from '../conteudo/correcao-dom';
import { Markdown } from '../components/Markdown';
import { Dificuldade } from '../components/Dificuldade';
import { Previa } from '../components/Previa';
import { Editor, type EditorHandle } from '../editor/Editor';
import { Dicas, Solucao } from './Ajuda';
import { ModulosProntos } from './ModulosProntos';
import { codigoInicialDe } from './modelos';
import type { ContextoExercicio } from './TelaExercicio';
import {
  apagarRascunho, db, registrarDicas, registrarLugar, registrarSolucaoVista, registrarSubmissao, salvarRascunho, useConsulta,
} from '../dados/db';
import { faltamParaSolucao } from '../dados/progresso';
import { rodarNoIframe } from '../runners/web-nucleo';
import { novoCanal } from '../runners/iframe-host';
import { avisarEnvio } from '../moldura/notificacoes';

interface Props { ex: Exercicio; contexto: ContextoExercicio; rascunho: string | undefined }

export function PainelVerificacoes({ r, envio }: { r: ResultadoCorrecao; envio: boolean }) {
  const certas = r.casos.filter((c) => c.veredito === 'aceito').length;
  const ok = r.veredito === 'aceito';
  return (
    <div className="resultado" aria-live="polite">
      <div className="linha">
        <span className={`veredito ${ok ? 'ok' : r.veredito === 'timeout' ? 'aviso' : 'erro'}`}>{ok && envio ? '🎉 Aceito!' : VEREDITO_TEXTO[r.veredito]}</span>
        <span className="muted" style={{ fontSize: 14 }}>{envio ? 'Envio' : 'Verificações visíveis'} · {certas} de {r.casos.length}</span>
      </div>
      {ok && !envio && <p className="muted" style={{ fontSize: 14, margin: '4px 0' }}>Passou nas verificações visíveis. Agora envie para rodar as ocultas também.</p>}
      <ul className="verificacoes">
        {r.casos.map((c) => (
          <li key={c.indice} className={c.veredito === 'aceito' ? 'ok' : 'erro'}>
            <span aria-hidden>{c.veredito === 'aceito' ? '✓' : '✗'}</span>{' '}
            <span>{c.oculto ? `Verificação oculta ${c.indice + 1}` : c.entrada}</span>
            {c.veredito !== 'aceito' && c.obtido && <pre className="saida erro">{c.oculto && c.veredito === 'resposta_errada' ? 'Pense nos detalhes do enunciado que ainda não foram conferidos.' : c.obtido}</pre>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TelaWeb({ ex, contexto, rascunho }: Props) {
  const { local, anterior, proximo, rotaDe } = contexto;
  const editor = useRef<EditorHandle>(null);
  const [codigo, setCodigo] = useState(rascunho ?? codigoInicialDe(ex, 'html'));
  const salvar = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inicio = useRef(Date.now());
  const [aba, setAba] = useState<'enunciado' | 'codigo'>('enunciado');
  const [ocupado, setOcupado] = useState<null | 'teste' | 'envio'>(null);
  const [resultado, setResultado] = useState<{ envio: boolean; r: ResultadoCorrecao } | null>(null);
  const progresso = useConsulta(() => db.progresso.get(ex.id), [ex.id]);
  const tentativas = useConsulta(() => db.submissoes.where('exercicioId').equals(ex.id).count(), [ex.id]);
  const faltam = faltamParaSolucao(progresso, ex.tentativasParaSolucao);
  const verificacoes = ex.verificacoes ?? [];
  const visiveis = verificacoes.filter((v) => !v.oculto);

  useEffect(() => {
    void registrarLugar({ rota: rotaDe(ex), titulo: ex.titulo, contexto: contexto.descricao });
    return () => clearTimeout(salvar.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const aoMudar = (c: string) => {
    setCodigo(c);
    clearTimeout(salvar.current);
    salvar.current = setTimeout(() => void salvarRascunho(ex.id, 'html', c), 400);
  };

  const conferir = async (envio: boolean) => {
    if (ocupado) return;
    setAba('codigo');
    setOcupado(envio ? 'envio' : 'teste');
    try {
      const enviado = codigo;
      const r = await corrigirDom(envio ? verificacoes : visiveis, enviado, rodarNoIframe,
        { tempoLimiteMs: ex.tempoLimiteMs, canal: novoCanal, ...(ex.modulos ? { modulos: ex.modulos } : {}) });
      setResultado({ envio, r });
      if (envio) {
        const agora = Date.now();
        await registrarSubmissao(local, { linguagem: 'html', codigo: enviado, resultado: r, tempoGastoMs: agora - inicio.current });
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
    editor.current?.definir(codigoInicialDe(ex, 'html'));
    void apagarRascunho(ex.id, 'html');
  };

  const aceitoAgora = resultado?.envio && resultado.r.veredito === 'aceito';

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
        <button role="tab" aria-selected={aba === 'codigo'} onClick={() => setAba('codigo')}>Código e prévia</button>
      </div>

      <div className="exercicio">
        <section className="painel cartao" data-ativo={aba === 'enunciado'} aria-label="Enunciado">
          <Markdown texto={ex.enunciado} />
          {ex.modulos && <ModulosProntos modulos={ex.modulos} />}
          <h2 style={{ fontSize: 17, marginTop: 20 }}>O que vai ser conferido</h2>
          <ul className="verificacoes">
            {visiveis.map((v, i) => <li key={i}><span aria-hidden>☐</span> {v.descricao}</li>)}
            {verificacoes.length > visiveis.length && (
              <li className="muted">+ {verificacoes.length - visiveis.length} verificação(ões) oculta(s) no envio</li>
            )}
          </ul>
          <Dicas dicas={ex.dicas} vistas={progresso?.dicasVistas ?? 0} aoVer={(n) => void registrarDicas(local, n)} />
          <Solucao codigo={ex.solucao.html ?? ''} linguagem="html" faltam={faltam}
            resolvido={progresso?.resolvido ?? false} vista={progresso?.viuSolucao ?? false}
            aoVer={() => void registrarSolucaoVista(local)}
            aoCopiar={(c) => { editor.current?.definir(c); setAba('codigo'); }} />
          <button className="botao primario so-celular" style={{ marginTop: 20, width: '100%' }} onClick={() => setAba('codigo')}>
            Escrever o código →
          </button>
        </section>

        <section className="painel painel-codigo" data-ativo={aba === 'codigo'} aria-label="Código e prévia">
          <Editor ref={editor} valorInicial={codigo} linguagem="html" rotulo="Código da página (HTML, CSS e JavaScript)"
            aoMudar={aoMudar} aoRodar={() => void conferir(false)} aoEnviar={() => void conferir(true)}
            diagnosticos={resultado?.r.diagnostics} {...(ex.modulos ? { modulos: ex.modulos } : {})}
            alturaMin="220px" alturaMax="45vh" />
          <div className="linha" style={{ marginTop: 8 }}>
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
          {resultado && <PainelVerificacoes r={resultado.r} envio={resultado.envio} />}
          {aceitoAgora && (
            <div className="retorno certo linha" style={{ marginTop: 8 }}>
              <span>Exercício resolvido!</span>
              <span className="espaco" />
              {proximo
                ? <Link className="botao sucesso" to={rotaDe(proximo)}>Próximo →</Link>
                : <Link className="botao sucesso" to={contexto.voltar.rota}>{contexto.voltar.texto}</Link>}
            </div>
          )}
          <Previa codigo={codigo} {...(ex.modulos ? { modulos: ex.modulos } : {})} />
        </section>
      </div>
    </div>
  );
}
