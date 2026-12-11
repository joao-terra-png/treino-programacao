# Montador e desmontador do Simulador DE0-CV

`rvasm.js` e `rvdis.js` são **cópias idênticas** de `sim/rvasm.js` e `sim/rvdis.js` do
[simulador-de0-cv](https://github.com/joao-terra-png/simulador-de0-cv) (commit `41822f5`, licença MIT,
© 2026 joao-terra-png e colaboradores), como pede a especificação. Não edite estes arquivos: o teste
`src/riscv/montador.test.ts` confere o SHA-256 de cada um. Para atualizar, copie os arquivos novos do
simulador e troque os hashes e o commit no teste e aqui.

O que o site acrescenta fica fora da cópia, em `src/riscv/montador.ts`:

- a **extensão M** (`mul`, `div`, `rem`…): a linha vira um `add` com os mesmos registradores e a palavra é
  corrigida depois (funct7 = 1 e o funct3 da operação);
- os **endereços dos rótulos** (o montador não os devolve): uma segunda montagem com um `la x0, rótulo` por
  rótulo no fim do `.text`;
- o carregamento: os arquivos são scripts comuns (sem `export`), lidos como texto e avaliados com
  `new Function` (no navegador pelo `?raw` do Vite; no validador, do disco).
