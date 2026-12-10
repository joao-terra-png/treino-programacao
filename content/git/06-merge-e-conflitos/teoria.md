# Merge e conflitos

Terminou o trabalho no ramo? Hora de **juntar** (*merge*) com o principal. Você vai para o ramo que **recebe** as
mudanças e pede o merge do outro:

```git
git switch main
git merge feature
```

## Avanço rápido (fast-forward)

Se o `main` não andou desde que a `feature` saiu dele, não há nada para juntar: o Git só **avança o rótulo** `main`
até o último commit da `feature`. É o *fast-forward*. O histórico fica uma linha reta, como se tudo tivesse sido
feito no `main`.

## Commit de merge

Se os dois ramos andaram (cada um tem commits que o outro não tem), o Git cria um **commit de merge**, com **dois
pais**: o último do `main` e o último da `feature`. No grafo, as duas linhas se encontram nele.

Dá para pedir um commit de merge mesmo quando o avanço rápido seria possível, com `git merge --no-ff feature`.
Muitos times preferem assim: o histórico mostra que aqueles commits vieram juntos, de um ramo.

| Comando | O que faz |
|---|---|
| `git merge x` | junta o ramo `x` no atual (avanço rápido, se der) |
| `git merge --no-ff x` | sempre cria um commit de merge |
| `git merge --ff-only x` | só aceita avanço rápido; senão, recusa |
| `git merge --abort` | desiste de um merge com conflito e volta ao que era |

:::terminal
Os dois ramos já andaram. Rode `git merge cardapio` no `main` e veja o commit de merge aparecer no grafo, com dois pais.
```preparacao
git init -q projeto
cd projeto
echo "<h1>Restaurante</h1>" > index.html
git add .
git commit -qm "Página inicial"
git switch -qc cardapio
echo "<li>Feijoada</li>" > cardapio.html
git add .
git commit -qm "Cria o cardápio"
git switch -q main
echo "Aberto das 11h às 15h" > horario.txt
git add .
git commit -qm "Informa o horário"
```
:::

## Conflitos

O Git junta sozinho mudanças em arquivos diferentes, e até em partes diferentes do mesmo arquivo. Mas, se os dois
ramos mudaram **as mesmas linhas**, ele não tem como saber qual versão vale: é um **conflito**. O merge para no
meio, e o arquivo fica com as duas versões entre marcadores:

```
<<<<<<< HEAD
preço = 30
=======
preço = 35
>>>>>>> promocao
```

Entre `<<<<<<< HEAD` e `=======` está a versão do ramo atual; entre `=======` e `>>>>>>> promocao`, a do outro.
Para resolver:

1. abra o arquivo (`nano preco.txt`) e deixe só o que deve ficar — uma das versões, as duas ou uma terceira;
2. **apague as três linhas de marcador**;
3. `git add preco.txt` marca o arquivo como resolvido;
4. `git commit` termina o merge (aqui, `git commit --no-edit` aceita a mensagem "Merge branch ...").

Durante o conflito, o `git status` lista os arquivos em "Caminhos não mesclados".

:::terminal
Este repositório está pronto para um conflito. Rode `git merge promocao`, veja o `cat preco.txt`, resolva com
`nano preco.txt`, depois `git add preco.txt` e `git commit --no-edit`.
```preparacao
git init -q projeto
cd projeto
echo "produto = pizza" > preco.txt
echo "preço = 30" >> preco.txt
git add .
git commit -qm "Preço da pizza"
git switch -qc promocao
echo "produto = pizza" > preco.txt
echo "preço = 25" >> preco.txt
git commit -qam "Promoção"
git switch -q main
echo "produto = pizza" > preco.txt
echo "preço = 35" >> preco.txt
git commit -qam "Reajuste"
```
:::

:::erro-comum Marcadores esquecidos
Se você der `git add` num arquivo que ainda tem `<<<<<<<`, o Git aceita: para ele, o conflito está resolvido. O
programa é que vai quebrar. Antes do `git add`, confira o arquivo com `cat`.
:::

:::quiz
O `main` não tem nenhum commit novo desde que você criou a `feature`, que tem 3 commits. O que o `git merge feature`
faz no `main`?
- [x] Avança o `main` até o último commit da `feature`, sem criar commit novo
- [ ] Cria um commit de merge com dois pais
- [ ] Copia os 3 commits com hashes novos
---
É o avanço rápido (fast-forward): basta mover o rótulo. Com `--no-ff` haveria um commit de merge.
:::

:::quiz
Durante um conflito, você se arrependeu de ter começado o merge. O que fazer?
- [ ] Apagar os marcadores e dar commit
- [ ] `git branch -D` no outro ramo
- [x] `git merge --abort`
---
O `git merge --abort` volta o repositório ao estado de antes do merge. O outro ramo continua intacto.
:::
