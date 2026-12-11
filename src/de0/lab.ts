// Exportar um exercício de Verilog no formato dos labs (github.com/menotti/aoc): a pasta com os .sv, um projeto do
// Quartus pronto (project.qpf/.qsf com top = "top" e os pinos do DE0_CV.qsf dos labs, domínio público) e um LEIAME
// com o passo a passo para gravar a placa no laboratório.
import DE0_CV from './DE0_CV.qsf?raw';
import type { ArquivoZip } from '../dados/zip';
import { arquivosDoCodigo } from './cliente';

/** Testbench pelo nome (tb.sv, tb_top.sv, contador_tb.sv, testbench.sv): vai no zip, mas não na síntese do Quartus. */
export const ehTestbench = (nome: string) => /^tb[_.]|_tb\.|testbench/i.test(nome);

export function qsfDoProjeto(nomes: string[]): string {
  const fontes = nomes
    .filter((n) => /\.(sv|v)$/.test(n) && !ehTestbench(n))
    .map((n) => `set_global_assignment -name ${n.endsWith('.sv') ? 'SYSTEMVERILOG_FILE' : 'VERILOG_FILE'} ${n}`);
  return [
    '# Projeto gerado pelo Linha de Código para a placa DE0-CV (Cyclone V 5CEBA4F23C7).',
    'set_global_assignment -name TOP_LEVEL_ENTITY top',
    ...fontes,
    '',
    '# Pinos: DE0_CV.qsf dos labs de AOC (github.com/menotti/aoc, domínio público).',
    DE0_CV.trim(),
    '',
  ].join('\n');
}

export function leiameDoLab(titulo: string, pasta: string, nomes: string[]): string {
  const tb = nomes.filter(ehTestbench);
  return `# ${titulo}

Exportado do Linha de Código. Arquivos: ${nomes.map((n) => `\`${n}\``).join(', ')}.

## Gravar na placa com o Quartus (interface gráfica)

1. Descompacte esta pasta num caminho **sem espaços nem acentos** (ex.: \`C:\\labs\\${pasta}\`).
2. Abra o Quartus Prime e use **File → Open Project…** no \`project.qpf\`. O projeto já vem com o top \`top\`, os
   arquivos e os pinos da DE0-CV (do \`DE0_CV.qsf\` dos labs).
3. **Processing → Start Compilation** (Ctrl+L). Avisos são normais; erros aparecem em vermelho na aba *Messages*.
4. Ligue a placa pelo USB-Blaster e abra **Tools → Programmer**. Em *Hardware Setup* escolha *USB-Blaster*, confira
   que o arquivo é \`output_files/project.sof\` e clique em **Start**.
5. Teste: as chaves (SW), os botões (KEY, ativos em 0), os LEDs (LEDR) e os displays (HEX, ativos em 0) usam os
   mesmos nomes do simulador.

## Pelo Makefile dos labs

Copie a pasta para dentro de \`labs/\` do repositório da disciplina, troque \`BOARD = DE0_CV\` no \`labs/Makefile\` e
rode \`make -f ../Makefile\` (o \`TOP_LEVEL_ENTITY\` dos labs também é \`top\`).
${tb.length ? `
## Testbench

${tb.map((n) => `\`${n}\``).join(', ')} não entra na síntese (fica fora do \`project.qsf\`). Para simular no seu PC com o
Icarus Verilog:

\`\`\`
iverilog -g2012 -o sim ${nomes.filter((n) => /\.(sv|v)$/.test(n)).join(' ')}
vvp sim
\`\`\`

Com \`$dumpfile("tb.vcd"); $dumpvars(0, tb);\` no testbench, abra o \`tb.vcd\` na aba *Ondas* do simulador DE0-CV.
` : ''}
## Diferenças entre o simulador e a placa

O simulador não tem tempos reais (atrasos, *setup/hold*): se funciona nele e falha na placa, desconfie de
temporização. Com \`\` \`ifdef SIM \`\` os exemplos usam divisores de clock menores no simulador; no Quartus \`SIM\` não
existe e vale o valor de verdade.
`;
}

/** Os arquivos do .zip: tudo dentro da pasta `pasta/`. */
export function arquivosDoLab(pasta: string, titulo: string, codigo: string): ArquivoZip[] {
  const arquivos = arquivosDoCodigo(codigo);
  const nomes = Object.keys(arquivos);
  return [
    ...nomes.map((n) => ({ caminho: `${pasta}/${n}`, conteudo: arquivos[n]! })),
    { caminho: `${pasta}/project.qpf`, conteudo: 'PROJECT_REVISION = "project"\n' },
    { caminho: `${pasta}/project.qsf`, conteudo: qsfDoProjeto(nomes) },
    { caminho: `${pasta}/LEIAME.md`, conteudo: leiameDoLab(titulo, pasta, nomes) },
  ];
}
