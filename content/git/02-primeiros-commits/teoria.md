# init, status, add e commit

Um repositório Git guarda **fotos** do seu projeto, chamadas **commits**. Para tirar uma foto, o Git usa três
lugares:

| Lugar | O que é | Comando que leva para o próximo |
|---|---|---|
| **Área de trabalho** | os arquivos da pasta, do jeito que estão agora | `git add` |
| **Stage** (ou índice) | a "mesa" onde você junta o que vai entrar na próxima foto | `git commit` |
| **Repositório** (a pasta `.git`) | as fotos já tiradas, para sempre | — |

O ciclo do dia a dia é sempre o mesmo: **edite → `git add` → `git commit`**. E, a qualquer momento, `git status`
diz em que lugar cada arquivo está.

## Criando o repositório: `git init`

`git init` transforma a pasta atual num repositório: ele cria a pasta escondida `.git`, onde moram os commits.
Seus arquivos continuam onde estavam.

```git
mkdir projeto
cd projeto
git init
```

:::nota Onde fica tudo
`ls -a` mostra a pasta `.git`. Nunca mexa nela à mão: se você apagar a `.git`, o histórico some (os arquivos
da pasta continuam lá, mas sem nenhuma versão guardada).
:::

## `git status`: onde está cada arquivo

O `git status` é o comando mais usado do Git. Ele diz em que ramo você está e separa os arquivos em grupos:

- **Arquivos não rastreados** (vermelho): o Git vê o arquivo, mas ele nunca entrou em nenhum commit;
- **Mudanças não preparadas** (vermelho): o arquivo mudou desde o último commit, mas a mudança não está no stage;
- **Mudanças a serem submetidas** (verde): está no stage, vai entrar no próximo commit.

Na dúvida, rode `git status`. Ele ainda dá dicas do comando certo para cada situação.

## `git add` e `git commit`

`git add arquivo` coloca a versão **atual** do arquivo no stage. `git add .` coloca tudo o que mudou na pasta.
Depois, `git commit -m "mensagem"` tira a foto do que está no stage, com uma mensagem dizendo o que mudou.

:::terminal
Crie um arquivo, veja o `git status`, adicione e faça o commit. Repare no painel ao lado: o arquivo passa de
**não rastreado** para **no stage** e depois para **salvo**, e o commit aparece no grafo.

Tente: `echo "# Lista de compras" > lista.md`, `git status`, `git add lista.md`, `git status`,
`git commit -m "Cria a lista"`.
```preparacao
mkdir projeto
cd projeto
git init -q
```
:::

:::preveja
Depois destes comandos, o que o `git status -s` (a versão curta) mostra? `A` = novo no stage, `??` = não rastreado.
```git
git init -q projeto
cd projeto
echo "oi" > a.txt
echo "tchau" > b.txt
git add a.txt
git status -s
```
```saida
A  a.txt
?? b.txt
```
:::

## Editou de novo? `add` de novo

O `git add` guarda a versão do arquivo **daquele momento**. Se você editar o arquivo depois do `add`, a edição nova
fica fora do stage até um novo `git add`. É por isso que um arquivo pode aparecer **duas vezes** no `git status`:
uma parte no stage, outra não.

:::preveja
Qual é a versão curta do status agora? (`M` na primeira coluna = mudança no stage; na segunda = mudança fora do stage.)
```git
git init -q projeto
cd projeto
echo "versão 1" > nota.txt
git add nota.txt
git commit -qm "Primeira versão"
echo "versão 2" > nota.txt
git add nota.txt
echo "versão 3" > nota.txt
git status -s
```
```saida
MM nota.txt
```
:::

:::erro-comum Esquecer o `-m`
No terminal de verdade, `git commit` sem `-m` abre um editor de texto para você escrever a mensagem (muitas vezes o
Vim, que assusta: para sair, `Esc`, `:wq` e Enter). Neste site, o commit sempre precisa do `-m "mensagem"`.
:::

:::quiz
Você editou `app.py` e `teste.py`, mas só quer o `app.py` no próximo commit. O que fazer?
- [ ] `git commit -m "Arruma o app"` direto, o Git escolhe sozinho
- [x] `git add app.py` e depois `git commit -m "Arruma o app"`
- [ ] `git add .` e depois `git commit -m "Arruma o app"`
---
O commit leva **só o que está no stage**. `git add app.py` coloca só ele; o `teste.py` continua modificado, fora do
commit. `git add .` colocaria os dois.
:::

## Atalho: `git commit -a`

`git commit -am "mensagem"` faz o `add` de todos os arquivos **já rastreados** que mudaram e o commit, de uma vez.
Arquivos novos (não rastreados) ficam de fora: para eles, ainda precisa do `git add`.

:::comparacao a vida sem Git
Sem controle de versão, a gente acaba com `trabalho_final.c`, `trabalho_final_v2.c` e `trabalho_final_AGORA_VAI.c`.
Com Git, existe um arquivo só, e cada versão fica num commit com data, autor e uma mensagem dizendo o que mudou.
:::
