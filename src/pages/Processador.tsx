// #/processador: "Processador e memória" — caminho de dados monociclo, pipeline de 5 estágios, simulador de cache e
// desempenho, todos sobre o mesmo programa RISC-V (o rascunho fica no navegador).
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Editor } from '../editor/Editor';
import { CaminhoDeDados, Desempenho, DiagramaPipeline, SimuladorCache } from '../organizacao/Ferramentas';

const CHAVE = 'processador-programa';
const EXEMPLO = `# Soma um vetor: tem load seguido do uso (bolha) e um laço (desvios).
.text
    la   t0, vetor
    li   t1, 5            # quantos elementos
    li   a0, 0            # soma
laco:
    lw   t2, 0(t0)
    add  a0, a0, t2       # usa t2 logo depois do lw
    addi t0, t0, 4
    addi t1, t1, -1
    bnez t1, laco
    sw   a0, 0(t0)        # guarda a soma depois do vetor

.data
vetor: .word 3, 1, 4, 1, 5
soma:  .word 0
`;

const ABAS = [['datapath', 'Caminho de dados'], ['pipeline', 'Pipeline'], ['cache', 'Cache'], ['desempenho', 'Desempenho']] as const;
type Aba = (typeof ABAS)[number][0];

export function Processador() {
  const inicial = useRef(localStorage.getItem(CHAVE) ?? EXEMPLO);
  const [codigo, setCodigo] = useState(inicial.current);
  const [aba, setAba] = useState<Aba>(() => {
    const h = new URLSearchParams(location.hash.split('?')[1]).get('aba');
    return ABAS.some(([k]) => k === h) ? (h as Aba) : 'datapath';
  });
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  const mudar = (c: string) => {
    clearTimeout(t.current);
    t.current = setTimeout(() => { setCodigo(c); localStorage.setItem(CHAVE, c); }, 400);
  };

  return (
    <div className="pr-pagina">
      <h1 className="instrucao">Processador e memória</h1>
      <p className="muted">O mesmo programa nas quatro abas: o caminho de dados de cada instrução, o diagrama do pipeline, os acessos à cache e o
        tempo de execução. Teoria na trilha <Link to="/trilha/aoc">Arquitetura e Organização de Computadores</Link>; para executar e depurar,
        o <Link to="/riscv">Simulador RISC-V</Link>.</p>
      <details className="pr-programa" open>
        <summary>Programa RISC-V</summary>
        <Editor valorInicial={inicial.current} linguagem="riscv" rotulo="Programa RISC-V" aoMudar={mudar} alturaMin="140px" alturaMax="45vh" />
        <button className="botao pequeno" style={{ marginTop: 6 }} onClick={() => { localStorage.removeItem(CHAVE); location.reload(); }}>Voltar ao exemplo</button>
      </details>
      <div className="rv-abas" role="tablist" aria-label="Ferramentas">
        {ABAS.map(([k, nome]) => <button key={k} role="tab" aria-selected={aba === k} onClick={() => setAba(k)}>{nome}</button>)}
      </div>
      <div role="tabpanel">
        {aba === 'datapath' && <CaminhoDeDados codigo={codigo} />}
        {aba === 'pipeline' && <DiagramaPipeline codigo={codigo} />}
        {aba === 'cache' && <SimuladorCache codigo={codigo} />}
        {aba === 'desempenho' && <Desempenho codigo={codigo} />}
      </div>
    </div>
  );
}
