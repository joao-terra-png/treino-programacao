# Histórico: log, show e diff

Um histórico só é útil se você consegue ler. Três comandos fazem quase todo o trabalho:

| Comando | Pergunta que responde |
|---|---|
| `git log` | quais commits existem, quem fez, quando e por quê? |
| `git show <commit>` | o que exatamente mudou naquele commit? |
| `git diff` | o que mudou entre duas versões (ou o que ainda não foi para commit)? |

## git log

O `git log` lista os commits do mais novo para o mais antigo. Cada commit tem um **hash**: um código de 40
caracteres hexadecimais (`7b360f45cd03d80d85e2892381a056e41250108d`) calculado a partir do conteúdo. Ele é o
"nome" do commit; normalmente bastam os 7 primeiros caracteres (`7b360f4`).

| Variação | O que faz |
|---|---|
| `git log --oneline` | um commit por linha (hash curto + título) |
| `git log -n 3` ou `git log -3` | só os 3 mais recentes |
| `git log -p` | mostra também o que mudou em cada commit |
| `git log arquivo.txt` | só os commits que mexeram nesse arquivo |
| `git log --author=Bia` | só os commits de quem tem "Bia" no nome ou e-mail |
| `git log --all` | os commits de todos os ramos |

O `(HEAD -> main)` ao lado do commit mais novo diz que você está no ramo `main` e que ele aponta para esse commit.

:::terminal
Este repositório já tem quatro commits. Experimente `git log`, `git log --oneline`, `git log -p -n 1`,
`git log notas.txt` e `git log --author=Bia --oneline`.
```preparacao
git init -q projeto
cd projeto
git config user.name "Bia"
echo "# Notas de cálculo" > notas.txt
git add .
git commit -qm "Começa as notas"
echo "limites" >> notas.txt
git commit -qam "Anota limites"
git config user.name "Caio"
echo "print('derivada')" > derivada.py
git add .
git commit -qm "Calcula derivadas"
git config user.name "Bia"
echo "derivadas" >> notas.txt
git commit -qam "Anota derivadas"
```
:::

## Apelidos para commits

Além do hash, dá para apontar um commit pela posição:

- `HEAD` é o commit em que você está;
- `HEAD~1` é o anterior (o "pai"), `HEAD~2` o de antes dele, e assim por diante;
- o nome de um ramo (`main`) é o último commit daquele ramo.

## git show

`git show` (sem nada) mostra o último commit: mensagem, autor e o **diff** — as linhas que saíram (`-`, em
vermelho) e as que entraram (`+`, em verde). `git show 7b360f4` mostra outro commit, e
`git show HEAD~2:notas.txt` mostra o arquivo inteiro como estava naquele commit.

O diff vem em trechos que começam com `@@ -1,2 +1,3 @@`: "a partir da linha 1, 2 linhas antes viraram 3 linhas
depois". As linhas sem sinal são contexto, que não mudou.

## git diff

| Comando | Compara |
|---|---|
| `git diff` | área de trabalho × stage (o que você mudou e ainda não deu `add`) |
| `git diff --staged` | stage × último commit (o que vai entrar no próximo commit) |
| `git diff HEAD~2` | um commit × a área de trabalho |
| `git diff HEAD~2 HEAD` ou `HEAD~2..HEAD` | dois commits |
| `git diff main -- notas.txt` | só aquele arquivo |

:::preveja
O que o `git diff` mostra no fim?
```git
git init -q p
cd p
echo "arroz" > lista.txt
git add .
git commit -qm "Lista"
echo "feijão" >> lista.txt
git add .
echo "café" >> lista.txt
git diff
```
```saida
diff --git a/lista.txt b/lista.txt
--- a/lista.txt
+++ b/lista.txt
@@ -1,2 +1,3 @@
 arroz
 feijão
+café
```
:::

O "feijão" já está no stage, então para o `git diff` ele é contexto; só o "café" é novidade. O `git diff --staged`
mostraria o contrário: o feijão entrando, sem o café.

:::erro-comum "Meu git diff não mostra nada"
O `git diff` sozinho não mostra arquivos **novos** (ainda não rastreados) nem o que já foi para o stage. Se você
já deu `git add`, use `git diff --staged`; se o arquivo é novo, `git status` mostra que ele existe.
:::

:::quiz
Você quer ver como o `main.c` estava três commits atrás, sem mudar nada no projeto. Qual comando?
- [ ] `git log -3 main.c`
- [x] `git show HEAD~3:main.c`
- [ ] `git diff HEAD~3`
---
`git show commit:arquivo` mostra o arquivo inteiro naquela versão. O `git log -3 main.c` lista commits (não o
conteúdo) e o `git diff HEAD~3` mostra só as diferenças.
:::
