import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { buscar, type Resultado } from '../conteudo/indice-conteudo';
import { Icone, Sigla } from './visual';

const ROTULO: Record<Resultado['tipo'], string> = { trilha: 'Trilha', topico: 'Teoria', exercicio: 'Exercício', problema: 'Problema' };

/** Busca de trilhas, tópicos, exercícios e problemas. Ctrl+K (ou "/") foca; setas e Enter escolhem. */
export function Busca() {
  const [texto, setTexto] = useState('');
  const [aberta, setAberta] = useState(false);
  const [ativo, setAtivo] = useState(0);
  const campo = useRef<HTMLInputElement>(null);
  const navegar = useNavigate();
  const id = useId();
  const resultados = buscar(texto);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const digitando = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !digitando)) {
        e.preventDefault();
        setAberta(true);
        campo.current?.focus();
        campo.current?.select();
      }
    };
    addEventListener('keydown', tecla);
    return () => removeEventListener('keydown', tecla);
  }, []);

  const ir = (r: Resultado | undefined) => {
    if (!r) return;
    navegar(r.rota);
    setTexto('');
    setAberta(false);
    campo.current?.blur();
  };

  return (
    <div className={`pesquisa${aberta ? ' aberta' : ''}`} role="search">
      <button type="button" className="pesquisa-abrir" aria-label="Pesquisar" onClick={() => { setAberta(true); requestAnimationFrame(() => campo.current?.focus()); }}>
        <Icone nome="busca" tamanho={22} />
      </button>
      <div className="campo pesquisa-campo">
        <Icone nome="busca" tamanho={16} />
        <input
          ref={campo} type="search" value={texto} placeholder="Pesquisar tópicos e exercícios" aria-label="Pesquisar tópicos e exercícios"
          role="combobox" aria-expanded={aberta && resultados.length > 0} aria-controls={id} aria-autocomplete="list"
          aria-activedescendant={resultados[ativo] ? `${id}-${ativo}` : undefined}
          onChange={(e) => { setTexto(e.target.value); setAtivo(0); setAberta(true); }}
          onFocus={() => setAberta(true)}
          onBlur={() => setTimeout(() => setAberta(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setAtivo((a) => Math.min(a + 1, resultados.length - 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setAtivo((a) => Math.max(a - 1, 0)); }
            else if (e.key === 'Enter') ir(resultados[ativo]);
            else if (e.key === 'Escape') { setTexto(''); setAberta(false); campo.current?.blur(); }
          }}
        />
        <kbd className="so-desktop">Ctrl+K</kbd>
      </div>
      {aberta && texto.trim() !== '' && (
        <ul className="pesquisa-resultados" id={id} role="listbox" aria-label="Resultados">
          {resultados.length === 0 && <li className="pesquisa-vazio">Nada encontrado para “{texto.trim()}”.</li>}
          {resultados.map((r, i) => (
            <li key={r.rota} id={`${id}-${i}`} role="option" aria-selected={i === ativo}
              onMouseDown={(e) => { e.preventDefault(); ir(r); }} onMouseEnter={() => setAtivo(i)}>
              <Sigla trilha={r.trilha} />
              <span className="pesquisa-texto"><b>{r.titulo}</b><small>{ROTULO[r.tipo]} · {r.onde}</small></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
