# Remotos: clone, fetch, pull e push

Até aqui, o repositório morava só no seu computador. Um **remoto** é outra cópia do mesmo repositório, normalmente
num servidor como o GitHub, que serve de ponto de encontro: cada pessoa trabalha na sua cópia e sincroniza com o
remoto.

Neste terminal, o "GitHub" é simulado: as URLs `https://github.com/usuario/repo.git` apontam para repositórios
guardados no próprio navegador. Os comandos são os mesmos de verdade.

| Comando | O que faz |
|---|---|
| `git clone <url>` | baixa o repositório inteiro (todos os commits) numa pasta nova, já com o remoto `origin` |
| `git remote -v` | lista os remotos e as URLs |
| `git remote add origin <url>` | liga um repositório local a um remoto chamado `origin` |
| `git push -u origin main` | envia o `main` e lembra que ele "segue" o `origin/main` (só na primeira vez) |
| `git push` | envia os commits novos do ramo atual |
| `git fetch` | baixa os commits novos do remoto, **sem** mexer nos seus ramos |
| `git pull` | `fetch` + `merge`: baixa e junta no ramo atual |

## origin/main

Depois de um `fetch`, o Git guarda a última posição conhecida do `main` do remoto num ramo especial, o
`origin/main` (no grafo, o rótulo vermelho). Ele não muda sozinho: só quando você fala com o remoto. Por isso o
`git status` diz coisas como "Seu ramo está 2 commits à frente de 'origin/main'" — à frente do que você viu da
última vez.

:::terminal
O repositório `https://github.com/turma/site.git` já existe. Rode `git clone https://github.com/turma/site.git`,
entre na pasta (`cd site`), veja o `git log --oneline` e o `git remote -v`. Depois faça um commit e um `git push`.
```preparacao
git init -q --bare /github/turma/site.git
git clone -q https://github.com/turma/site.git /tmp/colega
cd /tmp/colega
git config user.name "Bia"
echo "<h1>Site da turma</h1>" > index.html
git add .
git commit -qm "Página inicial"
git push -q -u origin main
cd ~
rm -rf /tmp/colega
```
:::

## Push recusado

Se alguém enviou commits para o remoto depois do seu último `pull`, o seu `git push` é **recusado**: enviar
apagaria o trabalho da outra pessoa. A saída é trazer o que ela fez primeiro (`git pull`, que junta com os seus
commits — às vezes com conflito) e então enviar de novo.

```
 ! [rejeitado]        main -> main (fetch first)
dica: o remoto tem commits que você ainda não tem. Traga-os com "git pull", resolva se houver conflito, e envie de novo
```

:::erro-comum git push -f
O `-f` (*force*) faz o remoto aceitar o seu ramo mesmo assim, **apagando** os commits que só existiam lá. Num
repositório compartilhado, isso destrói o trabalho dos colegas. Só use em ramos que são só seus — e saiba o que
está fazendo.
:::

:::preveja
O colega enviou um commit para o remoto. O que o `git status` diz depois do `git fetch`?
```git
git init -q --bare /github/turma/app.git
git clone -q https://github.com/turma/app.git eu
git clone -q https://github.com/turma/app.git colega
cd colega
echo a > a.txt
git add .
git commit -qm "A"
git push -q -u origin main
cd ../eu
git pull -q
cd ../colega
echo b > b.txt
git add .
git commit -qm "B"
git push -q
cd ../eu
git fetch -q
git status
```
```saida
No ramo main
Seu ramo está atrás de 'origin/main' por 1 commit e pode ser atualizado com fast-forward.

nada para submeter, árvore de trabalho limpa
```
:::

:::quiz
Qual a diferença entre `git fetch` e `git pull`?
- [ ] O `fetch` envia, o `pull` recebe
- [x] O `fetch` só baixa (atualiza o `origin/main`); o `pull` baixa e junta no seu ramo
- [ ] Nenhuma, são sinônimos
---
`git pull` = `git fetch` + `git merge origin/main`. O `fetch` é seguro: nunca mexe nos seus arquivos.
:::
