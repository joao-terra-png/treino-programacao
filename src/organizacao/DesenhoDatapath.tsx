// Desenho do datapath monociclo (SVG próprio, no estilo do Harris & Harris): blocos, fios e sinais de controle; os
// fios usados pela instrução acendem e mostram o valor. As regras de "quem acende" saem só do Datapath calculado.
import type { Datapath, Sinais } from './datapath';
import { BITS_IMMSRC, BITS_PCSRC, BITS_RESULTSRC, EXPLICA_SINAL, NOMES_SINAIS } from './datapath';

const hex = (v: number) => `0x${(v >>> 0).toString(16)}`;

interface Caminho { d: string; ativo: (dp: Datapath) => boolean; rotulo: string }

const tem = (dp: Datapath, f: string) => (dp.ativos as string[]).includes(f);

// Os fios, do PC até o resultado. As coordenadas seguem o mockup docs/redesign/fase14-processador.html.
const FIOS: Caminho[] = [
  { d: 'M78 225 H105', ativo: () => true, rotulo: 'PC → memória de instruções' },
  { d: 'M90 225 V70 H118', ativo: () => true, rotulo: 'PC → somador +4' },
  { d: 'M90 70 V40 H478', ativo: (dp) => tem(dp, 'pcalvo'), rotulo: 'PC → somador do alvo' },
  { d: 'M158 70 H200 V20 H14 V195 H22', ativo: (dp) => dp.sinais.PCSrc === 'PC+4', rotulo: 'PC + 4 → PCSrc' },
  { d: 'M200 20 H770 V265 H780', ativo: (dp) => dp.sinais.ResultSrc === 'PC+4', rotulo: 'PC + 4 → resultado' },
  { d: 'M215 225 H245', ativo: () => true, rotulo: 'instrução' },
  { d: 'M245 195 H290', ativo: (dp) => tem(dp, 'rs1'), rotulo: 'rs1' },
  { d: 'M245 235 H290', ativo: (dp) => tem(dp, 'rs2'), rotulo: 'rs2' },
  { d: 'M245 270 H290', ativo: (dp) => tem(dp, 'rd'), rotulo: 'rd' },
  { d: 'M245 160 V350 H300', ativo: (dp) => tem(dp, 'imm'), rotulo: 'instrução → gerador de imediatos' },
  { d: 'M410 200 H500', ativo: (dp) => tem(dp, 'rd1'), rotulo: 'RD1 → ULA' },
  { d: 'M410 250 H440', ativo: (dp) => tem(dp, 'rd2') && dp.sinais.ALUSrc === 0, rotulo: 'RD2 → ALUSrc' },
  { d: 'M430 250 V330 H630 V292 H640', ativo: (dp) => tem(dp, 'wd'), rotulo: 'RD2 → WD (dado do store)' },
  { d: 'M380 350 H425 V280 H440', ativo: (dp) => dp.sinais.ALUSrc === 1, rotulo: 'imediato → ALUSrc' },
  { d: 'M425 350 V55 H478', ativo: (dp) => tem(dp, 'pcalvo') && tem(dp, 'imm'), rotulo: 'imediato → somador do alvo' },
  { d: 'M425 350 V392 H776 V310 H780', ativo: (dp) => dp.sinais.ResultSrc === 'Imediato', rotulo: 'imediato → resultado (lui)' },
  { d: 'M462 265 H500', ativo: (dp) => tem(dp, 'srcb'), rotulo: 'ALUSrc → ULA' },
  { d: 'M560 230 H640', ativo: (dp) => dp.valores.endereco !== null, rotulo: 'ULA → endereço da memória' },
  { d: 'M600 230 V380 H764 V295 H780', ativo: (dp) => dp.sinais.ResultSrc === 'ULA', rotulo: 'ULA → resultado' },
  { d: 'M610 230 V412 H4 V235 H22', ativo: (dp) => dp.sinais.PCSrc === 'ULA', rotulo: 'ULA → PCSrc (jalr)' },
  { d: 'M745 240 H758 V280 H780', ativo: (dp) => dp.sinais.ResultSrc === 'Memória', rotulo: 'dado lido → resultado' },
  { d: 'M528 47 H545 V10 H8 V215 H22', ativo: (dp) => dp.sinais.PCSrc === 'PC+imm', rotulo: 'PC + imediato → PCSrc' },
  { d: 'M545 47 H776 V250 H780', ativo: (dp) => dp.sinais.ResultSrc === 'PC+imm', rotulo: 'PC + imediato → resultado (auipc)' },
  { d: 'M800 280 H830 V405 H280 V285 H290', ativo: (dp) => dp.sinais.RegWrite === 1, rotulo: 'resultado → WD3' },
  { d: 'M40 215 H48', ativo: () => true, rotulo: 'próximo PC' },
];

interface Controle { sinal: keyof Sinais; d: string; x: number; y: number }
const CONTROLES: Controle[] = [
  { sinal: 'RegWrite', d: 'M392 139 V170', x: 336, y: 160 },
  { sinal: 'ImmSrc', d: 'M370 133 V330', x: 316, y: 318 },
  { sinal: 'ALUSrc', d: 'M470 120 H451 V239', x: 455, y: 160 },
  { sinal: 'ALUControl', d: 'M480 112 H530 V185', x: 534, y: 160 },
  { sinal: 'MemWrite', d: 'M486 104 H692 V180', x: 620, y: 98 },
  { sinal: 'ResultSrc', d: 'M488 96 H790 V244', x: 700, y: 90 },
  { sinal: 'PCSrc', d: 'M352 108 H30 V189', x: 40, y: 102 },
];

function valorDoSinal(s: Sinais, nome: keyof Sinais): string {
  const v = s[nome];
  if (nome === 'ImmSrc') return v === '—' ? '—' : `${BITS_IMMSRC[v as Sinais['ImmSrc']]} (${v})`;
  if (nome === 'ResultSrc') return v === '—' ? '—' : `${BITS_RESULTSRC[v as Sinais['ResultSrc']]} (${v})`;
  if (nome === 'PCSrc') return `${BITS_PCSRC[v as Sinais['PCSrc']]} (${v})`;
  if (nome === 'ALUSrc') return v === '—' ? '—' : `${v} (${v === 1 ? 'imediato' : 'rs2'})`;
  return String(v);
}
const ligado = (v: string | number) => v !== 0 && v !== '—';

export function DesenhoDatapath({ dp }: { dp: Datapath }) {
  const v = dp.valores;
  const rotulos: [number, number, string | null][] = [
    [50, 188, hex(v.pc)],
    [160, 64, hex(v.pc4)],
    [218, 218, `${(v.instr >>> 0).toString(16).padStart(8, '0')}`],
    [412, 194, tem(dp, 'rd1') ? String(v.rd1) : null],
    [412, 246, tem(dp, 'rd2') ? String(v.rd2) : null],
    [384, 344, v.imm !== null ? String(v.imm) : null],
    [464, 258, v.srcb !== null ? String(v.srcb) : null],
    [564, 224, v.alu !== null ? (v.endereco !== null ? hex(v.alu) : String(v.alu)) : null],
    [530, 70, v.pcalvo !== null ? hex(v.pcalvo) : null],
    [748, 234, v.memdados !== null ? String(v.memdados) : null],
    [804, 274, v.resultado !== null ? `${v.resultado} → x${v.rd}` : null],
    [2, 272, hex(v.pcprox)],
  ];
  return (
    <svg className="dp-desenho" viewBox="0 0 860 420" role="img"
      aria-label={`Caminho de dados monociclo executando ${dp.nome}: ${dp.resumo}`}>
      {FIOS.map((f) => (
        <path key={f.d} className={`dp-fio${f.ativo(dp) ? ' ativo' : ''}`} d={f.d}><title>{f.rotulo}</title></path>
      ))}
      <text x="250" y="190">rs1</text><text x="250" y="230">rs2</text><text x="252" y="265">rd</text>
      {/* blocos */}
      <polygon className="dp-bloco" points="22,185 40,192 40,238 22,245" /><text x="2" y="258" className="dp-pequeno">PCSrc</text>
      <rect className="dp-bloco" x="48" y="195" width="30" height="60" rx="3" /><text className="dp-nome" x="53" y="230">PC</text>
      <polygon className="dp-bloco" points="118,50 158,60 158,80 118,90 118,75 124,70 118,65" /><text x="128" y="74">+4</text>
      <polygon className="dp-bloco" points="478,30 528,40 528,55 478,65 478,52 484,47 478,42" /><text x="490" y="51">+</text>
      <rect className="dp-bloco" x="105" y="170" width="110" height="110" rx="3" />
      <text className="dp-nome" x="114" y="215">Memória de</text><text className="dp-nome" x="114" y="231">instruções</text>
      <rect className="dp-bloco" x="290" y="170" width="120" height="130" rx="3" />
      <text className="dp-nome" x="300" y="226">Banco de</text><text className="dp-nome" x="300" y="242">registradores</text>
      <text x="294" y="292" className="dp-pequeno">WD3</text><text x="384" y="208" className="dp-pequeno">RD1</text><text x="384" y="262" className="dp-pequeno">RD2</text>
      <rect className="dp-bloco" x="300" y="330" width="80" height="40" rx="3" />
      <text x="306" y="346" className="dp-pequeno">Gerador de</text><text x="306" y="360" className="dp-pequeno">imediatos</text>
      <polygon className="dp-bloco" points="440,235 462,242 462,288 440,295" />
      <polygon className="dp-bloco" points="500,170 560,200 560,260 500,290 500,245 512,230 500,215" /><text className="dp-nome" x="522" y="235">ULA</text>
      <rect className="dp-bloco" x="640" y="180" width="105" height="120" rx="3" />
      <text className="dp-nome" x="648" y="222">Memória de</text><text className="dp-nome" x="648" y="238">dados</text>
      <text x="644" y="296" className="dp-pequeno">WD</text><text x="725" y="252" className="dp-pequeno">RD</text>
      <polygon className="dp-bloco" points="780,240 800,248 800,312 780,320" /><text x="752" y="336" className="dp-pequeno">ResultSrc</text>
      {/* controle */}
      <ellipse className="dp-bloco" cx="420" cy="115" rx="70" ry="24" /><text className="dp-nome" x="368" y="119">Controle</text>
      <path className="dp-controle ativo" d="M245 160 V115 H350"><title>opcode, funct3 e funct7 → controle</title></path>
      {CONTROLES.map((c) => {
        const valor = dp.sinais[c.sinal];
        return (
          <g key={c.sinal}>
            <path className={`dp-controle${ligado(valor) ? ' ativo' : ''}`} d={c.d}><title>{`${c.sinal}: ${EXPLICA_SINAL[c.sinal as (typeof NOMES_SINAIS)[number]]}`}</title></path>
            <text x={c.x} y={c.y} className={`dp-sinal${ligado(valor) ? ' ativo' : ''}`}>{c.sinal}={String(valor)}</text>
          </g>
        );
      })}
      {v.cond !== null && <text x="566" y="276" className="dp-sinal ativo">{v.cond ? 'desvia' : 'não desvia'}</text>}
      {rotulos.map(([x, y, t], i) => t !== null && <text key={i} x={x} y={y} className="dp-valor">{t}</text>)}
    </svg>
  );
}

export function TabelaSinais({ dp }: { dp: Datapath }) {
  return (
    <table className="dp-sinais">
      <thead><tr><th>Sinal</th><th>Valor</th></tr></thead>
      <tbody>
        {NOMES_SINAIS.map((s) => {
          const v = dp.sinais[s];
          return (
            <tr key={s} title={EXPLICA_SINAL[s]}>
              <td className="mono">{s}</td>
              <td className={ligado(v) ? 'ligado' : ''}>{valorDoSinal(dp.sinais, s)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
