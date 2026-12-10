# .gitignore: o que não vai para o repositório

Nem tudo que está na pasta do projeto deve entrar no histórico:

- **arquivos gerados** pela compilação (`a.out`, `*.o`, `bin/`, `obj/`, `build/`, `__pycache__/`): qualquer um
  gera de novo a partir do código;
- **dependências baixadas** (`node_modules/`, `venv/`): enormes, e o arquivo de dependências (`package.json`,
  `requirements.txt`) já diz como baixá-las;
- **segredos** (`.env`, senhas, chaves de API): uma vez no histórico, ficam lá para sempre;
- **arquivos pessoais** (configurações do editor, `.DS_Store`, `Thumbs.db`, logs).

O arquivo `.gitignore`, na raiz do repositório, lista padrões de nomes que o Git deve fingir que não vê: eles não
aparecem no `git status` e o `git add .` passa por cima deles.

| Padrão | Ignora |
|---|---|
| `segredo.txt` | qualquer arquivo com esse nome, em qualquer pasta |
| `*.log` | todo arquivo terminado em `.log` |
| `build/` | a pasta `build` inteira (a barra no fim diz "só pastas") |
| `/config.local` | só o da raiz (a barra no começo prende o padrão à raiz) |
| `!importante.log` | **exceção**: volta a considerar esse arquivo, mesmo com o `*.log` acima |
| `# comentário` | linha ignorada |

O próprio `.gitignore` **deve** ir para o repositório: assim todo mundo que clonar ignora as mesmas coisas.

:::terminal
A pasta tem um programa em C já compilado e um arquivo de log. Veja o `git status`, crie o `.gitignore` com
`echo "*.o" > .gitignore` e `echo "*.log" >> .gitignore` e veja o `git status` de novo.
```preparacao
git init -q projeto
cd projeto
echo "int main(void) { return 0; }" > main.c
echo "binário" > main.o
echo "compilou às 10h" > build.log
```
:::

:::preveja
O que o `git status -s` mostra?
```git
git init -q p
cd p
echo "*.txt" > .gitignore
echo "!leia.txt" >> .gitignore
echo a > notas.txt
echo b > leia.txt
echo c > app.py
git status -s
```
```saida
?? .gitignore
?? app.py
?? leia.txt
```
:::

## Já está no repositório? O .gitignore não basta

O `.gitignore` só vale para arquivos **não rastreados**. Se o `senha.txt` já entrou num commit, colocar o nome
dele no `.gitignore` não muda nada: o Git continua acompanhando as mudanças. Para parar de rastrear sem apagar o
arquivo do seu computador:

```git
git rm --cached senha.txt       # tira do repositório, deixa na pasta
git rm -r --cached build        # o mesmo para uma pasta
git commit -m "Para de rastrear arquivos gerados"
```

:::erro-comum Senha que já foi para o GitHub
Tirar o arquivo agora não apaga a senha dos commits antigos: quem clonar o repositório ainda a encontra no
histórico. Considere a senha **vazada**: troque-a (ou revogue a chave) imediatamente. Reescrever o histórico é
possível, mas trabalhoso, e não ajuda se alguém já tiver copiado.
:::

:::nota Modelos prontos
O GitHub mantém `.gitignore` prontos por linguagem (github.com/github/gitignore) e oferece um deles ao criar um
repositório. Para C#, o modelo "VisualStudio" já ignora `bin/` e `obj/`.
:::

:::quiz
O `.gitignore` tem `*.log`, mas o `debug.log` continua aparecendo como modificado no `git status`. Por quê?
- [ ] O padrão precisa ser `/*.log`
- [x] O `debug.log` já tinha entrado num commit antes do `.gitignore`
- [ ] O `.gitignore` só passa a valer depois de um commit
---
O `.gitignore` não afeta arquivos já rastreados. `git rm --cached debug.log` e um commit resolvem.
:::
