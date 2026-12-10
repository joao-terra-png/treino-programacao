# O que é controle de versão

Todo mundo já fez isto: `trabalho.c`, `trabalho_v2.c`, `trabalho_final.c`, `trabalho_final_mesmo.c`. Funciona
até o dia em que você não lembra qual cópia tinha aquela função que funcionava, ou dois colegas editam o mesmo
arquivo e um apaga o trabalho do outro.

Um **sistema de controle de versão** resolve isso guardando o **histórico** do projeto: cada versão salva fica
registrada com a data, o autor e uma mensagem explicando o que mudou. Você pode voltar a qualquer versão, comparar
duas versões e juntar o trabalho de várias pessoas.

O **Git** é o sistema de controle de versão mais usado do mundo (foi criado em 2005 por Linus Torvalds para
desenvolver o Linux). Algumas palavras que você vai ver o tempo todo:

| Palavra | O que é |
|---|---|
| **repositório** | a pasta do projeto + todo o histórico dela (guardado numa pasta escondida `.git`) |
| **commit** | uma "foto" do projeto num momento, com mensagem, autor e data |
| **ramo** (*branch*) | uma linha de desenvolvimento; dá para trabalhar em várias ao mesmo tempo |
| **remoto** | uma cópia do repositório em outro lugar, como o GitHub |

:::nota Git não é GitHub
**Git** é o programa que roda no seu computador e guarda o histórico. **GitHub** (como GitLab e Bitbucket) é um
site que hospeda repositórios Git na internet, para compartilhar e colaborar. Dá para usar Git sem GitHub, mas
não o contrário.
:::

## O terminal

O Git é usado principalmente pelo **terminal** (também chamado de linha de comando ou prompt). Você digita um
comando, aperta Enter e vê a resposta. Os editores (VS Code, Visual Studio, Rider) têm botões para o Git, mas
os botões só chamam os mesmos comandos — quem entende os comandos entende os botões.

O terminal deste site é simulado no navegador, mas o Git dentro dele é de verdade (a biblioteca
[isomorphic-git](https://isomorphic-git.org)). Ele conhece alguns comandos básicos de pasta e arquivo:

| Comando | O que faz |
|---|---|
| `pwd` | mostra em que pasta você está |
| `ls` | lista os arquivos da pasta (`ls -a` mostra os escondidos, que começam com `.`) |
| `mkdir nome` | cria uma pasta |
| `cd nome` | entra numa pasta (`cd ..` volta uma, `cd ~` volta para a sua pasta pessoal) |
| `echo "texto" > arquivo` | cria (ou sobrescreve) um arquivo com o texto |
| `echo "texto" >> arquivo` | acrescenta uma linha no fim do arquivo |
| `cat arquivo` | mostra o conteúdo |
| `nano arquivo` | abre um editor para mudar o arquivo |
| `mv origem destino` | move ou renomeia |
| `rm arquivo` | apaga (`rm -r pasta` apaga uma pasta inteira) |

O `~` é a sua pasta pessoal (aqui, `/home/aluno`). O texto antes do `$` (o *prompt*) mostra onde você está, e,
dentro de um repositório, o ramo atual entre parênteses.

:::terminal
Experimente: `pwd`, `mkdir estudos`, `cd estudos`, `echo "estudar git" > ideias.txt`, `ls`, `cat ideias.txt`,
`cd ..`. Digite `ajuda` para ver todos os comandos. A seta para cima repete os comandos anteriores.
```preparacao
```
:::

:::preveja
O que o último `cat` mostra?
```git
echo "linha 1" > a.txt
echo "linha 2" > a.txt
echo "linha 3" >> a.txt
cat a.txt
```
```saida
linha 2
linha 3
```
:::

## Apresente-se ao Git

Cada commit guarda o nome e o e-mail de quem o fez. Antes do primeiro commit num computador novo, diga ao Git quem
é você (só uma vez: o `--global` vale para todos os repositórios daquele computador):

```git
git config --global user.name "Ana Souza"
git config --global user.email "ana@exemplo.com"
```

Sem o `--global`, a configuração vale só para o repositório da pasta atual — útil para usar o e-mail da faculdade
num projeto e o pessoal em outro. `git config user.name` (sem valor) mostra o que está configurado.

:::erro-comum E-mail errado no GitHub
O GitHub liga os commits à sua conta pelo e-mail. Se o `user.email` for diferente do e-mail da conta, os commits
aparecem sem a sua foto e não contam no seu perfil. Se não quiser expor o e-mail, o GitHub oferece um endereço
`...@users.noreply.github.com` nas configurações.
:::

:::quiz
Você apagou sem querer a pasta `.git` de um projeto. O que acontece?
- [ ] Nada, o Git guarda uma cópia no computador
- [x] Os arquivos continuam na pasta, mas todo o histórico (commits, ramos) some
- [ ] Os arquivos da pasta também são apagados
---
A pasta `.git` **é** o repositório: os commits, ramos e configurações moram nela. Os arquivos de trabalho são só a
versão atual. Se o projeto estiver no GitHub, dá para recuperar o histórico clonando de novo.
:::

:::quiz
Qual destas frases está certa?
- [ ] Para usar Git, é obrigatório ter uma conta no GitHub
- [x] O GitHub hospeda repositórios Git; o Git funciona sozinho no seu computador
- [ ] Git e GitHub são duas versões do mesmo programa
---
O Git funciona totalmente offline. O GitHub é um serviço (um site) para guardar uma cópia do repositório na
internet e colaborar com outras pessoas.
:::
