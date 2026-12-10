# SSH, HTTPS e tokens

Para enviar commits ao GitHub, ele precisa saber que é **você**. Há dois jeitos de se identificar, e cada um usa
um formato de URL:

| | HTTPS | SSH |
|---|---|---|
| URL | `https://github.com/usuario/repo.git` | `git@github.com:usuario/repo.git` |
| Identificação | usuário + **token** (não a senha da conta) | um **par de chaves** no seu computador |
| Configurar | gerar o token no site; o Git guarda num "gerenciador de credenciais" | gerar a chave e cadastrar a parte pública no site |
| Bom para | começar rápido, computadores de laboratório | o dia a dia no seu computador |

Para **clonar** um repositório público, qualquer um serve e nem precisa de login; a identificação só é exigida
para enviar (ou para ler repositórios privados).

## HTTPS e tokens

Desde 2021, o GitHub **não aceita a senha da conta** no `git push`. No lugar dela, você usa um **token de acesso
pessoal** (*personal access token*), gerado em *Settings → Developer settings → Personal access tokens*:

- dê um nome, um **prazo de validade** e só as **permissões** necessárias (por exemplo, acesso de escrita a um
  repositório só);
- copie o token na hora (o site não o mostra de novo) e use-o como senha quando o Git pedir;
- o Git Credential Manager (que vem com o Git para Windows) guarda o token, e você não precisa digitar de novo.

:::erro-comum Token é senha
Um token dá acesso à sua conta. Nunca o coloque no código, num arquivo do repositório ou na URL do remoto
(`https://usuario:token@github.com/...` fica gravado no `.git/config` e aparece no `git remote -v`). Se vazou,
**revogue** no site imediatamente e gere outro. O GitHub procura tokens em repositórios públicos e avisa — mas
robôs procuram também, e são rápidos.
:::

## SSH e o par de chaves

Com SSH, você gera um **par de chaves**: a **privada** fica só no seu computador (nunca sai dele) e a **pública**
você cadastra no GitHub (*Settings → SSH and GPG keys*). A cada conexão, o GitHub confere que você tem a privada
que combina com a pública, sem que ela trafegue pela rede.

```
ssh-keygen -t ed25519 -C "seu-email@exemplo.com"    # gera ~/.ssh/id_ed25519 (privada) e .pub (pública)
cat ~/.ssh/id_ed25519.pub                           # copie e cole no GitHub
ssh -T git@github.com                               # testa: "Hi usuario! You've successfully authenticated"
```

Esses comandos rodam no terminal de verdade do seu computador (este terminal simulado não tem `ssh`). A chave
pode ter uma senha (*passphrase*) própria, que protege o arquivo caso alguém copie o seu disco.

## Trocar de HTTPS para SSH (ou o contrário)

A URL do remoto pode ser trocada a qualquer momento; os commits não mudam:

```git
git remote -v
git remote set-url origin git@github.com:usuario/repo.git
```

:::terminal
Este repositório usa HTTPS. Mude o `origin` para SSH com `git remote set-url origin git@github.com:voce/notas.git`,
confira com `git remote -v` e faça um commit e um `git push`: o "GitHub" daqui aceita os dois formatos.
```preparacao
git init -q --bare /github/voce/notas.git
git clone -q https://github.com/voce/notas.git notas
cd notas
echo "estudar redes" > notas.txt
git add .
git commit -qm "Notas"
git push -q -u origin main
```
:::

:::quiz
O que você cadastra no GitHub para usar SSH?
- [ ] A chave privada
- [x] A chave pública (o arquivo `.pub`)
- [ ] As duas
---
A pública pode ser mostrada a qualquer um; a privada nunca sai do seu computador. Quem tiver a privada se passa
por você.
:::

:::quiz
O `git push` pediu usuário e senha, e a senha da sua conta foi recusada. Por quê?
- [ ] A URL do remoto está errada
- [x] O GitHub não aceita a senha da conta pelo Git: é preciso um token (ou SSH)
- [ ] O repositório é público
---
No lugar da senha, use um token de acesso pessoal — ou passe a usar SSH.
:::
