# O fluxo no GitHub

O Git guarda o histórico; o **GitHub** organiza o trabalho em equipe em volta dele. Este tópico é mais de
teoria: o site do GitHub não roda aqui, mas tudo o que acontece no seu computador, sim.

## O ciclo de uma contribuição

```
  GitHub      turma/jogo ──fork──▶ voce/jogo ◀────── push do ramo
                  ▲                    │
                  │ merge do PR        │ pull request (PR)
                  └────────────────────┘
  seu PC      git clone voce/jogo ─▶ git switch -c conserta-pulo ─▶ commits
```

1. **Fork** (botão no GitHub): uma cópia do repositório de outra pessoa na sua conta. Você não pode enviar
   commits para o repositório da turma, mas pode para o seu fork. Em equipes pequenas, todos costumam ter acesso
   ao mesmo repositório e pulam este passo.
2. **Clone** do seu fork para o computador.
3. **Ramo** para a mudança: `git switch -c conserta-pulo`. Nunca trabalhe direto no `main`.
4. **Commits** e `git push -u origin conserta-pulo`.
5. **Pull request** (PR): no GitHub, você pede para o ramo ser juntado no `main` do repositório original. O PR
   mostra o diff, roda os testes automáticos e recebe comentários (*code review*). Commits novos no mesmo ramo
   aparecem no PR automaticamente.
6. **Merge** do PR por quem cuida do repositório. Depois: `git switch main`, `git pull` e
   `git branch -d conserta-pulo`.

:::terminal
O `~/jogo` já é um clone do seu fork. Faça o passo 3 e o 4: crie o ramo `conserta-pulo`, mude o `jogo.py` (por
exemplo `echo "altura = 3" >> jogo.py`), faça o commit e envie com `git push -u origin conserta-pulo`. O grafo do
remoto mostra o ramo chegando lá.
```preparacao
git init -q --bare /github/voce/jogo.git
git clone -q https://github.com/voce/jogo.git jogo
cd jogo
echo "altura = 1" > jogo.py
git add .
git commit -qm "Primeira versão"
git push -q -u origin main
```
:::

## Mantendo o fork atualizado

O repositório original continua andando. Para trazer as novidades para o seu fork, cadastre-o como um segundo
remoto, por convenção chamado `upstream`:

```git
git remote add upstream https://github.com/turma/jogo.git
git fetch upstream
git switch main
git merge upstream/main
git push origin main
```

## Issues

As **issues** são a lista de tarefas e de bugs do repositório: cada uma tem número, título, discussão e
responsável. Uma mensagem de commit ou de PR com `Closes #12` (ou `Fixes #12`) fecha a issue 12 quando o PR é
juntado.

## README

O `README.md` na raiz é a "capa" do repositório: o GitHub o mostra logo abaixo da lista de arquivos. É escrito em
**Markdown** (`#` para títulos, `-` para listas, crases para código). Um bom README diz:

- o que o projeto faz (uma ou duas frases e, se der, uma imagem);
- como instalar e rodar;
- como contribuir e qual a licença.

## GitHub Pages

O **GitHub Pages** publica um site estático (HTML, CSS, JS) direto de um repositório, de graça, num endereço como
`usuario.github.io/projeto`. Ative em *Settings → Pages*, escolhendo o ramo (e a pasta) com o site. Este site que
você está usando é publicado assim.

## GitHub Actions

As **Actions** rodam tarefas automáticas a cada push ou PR: compilar, rodar os testes, publicar. Cada *workflow* é
um arquivo YAML em `.github/workflows/`:

```yaml
name: Testes
on: [push, pull_request]        # quando rodar
jobs:
  testes:
    runs-on: ubuntu-latest      # numa máquina Linux nova, a cada vez
    steps:
      - uses: actions/checkout@v4          # baixa o código
      - run: python -m unittest            # roda os testes
```

No PR, um ✓ verde ou um ✗ vermelho mostra se os testes passaram — antes de alguém fazer o merge.

:::nota Proteja o main
Em *Settings → Branches* dá para exigir que todo commit no `main` venha de um PR aprovado e com os testes passando.
É assim que times grandes evitam que alguém envie um erro direto para a versão principal.
:::

:::quiz
Você abriu um PR e o revisor pediu uma mudança. O que fazer?
- [ ] Fechar o PR e abrir outro com a correção
- [x] Fazer um commit novo no mesmo ramo e dar `git push`: o PR se atualiza sozinho
- [ ] Mandar a correção direto no `main`
---
O PR acompanha o ramo: qualquer commit enviado para ele aparece no PR, e os testes rodam de novo.
:::

:::quiz
Para que serve o remoto `upstream` num fork?
- [ ] Para enviar commits direto para o repositório original
- [x] Para buscar as novidades do repositório original e manter o fork atualizado
- [ ] É o nome que o GitHub dá ao seu fork
---
O `origin` é o seu fork (onde você envia); o `upstream` é o original (de onde você só busca). As contribuições
voltam ao original por pull request.
:::
