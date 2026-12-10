// Cola de comandos do Guia de Git (#/git): cada comando com exemplos (que rodam no terminal ao lado; um teste confere)
// e os erros mais comuns. Fica em código, e não em content/, porque é referência fixa da página, não um tópico.

export interface ItemCola {
  comando: string;
  grupo: string;
  descricao: string;
  exemplos: string[];
  erros?: string[];
}

/** Repositório de exemplo do terminal livre: ~/projeto com dois commits no main, um ramo feature e o remoto origin. */
export const PREPARACAO_GUIA = [
  'git init -q --bare /github/turma/exemplo.git',
  'git init -q projeto', 'cd projeto',
  'echo "# Projeto de exemplo" > README.md', 'echo "print(\'olá\')" > app.py', 'git add .', 'git commit -qm "Primeira versão"',
  'git remote add origin https://github.com/turma/exemplo.git', 'git push -q -u origin main',
  'git switch -qc feature', 'echo "def ajuda(): pass" >> app.py', 'git commit -qam "Começa a ajuda"',
  'git switch -q main', 'echo "Rode com python app.py" >> README.md', 'git commit -qam "Explica como rodar"',
].join('\n');

export const GRUPOS_COLA = ['Começar', 'Dia a dia', 'Histórico', 'Ramos', 'Desfazer', 'Gaveta', 'Remotos', 'Terminal'];

export const COLA: ItemCola[] = [
  { comando: 'git init', grupo: 'Começar', descricao: 'Transforma a pasta atual num repositório (cria a pasta .git).', exemplos: ['git init', 'git init meu-projeto'],
    erros: ['Rodar na pasta errada (por exemplo, na pasta pessoal): confira com pwd antes.'] },
  { comando: 'git config', grupo: 'Começar', descricao: 'Nome e e-mail gravados nos commits. --global vale para todos os repositórios.', exemplos: ['git config --global user.name "Ana Souza"', 'git config --global user.email "ana@exemplo.com"', 'git config user.name'],
    erros: ['E-mail diferente do da conta do GitHub: os commits não aparecem no seu perfil.'] },
  { comando: 'git clone', grupo: 'Começar', descricao: 'Baixa um repositório inteiro numa pasta nova, já com o remoto origin.', exemplos: ['git clone https://github.com/turma/exemplo.git'],
    erros: ['Clonar dentro de outro repositório: vira uma pasta solta dentro dele.'] },

  { comando: 'git status', grupo: 'Dia a dia', descricao: 'O que mudou, o que está no stage e em que ramo você está. Na dúvida, rode.', exemplos: ['git status', 'git status -s'] },
  { comando: 'git add', grupo: 'Dia a dia', descricao: 'Coloca mudanças no stage (a lista do que vai entrar no próximo commit).', exemplos: ['git add README.md', 'git add .', 'git add -A'],
    erros: ['git add . com arquivos gerados ou senhas na pasta: crie o .gitignore antes.'] },
  { comando: 'git commit', grupo: 'Dia a dia', descricao: 'Grava uma foto do que está no stage, com uma mensagem.', exemplos: ['git commit -m "Cria a página inicial"', 'git commit -am "Corrige o título"', 'git commit -m "Título" -m "Corpo explicando o porquê."', 'git commit --amend -m "Mensagem certa"'],
    erros: ['"nada adicionado ao commit": faltou o git add.', 'Sem -m, o git abriria um editor; aqui ele pede a mensagem.', '-a não inclui arquivos novos, só os já rastreados.'] },
  { comando: 'git rm', grupo: 'Dia a dia', descricao: 'Apaga um arquivo e registra a remoção. --cached só para de rastrear (o arquivo fica na pasta).', exemplos: ['git rm --cached senha.txt', 'git rm -r --cached build'] },
  { comando: '.gitignore', grupo: 'Dia a dia', descricao: 'Arquivo com os padrões que o git deve ignorar (*.log, build/, .env). Vai para o repositório.', exemplos: ['echo "*.log" >> .gitignore', 'echo "build/" >> .gitignore'],
    erros: ['Não afeta arquivos que já estão em commits: use git rm --cached.'] },

  { comando: 'git log', grupo: 'Histórico', descricao: 'Lista os commits, do mais novo ao mais antigo.', exemplos: ['git log', 'git log --oneline', 'git log --oneline --all', 'git log -p -n 1', 'git log --author=Ana', 'git log README.md'] },
  { comando: 'git show', grupo: 'Histórico', descricao: 'Mostra um commit (mensagem e diff), ou um arquivo como estava num commit.', exemplos: ['git show', 'git show HEAD~1', 'git show HEAD~1:README.md'] },
  { comando: 'git diff', grupo: 'Histórico', descricao: 'Diferenças: pasta × stage (sem nada), stage × commit (--staged) ou entre commits.', exemplos: ['git diff', 'git diff --staged', 'git diff HEAD~1 HEAD', 'git diff main feature'],
    erros: ['Não mostra arquivos novos nem o que já está no stage (para isso, --staged).'] },

  { comando: 'git branch', grupo: 'Ramos', descricao: 'Lista, cria, renomeia e apaga ramos.', exemplos: ['git branch', 'git branch feature', 'git branch -m novo-nome', 'git branch -d feature', 'git branch -a'],
    erros: ['git branch x cria o ramo mas não troca para ele.', '-d recusa ramos não juntados (-D apaga mesmo assim, e os commits se perdem).'] },
  { comando: 'git switch', grupo: 'Ramos', descricao: 'Troca de ramo (os arquivos da pasta mudam). -c cria e troca.', exemplos: ['git switch -c feature', 'git switch main', 'git switch --detach HEAD~1'],
    erros: ['Commits com o HEAD destacado se perdem ao trocar de ramo: guarde com git switch -c nome.'] },
  { comando: 'git checkout', grupo: 'Ramos', descricao: 'O comando antigo para trocar de ramo (e restaurar arquivos). Prefira switch e restore.', exemplos: ['git checkout main', 'git checkout -b feature'] },
  { comando: 'git merge', grupo: 'Ramos', descricao: 'Junta outro ramo no atual: avanço rápido ou commit de merge.', exemplos: ['git merge feature', 'git merge --no-ff feature', 'git merge --abort'],
    erros: ['Conflito: edite o arquivo, apague <<<<<<< ======= >>>>>>>, git add e git commit.', 'Dar git add com os marcadores ainda no arquivo.'] },

  { comando: 'git restore', grupo: 'Desfazer', descricao: 'Descarta mudanças num arquivo ou tira do stage (--staged).', exemplos: ['git restore app.py', 'git restore --staged app.py', 'git restore --source HEAD~2 app.py'],
    erros: ['git restore arquivo apaga a mudança de vez: ela não estava em commit nenhum.'] },
  { comando: 'git reset', grupo: 'Desfazer', descricao: 'Move o ramo para outro commit. --soft guarda as mudanças no stage; --hard apaga.', exemplos: ['git reset --soft HEAD~1', 'git reset HEAD~1', 'git reset --hard HEAD~1'],
    erros: ['Reset em commits já enviados: o push é recusado e forçar apaga o trabalho dos colegas.'] },
  { comando: 'git revert', grupo: 'Desfazer', descricao: 'Cria um commit novo que desfaz outro. Seguro para commits já publicados.', exemplos: ['git revert HEAD'] },

  { comando: 'git stash', grupo: 'Gaveta', descricao: 'Guarda as mudanças e limpa a pasta; pop devolve.', exemplos: ['git stash', 'git stash -m "meio caminho"', 'git stash list', 'git stash pop', 'git stash apply stash@{1}', 'git stash drop'],
    erros: ['Arquivos novos (não rastreados) não vão para a gaveta.'] },

  { comando: 'git remote', grupo: 'Remotos', descricao: 'Lista e configura os remotos (origin, upstream…).', exemplos: ['git remote -v', 'git remote add origin https://github.com/voce/projeto.git', 'git remote set-url origin git@github.com:voce/projeto.git', 'git remote rename origin github'],
    erros: ['Token dentro da URL (https://usuario:token@...): fica gravado e aparece no git remote -v.'] },
  { comando: 'git push', grupo: 'Remotos', descricao: 'Envia os commits do ramo para o remoto. -u na primeira vez.', exemplos: ['git push -u origin main', 'git push', 'git push origin --delete feature'],
    erros: ['"[rejeitado] (fetch first)": o remoto tem commits que você não tem. git pull e depois git push.', 'git push -f num ramo compartilhado apaga o trabalho dos outros.'] },
  { comando: 'git fetch', grupo: 'Remotos', descricao: 'Baixa as novidades do remoto (origin/main) sem mexer nos seus ramos.', exemplos: ['git fetch', 'git fetch upstream'] },
  { comando: 'git pull', grupo: 'Remotos', descricao: 'fetch + merge: traz as novidades e junta no ramo atual.', exemplos: ['git pull', 'git pull --ff-only'],
    erros: ['Pode dar conflito, como um merge: resolva, git add e git commit.'] },

  { comando: 'ls, cd, pwd', grupo: 'Terminal', descricao: 'Listar arquivos, trocar de pasta e ver onde você está.', exemplos: ['ls -a', 'cd ..', 'pwd'] },
  { comando: 'echo, cat, nano', grupo: 'Terminal', descricao: 'Escrever, mostrar e editar arquivos.', exemplos: ['echo "texto" > arquivo.txt', 'echo "mais" >> arquivo.txt', 'cat arquivo.txt', 'nano arquivo.txt'] },
  { comando: 'mkdir, mv, cp, rm', grupo: 'Terminal', descricao: 'Criar pastas, mover, copiar e apagar.', exemplos: ['mkdir -p src/css', 'mv a.txt b.txt', 'rm -r pasta'] },
];

/** Itens que combinam com a busca (no comando, na descrição, nos exemplos ou nos erros), sem diferenciar acentos. */
export function buscarNaCola(termo: string, itens = COLA): ItemCola[] {
  const norm = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const partes = norm(termo).split(/\s+/).filter(Boolean);
  if (!partes.length) return itens;
  return itens.filter((i) => {
    const texto = norm([i.comando, i.grupo, i.descricao, ...i.exemplos, ...(i.erros ?? [])].join(' '));
    return partes.every((p) => texto.includes(p));
  });
}
