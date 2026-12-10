# Boas mensagens de commit

Daqui a seis meses, alguém (provavelmente você) vai olhar o `git log` procurando quando e por que algo mudou. Uma
lista de "arrumando", "agora vai" e "ajustes" não ajuda ninguém. Uma boa mensagem é uma carta para esse leitor
do futuro.

## O formato

```
Corrige a média quando a lista está vazia            ← título: até ~50 caracteres

A função dividia por len(notas) sem conferir se a      ← linha em branco, depois o corpo:
lista tinha elementos, e o programa quebrava com         o porquê da mudança, quebrado
ZeroDivisionError ao abrir uma turma nova. Agora         em linhas de ~72 caracteres
devolve 0.

Closes #31
```

- **Título curto**, no **imperativo** ("Corrige", "Acrescenta", "Remove" — como se completasse a frase "este commit
  vai…"), sem ponto final. É o que aparece no `git log --oneline` e no GitHub.
- **Linha em branco** entre título e corpo (o Git usa isso para separar os dois).
- **Corpo** quando o título não basta: explique **por que**, não **como** (o como está no diff).
- **Um assunto por commit.** Se a mensagem tem "e" ("Corrige o login e muda a cor do botão"), provavelmente eram
  dois commits.

Para escrever título e corpo direto no terminal, use dois `-m`: cada um vira um parágrafo.

```git
git commit -m "Corrige a média com lista vazia" -m "A função dividia por zero ao abrir uma turma nova."
```

| Ruim | Melhor |
|---|---|
| `update` | `Atualiza a versão do pygame para 2.6` |
| `arrumei o bug` | `Impede saque maior que o saldo` |
| `mudanças` | `Separa a leitura do arquivo da validação` |
| `Corrigido o problema que fazia com que o botão de enviar...` (100 caracteres) | `Desativa o botão de enviar durante o envio` |

## Consertando o último commit

Errou a mensagem ou esqueceu um arquivo no commit que **acabou** de fazer (e ainda não enviou)? O `--amend`
refaz o último commit:

```git
git commit --amend -m "Mensagem certa"     # troca a mensagem
git add esquecido.txt
git commit --amend --no-edit               # põe o arquivo no mesmo commit
```

O commit refeito é um commit **novo** (outro hash), por isso a mesma regra do `reset`: não faça `--amend` num
commit que já foi para o GitHub.

:::terminal
O último commit tem uma mensagem ruim e esqueceu o `testes.py`. Rode `git log --oneline`, depois
`git add testes.py` e `git commit --amend -m "Acrescenta a busca por nome"`, e veja o log de novo: continua um
commit só.
```preparacao
git init -q projeto
cd projeto
echo "contatos = []" > agenda.py
git add .
git commit -qm "Cria a agenda"
echo "def buscar(nome): pass" >> agenda.py
echo "import agenda" > testes.py
git commit -qam "coisas"
```
:::

:::nota Convenções de times
Muitos projetos seguem os *Conventional Commits*: o título começa com o tipo da mudança (`feat: login com
Google`, `fix: média com lista vazia`, `docs: README`). Siga o padrão que o projeto já usa — o `git log` mostra qual é.
:::

:::quiz
Qual é o melhor título de commit?
- [ ] `Arrumei a função de busca que estava errada.`
- [ ] `busca`
- [x] `Corrige a busca binária para vetores de tamanho par`
---
Imperativo, específico e curto (menos de 60 caracteres). "busca" não diz o que mudou; a primeira opção é longa,
no passado e com ponto final.
:::
