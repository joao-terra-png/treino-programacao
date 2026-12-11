// Tela dos exercícios de Verilog (correção "verilog"): o código fica no editor do site (com abas quando há vários
// arquivos) e roda na placa do simulador DE0-CV, num iframe embaixo do editor (no celular, na aba "Placa").
// "Rodar na placa" sintetiza e deixa rodando em tempo real; "Testar"/"Enviar" rodam os vetores de teste ciclo a ciclo
// (src/de0/cliente.ts). Cada envio é uma submissão normal com linguagem "verilog".
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Exercicio } from '../conteudo/schema';
import type { ResultadoCorrecao } from '../conteudo/correcao';
import { comProntosOriginais } from '../conteudo/arquivos';
import { Markdown } from '../components/Markdown';
import { Dificuldade } from '../components/Dificuldade';
import { EditorArquivos } from '../editor/EditorArquivos';
import type { EditorHandle } from '../editor/Editor';
import { Dicas, Solucao } from './Ajuda';
import { PainelResultado } from './PainelResultado';
import { codigoInicialDe } from './modelos';
import type { ContextoExercicio } from './TelaExercicio';
import {
  apagarRascunho, db, registrarDicas, registrarLugar, registrarSolucaoVista, registrarSubmissao, salvarRascunho, useConsulta,
} from '../dados/db';
import { faltamParaSolucao } from '../dados/progresso';
import { avisarEnvio } from '../moldura/notificacoes';
import { criarZip } from '../dados/zip';
import { PlacaDe0 } from '../de0/PlacaDe0';
import { arquivosDoCodigo, carregarNaPlaca, corrigirNaPlaca, type SimuladorDe0 } from '../de0/cliente';
import { descreverEntradas, descreverEsperado, resultadoSemCircuito, vetoresVisiveis, type Vetor } from '../de0/correcao';
import { linkDoProjeto } from '../de0/link';
import { arquivosDoLab } from '../de0/lab';

interface Props { ex: Exercicio; contexto: ContextoExercicio; rascunho: string | undefined }

function baixar(nome: string, conteudo: BlobPart) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'application/zip' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function TelaVerilog({ ex, contexto, rascunho }: Props) {
  const { local, anterior, proximo, rotaDe } = contexto;
  const inicial = codigoInicialDe(ex, 'verilog');
  const codigo = useRef(rascunho ?? inicial);
  const editor = useRef<EditorHandle>(null);
  const placa = useRef<SimuladorDe0 | null>(null);
  const salvar = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inicio = useRef(Date.now());
  const [aba, setAba] = useState<'enunciado' | 'codigo' | 'placa'>('enunciado');
  const [ocupado, setOcupado] = useState<null | 'rodar' | 'teste' | 'envio'>(null);
  const [resultado, setResultado] = useState<{ envio: boolean; r: ResultadoCorrecao } | null>(null);
  const [rodando, setRodando] = useState(false);
  const progresso = useConsulta(() => db.progresso.get(ex.id), [ex.id]);
  const tentativas = useConsulta(() => db.submissoes.where('exercicioId').equals(ex.id).count(), [ex.id]);
  const faltam = faltamParaSolucao(progresso, ex.tentativasParaSolucao);
  const vetores: Vetor[] = ex.vetores ?? [];
  const visiveis = vetoresVisiveis(vetores);

  useEffect(() => {
    void registrarLugar({ rota: rotaDe(ex), titulo: ex.titulo, contexto: contexto.descricao });
    return () => clearTimeout(salvar.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const aoMudar = (c: string) => {
    codigo.current = c;
    setRodando(false);
    clearTimeout(salvar.current);
    salvar.current = setTimeout(() => void salvarRascunho(ex.id, 'verilog', c), 400);
  };
  const atual = () => comProntosOriginais(codigo.current, inicial);

  const rodar = async () => {
    if (ocupado || !placa.current) return;
    setOcupado('rodar');
    if (window.matchMedia('(max-width: 899px)').matches) setAba('placa');
    try {
      const r = await carregarNaPlaca(placa.current, atual(), ex.titulo, true);
      if (!r.ok || !r.sintetizado) {
        setResultado({ envio: false, r: resultadoSemCircuito(vetores, r.ok ? { erros: r.erros ?? [] } : { mensagem: r.erro ?? 'O simulador recusou o projeto.' }) });
        setAba('codigo');
      } else {
        setResultado(null);
        setRodando(true);
      }
    } finally {
      setOcupado(null);
    }
  };

  const corrigir = async (envio: boolean) => {
    if (ocupado || !placa.current) return;
    setOcupado(envio ? 'envio' : 'teste');
    setRodando(false);
    if (aba === 'enunciado') setAba('codigo');
    try {
      const enviado = atual();
      const r = await corrigirNaPlaca(placa.current, enviado, ex.titulo, envio ? vetores : visiveis);
      setResultado({ envio, r });
      if (envio) {
        const agora = Date.now();
        await registrarSubmissao(local, { linguagem: 'verilog', codigo: enviado, resultado: r, tempoGastoMs: agora - inicio.current });
        void avisarEnvio(r, ex.titulo, local);
        inicio.current = agora;
      }
    } finally {
      setOcupado(null);
    }
  };

  const abrirNoSimulador = async () => {
    // A janela abre já (antes do await), senão o navegador bloqueia o pop-up.
    const janela = window.open('', '_blank');
    try {
      const url = await linkDoProjeto(ex.titulo, { ...arquivosDoCodigo(atual()), 'LEIAME.md': `# ${ex.titulo}\n\n${ex.enunciado}` });
      if (janela) janela.location.href = url; else window.location.href = url;
    } catch (e) {
      janela?.close();
      alert(e instanceof Error ? e.message : String(e));
    }
  };

  const restaurar = () => {
    if (!confirm('Voltar ao código inicial? O que você escreveu será apagado.')) return;
    editor.current?.definir(inicial);
    void apagarRascunho(ex.id, 'verilog');
  };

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
  const ocultos = vetores.length - visiveis.length;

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
        <button role="tab" aria-selected={aba === 'placa'} onClick={() => setAba('placa')}>Placa</button>
      </div>

      <div className="exercicio exercicio-verilog">
        <section className="painel cartao" data-ativo={aba === 'enunciado'} aria-label="Enunciado">
          <Markdown texto={ex.enunciado} />
          <h2 style={{ fontSize: 17, marginTop: 20 }}>Como é corrigido</h2>
          <p className="muted" style={{ fontSize: 14 }}>
            Vetores de teste no simulador da DE0-CV, um depois do outro (o circuito continua de onde o anterior parou;
            antes do primeiro ele é reiniciado, com as chaves em 0 e os botões soltos).
          </p>
          <ol className="vetores">
            {visiveis.map((v, i) => (
              <li key={i}><span>{v.nome ? `${v.nome}: ` : ''}{descreverEntradas(v)}</span> → <span className="mono">{descreverEsperado(v)}</span></li>
            ))}
          </ol>
          {ocultos > 0 && <p className="muted" style={{ fontSize: 14 }}>No envio rodam também mais {ocultos} vetor(es) oculto(s).</p>}
          <Dicas dicas={ex.dicas} vistas={progresso?.dicasVistas ?? 0} aoVer={(n) => void registrarDicas(local, n)} />
          <Solucao codigo={ex.solucao.verilog ?? ''} linguagem="verilog" faltam={faltam}
            resolvido={progresso?.resolvido ?? false} vista={progresso?.viuSolucao ?? false}
            aoVer={() => void registrarSolucaoVista(local)}
            aoCopiar={(c) => { editor.current?.definir(c); setAba('codigo'); }} />
          <button className="botao primario so-celular" style={{ marginTop: 20, width: '100%' }} onClick={() => setAba('codigo')}>
            Escrever o código →
          </button>
        </section>

        <section className="painel painel-codigo" data-ativo={aba !== 'enunciado'} data-aba={aba} aria-label="Código e placa">
          <div className="parte-codigo">
            <EditorArquivos ref={editor} valorInicial={codigo.current} linguagem="verilog" rotulo="Código em SystemVerilog"
              aoMudar={aoMudar} aoRodar={() => void corrigir(false)} aoEnviar={() => void corrigir(true)}
              diagnosticos={resultado?.r.diagnostics} alturaMin="220px" alturaMax="55vh" />
            <div className="linha" style={{ marginTop: 8 }}>
              <button className="botao" onClick={() => void rodar()} disabled={!!ocupado} title="Sintetiza e deixa rodando: mexa nas chaves e botões">
                {ocupado === 'rodar' ? 'Sintetizando…' : '▶ Rodar na placa'}
              </button>
              <button className="botao" onClick={() => void corrigir(false)} disabled={!!ocupado} aria-keyshortcuts="Control+Enter">
                {ocupado === 'teste' ? 'Testando…' : 'Testar'}
              </button>
              <button className="botao primario" onClick={() => void corrigir(true)} disabled={!!ocupado} aria-keyshortcuts="Control+Shift+Enter">
                {ocupado === 'envio' ? 'Enviando…' : 'Enviar'}
              </button>
              <span className="espaco" />
              <button className="botao pequeno" onClick={() => void abrirNoSimulador()} title="Abre o projeto no simulador DE0-CV completo, numa aba nova">⛶ Abrir no simulador</button>
              <button className="botao pequeno" title="Pasta com o projeto do Quartus para gravar a placa no laboratório"
                onClick={() => baixar(`${ex.id}.zip`, criarZip(arquivosDoLab(ex.id, ex.titulo, atual())) as BlobPart)}>⇩ .zip do lab</button>
              <button className="botao pequeno" onClick={restaurar}>Código inicial</button>
            </div>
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
            {rodando && <p className="muted" style={{ fontSize: 13, margin: '8px 0 0' }}>Rodando na placa: mexa nas chaves e nos botões.</p>}
            <PlacaDe0 aoCliente={(c) => { placa.current = c; }} />
          </div>
        </section>
      </div>
    </div>
  );
}
