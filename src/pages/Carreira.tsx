// #/carreira e #/carreira/:chamado: Modo Carreira 2010. Os problemas gerais chegam como e-mails de clientes fictícios
// (content/carreira/chamados.json) e o cargo sai do XP das submissões (src/dados/carreira.ts). Nada é guardado à parte.
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { carregarChamados, carregarProblemas } from '../conteudo/carregar';
import type { Chamado, Exercicio } from '../conteudo/schema';
import { useCarregar } from '../components/useCarregar';
import { Markdown } from '../components/Markdown';
import { CARGOS, XP, chamadoLiberado, extratoXp, posicao, CARGO_DA_DIFICULDADE, type ExtratoXp } from '../dados/carreira';
import { db, useConsulta } from '../dados/db';
import type { ProgressoExercicio } from '../dados/progresso';
import { TRILHA_PROBLEMAS } from '../dados/rotas';
import { Icone } from '../moldura/visual';
import '../styles/carreira.css';

const PASTAS = { entrada: 'Caixa de entrada', resolvidos: 'Resolvidos', chegando: 'Ainda não chegaram' } as const;
type Pasta = keyof typeof PASTAS;
type Situacao = 'novo' | 'andamento' | 'resolvido';
const SITUACAO: Record<Situacao, string> = { novo: 'Novo', andamento: 'Em andamento', resolvido: 'Resolvido' };
const DIFICULDADE = { facil: 'fácil', medio: 'médio', dificil: 'difícil' } as const;

interface Item {
  chamado: Chamado;
  problema: Exercicio;
  situacao: Situacao;
  pasta: Pasta;
}

/** Chamados com o problema de cada um (o validador garante que todos existem). */
export function useChamados() {
  return useCarregar(async () => {
    const [chamados, problemas] = await Promise.all([carregarChamados(), carregarProblemas()]);
    const porId = new Map(problemas.map((p) => [p.id, p]));
    return chamados.map((chamado) => ({ chamado, problema: porId.get(chamado.problema)! }));
  }, []);
}

const data = (c: Chamado) => new Date(c.chegada);

export function Carreira() {
  const { chamado: aberto } = useParams();
  const [params] = useSearchParams();
  const carga = useChamados();
  const subs = useConsulta(() => db.submissoes.toArray(), []);
  const progresso = useConsulta(async () => new Map<string, ProgressoExercicio>(
    (await db.progresso.where('trilha').equals(TRILHA_PROBLEMAS).toArray()).map((p) => [p.exercicioId, p])), []);

  if (carga.estado === 'erro') return <p className="erro" style={{ whiteSpace: 'pre-wrap' }}>{carga.mensagem}</p>;
  if (carga.estado === 'carregando' || !subs || !progresso) return <p className="muted">Carregando…</p>;

  const extrato = extratoXp(subs);
  const pos = posicao(extrato.total);
  const itens: Item[] = carga.valor.map(({ chamado, problema }) => {
    const p = progresso.get(problema.id);
    const situacao: Situacao = p?.resolvido ? 'resolvido' : p?.tentativas ? 'andamento' : 'novo';
    const pasta: Pasta = situacao === 'resolvido' ? 'resolvidos' : chamadoLiberado(problema.dificuldade, pos.cargo.id) ? 'entrada' : 'chegando';
    return { chamado, problema, situacao, pasta };
  }).sort((a, b) => b.chamado.chegada.localeCompare(a.chamado.chegada));

  const atual = itens.find((i) => i.chamado.id === aberto);
  const pasta: Pasta = atual?.pasta ?? (params.get('pasta') as Pasta | null ?? 'entrada');
  const lista = itens.filter((i) => i.pasta === pasta);
  const contar = (p: Pasta) => itens.filter((i) => i.pasta === p).length;

  return (
    <div className="carreira">
      <Cracha extrato={extrato} />
      <div className={`correio${atual ? ' lendo' : ''}`}>
        <nav className="pastas" aria-label="Pastas">
          {(Object.keys(PASTAS) as Pasta[]).filter((p) => p !== 'chegando' || contar(p) > 0).map((p) => (
            <Link key={p} to={p === 'entrada' ? '/carreira' : `/carreira?pasta=${p}`} aria-current={p === pasta ? 'page' : undefined}>
              <Icone nome={{ entrada: 'pasta', resolvidos: 'aceito', chegando: 'calendario' }[p]} tamanho={18} />
              {PASTAS[p]} <span className="contagem">{contar(p)}</span>
            </Link>
          ))}
        </nav>
        <ul className="chamados" aria-label={PASTAS[pasta]}>
          {lista.length === 0 && (
            <li className="vazio muted">
              {pasta === 'entrada' ? 'Nenhum chamado aberto. Resolva exercícios nas trilhas para ganhar XP: novos clientes chegam a cada promoção.'
                : 'Nenhum chamado resolvido ainda. Abra a caixa de entrada e atenda o primeiro.'}
            </li>
          )}
          {lista.map((i) => <LinhaChamado key={i.chamado.id} item={i} aberto={i.chamado.id === aberto} />)}
        </ul>
        <Leitura item={atual} aberto={aberto} />
      </div>
    </div>
  );
}

function LinhaChamado({ item, aberto }: { item: Item; aberto: boolean }) {
  const { chamado: c, situacao } = item;
  const conteudo = (
    <>
      <span className="chamado-de">{c.de}, {c.empresa}</span>
      <time className="chamado-data" dateTime={c.chegada}>{data(c).toLocaleDateString('pt-BR')}</time>
      <span className="chamado-assunto">{c.assunto}</span>
      {item.pasta === 'chegando'
        ? <span className="chamado-situacao">Chega quando você for {CARGOS.find((x) => x.id === CARGO_DA_DIFICULDADE[item.problema.dificuldade])!.nome}</span>
        : <span className={`chamado-situacao ${situacao}`}>{situacao === 'resolvido' && <Icone nome="aceito" tamanho={14} />}{SITUACAO[situacao]}</span>}
    </>
  );
  // Um chamado que ainda não chegou aparece na pasta, mas não abre.
  if (item.pasta === 'chegando') return <li><div className="chamado bloqueado">{conteudo}</div></li>;
  return (
    <li>
      <Link to={`/carreira/${c.id}`} className={`chamado ${situacao}`} aria-current={aberto ? 'true' : undefined}>{conteudo}</Link>
    </li>
  );
}

function Leitura({ item, aberto }: { item: Item | undefined; aberto: string | undefined }) {
  if (!item) {
    return (
      <div className="leitura leitura-vazia muted">
        {aberto ? 'Este chamado não existe.' : 'Escolha um chamado na lista para ler o e-mail do cliente.'}
      </div>
    );
  }
  const { chamado: c, problema, situacao } = item;
  const quando = data(c);
  return (
    <article className="leitura" aria-label="Chamado aberto">
      <Link to={item.pasta === 'entrada' ? '/carreira' : `/carreira?pasta=${item.pasta}`} className="leitura-voltar">Voltar para {PASTAS[item.pasta].toLowerCase()}</Link>
      <h2 className="leitura-assunto">{c.assunto}</h2>
      <dl className="leitura-cabecalho">
        <dt>De</dt><dd>{c.de}, {c.empresa}</dd>
        <dt>Para</dt><dd>Suporte, Linha de Código Sistemas</dd>
        <dt>Recebido</dt>
        <dd>{quando.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })} às {quando.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</dd>
      </dl>
      <Markdown texto={c.mensagem} className="md leitura-corpo" />
      {item.pasta === 'chegando' ? (
        <p className="muted">Este chamado ainda não chegou.</p>
      ) : (
        <div className="leitura-acoes">
          <Link to={`/carreira/${c.id}/atender`} className="botao primario">
            <Icone nome={situacao === 'resolvido' ? 'revisar' : 'executar'} tamanho={18} />{situacao === 'resolvido' ? 'Abrir de novo' : 'Atender chamado'}
          </Link>
          <span className="muted">Problema: {problema.titulo}, {DIFICULDADE[problema.dificuldade]}</span>
        </div>
      )}
    </article>
  );
}

function Cracha({ extrato }: { extrato: ExtratoXp }) {
  const { cargo, proximo, falta, fracao } = posicao(extrato.total);
  const linhas: [string, number, number][] = [
    ['Exercícios das trilhas', extrato.exercicios, XP.exercicio],
    ['…sem dica nem solução', extrato.exerciciosSemAjuda, XP.exercicioSemAjuda],
    ['Chamados resolvidos', extrato.chamados, XP.chamado],
    ['…sem dica nem solução', extrato.chamadosSemAjuda, XP.chamadoSemAjuda],
  ];
  return (
    <section className="cracha" aria-label="Seu crachá">
      <Icone nome="conquista" tamanho={44} />
      <div className="cracha-texto">
        <span className="cracha-empresa">Linha de Código Sistemas</span>
        <h1 className="cracha-cargo">{cargo.nome}</h1>
      </div>
      <div className="cracha-xp">
        <div className="cracha-xp-linha">
          <strong>{extrato.total.toLocaleString('pt-BR')} XP</strong>
          <span className="muted">{proximo ? `faltam ${falta.toLocaleString('pt-BR')} para ${proximo.nome}` : 'cargo mais alto'}</span>
        </div>
        <span className="barra-prog" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fracao * 100)}
          aria-label={proximo ? `Caminho até ${proximo.nome}` : 'Cargo mais alto'}><i style={{ width: `${fracao * 100}%` }} /></span>
        <details className="cracha-como">
          <summary>De onde vem o XP</summary>
          <p className="muted">Só o primeiro acerto de cada exercício conta, em qualquer trilha. Nada é guardado à parte: o XP sai das suas submissões.</p>
          <table>
            <tbody>
              {linhas.map(([rotulo, n, xp], i) => (
                <tr key={i}><td>{rotulo}</td><td>{n} × {xp}</td><td>{(n * xp).toLocaleString('pt-BR')}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="muted">Cargos: {CARGOS.map((c) => `${c.nome} (${c.xp.toLocaleString('pt-BR')} XP)`).join(', ')}.</p>
        </details>
      </div>
    </section>
  );
}
