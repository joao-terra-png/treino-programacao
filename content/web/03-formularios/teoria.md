Formulários são o jeito de a página **receber** dados: login, busca, cadastro, comentário. Tudo começa com `<form>`
e campos dentro dele.

## Campo + rótulo

Cada campo precisa de um `<label>`. O `for` do rótulo aponta o `id` do campo: clicar no texto coloca o cursor no
campo, e o leitor de tela fala o rótulo ao entrar nele.

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>Login</title></head>
<body>
  <form>
    <p>
      <label for="email">E-mail</label><br>
      <input type="email" id="email" name="email" required>
    </p>
    <p>
      <label for="senha">Senha</label><br>
      <input type="password" id="senha" name="senha" minlength="6" required>
    </p>
    <button type="submit">Entrar</button>
  </form>
</body>
</html>
```
:::

- `type` muda o campo: `text`, `email`, `password`, `number`, `date`, `checkbox`, `radio`, `color`, `range`…
  No celular, `email` e `number` abrem o teclado certo.
- `name` é o nome do dado quando o formulário é enviado.
- `required`, `minlength`, `min`, `max` e `pattern` fazem o **navegador** validar antes de enviar. Experimente
  clicar em Entrar com o e-mail vazio na prévia.

:::erro-comum Placeholder não é rótulo
`<input placeholder="E-mail">` some quando a pessoa começa a digitar, e muitos leitores de tela não o leem. Use
`<label>`; o `placeholder` é só um exemplo do formato (`ex.: ana@exemplo.com`).
:::

## Escolhas

:::executar
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>Inscrição</title></head>
<body>
  <form>
    <label for="curso">Curso</label>
    <select id="curso" name="curso">
      <option value="bcc">Ciência da Computação</option>
      <option value="ec">Engenharia de Computação</option>
    </select>

    <fieldset>
      <legend>Turno</legend>
      <label><input type="radio" name="turno" value="manha" checked> Manhã</label>
      <label><input type="radio" name="turno" value="noite"> Noite</label>
    </fieldset>

    <label><input type="checkbox" name="novidades"> Quero receber novidades</label>

    <p>
      <label for="msg">Mensagem</label><br>
      <textarea id="msg" name="mensagem" rows="3"></textarea>
    </p>
    <button>Enviar</button>
  </form>
</body>
</html>
```
:::

- `<select>` com `<option>`: uma lista; o `value` é o que vai no envio, o texto é o que aparece.
- **Rádios com o mesmo `name`** formam um grupo: só um pode ficar marcado.
- `<fieldset>` + `<legend>` agrupam campos relacionados e dão um título ao grupo.
- Um `<label>` em volta do campo também liga os dois (sem precisar de `for` e `id`).

:::quiz
Três botões de rádio "Manhã", "Tarde" e "Noite" deixam marcar os três ao mesmo tempo. Qual o problema mais provável?
- [ ] Faltou o `checked`
- [x] Eles têm `name` diferentes
- [ ] Faltou o `<fieldset>`
- [ ] Deveriam ser `type="checkbox"`
---
O grupo de rádios é definido pelo `name`: com nomes diferentes, cada um é um grupo de um só.
:::

:::nota E o envio?
Sem `action`, o formulário é enviado para a própria página (ela recarrega). Na prática, quase sempre o JavaScript
intercepta o envio com `event.preventDefault()` e manda os dados com `fetch`: isso aparece nos tópicos de eventos e
de fetch.
:::
