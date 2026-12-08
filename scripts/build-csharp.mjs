// Gera o runtime do runner de C# (.NET WebAssembly + Roslyn) em public/runtimes/csharp/<versão>/.
// A versão é um hash do código-fonte do runner: o service worker pode guardar os arquivos
// "para sempre" (cache primeiro), porque qualquer mudança gera uma pasta nova.
// Uso: npm run build:csharp   (precisa do .NET SDK 10)
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const root = path.resolve(import.meta.dirname, '..');
const src = path.join(root, 'runners', 'csharp');
const outRoot = path.join(root, 'public', 'runtimes', 'csharp');

const hash = createHash('sha256');
for (const f of fs.readdirSync(src).filter((f) => /\.(cs|csproj)$/.test(f)).sort()) {
  hash.update(f).update(fs.readFileSync(path.join(src, f)));
}
hash.update(execFileSync('dotnet', ['--version'], { cwd: src, encoding: 'utf8' }).trim());
const version = hash.digest('hex').slice(0, 12);
const dest = path.join(outRoot, version);

if (fs.existsSync(path.join(dest, '_framework', 'dotnet.js'))) {
  console.log(`runtime C# ${version} já existe; nada a fazer.`);
} else {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'csharp-runner-'));
  // Build limpo: o cache incremental de conversão para webcil não percebe troca de DLL por uma
  // com data mais antiga (aconteceu ao trocar o Roslyn net10.0 pelo netstandard2.0).
  for (const d of ['bin', 'obj']) fs.rmSync(path.join(src, d), { recursive: true, force: true });
  console.log('dotnet publish…');
  execFileSync('dotnet', ['publish', src, '-c', 'Release', '-o', tmp, '--nologo'], { cwd: src, stdio: 'inherit' });
  fs.rmSync(outRoot, { recursive: true, force: true }); // remove versões antigas
  fs.mkdirSync(dest, { recursive: true });
  fs.cpSync(path.join(tmp, 'wwwroot', '_framework'), path.join(dest, '_framework'), { recursive: true });
  fs.rmSync(tmp, { recursive: true, force: true });
}

let total = 0;
let count = 0;
const walk = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else { total += fs.statSync(p).size; count++; }
  }
};
walk(dest);
fs.writeFileSync(path.join(outRoot, 'current.json'), JSON.stringify({ version, bytes: total, files: count }, null, 2));
console.log(`runtime C# ${version}: ${count} arquivos, ${(total / 1048576).toFixed(1)} MB (sem compressão)`);
