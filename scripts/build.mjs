import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const pkg = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));

const sources = [
  'src/text-wrap.js',
  'src/pagination.js',
  'src/layout.js',
  'src/viewport.js',
];

function stripLocalImports(code) {
  return code
    .replace(/\r\n/g, '\n')
    .replace(/^import\s+[\s\S]*?\s+from\s+['"]\.\/[^'"]+['"];\n+/gm, '')
    .trim();
}

export async function renderBundle() {
  const parts = [];
  for (const rel of sources) {
    const content = await readFile(resolve(root, rel), 'utf8');
    parts.push(`// --- ${rel} ---\n` + stripLocalImports(content));
  }
  return `// ${pkg.name} ${pkg.version} | Portable ESM for AIUI Pages.\n\n`
    + parts.join('\n\n')
    + '\n';
}

const outPath = resolve(root, 'dist', 'ink-pager.js');
const checkMode = process.argv.includes('--check');
const bundle = await renderBundle();

if (checkMode) {
  let existing = '';
  try {
    existing = (await readFile(outPath, 'utf8')).replace(/\r\n/g, '\n');
  } catch {
    console.error('dist/ink-pager.js is missing. Run npm run build.');
    process.exitCode = 1;
  }
  if (!process.exitCode && existing !== bundle) {
    console.error('dist/ink-pager.js is out of date. Run npm run build.');
    process.exitCode = 1;
  } else if (!process.exitCode) {
    console.log('dist/ink-pager.js is up to date.');
  }
} else {
  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(outPath, bundle, 'utf8');
  console.log(`Built ${outPath} (${bundle.length} bytes)`);
}
