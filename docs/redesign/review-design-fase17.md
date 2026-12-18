# Revisão de design do site (fim da Fase 17)

Auditoria com o Hallmark (`audit`, escopo de app: `sloplint --scope app` em `src/styles`, `src/moldura`, `src/inicio`,
`src/pages` e `index.html`) e o checklist da skill design-diretrizes, olhando as telas no navegador: início, trilha, tópico,
exercício, estatísticas, robótica; celular (≈ 400 px) e 1440 px; Aero e Aero Noite.

## Leitura

- **Para que serve**: um aluno abre, continua de onde parou e resolve exercícios; a ação principal é "Continuar de onde parei" e,
  dentro do exercício, Testar/Enviar.
- **O que funciona e fica**: a moldura Aero (vidro, barra de tarefas, doca no celular) dá identidade própria, nada de template; o
  mapa de metrô das trilhas; os números das estatísticas saem das submissões (nada inventado); `prefers-reduced-motion` e
  `prefers-reduced-transparency` respeitados; tudo funciona em 375 px.
- **O que parece gerado**: os `·` nas linhas de detalhe (26 lugares) e as setas nos botões de avançar, somados a muitos cartões.
  Isso já são três itens da lista da design-diretrizes, mas cada um tem motivo (ver abaixo).
- **O que estava quebrado**: nada grave; três detalhes corrigidos nesta revisão.

## Corrigido (`src/styles/global.css`)

| Achado | Antes | Depois |
| --- | --- | --- |
| Hallmark 67: rótulo em caixa alta espaçada (`.painel-topico-titulo`, "Nesta página") | 13 px, maiúsculas, `letter-spacing: .04em` | 14 px, caixa normal |
| Hallmark F3: títulos longos quebrando com uma palavra sozinha (h1–h3) | sem `text-wrap` | `text-wrap: balance` |
| Hallmark F6: números grandes das estatísticas mudam de largura | algarismos proporcionais | `tabular-nums` |

## Conferido e mantido (com motivo)

- **34 `overflow: hidden` no `body`** (`moldura.css:4`): é a decisão 34; quem rola é o `.conteudo`, então não há `sticky` quebrado.
- **40 contraste de `.el-visor` e da aba ativa de `.arquivos`**: falso positivo (o linter misturou tokens do tema claro e do escuro).
  Medido: azul-escuro sobre quase branco no Aero, azul-claro sobre marinho no Aero Noite.
- **10a `width` animado nas barras de progresso** (`moldura.css:150`, `:213`): 600 ms quando o progresso muda, raro e curto. Trocar
  por `scaleX` mexeria no JSX que passa a largura; fica anotado.
- **39a botão desabilitado só por opacidade** (`global.css:42`): o botão tem o atributo `disabled` e o cursor muda; mantido.
- **48 cores literais** (137 em `moldura.css`, 11 em `global.css`): são os brilhos do vidro Aero (`rgb(255 255 255 / x%)`) e as
  miniaturas dos temas em Configurações. Passar tudo para tokens é um trabalho de "restyle", não de revisão.
- **24b espaçamentos fora da escala de 4 px** (6 e 10 px, 200 casos): a escala do site é essa desde a Fase 7, e é coerente.
- **63 seta grudada no link** (`Topico.tsx:65`): anterior/próximo tópico; a seta é a direção, não enfeite.
- **30a "⚠" no Guia de Git** (`GuiaGit.tsx:56`): caractere de texto num aviso, não ícone; mantido.
- **20 sem o carimbo do Hallmark no CSS**: o site não foi construído pelo Hallmark; não se aplica.

## Checklist da design-diretrizes

- [x] Navegação com padrão pensado para o produto: barra de tarefas com o progresso de cada trilha, doca no celular, Ctrl+K.
- [x] Retorno em menos de 400 ms: botões acendem em 120 ms; "Enviando…"; barra de progresso no primeiro download do compilador.
- [x] Ação principal óbvia: "Continuar de onde parei" no topo do início; Testar/Enviar fixos embaixo do editor.
- [ ] No máximo um ou dois itens da seção 4: há três (setas nos botões de avançar, `·` nas linhas de detalhe, muitos cartões).
  Os cartões são as janelas e painéis do Aero e as setas indicam direção; os `·` são o candidato a mudar (ver sugestões).
- [x] Nenhum número inventado.
- [x] `prefers-reduced-motion` respeitado (decisão 38).
- [x] Funciona em 375 px.

## Sugestões para depois (não feitas)

1. ~~Trocar os `·` das linhas de detalhe (26 lugares, ex.: "Teste com os casos visíveis · 0 de 1 casos · 44 ms") por vírgulas ou por
   duas linhas. Muda texto em muitas telas; vale como uma tarefa própria.~~ Feito depois da Fase 17: vírgulas, ponto e vírgula ou
   parênteses; "trilha ▸ tópico" como no caminho. Os `·` de fórmulas (a·T(n/b), A·B) ficaram.
2. Estatísticas no celular: 5 números em 2 colunas deixam o último sozinho; dá para o último ocupar a linha toda.
3. Os 3 ícones novos (`circuitos.png`, `arduino.png`, `robotica.png`, prompts em `prompts-imagens.md`): hoje as três ferramentas usam
   o ícone da trilha Eletrônica na lateral.
