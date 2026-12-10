A regra mais importante do back-end: **nunca confie no que chega do cliente.** O formulário da sua página pode
ter `required` e `type="email"`, mas qualquer pessoa pode mandar uma requisição direto para a API (com `curl`, com
o console do navegador, com outro programa) e pular tudo isso. A validação de verdade acontece **no servidor**.

## O que conferir

1. **Presença**: os campos obrigatórios vieram?
2. **Tipo**: o `preco` é número? O `nome` é texto?
3. **Formato e limites**: o e-mail tem `@`? A idade está entre 0 e 150? O nome não está vazio?
4. **Regras do negócio**: o login já existe? A data de fim é depois da de início?

Se algo falhar, a resposta é **400 Bad Request** com uma mensagem que ajude o cliente a corrigir.

## Validando passo a passo

:::executar
```javascript
import express from 'express';
const app = express();
app.use(express.json());

app.post('/produtos', (req, res) => {
  const { nome, preco } = req.body;
  if (typeof nome !== 'string' || nome.trim() === '') {
    return res.status(400).json({ erro: 'nome é obrigatório' });
  }
  if (typeof preco !== 'number' || preco <= 0) {
    return res.status(400).json({ erro: 'preco precisa ser um número maior que zero' });
  }
  res.status(201).json({ nome: nome.trim(), preco });
});

app.listen(3000);
```
```entrada
POST /produtos {"nome": "Caderno", "preco": 24.9}
POST /produtos {"preco": 10}
POST /produtos {"nome": "   ", "preco": 10}
POST /produtos {"nome": "Caneta", "preco": "3.50"}
POST /produtos {"nome": "Brinde", "preco": 0}
```
:::

- `typeof x === 'string'` / `'number'` / `'boolean'` confere o tipo. Cuidado: `typeof null === 'object'` e
  `typeof NaN === 'number'`.
- `"3.50"` (com aspas) é **texto**: o cliente mandou o tipo errado. Recuse em vez de adivinhar.
- `nome.trim()` tira os espaços das pontas: só espaços não é um nome.

:::erro-comum Testar com `if (!x)`
`if (!req.body.quantidade)` recusa a quantidade `0` e o texto `""`, porque os dois são "falsos". Para saber se o
campo **veio**, use `=== undefined`; para o tipo, `typeof`.
:::

## Juntando todos os erros

Responder um erro por vez obriga o cliente a mandar de novo várias vezes. Muitas APIs juntam todos os problemas
numa lista:

:::executar
```javascript
import express from 'express';
const app = express();
app.use(express.json());

function validarCadastro({ nome, idade, email }) {
  const erros = [];
  if (typeof nome !== 'string' || nome.trim().length < 2) erros.push('nome precisa ter 2 letras ou mais');
  if (!Number.isInteger(idade) || idade < 0 || idade > 150) erros.push('idade precisa ser um inteiro entre 0 e 150');
  if (typeof email !== 'string' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) erros.push('email inválido');
  return erros;
}

app.post('/cadastros', (req, res) => {
  const erros = validarCadastro(req.body);
  if (erros.length) return res.status(400).json({ erros });
  res.status(201).json(req.body);
});

app.listen(3000);
```
```entrada
POST /cadastros {"nome": "Ana", "idade": 20, "email": "ana@exemplo.com"}
POST /cadastros {"nome": "A", "idade": 20.5, "email": "ana.exemplo.com"}
```
:::

`/^[^@\s]+@[^@\s]+\.[^@\s]+$/` é uma **expressão regular**: "algo sem `@` nem espaço, um `@`, algo, um ponto,
algo". Ela pega os erros óbvios; a única validação perfeita de e-mail é mandar uma mensagem para ele.

## Validando parâmetros de rota

`GET /produtos/abc`: o `Number('abc')` dá `NaN`, e nenhum produto tem id `NaN`, então a resposta seria 404. Mas
o problema é outro: o pedido **nem faz sentido**. Muitas APIs respondem 400 nesse caso.

:::preveja
O que o servidor responde?
```javascript
import express from 'express';
const app = express();
const ids = [1, 2, 3];
app.get('/itens/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ erro: 'id inválido' });
  if (!ids.includes(id)) return res.status(404).json({ erro: 'não existe' });
  res.json({ id });
});
app.listen(3000);
```
```entrada
GET /itens/2
GET /itens/2.5
GET /itens/7
GET /itens/-1
```
```saida
GET /itens/2 → 200 {"id":2}
GET /itens/2.5 → 400 {"erro":"id inválido"}
GET /itens/7 → 404 {"erro":"não existe"}
GET /itens/-1 → 400 {"erro":"id inválido"}
```
:::

:::quiz
A página de cadastro já tem `<input type="email" required>`. A API ainda precisa validar o e-mail?
- [x] sim: dá para mandar requisições sem passar pela página
- [ ] não: o navegador já validou
- [ ] só se o site tiver muitos usuários
---
A validação no navegador é **conforto** para quem usa a página (avisa na hora). A do servidor é **segurança**:
ela vale para qualquer cliente, inclusive os que você não escreveu.
:::

:::quiz
Qual o problema de `if (!req.body.estoque) return res.status(400)...` para um campo de estoque?
- [ ] nenhum
- [x] recusa o estoque 0, que é válido
- [ ] aceita textos
---
`0` é "falso" em JavaScript. Para saber se faltou, compare com `undefined`; para o tipo, use `typeof` ou
`Number.isInteger`.
:::
