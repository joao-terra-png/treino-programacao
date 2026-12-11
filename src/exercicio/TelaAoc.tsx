// Tela dos exercícios de AOC: "riscv" (simulador + correção pelo estado final), "expressao" (mapa de Karnaugh de
// rascunho + a expressão), "circuito" (editor de portas) e "fsm" (diagrama + tabela); e de Eletrônica: "medidas"
// (o aluno monta o circuito elétrico e a correção mede). A correção roda aqui mesmo (é rápida e não precisa de
// worker); cada envio é uma submissão normal (linguagem "riscv", "digital" ou "circuito").
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Exercicio } from '../conteudo/schema';
import type { ResultadoCorrecao } from '../conteudo/correcao';
import { Markdown } from '../components/Markdown';
import { Dificuldade } from '../components/Dificuldade';
import { Dicas, Solucao } from './Ajuda';
import { PainelResultado } from './PainelResultado';
import { codigoInicialDe } from './modelos';
import type { ContextoExercicio } from './TelaExercicio';
import {
  apagarRascunho, db, registrarDicas, registrarLugar, registrarSolucaoVista, registrarSubmissao, salvarRascunho, useConsulta,
} from '../dados/db';
import { faltamParaSolucao } from '../dados/progresso';
import { avisarEnvio } from '../moldura/notificacoes';
import type { EditorHandle } from '../editor/Editor';
import { Simulador } from '../riscv/Simulador';
import { riscv } from '../riscv/index';
import { corrigirRiscv } from '../riscv/correcao';
import { corrigirCircuito, corrigirExpressao, corrigirFsm, expressaoMinima } from '../digital/correcao';
import { lerFuncao } from '../digital/booleana';
import { MapaKarnaugh } from '../digital/MapaKarnaugh';
import { EditorCircuito } from '../digital/EditorCircuito';
import { EditorFsm } from '../digital/EditorFsm';
import { EditorEletrico } from '../eletronica/EditorEletrico';
import { corrigirMedidas, descreverPedido, lerPedido, textoDaFaixa } from '../eletronica/medidas';

interface Props { ex: Exercicio; contexto: ContextoExercicio; rascunho: string | undefined }

const MAQUINA_VAZIA = 'moore\nentradas 0 1\nestado S0 0\ninicio S0\n';

export function TelaAoc({ ex, contexto, rascunho }: Props) {
  const { local, anterior, proximo, rotaDe } = contexto;
  const lang = ex.correcao === 'riscv' ? 'riscv' : ex.correcao === 'medidas' ? 'circuito' : 'digital';
  const inicial = () => (ex.correcao === 'fsm' ? ex.codigoInicial.digital ?? MAQUINA_VAZIA : codigoInicialDe(ex, lang));
  const codigo = useRef(rascunho ?? inicial());
  const editor = useRef<EditorHandle>(null);
  const salvar = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inicio = useRef(Date.now());
  // Trocar a "versão" remonta o editor visual com o código novo (código inicial ou solução copiada).
  const [versao, setVersao] = useState(0);
  const [aba, setAba] = useState<'enunciado' | 'codigo'>('enunciado');
  const [resultado, setResultado] = useState<{ envio: boolean; r: ResultadoCorrecao } | null>(null);
  const progresso = useConsulta(() => db.progresso.get(ex.id), [ex.id]);
  const tentativas = useConsulta(() => db.submissoes.where('exercicioId').equals(ex.id).count(), [ex.id]);
  const faltam = faltamParaSolucao(progresso, ex.tentativasParaSolucao);

  useEffect(() => {
    void registrarLugar({ rota: rotaDe(ex), titulo: ex.titulo, contexto: contexto.descricao });
    return () => clearTimeout(salvar.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const aoMudar = (c: string) => {
    codigo.current = c;
    clearTimeout(salvar.current);
    salvar.current = setTimeout(() => void salvarRascunho(ex.id, lang, c), 400);
  };
  const definir = (c: string) => {
    aoMudar(c);
    if (lang === 'riscv') editor.current?.definir(c);
    else setVersao((v) => v + 1);
  };

  const corrigir = (envio: boolean): ResultadoCorrecao => {
    const c = codigo.current;
    switch (ex.correcao) {
      case 'riscv': return corrigirRiscv(ex, c, riscv, envio);
      case 'expressao': return corrigirExpressao(ex, c);
      case 'circuito': return corrigirCircuito(ex, c);
      case 'medidas': return corrigirMedidas(ex, c);
      default: return corrigirFsm(ex, c);
    }
  };
  const conferir = async (envio: boolean) => {
    setAba('codigo');
    const enviado = codigo.current;
    const r = corrigir(envio);
    setResultado({ envio, r });
    if (envio) {
      const agora = Date.now();
      await registrarSubmissao(local, { linguagem: lang, codigo: enviado, resultado: r, tempoGastoMs: agora - inicio.current });
      void avisarEnvio(r, ex.titulo, local);
      inicio.current = agora;
    }
  };
  const restaurar = () => {
    if (!confirm('Voltar ao começo? O que você fez será apagado.')) return;
    definir(inicial());
    void apagarRascunho(ex.id, lang);
  };

  const botoes = (
    <>
      <button className="botao" onClick={() => void conferir(false)} title={ex.correcao === 'riscv' ? 'Compara com a solução no estado inicial do enunciado' : undefined}>Conferir</button>
      <button className="botao primario" onClick={() => void conferir(true)}>Enviar</button>
    </>
  );
  const aceitoAgora = resultado?.envio && resultado.r.veredito === 'aceito';
  const nomes = ex.correcao === 'expressao' ? lerFuncao(ex.funcao ?? '', ex.variaveis).nomes : [];

  let area;
  if (ex.correcao === 'riscv') {
    area = <Simulador codigoInicial={codigo.current} entradaInicial={ex.entrada ?? ''} aoMudar={aoMudar} editorRef={editor}
      extras={<><span className="espaco" />{botoes}</>} diagnosticos={resultado?.r.diagnostics} />;
  } else if (ex.correcao === 'expressao') {
    area = (
      <>
        {nomes.length >= 2 && nomes.length <= 4 && (
          <details className="bloco" open>
            <summary className="bloco-titulo">Mapa de Karnaugh (rascunho)</summary>
            <MapaKarnaugh nomes={nomes} semResposta />
          </details>
        )}
        <label className="linha" style={{ gap: 8, marginTop: 8 }}>
          <strong className="mono">F =</strong>
          <input key={versao} className="rv-dec-entrada mono" style={{ flex: 1 }} defaultValue={codigo.current} spellCheck={false}
            aria-label="Sua expressão" placeholder="ex.: AB' + C" onChange={(e) => aoMudar(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') void conferir(e.ctrlKey && e.shiftKey); }} />
        </label>
        <p className="muted" style={{ fontSize: 13 }}>
          Escreva com <code>'</code> para NÃO (<code>A'</code>), letras juntas para E (<code>AB</code>) e <code>+</code> para OU.
          {ex.minimizar !== false && ' A resposta precisa ser uma soma de produtos mínima.'}
        </p>
        <div className="linha">{botoes}</div>
      </>
    );
  } else if (ex.correcao === 'medidas') {
    area = (
      <>
        <EditorEletrico key={versao} inicial={codigo.current} aoMudar={aoMudar} extras={<><span className="espaco" />{botoes}</>} />
        <div className="bloco" style={{ marginTop: 8 }}>
          <div className="bloco-titulo">O que a correção mede</div>
          <ul style={{ margin: 0 }}>
            {(ex.medidas ?? []).map((m) => {
              const p = lerPedido(m.medida);
              return <li key={m.medida}>{m.texto ?? descreverPedido(p)}: <b>{textoDaFaixa(m, p.unidade)}</b> <span className="muted mono">({m.medida.split(' ')[0]})</span></li>;
            })}
            {ex.pecas && <li>sem mudar {ex.pecas.split(/\s+/).join(', ')}</li>}
          </ul>
        </div>
      </>
    );
  } else {
    area = (
      <>
        {ex.correcao === 'circuito'
          ? <EditorCircuito key={versao} inicial={codigo.current} aoMudar={aoMudar} portas={ex.portas} fixas />
          : <EditorFsm key={versao} inicial={codigo.current} aoMudar={aoMudar} />}
        <div className="linha" style={{ marginTop: 8 }}>{botoes}</div>
      </>
    );
  }

  return (
    <div>
      <nav className="migalhas" aria-label="Você está em">{contexto.migalhas}</nav>
      <div className="linha" style={{ margin: '8px 0 12px' }}>
        <h1 style={{ margin: 0, fontSize: 24 }}>{ex.titulo}</h1>
        <Dificuldade d={ex.dificuldade} />
        {progresso?.resolvido && <span className="etiqueta ok">✓ resolvido</span>}
        <span className="espaco" />
        {!!tentativas && <Link className="botao pequeno" to={`/historico/${ex.id}`} title="Sua resposta em cada envio">Histórico ({tentativas})</Link>}
        {anterior && <Link className="botao pequeno" to={rotaDe(anterior)} title={anterior.titulo}>← Anterior</Link>}
        {proximo && <Link className="botao pequeno" to={rotaDe(proximo)} title={proximo.titulo}>Próximo →</Link>}
      </div>

      <div className="abas" role="tablist">
        <button role="tab" aria-selected={aba === 'enunciado'} onClick={() => setAba('enunciado')}>Enunciado</button>
        <button role="tab" aria-selected={aba === 'codigo'} onClick={() => setAba('codigo')}>{lang === 'riscv' ? 'Código' : lang === 'circuito' ? 'Circuito' : 'Resposta'}</button>
      </div>

      <div className={`exercicio${lang === 'riscv' || lang === 'circuito' ? ' exercicio-largo' : ''}`}>
        <section className="painel cartao" data-ativo={aba === 'enunciado'} aria-label="Enunciado">
          <Markdown texto={ex.enunciado} />
          {ex.correcao === 'riscv' && (ex.variacoes ?? []).length > 0 && (
            <p className="muted" style={{ fontSize: 14 }}>
              No envio o programa roda também com outros {(ex.variacoes ?? []).length} estado(s) inicial(is) (outros valores nos registradores ou na memória).
            </p>
          )}
          <Dicas dicas={ex.dicas} vistas={progresso?.dicasVistas ?? 0} aoVer={(n) => void registrarDicas(local, n)} />
          <Solucao codigo={ex.solucao[lang] ?? ''} linguagem={lang} faltam={faltam}
            resolvido={progresso?.resolvido ?? false} vista={progresso?.viuSolucao ?? false}
            aoVer={() => void registrarSolucaoVista(local)}
            aoCopiar={(c) => { definir(c); setAba('codigo'); }} />
          <button className="botao primario so-celular" style={{ marginTop: 20, width: '100%' }} onClick={() => setAba('codigo')}>
            Resolver →
          </button>
        </section>

        <section className="painel painel-codigo" data-ativo={aba === 'codigo'} aria-label="Resposta">
          <div className="linha" style={{ marginBottom: 6 }}>
            <span className="espaco" />
            <button className="botao pequeno" onClick={restaurar}>Recomeçar</button>
          </div>
          {area}
          {resultado && <PainelResultado r={resultado.r} envio={resultado.envio} />}
          {aceitoAgora && ex.correcao === 'expressao' && (
            <p className="muted" style={{ fontSize: 14 }}>Um mínimo: <span className="mono">F = {expressaoMinima(ex)}</span></p>
          )}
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
