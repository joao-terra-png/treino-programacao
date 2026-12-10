# Stash: guardar mudanças na gaveta

Você está no meio de uma mudança e aparece uma urgência: um bug no `main` precisa ser corrigido agora. As mudanças
ainda não estão prontas para um commit, e trocar de ramo com elas pendentes pode dar problema. Solução: guardar
tudo na "gaveta" com `git stash`.

| Comando | O que faz |
|---|---|
| `git stash` | guarda as mudanças dos arquivos rastreados e deixa a pasta limpa |
| `git stash -m "mensagem"` | o mesmo, com um nome para lembrar depois |
| `git stash list` | lista o que está guardado (`stash@{0}` é o mais recente) |
| `git stash pop` | devolve o mais recente e o tira da lista |
| `git stash apply stash@{1}` | devolve um específico, mas mantém na lista |
| `git stash drop stash@{1}` | apaga um da lista |
| `git stash clear` | apaga todos |

A gaveta é uma **pilha**: o último guardado é o primeiro a sair, e os números mudam quando você guarda ou tira algo.

:::terminal
Você está mexendo no `menu.html`. Rode `git stash`, veja que o `git status` ficou limpo, faça o que precisar e
traga a mudança de volta com `git stash pop`. Use `git stash list` no meio do caminho.
```preparacao
git init -q projeto
cd projeto
echo "<ul>" > menu.html
echo "</ul>" >> menu.html
git add .
git commit -qm "Menu vazio"
echo "<li>Início</li>" >> menu.html
```
:::

:::nota Arquivos novos não vão para a gaveta
O `git stash` guarda só arquivos **rastreados** (que já estiveram em algum commit ou no stage). Um arquivo novo,
nunca adicionado, fica na pasta. Se quiser guardá-lo também, dê `git add` nele antes do stash.
:::

:::preveja
O que o `git stash list` mostra no fim?
```git
git init -q p
cd p
echo a > a.txt
git add .
git commit -qm "A"
echo b >> a.txt
git stash -q -m "primeira"
echo c >> a.txt
git stash -q -m "segunda"
git stash list
```
```saida
stash@{0}: On main: segunda
stash@{1}: On main: primeira
```
:::

:::erro-comum Conflito no pop
Se, enquanto as mudanças estavam na gaveta, o mesmo trecho do arquivo mudou (por um commit ou outro merge), o
`git stash pop` pode dar conflito. Resolva como num merge: edite, tire os marcadores, `git add`. Quando o pop dá
conflito, o item **continua** na lista; depois de resolver, apague com `git stash drop`.
:::

:::quiz
Você deu `git stash` duas vezes (primeiro as mudanças A, depois as B). O que o `git stash pop` devolve?
- [ ] A
- [x] B
- [ ] A e B juntas
---
É uma pilha: o mais recente (`stash@{0}`, as mudanças B) sai primeiro. As mudanças A viram o novo `stash@{0}`.
:::
