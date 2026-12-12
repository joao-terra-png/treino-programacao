// Tela dos exercícios de robô (correção "robo", Fase 17): editor do sketch e, ao lado (no celular, na aba "Arena"), a arena
// com o replay. "Testar"/"Enviar" rodam o sketch em cada arena do exercício e conferem os objetivos (src/robotica/correcao.ts);
// as ocultas só no envio. Cada envio é uma submissão com linguagem "arduino".
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Exercicio } from '../conteudo/schema';
import type { ResultadoCorrecao } from '../conteudo/correcao';
import { Markdown } from '../components/Markdown';
import { Dificuldade } from '../components/Dificuldade';
import { Editor, type EditorHandle } from '../editor/Editor';
import { Dicas, Solucao } from './Ajuda';
import { PainelResultado } from './PainelResultado';
import { codigoInicialDe } from './modelos';
import type { ContextoExercicio } from './TelaExercicio';
import {
  apagarRascunho, db, registrarDicas, registrarLugar, registrarSolucaoVista, registrarSubmissao, salvarRascunho, useConsulta,
} from '../dados/db';
import { faltamParaSolucao } from '../dados/progresso';
import { avisarEnvio } from '../moldura/notificacoes';
import { run } from '../runners';
import type { Diagnostic, RunResult } from '../runners/types';
import { corrigirRobo } from '../robotica/correcao';
import { descreverObjetivo } from '../robotica/arena';
import { SimuladorRobo, lerArenaSegura } from '../robotica/SimuladorRobo';
import { Carregando, useExecucao } from '../components/useExecucao';

interface Props { ex: Exercicio; contexto: ContextoExercicio; rascunho: string | undefined }

export function TelaRobo({ ex, contexto, rascunho }: Props) {
  const { local, anterior, proximo, rotaDe } = contexto;
  const inicial = codigoInicialDe(ex, 'arduino');
  const codigo = useRef(rascunho ?? inicial);
  const editor = useRef<EditorHandle>(null);
  const salvar = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inicio = useRef(Date.now());
  const [aba, setAba] = useState<'enunciado' | 'codigo' | 'placa'>('enunciado');
  const [arenaVista, setArenaVista] = useState(0);
  const [ocupado, setOcupado] = useState<null | 'teste' | 'envio'>(null);
  const [resultado, setResultado] = useState<{ envio: boolean; r: ResultadoCorrecao } | null>(null);
  const [diagRodar, setDiagRodar] = useState<Diagnostic[]>([]);
  const [pedido, setPedido] = useState(0);
  const exec = useExecucao('arduino');
  const progresso = useConsulta(() => db.progresso.get(ex.id), [ex.id]);
  const tentativas = useConsulta(() => db.submissoes.where('exercicioId').equals(ex.id).count(), [ex.id]);
  const faltam = faltamParaSolucao(progresso, ex.tentativasParaSolucao);
  const arenas = useMemo(() => (ex.arenas ?? []).map((a) => ({ ...a, texto: Array.isArray(a.arena) ? a.arena.join('\n') : a.arena })), [ex.arenas]);
  const visiveis = arenas.filter((a) => !a.oculto);

  useEffect(() => {
    void registrarLugar({ rota: rotaDe(ex), titulo: ex.titulo, contexto: contexto.descricao });
    return () => clearTimeout(salvar.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const aoMudar = (c: string) => {
    codigo.current = c;
    clearTimeout(salvar.current);
    salvar.current = setTimeout(() => void salvarRascunho(ex.id, 'arduino', c), 400);
  };

  const corrigir = async (envio: boolean) => {
    if (ocupado) return;
    setOcupado(envio ? 'envio' : 'teste');
    if (aba === 'enunciado') setAba('codigo');
    try {
      if (!(await exec.preparar())) return;
      const enviado = codigo.current;
      const rodar = (c: string, arena: string) => run('arduino', c, arena, 20000);
      const r = await corrigirRobo({ arenas }, enviado, rodar, envio);
      setResultado({ envio, r });
      if (envio) {
        const agora = Date.now();
        await registrarSubmissao(local, { linguagem: 'arduino', codigo: enviado, resultado: r, tempoGastoMs: agora - inicio.current });
        void avisarEnvio(r, ex.titulo, local);
        inicio.current = agora;
      }
    } finally {
      setOcupado(null);
    }
  };

  const restaurar = () => {
    if (!confirm('Voltar ao código inicial? O que você escreveu será apagado.')) return;
    editor.current?.definir(inicial);
    void apagarRascunho(ex.id, 'arduino');
  };

  const rodarNaPlaca = () => {
    if (window.matchMedia('(max-width: 899px)').matches) setAba('placa');
    setPedido((p) => p + 1);
  };
  const aoResultadoPlaca = useCallback((r: RunResult | null) => setDiagRodar(r?.diagnostics ?? []), []);

  // Ctrl+Enter testa e Ctrl+Shift+Enter envia, também com o foco fora do editor.
  const atalhos = useRef({ testar: () => {}, enviar: () => {} });
  atalhos.current = { testar: () => void corrigir(false), enviar: () => void corrigir(true) };
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.key !== 'Enter' || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      if (e.shiftKey) atalhos.current.enviar(); else atalhos.current.testar();
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);

  const aceitoAgora = resultado?.envio && resultado.r.veredito === 'aceito';
  const ocultos = arenas.length - visiveis.length;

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
        <button role="tab" aria-selected={aba === 'codigo'} onClick={() => setAba('codigo')}>Código</button>
        <button role="tab" aria-selected={aba === 'placa'} onClick={() => setAba('placa')}>Arena</button>
      </div>

      <div className="exercicio exercicio-arduino exercicio-robo">
        <section className="painel cartao" data-ativo={aba === 'enunciado'} aria-label="Enunciado">
          <Markdown texto={ex.enunciado} />
          <h2 style={{ fontSize: 17, marginTop: 20 }}>Como é corrigido</h2>
          <p className="muted" style={{ fontSize: 14 }}>
            Seu sketch dirige o robô em cada arena abaixo (o tempo é simulado) e passa quando cumpre todos os objetivos dela.
          </p>
          <ol className="robo-arenas">
            {visiveis.map((a, i) => {
              const lida = lerArenaSegura(a.texto).arena;
              return (
                <li key={i}>
                  <button className="botao pequeno" onClick={() => { setArenaVista(i); setAba('placa'); }}>{a.nome ?? `Arena ${i + 1}`}</button>
                  {lida && <ul className="muted">{lida.objetivos.map((o, k) => <li key={k}>{descreverObjetivo(o, lida)}</li>)}</ul>}
                </li>
              );
            })}
          </ol>
          {ocultos > 0 && <p className="muted" style={{ fontSize: 14 }}>No envio rodam também mais {ocultos} arena(s) oculta(s), parecidas com estas.</p>}
          <Dicas dicas={ex.dicas} vistas={progresso?.dicasVistas ?? 0} aoVer={(n) => void registrarDicas(local, n)} />
          <Solucao codigo={ex.solucao.arduino ?? ''} linguagem="arduino" faltam={faltam}
            resolvido={progresso?.resolvido ?? false} vista={progresso?.viuSolucao ?? false}
            aoVer={() => void registrarSolucaoVista(local)}
            aoCopiar={(c) => { editor.current?.definir(c); setAba('codigo'); }} />
          <button className="botao primario so-celular" style={{ marginTop: 20, width: '100%' }} onClick={() => setAba('codigo')}>
            Escrever o código →
          </button>
        </section>

        <section className="painel painel-codigo" data-ativo={aba !== 'enunciado'} data-aba={aba} aria-label="Código e placa">
          <div className="parte-codigo">
            <Editor ref={editor} valorInicial={codigo.current} linguagem="arduino" rotulo="Sketch do robô"
              aoMudar={aoMudar} aoRodar={() => void corrigir(false)} aoEnviar={() => void corrigir(true)}
              diagnosticos={resultado?.r.diagnostics?.length ? resultado.r.diagnostics : diagRodar} alturaMin="220px" alturaMax="55vh" />
            <div className="linha" style={{ marginTop: 8 }}>
              <button className="botao" onClick={rodarNaPlaca} title="Roda o sketch na arena e mostra o replay">▶ Rodar na arena</button>
              <button className="botao" onClick={() => void corrigir(false)} disabled={!!ocupado} aria-keyshortcuts="Control+Enter">
                {ocupado === 'teste' ? 'Testando…' : 'Testar'}
              </button>
              <button className="botao primario" onClick={() => void corrigir(true)} disabled={!!ocupado} aria-keyshortcuts="Control+Shift+Enter">
                {ocupado === 'envio' ? 'Enviando…' : 'Enviar'}
              </button>
              <span className="espaco" />
              <button className="botao pequeno" onClick={restaurar}>Código inicial</button>
            </div>
            {exec.carregando && <Carregando progresso={exec.carregando} />}
            {exec.erroCarga && <p className="ard-erro" role="alert">{exec.erroCarga}</p>}
            {resultado && <PainelResultado r={resultado.r} envio={resultado.envio} />}
            {aceitoAgora && (
              <div className="retorno certo linha" style={{ marginTop: 8 }}>
                <span>Exercício resolvido!</span>
                <span className="espaco" />
                {proximo
                  ? <Link className="botao sucesso" to={rotaDe(proximo)}>Próximo →</Link>
                  : <Link className="botao sucesso" to={contexto.voltar.rota}>{contexto.voltar.texto}</Link>}
              </div>
            )}
          </div>
          <div className="parte-placa">
            {visiveis.length > 1 && (
              <div className="linha" style={{ gap: 6, marginBottom: 8, flexWrap: 'wrap' }} role="group" aria-label="Arena mostrada">
                {visiveis.map((a, i) => <button key={i} className="botao pequeno" aria-pressed={arenaVista === i} onClick={() => setArenaVista(i)}>{a.nome ?? `Arena ${i + 1}`}</button>)}
              </div>
            )}
            <SimuladorRobo codigo={() => codigo.current} arena={visiveis[arenaVista]?.texto ?? ''} aoResultado={aoResultadoPlaca} pedidoRodar={pedido} />
          </div>
        </section>
      </div>
    </div>
  );
}
