import { FUNDOS, TEMAS, mudarConfig, useConfig } from '../config';
import { SONS, tocar } from '../sons/sons';
import { Icone } from '../moldura/visual';

const BASE = import.meta.env.BASE_URL;

/** Tema, papel de parede e sons (o editor ganha as configurações dele na Fase 8). */
export function Configuracoes() {
  const c = useConfig();
  return (
    <div className="configuracoes">
      <h1 className="instrucao">Configurações</h1>
      <p className="muted">Valem só neste navegador e mudam na hora.</p>

      <h2 className="titulo-secao"><Icone nome="tema" tamanho={20} />Tema</h2>
      <div className="opcoes" role="radiogroup" aria-label="Tema">
        {TEMAS.map((t) => (
          <label key={t.id} className="opcao opcao-tema">
            <input type="radio" name="tema" checked={c.tema === t.id} onChange={() => mudarConfig({ tema: t.id })} />
            <span className={`amostra-tema ${t.id}`} aria-hidden="true"><i /></span>
            <span><b>{t.nome}</b><small>{t.descricao}</small></span>
          </label>
        ))}
      </div>

      <h2 className="titulo-secao"><Icone nome="calendario" tamanho={20} />Papel de parede</h2>
      {c.tema === 'basico' && <p className="muted">O Aero Básico não mostra papel de parede.</p>}
      <div className="opcoes opcoes-fundo" role="radiogroup" aria-label="Papel de parede">
        {FUNDOS.map((f) => (
          <label key={f.id} className="opcao opcao-fundo">
            <input type="radio" name="fundo" checked={c.fundo === f.id} onChange={() => mudarConfig({ fundo: f.id })} />
            <span className={`mini${f.id === 'nenhum' ? ' degrade' : ''}`} aria-hidden="true"
              style={f.id === 'nenhum' ? undefined : { backgroundImage: `url("${BASE}fundos/${f.id === 'padrao' ? (document.documentElement.dataset.tema === 'noite' ? 'aurora-desenhada-noite.svg' : 'aurora-desenhada.svg') : `mini/${f.id}.webp`}")` }} />
            {f.nome}
          </label>
        ))}
      </div>

      <h2 className="titulo-secao"><Icone nome="som" tamanho={20} />Sons</h2>
      <label className="linha">
        <input type="checkbox" checked={c.sons} onChange={(e) => mudarConfig({ sons: e.target.checked })} />
        Tocar sons ao acertar, errar e nos avisos
      </label>
      <label className="linha volume">
        Volume
        <input type="range" min={0.05} max={1} step={0.05} value={c.volume} disabled={!c.sons}
          onChange={(e) => mudarConfig({ volume: Number(e.target.value) })} onPointerUp={() => tocar('clique', c.volume)} />
      </label>
      <ul className="lista-sons">
        {SONS.map((s) => (
          <li key={s.id}>
            <button type="button" className="botao pequeno" onClick={() => tocar(s.id, c.volume)} aria-label={`Ouvir: ${s.nome}`}>Ouvir</button>
            <span><b>{s.nome}</b> <span className="muted">quando {s.quando}</span></span>
          </li>
        ))}
      </ul>

      <h2 className="titulo-secao"><Icone nome="info" tamanho={20} />Sobre</h2>
      <p className="muted sobre">
        Animações seguem a opção “reduzir movimento” do sistema, e “reduzir transparência” troca o vidro por cores sólidas.
        A fonte da interface é a Segoe UI, ou a Selawik (licença SIL OFL 1.1) onde ela não existe. Os sons são sintetizados no
        navegador; ícones e papéis de parede foram gerados para este projeto.
      </p>
    </div>
  );
}
