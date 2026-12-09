// Coluna à direita da teoria: "Nesta página" (os títulos, acendendo conforme a leitura) e "Minhas notas" do tópico.
// Em telas estreitas vira um botão no fim da página (o CSS decide pelo tamanho do .topico, ver moldura.css).
import { useEffect, useRef, useState, type RefObject } from 'react';
import { lerNota, salvarNota } from '../dados/db';

interface Titulo { id: string; texto: string; nivel: number }

const suave = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

/** Títulos da teoria (h2/h3 do Markdown) e o da lista de exercícios; o atual é o último que já passou do topo. */
function useSecoes(raiz: RefObject<HTMLElement | null>, chave: string): [Titulo[], number] {
  const [titulos, setTitulos] = useState<Titulo[]>([]);
  const [atual, setAtual] = useState(0);
  useEffect(() => {
    const el = raiz.current;
    const rolagem = el?.closest('.conteudo');
    if (!el || !rolagem) return;
    const hs = [...el.querySelectorAll<HTMLElement>('.teoria .md h2, .teoria .md h3, #exercicios > h2')];
    hs.forEach((h, k) => { if (!h.id) h.id = `secao-${k + 1}`; });
    setTitulos(hs.map((h) => ({ id: h.id, texto: h.textContent ?? '', nivel: h.tagName === 'H3' ? 3 : 2 })));
    let quadro = 0;
    const medir = () => {
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(() => {
        // A rolagem é a do .conteudo (decisão 34), não a da página.
        const topo = rolagem.getBoundingClientRect().top + 90;
        const fim = rolagem.scrollTop + rolagem.clientHeight >= rolagem.scrollHeight - 4;
        let k = 0;
        hs.forEach((h, j) => { if (h.getBoundingClientRect().top <= topo) k = j; });
        setAtual(fim ? hs.length - 1 : k);
      });
    };
    medir();
    rolagem.addEventListener('scroll', medir, { passive: true });
    return () => { rolagem.removeEventListener('scroll', medir); cancelAnimationFrame(quadro); };
  }, [raiz, chave]);
  return [titulos, atual];
}

/** Texto da nota, salvo meio segundo depois de parar de digitar (e ao sair do tópico). */
function useNota(trilha: string, topico: string): [string | null, (t: string) => void] {
  const [texto, setTexto] = useState<string | null>(null);
  const pendente = useRef<{ timer: number; texto: string } | null>(null);
  useEffect(() => {
    let vivo = true;
    setTexto(null);
    void lerNota(trilha, topico).then((t) => { if (vivo) setTexto(t); });
    return () => {
      vivo = false;
      const p = pendente.current;
      if (p) { clearTimeout(p.timer); void salvarNota(trilha, topico, p.texto); pendente.current = null; }
    };
  }, [trilha, topico]);
  const mudar = (t: string) => {
    setTexto(t);
    if (pendente.current) clearTimeout(pendente.current.timer);
    const timer = window.setTimeout(() => { pendente.current = null; void salvarNota(trilha, topico, t); }, 500);
    pendente.current = { timer, texto: t };
  };
  return [texto, mudar];
}

export function PainelTopico({ trilha, topico, raiz }: { trilha: string; topico: string; raiz: RefObject<HTMLElement | null> }) {
  const [titulos, atual] = useSecoes(raiz, `${trilha}/${topico}`);
  const [nota, mudarNota] = useNota(trilha, topico);
  const [aberto, setAberto] = useState(false);

  return (
    <aside className={`painel-topico${aberto ? ' aberto' : ''}`} aria-label="Nesta página e minhas notas">
      <button type="button" className="botao painel-topico-botao" aria-expanded={aberto} onClick={() => setAberto((a) => !a)}>
        {aberto ? 'Fechar' : 'Nesta página e minhas notas'}
      </button>
      <div className="painel-topico-corpo">
        <nav aria-labelledby="nesta-pagina">
          <h2 id="nesta-pagina" className="painel-topico-titulo">Nesta página</h2>
          <ul className="sumario">
            {titulos.map((t, k) => (
              <li key={t.id} className={t.nivel === 3 ? 'sub' : undefined}>
                <button type="button" aria-current={k === atual ? 'location' : undefined}
                  onClick={() => document.getElementById(t.id)?.scrollIntoView({ behavior: suave(), block: 'start' })}>
                  {t.texto}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <label className="painel-topico-titulo" htmlFor="minhas-notas">Minhas notas</label>
        <textarea id="minhas-notas" className="notas" rows={8} value={nota ?? ''} disabled={nota === null}
          placeholder="Resumo, dúvidas, o que lembrar… (salvo neste navegador e no backup)"
          onChange={(e) => mudarNota(e.target.value)} />
      </div>
    </aside>
  );
}
