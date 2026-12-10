// Tela dos exercícios de Git (correcao "git"): enunciado | terminal com o repositório preparado + grafo.
// "Conferir" olha o estado do repositório com as verificações visíveis; "Enviar" com todas e registra a submissão
// (o código da submissão é a lista de comandos). O rascunho guarda os passos e os repete ao voltar.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Exercicio } from '../conteudo/schema';
import type { ResultadoCorrecao } from '../conteudo/correcao';
import { Markdown } from '../components/Markdown';
import { Dificuldade } from '../components/Dificuldade';
import { Terminal, type Passo, type TerminalHandle } from '../git/Terminal';
import { corrigirGit } from '../git/verificar';
import { Dicas, Solucao } from './Ajuda';
import { PainelVerificacoes } from './TelaWeb';
import type { ContextoExercicio } from './TelaExercicio';
import {
  apagarRascunho, db, registrarDicas, registrarLugar, registrarSolucaoVista, registrarSubmissao, salvarRascunho, useConsulta,
} from '../dados/db';
import { faltamParaSolucao } from '../dados/progresso';
import { avisarEnvio } from '../moldura/notificacoes';

interface Props { ex: Exercicio; contexto: ContextoExercicio; rascunho: string | undefined }

function lerPassos(rascunho: string | undefined): Passo[] {
  try {
    const p = JSON.parse(rascunho ?? '[]');
    return Array.isArray(p) ? p : [];
  } catch { return []; }
}

/** A lista de comandos que vai para o histórico das submissões. */
export const comoTexto = (passos: Passo[]) => passos.map((p) => ('cmd' in p ? p.cmd : `# (editou ${p.arquivo} no nano)`)).join('\n');

export function TelaGit({ ex, contexto, rascunho }: Props) {
  const { local, anterior, proximo, rotaDe } = contexto;
  const terminal = useRef<TerminalHandle>(null);
  const [iniciais] = useState(() => lerPassos(rascunho));
  const inicio = useRef(Date.now());
  const [aba, setAba] = useState<'enunciado' | 'codigo'>('enunciado');
  const [ocupado, setOcupado] = useState<null | 'teste' | 'envio'>(null);
  const [resultado, setResultado] = useState<{ envio: boolean; r: ResultadoCorrecao } | null>(null);
  const progresso = useConsulta(() => db.progresso.get(ex.id), [ex.id]);
  const tentativas = useConsulta(() => db.submissoes.where('exercicioId').equals(ex.id).count(), [ex.id]);
  const faltam = faltamParaSolucao(progresso, ex.tentativasParaSolucao);
  const verificacoes = ex.verificacoes ?? [];
  const visiveis = verificacoes.filter((v) => !v.oculto);
  const pasta = ex.pasta ?? '~/projeto';

  useEffect(() => {
    void registrarLugar({ rota: rotaDe(ex), titulo: ex.titulo, contexto: contexto.descricao });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const aoMudar = (passos: Passo[]) => {
    if (passos.length) void salvarRascunho(ex.id, 'git', JSON.stringify(passos));
    else void apagarRascunho(ex.id, 'git');
  };

  const conferir = async (envio: boolean) => {
    const s = terminal.current?.sessao();
    if (ocupado || !s) return;
    setAba('codigo');
    setOcupado(envio ? 'envio' : 'teste');
    try {
      const passos = terminal.current!.passos();
      const comandos = passos.flatMap((p) => ('cmd' in p ? [p.cmd] : []));
      const r = await corrigirGit(envio ? verificacoes : visiveis, s, { pasta, comandos });
      setResultado({ envio, r });
      if (envio) {
        const agora = Date.now();
        await registrarSubmissao(local, { linguagem: 'git', codigo: comoTexto(passos), resultado: r, tempoGastoMs: agora - inicio.current });
        void avisarEnvio(r, ex.titulo, local);
        inicio.current = agora;
      }
    } finally {
      setOcupado(null);
    }
  };

  const recomecar = () => {
    if (!confirm('Recomeçar o exercício? O repositório volta ao estado inicial e seus comandos são apagados.')) return;
    terminal.current?.recomecar();
    setResultado(null);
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
        {!!tentativas && <Link className="botao pequeno" to={`/historico/${ex.id}`} title="Seus comandos em cada envio">Histórico ({tentativas})</Link>}
        {anterior && <Link className="botao pequeno" to={rotaDe(anterior)} title={anterior.titulo}>← Anterior</Link>}
        {proximo && <Link className="botao pequeno" to={rotaDe(proximo)} title={proximo.titulo}>Próximo →</Link>}
      </div>

      <div className="abas" role="tablist">
        <button role="tab" aria-selected={aba === 'enunciado'} onClick={() => setAba('enunciado')}>Enunciado</button>
        <button role="tab" aria-selected={aba === 'codigo'} onClick={() => setAba('codigo')}>Terminal</button>
      </div>

      <div className="exercicio exercicio-git">
        <section className="painel cartao" data-ativo={aba === 'enunciado'} aria-label="Enunciado">
          <Markdown texto={ex.enunciado} />
          <h2 style={{ fontSize: 17, marginTop: 20 }}>O que vai ser conferido</h2>
          <ul className="verificacoes">
            {visiveis.map((v, i) => <li key={i}><span aria-hidden>☐</span> {v.descricao}</li>)}
            {verificacoes.length > visiveis.length && (
              <li className="muted">+ {verificacoes.length - visiveis.length} verificação(ões) oculta(s) no envio</li>
            )}
          </ul>
          <Dicas dicas={ex.dicas} vistas={progresso?.dicasVistas ?? 0} aoVer={(n) => void registrarDicas(local, n)} />
          <Solucao codigo={ex.solucao.git ?? ''} linguagem="git" faltam={faltam}
            resolvido={progresso?.resolvido ?? false} vista={progresso?.viuSolucao ?? false}
            aoVer={() => void registrarSolucaoVista(local)} />
          <button className="botao primario so-celular" style={{ marginTop: 20, width: '100%' }} onClick={() => setAba('codigo')}>
            Abrir o terminal →
          </button>
        </section>

        <section className="painel painel-codigo" data-ativo={aba === 'codigo'} aria-label="Terminal">
          <Terminal ref={terminal} preparacao={ex.preparacao} pasta={pasta} passosIniciais={iniciais} aoMudar={aoMudar}
            rotulo="Terminal do exercício" />
          <div className="linha" style={{ marginTop: 8 }}>
            <button className="botao" onClick={() => void conferir(false)} disabled={!!ocupado}>
              {ocupado === 'teste' ? 'Conferindo…' : 'Conferir'}
            </button>
            <button className="botao primario" onClick={() => void conferir(true)} disabled={!!ocupado}>
              {ocupado === 'envio' ? 'Enviando…' : 'Enviar'}
            </button>
            <span className="espaco" />
            <button className="botao pequeno" onClick={recomecar}>Recomeçar</button>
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
        </section>
      </div>
    </div>
  );
}
