import { cp, mkdir, readFile, rm, stat } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const outputDir = resolve(projectRoot, 'private-dist');
const publicDir = resolve(projectRoot, 'public');
const allowlistPath = resolve(projectRoot, 'scripts/approved-preview-assets.json');
const allowlist = JSON.parse(await readFile(allowlistPath, 'utf8'));

await rm(outputDir, { recursive: true, force: true });
await runViteBuild();

for (const relativePath of allowlist) {
  validateRelativeAssetPath(relativePath);
  const source = resolve(publicDir, relativePath);
  const destination = resolve(outputDir, relativePath);
  const sourceStats = await stat(source);
  if (!sourceStats.isFile()) throw new Error(`Approved preview asset is not a file: ${relativePath}`);
  await mkdir(dirname(destination), { recursive: true });
  await cp(source, destination);
}

console.log(`Private preview built with ${allowlist.length} approved public assets.`);

function validateRelativeAssetPath(relativePath) {
  if (typeof relativePath !== 'string' || !relativePath.startsWith('assets/')) {
    throw new Error(`Invalid approved preview asset path: ${relativePath}`);
  }
  const resolved = resolve(publicDir, relativePath);
  if (!resolved.startsWith(`${publicDir}${sep}`)) {
    throw new Error(`Approved preview asset escapes public/: ${relativePath}`);
  }
}

function runViteBuild() {
  return new Promise((resolveBuild, rejectBuild) => {
    const child = spawn(
      process.execPath,
      [resolve(projectRoot, 'node_modules/vite/bin/vite.js'), 'build', '--mode', 'private-preview', '--outDir', outputDir],
      { cwd: projectRoot, stdio: 'inherit' },
    );
    child.on('error', rejectBuild);
    child.on('exit', (code) => {
      if (code === 0) resolveBuild();
      else rejectBuild(new Error(`Vite private preview build exited with code ${code}.`));
    });
  });
}
