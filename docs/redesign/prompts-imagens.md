# Prompts para gerar os ícones e os papéis de parede

Os prompts estão em inglês porque os geradores de imagem (ChatGPT/DALL·E, Midjourney, Ideogram, Firefly) respondem melhor assim.
Cada imagem tem um **nome de arquivo**: salve com esse nome e me mande os arquivos. Eu converto para o formato do site
(WebP), gero os tamanhos menores e encaixo.

Confira nos termos do gerador se você pode usar as imagens num site público. ChatGPT, Firefly e Ideogram permitem.

---

## 1. Ícones

**Formato:** PNG **com fundo transparente**, 1024 × 1024 (ou 512 × 512).
- No ChatGPT, peça "transparent background" que ele entrega o PNG com transparência.
- Se o gerador não fizer fundo transparente, peça fundo branco liso (`plain pure white background`); eu recorto.

**Como manter todos iguais:**
- Gere todos na mesma conversa.
- Comece pelo prompt-base e, em cada ícone, troque só o `SUBJECT`.
- Se um sair diferente demais dos outros, peça: "same style, lighting and angle as the previous icons".

### Prompt-base (copie e troque o SUBJECT)

```
A single glossy desktop application icon in the late-2000s "Frutiger Aero" style:
soft 3D render, slight top-down perspective (about 15 degrees), rounded friendly shapes,
glass and glossy plastic materials, a strong white specular highlight on the upper half,
a subtle reflection and a soft contact shadow underneath, vivid saturated colors
(sky blue, aqua, lime green, warm orange accents), lighting from the top left,
clean silhouette that stays readable at 32x32 pixels.
Centered, filling about 85% of the canvas, isolated on a fully transparent background.
No text, no letters, no numbers, no brand logos, no watermark.
SUBJECT: <coloque aqui o tema do ícone>
```

Se o gerador aceitar "negative prompt", use:
`flat design, outline icon, line art, text, letters, logo, Windows logo, busy background, noise, blur, photorealistic scene`

### Lista de ícones

| Arquivo | SUBJECT |
|---|---|
| `logo.png` | the app icon: a glossy teal glass orb with a white subway line inside that goes up diagonally between two small white stations; bright rim light |
| `inicio.png` | a small glossy house with a sky-blue roof, white walls and a warm lit window |
| `revisar.png` | two curved green glass arrows forming a circle around a small white calendar page |
| `estatisticas.png` | a glossy bar chart with three rising bars (blue, green, orange) standing on a white glass base |
| `visualizacoes.png` | a glossy widescreen monitor showing a big blue play triangle on its screen |
| `laboratorio.png` | a clear glass laboratory flask with bubbling aqua liquid |
| `problemas.png` | a glossy blue puzzle piece with curly braces { } engraved on it |
| `configuracoes.png` | a polished chrome gear with a blue glass center |
| `teoria.png` | an open book with a glossy blue cover and white pages |
| `dica.png` | a glowing glass light bulb with a soft yellow glow |
| `executar.png` | a round green glossy button with a white play triangle |
| `enviar.png` | a blue glass paper plane |
| `aceito.png` | a green glossy shield with a white check mark |
| `erro.png` | a red glossy shield with a white X mark |
| `aviso.png` | a yellow glossy warning triangle with a dark exclamation mark |
| `info.png` | a blue glossy round speech balloon with a white information symbol |
| `busca.png` | a magnifying glass with a chrome rim and a blue glass lens |
| `offline.png` | a white glossy cloud with a small green check badge |
| `tema.png` | a painter's palette with glossy paint blobs in blue, green and orange |
| `historico.png` | a glossy clock with a blue rim and a curved arrow going counterclockwise around it |
| `exportar.png` | a glossy blue box with a green arrow coming out of it |
| `importar.png` | a glossy blue box with a green arrow going into it |
| `calendario.png` | a desk calendar page with a red top band and blank white page (no numbers) |
| `conquista.png` | a golden glossy medal with a blue ribbon and a star in the middle |
| `som.png` | a glossy speaker with blue sound waves |
| `trilha-logica.png` | a small glossy flowchart: a blue rounded rectangle, a yellow diamond and a green circle connected by arrows |
| `trilha-aed.png` | a glossy tree made of teal glass spheres connected by tubes (a data structure tree) |
| `trilha-web.png` | a glossy globe with a small blue browser window in front of it |
| `trilha-git.png` | three glossy orange orbs connected by branching glass tubes (a branch diagram) |
| `trilha-aoc.png` | a glossy computer processor chip with golden pins |
| `trilha-eletronica.png` | a small glossy breadboard with a glowing red LED and a resistor |
| `circuitos.png` | a glossy multimeter with a blue body and a small green-glowing display (no digits), two probe wires curling out |
| `arduino.png` | a small glossy teal microcontroller board with a row of golden pins and one tiny glowing green LED (no text, no logo) |
| `robotica.png` | a small friendly two-wheeled robot car seen from above at an angle, glossy white and sky-blue shell, two black rubber wheels, a row of tiny glowing sensors at the front and two round ultrasonic "eyes" |

Python, C, C# e Problemas ficam com a sigla em azulejo colorido (feito em CSS). Os logos oficiais dessas linguagens são marcas
registradas, então não vale pedir ao gerador para desenhá-los.

O `logo.png` também vira o ícone do app instalado (celular e PC). Deixe uma margem: o desenho importante deve caber no círculo
central de 80% da imagem.

---

## 2. Papéis de parede (opções nas configurações)

**Formato:** gere cada um em duas proporções.
- **Computador:** 16:9, de preferência 2560 × 1440.
- **Celular:** 9:19.5, de preferência 1170 × 2532, com nome terminando em `-celular`.

PNG ou JPG em qualidade alta servem. Eu converto para WebP de uns 300 KB.

**Composição:** a janela do site cobre o meio da tela. Peça o centro mais calmo e o interesse nas bordas e embaixo.

### Prompt-base (troque a SCENE)

```
Desktop wallpaper in the "Frutiger Aero" aesthetic of the late 2000s: glossy, clean and optimistic,
vivid sky blues, aqua and fresh greens, soft natural light, very high resolution, smooth gradients,
no text, no logos, no people, no user interface elements.
Composition: calm, slightly out-of-focus center area; visual interest along the bottom and the edges.
SCENE: <coloque aqui a cena>
```

| Arquivo | Nome na tela | SCENE |
|---|---|---|
| `fundo-aurora.png` | Aurora | flowing ribbons of light in aqua, mint green and white sweeping across a deep-to-bright blue gradient sky, soft bokeh bubbles |
| `fundo-ceu-e-grama.png` | Céu e grama | a rolling bright green grass hill under a clear blue sky with fluffy white clouds, a soft sun flare at the top right, a few transparent soap bubbles floating |
| `fundo-gotas.png` | Gotas | macro photo of fresh water droplets on a vivid green leaf, shallow depth of field, blue and green bokeh |
| `fundo-aquario.png` | Aquário | clear turquoise underwater scene, sun rays coming down from the surface, rising air bubbles, sandy light at the bottom |
| `fundo-orbes.png` | Orbes | glossy glass orbs and spheres floating above gentle blue water waves with reflections, white light streaks |
| `fundo-aurora-noite.png` | Aurora noturna (padrão do Aero Noite) | night sky from deep navy to almost black, aurora borealis ribbons in teal and green, small stars, faint reflection on a calm lake; darker overall so white text stays readable |

Mais cenas para o **Aero Noite**: o mesmo prompt-base, trocando "vivid sky blues" por "deep navy and midnight blues with teal
glows". Algumas ideias: `fundo-cidade-noite` (luzes de cidade desfocadas, bokeh azul) e `fundo-oceano-noite` (água escura com
reflexos de luz azul-esverdeada).

A aurora desenhada em código continua sendo o padrão: carrega instantaneamente e não pesa nada. As fotos entram como opções
na página de Configurações e só são baixadas quando você escolhe uma.
