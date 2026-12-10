HTTP **não tem memória**: cada requisição chega sozinha, sem lembrar da anterior. Então como o servidor sabe que
o `GET /minhas-notas` veio da Ana, que fez login um minuto atrás? Este tópico mostra a **ideia** (o conceito);
num sistema de verdade, use bibliotecas prontas e testadas para a parte de segurança.

## Autenticação × autorização

- **Autenticação**: descobrir **quem** é (login e senha, um token, uma digital). Falhou → **401**.
- **Autorização**: decidir se essa pessoa **pode** fazer aquilo (só o professor lança nota). Não pode → **403**.

## Login e token

O fluxo mais comum numa API:

1. O cliente manda `POST /login` com usuário e senha.
2. O servidor confere e devolve um **token**: um texto comprido e impossível de adivinhar (`"f3a9c1…"`).
3. Em cada requisição seguinte, o cliente manda o token no cabeçalho `Authorization: Bearer <token>`.
4. O servidor procura o token e sabe quem é.

:::executar
Uma versão de brinquedo: tokens previsíveis e senhas guardadas em texto puro. **Nunca** faça assim de verdade
(veja os avisos abaixo).
```javascript
import express from 'express';
const app = express();
app.use(express.json());

const usuarios = { ana: '1234', bruno: 'abcd' };   // NÃO guarde senhas assim!
const sessoes = {};                                 // token → usuário
let contador = 0;

app.post('/login', (req, res) => {
  const { usuario, senha } = req.body;
  if (usuarios[usuario] !== senha) return res.status(401).json({ erro: 'usuário ou senha errados' });
  const token = `tok${++contador}`;                 // de verdade: crypto.randomUUID()
  sessoes[token] = usuario;
  res.json({ token });
});

function exigirLogin(req, res, next) {
  const cabecalho = req.get('Authorization') ?? '';
  const token = cabecalho.replace('Bearer ', '');
  const usuario = sessoes[token];
  if (!usuario) return res.status(401).json({ erro: 'faça login' });
  req.usuario = usuario;   // as próximas funções da fila sabem quem é
  next();
}

app.get('/eu', exigirLogin, (req, res) => {
  res.json({ usuario: req.usuario });
});

app.listen(3000);
```
```entrada
GET /eu
POST /login {"usuario": "ana", "senha": "errada"}
POST /login {"usuario": "ana", "senha": "1234"}
GET /eu
  Authorization: Bearer tok1
```
:::

Repare em `app.get('/eu', exigirLogin, handler)`: o middleware entra **só nessa rota**, antes do handler.
E `req.usuario = usuario` passa uma informação adiante na fila.

## 401 ou 403?

:::preveja
O que o servidor responde?
```javascript
import express from 'express';
const app = express();
const tokens = { t1: { nome: 'Ana', papel: 'aluna' }, t2: { nome: 'Lúcia', papel: 'professora' } };

app.use('/notas', (req, res, next) => {
  const quem = tokens[(req.get('Authorization') ?? '').replace('Bearer ', '')];
  if (!quem) return res.status(401).json({ erro: 'quem é você?' });
  if (quem.papel !== 'professora') return res.status(403).json({ erro: 'só professores' });
  next();
});
app.post('/notas', (req, res) => res.status(201).send('nota lançada'));

app.listen(3000);
```
```entrada
POST /notas
POST /notas
  Authorization: Bearer t1
POST /notas
  Authorization: Bearer t2
```
```saida
POST /notas → 401 {"erro":"quem é você?"}
POST /notas → 403 {"erro":"só professores"}
POST /notas → 201 nota lançada
```
:::

## O que um sistema de verdade faz diferente

:::erro-comum Guardar a senha
Nunca guarde a senha em si. Guarde um **hash** dela, calculado por uma função lenta feita para senhas (bcrypt,
scrypt, Argon2), com um **sal** aleatório por usuário. No login, calcula-se o hash do que foi digitado e compara.
Se o banco vazar, ninguém lê as senhas (e quem usa a mesma senha em outros sites não é pego junto).
:::

- **Tokens aleatórios e com prazo**: `crypto.randomUUID()` ou 32 bytes aleatórios, nunca um contador; o token
  expira (horas ou dias) e o `POST /logout` o apaga.
- **HTTPS sempre**: sem ele, a senha e o token viajam em texto puro e qualquer um na mesma rede Wi-Fi lê.
- **JWT**: um tipo de token *assinado* que carrega dados (quem é, até quando vale). O servidor confere a assinatura
  e nem precisa guardar a lista de sessões.
- **Cookies**: em páginas web, o token costuma ir num cookie `HttpOnly` (o JavaScript da página não lê, então um
  script malicioso não o rouba), que o navegador manda sozinho em cada requisição.
- **Limite de tentativas**: depois de vários logins errados, espere ou bloqueie (contra quem tenta adivinhar).
- **Mensagem genérica**: "usuário ou senha errados", sem dizer qual dos dois (não ajude quem quer descobrir logins).

:::quiz
Um token vale até alguém apagá-lo e é `tok1`, `tok2`, `tok3`… Qual o problema?
- [ ] nenhum, desde que use HTTPS
- [x] qualquer um adivinha o token dos outros só trocando o número
- [ ] o token é curto demais para caber no cabeçalho
---
O token é a "chave" da sessão: se dá para adivinhar, dá para entrar como outra pessoa. Tokens precisam ser
**aleatórios** (e longos), e é bom que expirem.
:::

:::quiz
Por que guardar o **hash** da senha e não ela mesma?
- [ ] porque ocupa menos espaço
- [x] porque, se o banco vazar, não dá para ler as senhas a partir dos hashes
- [ ] porque o login fica mais rápido
---
O hash de senha é de mão única (não tem "volta") e lento de propósito, para atrapalhar quem tenta adivinhar.
O login só compara hashes.
:::
