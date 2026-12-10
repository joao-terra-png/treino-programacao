# Desfazendo: restore, reset e revert

Errar faz parte; o Git tem um jeito de desfazer quase tudo. O comando certo depende de **onde** está o que você
quer desfazer.

| Situação | Comando |
|---|---|
| Mudei um arquivo e quero jogar fora a mudança | `git restore arquivo` |
| Dei `git add` sem querer | `git restore --staged arquivo` |
| Quero o arquivo como estava num commit antigo | `git restore --source HEAD~2 arquivo` |
| O último commit ainda não foi para o GitHub e quero refazê-lo | `git reset --soft HEAD~1` |
| Quero apagar os últimos commits (e tudo o que mudou neles) | `git reset --hard HEAD~2` |
| O commit **já foi compartilhado** e quero desfazê-lo | `git revert <commit>` |

## restore: arquivos

`git restore arquivo` copia o arquivo do stage para a área de trabalho, jogando fora o que você mudou e ainda não
deu `add`. **Não tem volta**: a mudança não estava em commit nenhum.

`git restore --staged arquivo` faz o contrário do `git add`: tira do stage, mas mantém a mudança no arquivo.

:::terminal
O `app.py` tem uma mudança ruim e o `nota.txt` foi para o stage sem querer. Rode `git status`, depois
`git restore app.py` e `git restore --staged nota.txt`, e veja o `git status` de novo.
```preparacao
git init -q projeto
cd projeto
echo "print('ok')" > app.py
echo "anotações" > nota.txt
git add .
git commit -qm "Primeira versão"
echo "print('quebrado'" > app.py
echo "mais anotações" >> nota.txt
git add nota.txt
```
:::

## reset: mover o ramo para trás

`git reset <commit>` move o ramo atual para aquele commit. Os commits "depois" dele deixam de fazer parte do ramo.
A diferença entre os modos é o que acontece com as mudanças daqueles commits:

| Modo | O ramo volta | As mudanças dos commits desfeitos |
|---|---|---|
| `--soft` | sim | ficam no **stage**, prontas para um novo commit |
| `--mixed` (padrão) | sim | ficam nos **arquivos**, fora do stage |
| `--hard` | sim | são **apagadas** (os arquivos voltam a ser como no commit) |

O `--soft` é ótimo para juntar commits ou refazer a mensagem; o `--hard` é o único perigoso.

:::preveja
O que o `git status -s` mostra no fim?
```git
git init -q p
cd p
echo 1 > a.txt
git add .
git commit -qm "Um"
echo 2 > a.txt
git commit -qam "Dois"
git reset -q --soft HEAD~1
git status -s
```
```saida
M  a.txt
```
:::

## revert: desfazer com um commit novo

Se o commit já foi para o GitHub, outras pessoas podem ter trabalhado em cima dele: apagá-lo do histórico (com
`reset`) bagunça a cópia delas. O `git revert <commit>` cria um commit **novo** que faz o contrário daquele — o
histórico só cresce, ninguém é prejudicado.

:::terminal
O commit "Muda a cor" deixou o site ilegível e já foi publicado. Ache o hash com `git log --oneline` e rode
`git revert <hash>`. Depois veja o `cat estilo.css` e o grafo.
```preparacao
git init -q projeto
cd projeto
echo "body { color: black; }" > estilo.css
git add .
git commit -qm "Estilo"
echo "body { color: yellow; background: white; }" > estilo.css
git commit -qam "Muda a cor"
echo "# Site" > README.md
git add .
git commit -qm "README"
```
:::

:::erro-comum Reset em commit já publicado
Depois de um `git reset` em commits que já estavam no GitHub, o `git push` é recusado (o remoto tem commits que
você "não tem"). Forçar com `git push -f` apaga o trabalho dos colegas. Para commits publicados, use `revert`.
:::

:::quiz
Você fez três commits locais com mensagens ruins ("arrumando", "agora vai", "foi") e quer juntá-los num só, com uma
boa mensagem. Nada foi para o GitHub. O que fazer?
- [x] `git reset --soft HEAD~3` e um `git commit` novo
- [ ] `git revert HEAD~3`
- [ ] `git reset --hard HEAD~3` e um `git commit` novo
---
O `--soft` volta o ramo mantendo tudo no stage; um commit só guarda as três mudanças. Com `--hard`, as mudanças
seriam apagadas e não haveria nada para o commit.
:::
