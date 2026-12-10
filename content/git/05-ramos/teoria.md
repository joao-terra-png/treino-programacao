# Ramos (branches)

Um **ramo** é uma linha de desenvolvimento. Você cria um ramo para trabalhar numa novidade (uma tela nova, uma
correção) sem mexer na versão que funciona; quando terminar, junta o ramo de volta (é o *merge*, do próximo
tópico). Enquanto isso, outras pessoas — ou você mesmo — continuam trabalhando em outros ramos.

Por dentro, um ramo é só um **rótulo que aponta para um commit**. Fazer um commit num ramo cria o commit novo e
move o rótulo para ele. O `HEAD` diz em que ramo você está.

Olhe o grafo ao lado do terminal enquanto experimenta: cada rótulo é um ramo, e o `HEAD` fica no atual.

| Comando | O que faz |
|---|---|
| `git branch` | lista os ramos (o atual com `*`) |
| `git branch nome` | cria um ramo no commit atual (mas **não** troca para ele) |
| `git switch nome` | troca para o ramo (os arquivos da pasta mudam!) |
| `git switch -c nome` | cria e já troca |
| `git branch -m novo` | renomeia o ramo atual |
| `git branch -d nome` | apaga um ramo que já foi juntado (`-D` apaga mesmo assim) |
| `git log --oneline --all` | os commits de todos os ramos |

:::terminal
Crie um ramo e faça um commit nele: `git switch -c tela-nova`, `echo "<p>nova</p>" > tela.html`,
`git add .`, `git commit -m "Cria a tela"`. Depois volte com `git switch main` e rode `ls`: a tela sumiu da pasta,
porque ela só existe no outro ramo.
```preparacao
git init -q projeto
cd projeto
echo "<h1>Loja</h1>" > index.html
git add .
git commit -qm "Página inicial"
```
:::

:::nota switch ou checkout?
O `git checkout` faz muitas coisas diferentes (trocar de ramo, criar ramo com `-b`, restaurar arquivos), e isso
confundia todo mundo. Desde 2019 o Git tem o `git switch` (só para ramos) e o `git restore` (só para arquivos).
Você ainda vai ver `git checkout nome` e `git checkout -b nome` em tutoriais; aqui eles também funcionam.
:::

## Trocar de ramo com mudanças pendentes

Se você mudou arquivos e ainda não fez commit, o `git switch` leva as mudanças junto para o outro ramo — a não
ser que isso faça perder algo; aí ele recusa. Para trocar com segurança: faça commit, ou guarde as mudanças com
`git stash` (tópico 8).

:::preveja
Quantos commits o `git log --oneline` mostra no fim?
```git
git init -q p
cd p
echo a > a.txt
git add .
git commit -qm "A"
git switch -qc extra
echo b > b.txt
git add .
git commit -qm "B"
git switch -q main
git log --oneline
```
```saida
9818c7e (HEAD -> main) A
```
:::

O `git log` mostra o histórico do ramo atual: o commit "B" existe, mas só no `extra`. Com `--all` ele aparece.

## HEAD destacado

`git switch --detach 4c10dd2` (ou `git checkout 4c10dd2`) leva você a um commit antigo, sem ramo: é o **HEAD
destacado** (*detached HEAD*). Ótimo para olhar como o projeto era. Se fizer commits ali, eles não ficam em ramo
nenhum e se perdem ao trocar de ramo — a não ser que você crie um ramo para eles com `git switch -c nome`.

:::erro-comum "Fiz commit e ele sumiu"
Você provavelmente estava com o HEAD destacado. Se ainda não saiu dele, `git switch -c salvar` guarda os commits
num ramo novo. O prompt deste terminal mostra `(HEAD destacado)` no lugar do ramo para avisar.
:::

:::quiz
Você está no `main` e roda `git branch login`. Depois faz um commit. Em que ramo ficou o commit?
- [x] No `main`
- [ ] No `login`
- [ ] Nos dois
---
`git branch login` só cria o ramo; você continua no `main`. Para criar e trocar de uma vez, use `git switch -c login`.
:::
