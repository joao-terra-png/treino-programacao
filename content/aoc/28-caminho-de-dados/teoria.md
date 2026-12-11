Até agora o processador foi uma caixa preta que executa instruções. Neste tópico abrimos a caixa: o **caminho de
dados** (*datapath*) são os blocos por onde os dados passam — PC, memórias, banco de registradores, ULA — e a
**unidade de controle** decide, para cada instrução, quais caminhos usar.

## Monociclo: uma instrução por ciclo

No processador **monociclo**, cada instrução começa e termina dentro de um único ciclo de clock. Na borda do
clock, o PC e o registrador de destino são atualizados; entre uma borda e outra, os sinais atravessam os blocos:

1. o **PC** endereça a **memória de instruções**, que devolve a palavra de 32 bits;
2. os campos `rs1`, `rs2` e `rd` vão para o **banco de registradores**, que lê os dois operandos (RD1 e RD2);
3. o **gerador de imediatos** monta o imediato no formato certo (I, S, B, U ou J);
4. a **ULA** calcula (soma, subtração, comparação…);
5. a **memória de dados** lê ou escreve (só em loads e stores);
6. o resultado volta para o banco de registradores e o próximo PC é escolhido (PC + 4 ou o alvo de um desvio).

Os **multiplexadores** (os trapézios pequenos) escolhem entre duas ou mais entradas, e quem escolhe são os
**sinais de controle**.

:::datapath
Ande pelo programa com **Próxima** e veja os fios que cada instrução usa (azul, com o valor) e os sinais de
controle ligados (laranja). Compare o `lw` com o `sw` e o `add` com o `addi`. Você também pode digitar uma
instrução sozinha no campo logo abaixo.
```riscv
.text
    la   t0, dados      # addi: tipo I
    lw   t1, 0(t0)      # load: o caminho mais longo
    lw   t2, 4(t0)
    add  t3, t1, t2     # tipo R
    sw   t3, 8(t0)      # store: nada volta para o banco
    beq  t3, t1, fim    # desvio: compara na ULA
    lui  t4, 0x12345    # tipo U
fim:
.data
dados: .word 7, 5, 0
```
:::

## Os sinais de controle

Usamos os nomes do livro do **Harris & Harris**, que os labs da disciplina seguem:

| sinal | o que faz |
|---|---|
| `RegWrite` | 1 = escreve o resultado em `rd` |
| `ImmSrc` | o formato do imediato: I, S, B, U ou J |
| `ALUSrc` | segundo operando da ULA: 0 = `rs2`, 1 = imediato |
| `ALUControl` | a operação da ULA (`add`, `sub`, `and`, `slt`…) |
| `MemWrite` | 1 = escreve na memória de dados |
| `ResultSrc` | o que volta para o banco: ULA, Memória, PC+4, Imediato (`lui`) ou PC+imm (`auipc`) |
| `Branch` / `Jump` | é um desvio condicional / um salto |
| `PCSrc` | o próximo PC: PC+4, PC+imm (desvio tomado, `jal`) ou ULA (`jalr`) |

Por classe de instrução (— quer dizer "tanto faz", o valor não é usado):

| instrução | RegWrite | ImmSrc | ALUSrc | MemWrite | ResultSrc | Branch | Jump |
|---|---|---|---|---|---|---|---|
| tipo R (`add`) | 1 | — | 0 | 0 | ULA | 0 | 0 |
| tipo I (`addi`) | 1 | I | 1 | 0 | ULA | 0 | 0 |
| `lw` | 1 | I | 1 | 0 | Memória | 0 | 0 |
| `sw` | 0 | S | 1 | 1 | — | 0 | 0 |
| `beq` | 0 | B | 0 | 0 | — | 1 | 0 |
| `jal` | 1 | J | — | 0 | PC+4 | 0 | 1 |

:::nota Outros livros, outros nomes
No Patterson & Hennessy o `ResultSrc` se chama `MemtoReg` e existe um `MemRead`. A ideia é a mesma: cada sinal
controla um multiplexador ou habilita uma escrita. O caminho de dados do site segue o do Harris & Harris
estendido com `lui`, `auipc`, `jalr` e todos os desvios.
:::

:::quiz
No `sw t3, 8(t0)`, por que `RegWrite` é 0?
- [ ] Porque a ULA não é usada
- [x] Porque o store escreve na memória, não num registrador
- [ ] Porque o imediato é do tipo S
---
O store lê dois registradores (o endereço base e o dado) e escreve só na memória. Se `RegWrite` fosse 1, o
campo da instrução na posição de `rd` (que no tipo S guarda parte do imediato) estragaria um registrador.
:::

## Desvios: a ULA compara, outro somador calcula o alvo

No `beq rs1, rs2, rótulo`, a ULA subtrai os dois registradores (o resultado zero quer dizer "iguais") enquanto
um **somador separado** calcula PC + imediato. Se a condição der verdadeira, `PCSrc` escolhe o alvo; senão,
PC + 4. O `jal` usa o mesmo somador e guarda PC + 4 em `rd` (o endereço de volta). O `jalr` (o `ret`) é
diferente: o alvo vem de um registrador, então a ULA calcula `rs1 + imediato`.

:::quiz
Qual instrução usa **todos** os blocos do caminho de dados, um depois do outro?
- [ ] `add`
- [ ] `sw`
- [x] `lw`
- [ ] `beq`
---
O `lw` lê a instrução, lê o registrador base, soma o imediato na ULA, lê a memória de dados e escreve o valor
no banco: é o caminho mais longo.
:::

## O problema do monociclo

O período do clock precisa caber a instrução **mais lenta** (o `lw`), mesmo quando a instrução é um `add`, que
termina bem antes. Se o `lw` leva 800 ps, todo ciclo leva 800 ps. As duas saídas para isso são os próximos
tópicos: dividir a instrução em etapas curtas (**multiciclo**) e sobrepor as etapas de instruções diferentes
(**pipeline**).

:::erro-comum "Desvio não usa a ULA"
Usa, sim: no desvio a ULA faz a **comparação** (por isso `ALUSrc` = 0, os dois operandos vêm de registradores).
Quem calcula o endereço do alvo é o somador ao lado, não a ULA.
:::
