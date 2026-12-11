// Tela de um exercício (enunciado + editor + correção), usada pelas trilhas (pages/Exercicio.tsx) e
// pelos problemas gerais (pages/Problema.tsx). O que muda entre os dois vem em `contexto`.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { corrigir, type ResultadoCorrecao } from '../conteudo/correcao';
import { TAGS, type Exercicio } from '../conteudo/schema';
import { Carregando, useExecucao } from '../components/useExecucao';
import { Markdown } from '../components/Markdown';
import { SaidaExecucao } from '../components/SaidaExecucao';
import { Dificuldade } from '../components/Dificuldade';
import type { EditorHandle } from '../editor/Editor';
import { EditorArquivos } from '../editor/EditorArquivos';
import { comProntosOriginais } from '../conteudo/arquivos';
import { Dicas, Solucao } from './Ajuda';
import { PainelResultado } from './PainelResultado';
import { codigoInicialDe } from './modelos';
import { ModulosProntos } from './ModulosProntos';
import { usaExpress } from '../runners/express-simulado';
import {
  apagarRascunho, db, lerLinguagemPreferida, lerRascunho, registrarDicas, registrarLugar, registrarSolucaoVista,
  registrarSubmissao, salvarLinguagemPreferida, salvarRascunho, useConsulta,
} from '../dados/db';
import { faltamParaSolucao, type Local } from '../dados/progresso';
import { hostFor, LANG_LABEL, run } from '../runners';
import type { Lang, RunResult } from '../runners/types';
import { avisarEnvio } from '../moldura/notificacoes';

export interface ContextoExercicio {
  /** Onde o exercício conta nas estatísticas (trilha/tópico). */
  local: Local;
  migalhas: ReactNode;
  rotaDe: (e: Exercicio) => string;
  anterior?: Exercicio;
  proximo?: Exercicio;
  /** Texto do "Continuar de onde parei" (ex.: "Python · Condicionais"). */
  descricao: string;
  /** Para onde ir depois de resolver o último exercício da lista. */
  voltar: { rota: string; texto: string };
}

/** Linguagem e rascunho iniciais (carregados antes de mostrar a tela, para o editor já abrir certo). */
export async function prepararExercicio(ex: Exercicio): Promise<{ lang: Lang; rascunho: string | undefined }> {
  let lang = ex.linguagens[0]!;
  if (ex.linguagens.length > 1) {
    const preferida = await lerLinguagemPreferida().catch(() => undefined);
    if (preferida && ex.linguagens.includes(preferida)) lang = preferida;
  }
  const rascunho = await lerRascunho(ex.id, lang).catch(() => undefined);
  return { lang, rascunho };
}

type Resultado =
  | { tipo: 'correcao'; envio: boolean; r: ResultadoCorrecao }
  | { tipo: 'livre'; r: RunResult };

interface Props {
  ex: Exercicio;
  contexto: ContextoExercicio;
  lang: Lang;
  rascunho: string | undefined;
}

export function TelaExercicio({ ex, contexto, lang: langInicial, rascunho }: Props) {
  const { local, anterior, proximo, rotaDe } = contexto;
  const [lang, setLang] = useState<Lang>(langInicial);
  const editor = useRef<EditorHandle>(null);
  const codigo = useRef(rascunho ?? codigoInicialDe(ex, langInicial));
  const salvar = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inicio = useRef(Date.now());
  const [aba, setAba] = useState<'enunciado' | 'codigo'>('enunciado');
  const [ocupado, setOcupado] = useState<null | 'teste' | 'envio' | 'livre'>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [entradaLivre, setEntradaLivre] = useState(ex.testes.find((t) => !t.oculto)?.entrada ?? '');
  const exec = useExecucao(lang);
  const progresso = useConsulta(() => db.progresso.get(ex.id), [ex.id]);
  const tentativas = useConsulta(() => db.submissoes.where('exercicioId').equals(ex.id).count(), [ex.id]);
  const faltam = faltamParaSolucao(progresso, ex.tentativasParaSolucao);

  useEffect(() => {
    void registrarLugar({ rota: rotaDe(ex), titulo: ex.titulo, contexto: contexto.descricao });
    return () => clearTimeout(salvar.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Começa a baixar o runtime enquanto o aluno lê o enunciado.
  useEffect(() => { hostFor(lang).load().catch(() => {}); }, [lang]);

  const aoMudar = (c: string) => {
    codigo.current = c;
    clearTimeout(salvar.current);
    salvar.current = setTimeout(() => void salvarRascunho(ex.id, lang, c), 400);
  };

  const trocarLinguagem = async (nova: Lang) => {
    if (nova === lang || ocupado) return;
    // Grava agora o rascunho pendente da linguagem atual antes de trocar.
    clearTimeout(salvar.current);
    if (codigo.current !== codigoInicialDe(ex, lang)) await salvarRascunho(ex.id, lang, codigo.current);
    codigo.current = (await lerRascunho(ex.id, nova)) ?? codigoInicialDe(ex, nova);
    setResultado(null);
    setLang(nova);
    void salvarLinguagemPreferida(nova);
  };

  const corrigirCasos = async (envio: boolean) => {
    if (ocupado) return;
    setAba('codigo');
    setOcupado(envio ? 'envio' : 'teste');
    try {
      if (!(await exec.preparar())) return;
      const casos = envio ? ex.testes : ex.testes.filter((t) => !t.oculto);
      // Vários arquivos: os prontos voltam ao original (o editor não deixa mexer, mas o rascunho é só texto).
      const enviado = comProntosOriginais(codigo.current, codigoInicialDe(ex, lang));
      const r = await corrigir(casos, enviado, lang, run, ex.tempoLimiteMs, ex.modulos);
      setResultado({ tipo: 'correcao', envio, r });
      if (envio) {
        const agora = Date.now();
        await registrarSubmissao(local, { linguagem: lang, codigo: enviado, resultado: r, tempoGastoMs: agora - inicio.current });
        void avisarEnvio(r, ex.titulo, local);
        inicio.current = agora;
      }
    } finally {
      setOcupado(null);
    }
  };

  const rodarLivre = async () => {
    if (ocupado) return;
    setOcupado('livre');
    try {
      const r = await exec.executar(codigo.current, entradaLivre, ex.tempoLimiteMs, ex.modulos);
      if (r) setResultado({ tipo: 'livre', r });
    } finally {
      setOcupado(null);
    }
  };

  // Atalhos também com o foco fora do editor (o editor trata os dele e marca o evento).
  const atalhos = useRef({ rodar: () => {}, enviar: () => {} });
  atalhos.current = { rodar: () => void corrigirCasos(false), enviar: () => void corrigirCasos(true) };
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
    editor.current?.definir(codigoInicialDe(ex, lang));
    void apagarRascunho(ex.id, lang);
  };

  const exemplos = ex.testes.filter((t) => !t.oculto);
  // Back-end (Express simulado): a entrada são requisições e a saída, as respostas do servidor.
  const servidor = usaExpress(ex.solucao[lang] ?? '');
  const aceitoAgora = resultado?.tipo === 'correcao' && resultado.envio && resultado.r.veredito === 'aceito';

  return (
    <div>
      <nav className="migalhas" aria-label="Você está em">{contexto.migalhas}</nav>
      <div className="linha" style={{ margin: '8px 0 12px' }}>
        <h1 style={{ margin: 0, fontSize: 24 }}>{ex.titulo}</h1>
        <Dificuldade d={ex.dificuldade} />
        {ex.tags.map((t) => <span key={t} className="etiqueta">{TAGS[t]}</span>)}
        {progresso?.resolvido && <span className="etiqueta ok">✓ resolvido</span>}
        <span className="espaco" />
        {!!tentativas && (
          <Link className="botao pequeno" to={`/historico/${ex.id}`} title="Seu código em cada envio">
            Histórico ({tentativas})
          </Link>
        )}
        {anterior && <Link className="botao pequeno" to={rotaDe(anterior)} title={anterior.titulo}>← Anterior</Link>}
        {proximo && <Link className="botao pequeno" to={rotaDe(proximo)} title={proximo.titulo}>Próximo →</Link>}
      </div>

      <div className="abas" role="tablist">
        <button role="tab" aria-selected={aba === 'enunciado'} onClick={() => setAba('enunciado')}>Enunciado</button>
        <button role="tab" aria-selected={aba === 'codigo'} onClick={() => setAba('codigo')}>Código</button>
      </div>

      <div className="exercicio">
        <section className="painel cartao" data-ativo={aba === 'enunciado'} aria-label="Enunciado">
          <Markdown texto={ex.enunciado} />
          {ex.modulos && <ModulosProntos modulos={ex.modulos} />}
          {exemplos.length > 0 && (
            <>
              <h2 style={{ fontSize: 17, marginTop: 20 }}>Exemplos</h2>
              {exemplos.map((t, i) => (
                <div key={i} className="caso" style={{ padding: 8 }}>
                  <div className="corpo" style={{ padding: 0 }}>
                    <div><span className="rotulo">{servidor ? 'Requisições' : 'Entrada'}</span><pre className="saida">{t.entrada || <span className="muted">(vazia)</span>}</pre></div>
                    <div><span className="rotulo">{servidor ? 'Respostas' : 'Saída'}</span><pre className="saida">{t.saida}</pre></div>
                  </div>
                </div>
              ))}
            </>
          )}
          <Dicas dicas={ex.dicas} vistas={progresso?.dicasVistas ?? 0} aoVer={(n) => void registrarDicas(local, n)} />
          <Solucao codigo={ex.solucao[lang] ?? ''} linguagem={lang} faltam={faltam}
            resolvido={progresso?.resolvido ?? false} vista={progresso?.viuSolucao ?? false}
            aoVer={() => void registrarSolucaoVista(local)}
            aoCopiar={(c) => { editor.current?.definir(c); setAba('codigo'); }} />
          <button className="botao primario so-celular" style={{ marginTop: 20, width: '100%' }} onClick={() => setAba('codigo')}>
            Escrever o código →
          </button>
        </section>

        <section className="painel painel-codigo" data-ativo={aba === 'codigo'} aria-label="Código">
          {ex.linguagens.length > 1 && (
            <div className="seletor-linguagem" role="radiogroup" aria-label="Linguagem">
              {ex.linguagens.map((l) => (
                <button key={l} role="radio" aria-checked={l === lang} disabled={!!ocupado} onClick={() => void trocarLinguagem(l)}>
                  {LANG_LABEL[l]}
                </button>
              ))}
            </div>
          )}
          {/* key: trocar de linguagem recria o editor com o rascunho daquela linguagem. */}
          <EditorArquivos key={lang} ref={editor} valorInicial={codigo.current} linguagem={lang} rotulo={`Código em ${LANG_LABEL[lang]}`}
            aoMudar={aoMudar} aoRodar={() => void corrigirCasos(false)} aoEnviar={() => void corrigirCasos(true)}
            diagnosticos={resultado?.tipo === 'correcao' ? resultado.r.diagnostics : resultado?.r.diagnostics}
            {...(ex.modulos ? { modulos: ex.modulos } : {})}
            alturaMin="260px" alturaMax="60vh" />
          <div className="linha" style={{ marginTop: 8 }}>
            <button className="botao" onClick={() => void corrigirCasos(false)} disabled={!!ocupado} aria-keyshortcuts="Control+Enter">
              {ocupado === 'teste' ? 'Testando…' : 'Rodar testes'}
            </button>
            <button className="botao primario" onClick={() => void corrigirCasos(true)} disabled={!!ocupado} aria-keyshortcuts="Control+Shift+Enter">
              {ocupado === 'envio' ? 'Enviando…' : 'Enviar'}
            </button>
            <span className="muted so-desktop" style={{ fontSize: 13 }}>
              <kbd>Ctrl</kbd>+<kbd>Enter</kbd> roda · <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Enter</kbd> envia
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

          <details style={{ marginTop: 12 }}>
            <summary style={{ cursor: 'pointer' }}>{servidor ? 'Mandar outras requisições' : 'Rodar com outra entrada'}</summary>
            <label className="rotulo" htmlFor="entrada-livre">{servidor ? 'Requisições (MÉTODO /caminho e o corpo; cabeçalhos em linhas recuadas)' : 'Entrada (stdin)'}</label>
            <textarea id="entrada-livre" className="entrada" rows={4} value={entradaLivre} onChange={(e) => setEntradaLivre(e.target.value)} />
            <button className="botao pequeno" style={{ marginTop: 6 }} onClick={() => void rodarLivre()} disabled={!!ocupado}>
              {ocupado === 'livre' ? 'Rodando…' : 'Rodar com esta entrada'}
            </button>
          </details>
        </section>
      </div>
    </div>
  );
}
