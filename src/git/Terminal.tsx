// Terminal de Git interativo: tela com o histórico, linha de comando, editor de arquivo (nano) e, ao lado,
// o grafo de commits, o remoto e o estado dos arquivos, atualizados a cada comando.
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { GrafoCommits } from '../visualizacao/GrafoCommits';
import { lerPainel, type Painel } from './grafo';
import { prepararSessao } from './rodar';
import { Sessao, type TipoLinha } from './sessao';

/** O que o aluno fez: um comando ou um arquivo salvo no editor (dá para repetir e chegar ao mesmo estado). */
export type Passo = { cmd: string } | { arquivo: string; conteudo: string };

export interface TerminalHandle {
  sessao: () => Sessao | null;
  passos: () => Passo[];
  recomecar: () => void;
  /** Põe um comando na linha (sem rodar). */
  sugerir: (cmd: string) => void;
}

interface Props {
  preparacao?: string | undefined;
  /** Repositório mostrado quando a pasta atual não é um (o do exercício). */
  pasta?: string | undefined;
  passosIniciais?: Passo[] | undefined;
  aoMudar?: (passos: Passo[]) => void;
  rotulo?: string;
  ref?: Ref<TerminalHandle>;
}

type LinhaTela = { texto: string; tipo: TipoLinha } | { prompt: Prompt; cmd: string };
interface Prompt { pasta: string; ramo: string | null }

const ESTADO_CLASSE: Record<string, string> = {
  salvo: 'ok', 'no stage': 'stage', modificado: 'mod', apagado: 'mod', 'não rastreado': 'novo', conflito: 'conflito',
};

function MostrarPrompt({ p }: { p: Prompt }) {
  return (
    <span className="tg-prompt">
      <span className="tg-usuario">aluno@linha</span>:<span className="tg-pasta">{p.pasta}</span>
      {p.ramo && <span className="tg-ramo"> ({p.ramo})</span>}$
    </span>
  );
}

export function Terminal({ preparacao, pasta, passosIniciais, aoMudar, rotulo = 'Terminal', ref }: Props) {
  const sessao = useRef<Sessao | null>(null);
  const passos = useRef<Passo[]>([]);
  const [versao, setVersao] = useState(0);
  const [linhas, setLinhas] = useState<LinhaTela[]>([]);
  const [prompt, setPrompt] = useState<Prompt>({ pasta: '~', ramo: null });
  const [entrada, setEntrada] = useState('');
  const [ocupado, setOcupado] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [edicao, setEdicao] = useState<{ caminho: string; texto: string } | null>(null);
  const [painel, setPainel] = useState<Painel | null>(null);
  const historico = useRef<string[]>([]);
  const posHist = useRef(0);
  const tela = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const iniciais = useRef(passosIniciais);

  const atualizar = async (s: Sessao) => {
    setPrompt(await s.prompt());
    setPainel(await lerPainel(s, pasta));
  };

  useEffect(() => {
    let vivo = true;
    setOcupado(true);
    setLinhas([]);
    setEdicao(null);
    (async () => {
      try {
        const s = await prepararSessao(preparacao);
        const saida: LinhaTela[] = [];
        // Repete o que o aluno já tinha feito (rascunho): o relógio dos commits é fixo, então os hashes se repetem.
        for (const p of iniciais.current ?? []) {
          if ('cmd' in p) {
            saida.push({ prompt: await s.prompt(), cmd: p.cmd });
            const r = await s.executar(p.cmd);
            if (r.limpar) saida.length = 0; else saida.push(...r.linhas);
            historico.current.push(p.cmd);
          } else {
            await s.escrever(p.arquivo, p.conteudo);
            saida.push({ texto: `(arquivo ${s.curto(p.arquivo)} salvo no editor)`, tipo: 'dica' });
          }
        }
        if (!vivo) return;
        sessao.current = s;
        passos.current = [...(iniciais.current ?? [])];
        posHist.current = historico.current.length;
        setLinhas(saida);
        await atualizar(s);
        setErro(null);
      } catch (e) {
        if (vivo) setErro(e instanceof Error ? e.message : String(e));
      } finally {
        if (vivo) setOcupado(false);
      }
    })();
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preparacao, versao]);

  useEffect(() => { tela.current?.scrollTo({ top: tela.current.scrollHeight }); }, [linhas, edicao]);

  const registrar = (p: Passo) => {
    passos.current = [...passos.current, p];
    aoMudar?.(passos.current);
  };

  const rodar = async (cmd: string) => {
    const s = sessao.current;
    if (!s || ocupado) return;
    setOcupado(true);
    const antes = await s.prompt();
    const r = await s.executar(cmd);
    if (cmd.trim()) {
      historico.current.push(cmd);
      registrar({ cmd });
    }
    posHist.current = historico.current.length;
    setLinhas((l) => (r.limpar ? [] : [...l, { prompt: antes, cmd }, ...r.linhas]));
    if (r.editar) {
      const texto = s.fs.existe(r.editar) ? await s.ler(r.editar) : '';
      setEdicao({ caminho: r.editar, texto });
    }
    await atualizar(s);
    setOcupado(false);
    if (!r.editar) requestAnimationFrame(() => campo.current?.focus({ preventScroll: true }));
  };

  const salvarEdicao = async () => {
    const s = sessao.current;
    if (!s || !edicao) return;
    // Como o nano: o arquivo termina com uma quebra de linha.
    const conteudo = edicao.texto && !edicao.texto.endsWith('\n') ? `${edicao.texto}\n` : edicao.texto;
    await s.escrever(edicao.caminho, conteudo);
    registrar({ arquivo: edicao.caminho, conteudo });
    setLinhas((l) => [...l, { texto: `(arquivo ${s.curto(edicao.caminho)} salvo)`, tipo: 'dica' }]);
    setEdicao(null);
    await atualizar(s);
    requestAnimationFrame(() => campo.current?.focus({ preventScroll: true }));
  };

  useImperativeHandle(ref, () => ({
    sessao: () => sessao.current,
    passos: () => passos.current,
    recomecar: () => { iniciais.current = []; historico.current = []; passos.current = []; aoMudar?.([]); setVersao((v) => v + 1); },
    sugerir: (cmd) => { setEntrada(cmd); campo.current?.focus(); },
  }));

  const teclas = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const cmd = entrada;
      setEntrada('');
      void rodar(cmd);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const h = historico.current;
      posHist.current = Math.max(0, Math.min(h.length, posHist.current + (e.key === 'ArrowUp' ? -1 : 1)));
      setEntrada(h[posHist.current] ?? '');
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      setLinhas([]);
    }
  };

  return (
    <div className="tg-caixa">
      <div className="tg">
        <div className="tg-terminal">
          <div className="tg-tela" ref={tela} role="log" aria-live="polite" aria-label={rotulo} onClick={(e) => {
            if (!edicao && !window.getSelection()?.toString() && !(e.target as Element).closest('textarea, button')) campo.current?.focus({ preventScroll: true });
          }}>
            {erro && <p className="tg-l t-erro">Não foi possível preparar o repositório: {erro}</p>}
            {!linhas.length && !erro && <p className="tg-l t-dica">Digite um comando e aperte Enter (ex.: <code>git status</code>). <code>ajuda</code> lista os comandos.</p>}
            {linhas.map((l, i) => 'cmd' in l
              ? <div key={i} className="tg-l"><MostrarPrompt p={l.prompt} /> {l.cmd}</div>
              : <div key={i} className={`tg-l t-${l.tipo}`}>{l.texto || ' '}</div>)}
            {edicao && (
              <div className="tg-editor">
                <div className="tg-editor-topo">
                  <strong>nano</strong> {sessao.current?.curto(edicao.caminho)}
                  <span className="muted"> — edite e salve (Ctrl+S)</span>
                </div>
                <textarea className="codigo" value={edicao.texto} autoFocus spellCheck={false} rows={Math.min(14, Math.max(5, edicao.texto.split('\n').length + 1))}
                  aria-label={`Conteúdo de ${edicao.caminho}`}
                  onChange={(e) => setEdicao({ ...edicao, texto: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 's' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void salvarEdicao(); }
                    if (e.key === 'Escape') { e.preventDefault(); setEdicao(null); }
                  }} />
                <div className="linha" style={{ marginTop: 6 }}>
                  <button className="botao primario pequeno" onClick={() => void salvarEdicao()}>Salvar</button>
                  <button className="botao pequeno" onClick={() => setEdicao(null)}>Cancelar</button>
                </div>
              </div>
            )}
            {!edicao && (
              <label className="tg-linha">
                <MostrarPrompt p={prompt} />
                <input ref={campo} value={entrada} onChange={(e) => setEntrada(e.target.value)} onKeyDown={teclas}
                  aria-label="Comando" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
                  enterKeyHint="send" disabled={ocupado && !sessao.current} />
              </label>
            )}
          </div>
          <div className="tg-atalhos so-celular">
            {['git status', 'git add .', 'git commit -m ""', 'git log --oneline', 'ls'].map((c) => (
              <button key={c} className="botao pequeno" onClick={() => { setEntrada(c); campo.current?.focus(); }}>{c}</button>
            ))}
          </div>
        </div>
        <PainelRepo painel={painel} />
      </div>
    </div>
  );
}

function PainelRepo({ painel }: { painel: Painel | null }) {
  if (!painel) return <aside className="tg-painel" aria-label="Repositório" />;
  if (!painel.repo) {
    return (
      <aside className="tg-painel" aria-label="Repositório">
        <h3 className="tg-titulo">Repositório</h3>
        <p className="muted gc-vazio">Esta pasta ainda não é um repositório. Crie um com <code>git init</code> (ou entre na pasta com <code>cd</code>).</p>
      </aside>
    );
  }
  return (
    <aside className="tg-painel" aria-label="Repositório">
      <h3 className="tg-titulo">Commits <span className="muted">em {painel.repo}</span></h3>
      {painel.grafo && <GrafoCommits grafo={painel.grafo} />}
      {painel.remoto && (
        <>
          <h3 className="tg-titulo">Remoto <span className="muted">{painel.remoto.nome} · {painel.remoto.url.replace(/^https:\/\//, '')}</span></h3>
          <GrafoCommits grafo={painel.remoto.grafo} vazio="O remoto ainda está vazio." />
        </>
      )}
      <h3 className="tg-titulo">Arquivos</h3>
      {painel.arquivos.length
        ? (
          <ul className="tg-arquivos">
            {painel.arquivos.map((a) => (
              <li key={a.caminho}><code>{a.caminho}</code> <span className={`tg-estado ${ESTADO_CLASSE[a.estado]}`}>{a.estado}</span></li>
            ))}
          </ul>
        )
        : <p className="muted gc-vazio">Nenhum arquivo ainda.</p>}
    </aside>
  );
}
