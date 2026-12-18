import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FONTES_CODIGO, FUNDOS, TEMAS, TEMAS_CODIGO, mudarConfig, useConfig } from '../config';
import { SONS, tocar } from '../sons/sons';
import { Icone } from '../moldura/visual';
import { Editor } from '../editor/Editor';
import type { Lang } from '../runners/types';

const BASE = import.meta.env.BASE_URL;

// Prévia do editor: um trecho curto por linguagem, com comentário, texto, número e tipo (para ver todas as cores).
const PREVIAS: { id: Lang; nome: string; codigo: string }[] = [
  { id: 'python', nome: 'Python', codigo: '# Soma dos pares até n\nn = int(input())\nsoma = 0\nfor i in range(0, n + 1, 2):\n    soma += i\nprint(f"Soma: {soma}")\n' },
  { id: 'c', nome: 'C', codigo: '#include <stdio.h>\n\n// Soma dos pares até n\nint main(void) {\n    int n, soma = 0;\n    scanf("%d", &n);\n    for (int i = 0; i <= n; i += 2) {\n        soma += i;\n    }\n    printf("Soma: %d\n", soma);\n    return 0;\n}\n' },
  { id: 'csharp', nome: 'C#', codigo: '// Soma dos pares até n\nint n = int.Parse(Console.ReadLine()!);\nvar pares = new List<int>();\nfor (int i = 0; i <= n; i += 2)\n{\n    pares.Add(i);\n}\nConsole.WriteLine($"Soma: {pares.Sum()}");\n' },
  { id: 'pseudocodigo', nome: 'Pseudocódigo', codigo: 'algoritmo "soma dos pares"\nvar\n   n, i, soma: inteiro\ninicio\n   leia(n)\n   para i de 0 ate n passo 2 faca\n      soma <- soma + i\n   fimpara\n   escreval("Soma: ", soma)\nfimalgoritmo\n' },
];

/** Tema, papel de parede, sons e editor. */
export function Configuracoes() {
  const c = useConfig();
  const [previa, setPrevia] = useState<Lang>('python');
  const p = PREVIAS.find((x) => x.id === previa)!;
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

      <h2 className="titulo-secao"><Icone nome="laboratorio" tamanho={20} />Editor</h2>
      <p className="muted">Valem no editor dos exercícios e da teoria; as cores e a fonte valem também nos blocos de código.</p>
      <div className="config-editor">
        <div>
          <h3 className="config-sub">Cores</h3>
          <div className="opcoes opcoes-compactas" role="radiogroup" aria-label="Cores do código">
            {TEMAS_CODIGO.map((t) => (
              <label key={t.id} className="opcao">
                <input type="radio" name="tema-codigo" checked={c.editorTema === t.id} onChange={() => mudarConfig({ editorTema: t.id })} />
                <span><b>{t.nome}</b><small>{t.descricao}</small></span>
              </label>
            ))}
          </div>
          <h3 className="config-sub">Fonte</h3>
          <div className="opcoes opcoes-compactas" role="radiogroup" aria-label="Fonte do código">
            {FONTES_CODIGO.map((f) => (
              <label key={f.id} className="opcao">
                <input type="radio" name="fonte-codigo" checked={c.editorFonte === f.id} onChange={() => mudarConfig({ editorFonte: f.id })} />
                <span><b style={{ fontFamily: f.familia ? `${f.familia}, monospace` : 'Consolas, monospace', fontWeight: 400 }}>{f.nome}</b><small>{f.descricao}</small></span>
              </label>
            ))}
          </div>
          <label className="linha volume">
            Tamanho <span className="valor">{c.editorTamanho} px</span>
            <input type="range" min={12} max={22} step={1} value={c.editorTamanho} onChange={(e) => mudarConfig({ editorTamanho: Number(e.target.value) })} />
          </label>
          <label className="linha volume">
            Altura da linha <span className="valor">{c.editorAlturaLinha.toFixed(2).replace('.', ',')}</span>
            <input type="range" min={1.2} max={2} step={0.05} value={c.editorAlturaLinha} onChange={(e) => mudarConfig({ editorAlturaLinha: Number(e.target.value) })} />
          </label>
          <div className="linha" role="radiogroup" aria-label="Espaços por tab">
            Tab
            {([2, 4] as const).map((n) => (
              <label key={n} className="linha"><input type="radio" name="tab" checked={c.editorTab === n} onChange={() => mudarConfig({ editorTab: n })} />{n} espaços</label>
            ))}
            <span className="muted">(o pseudocódigo usa sempre 3)</span>
          </div>
          <label className="linha">
            <input type="checkbox" checked={c.editorQuebra} onChange={(e) => mudarConfig({ editorQuebra: e.target.checked })} />
            Quebrar linhas compridas
          </label>
        </div>
        <div className="config-previa">
          <div className="seletor-linguagem" role="radiogroup" aria-label="Linguagem da prévia">
            {PREVIAS.map((x) => <button key={x.id} type="button" role="radio" aria-checked={x.id === previa} onClick={() => setPrevia(x.id)}>{x.nome}</button>)}
          </div>
          <Editor key={p.id} valorInicial={p.codigo} linguagem={p.id} rotulo={`Prévia do editor (${p.nome})`} alturaMin="220px" />
          <p className="muted">
            Experimente: digite no editor e veja as sugestões (palavras-chave, trechos prontos como <code>for</code> e <code>if</code>,
            e os nomes do seu código). Enter aceita, Esc fecha e Tab pula para o próximo campo do trecho. Ctrl+Espaço abre as
            sugestões a qualquer momento.
          </p>
        </div>
      </div>

      <h2 className="titulo-secao"><Icone nome="conquista" tamanho={20} />Modo Carreira</h2>
      <label className="linha">
        <input type="checkbox" checked={c.carreira} onChange={(e) => mudarConfig({ carreira: e.target.checked })} />
        Mostrar o Modo Carreira na lateral
      </label>
      <p className="muted sobre">
        Os problemas gerais chegam como chamados de clientes de 2010 e o seu cargo, de estagiário a sênior, sai do XP dos exercícios
        que você já resolveu. Resolver um chamado é resolver o problema: nada muda no modo de estudo.
        {c.carreira && <> <Link to="/carreira">Abrir a caixa de entrada</Link>.</>}
      </p>

      <h2 className="titulo-secao"><Icone nome="info" tamanho={20} />Sobre</h2>
      <p className="muted sobre">
        Animações seguem a opção “reduzir movimento” do sistema, e “reduzir transparência” troca o vidro por cores sólidas.
        A fonte da interface é a Segoe UI, ou a Selawik (licença SIL OFL 1.1) onde ela não existe; JetBrains Mono, Fira Code e
        Cascadia Code também são SIL OFL 1.1. Os sons são sintetizados no
        navegador; ícones e papéis de parede foram gerados para este projeto.
      </p>
    </div>
  );
}
