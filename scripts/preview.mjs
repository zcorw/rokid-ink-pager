import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const agentRoot = resolve(root, 'preview', 'agent');
const inkRoot = resolve(root, 'node_modules', '@yodaos-pkg', 'ink');
const port = Number(process.env.PORT) || 4175;

async function readBundle(dir = agentRoot, prefix = '') {
  const files = {};
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const rel = prefix + entry.name;
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) Object.assign(files, await readBundle(full, rel + '/'));
    else if (/\.(ink|js|json|md|wxss|wxml)$/.test(entry.name)) files[rel] = await readFile(full, 'utf8');
  }
  return files;
}

const mime = {
  '.js': 'text/javascript; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.wasm': 'application/wasm',
  '.json': 'application/json; charset=utf-8',
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    if (url.pathname === '/bundle') {
      const files = await readBundle();
      response.writeHead(200, { 'Content-Type': mime['.json'], 'Cache-Control': 'no-store' });
      response.end(JSON.stringify(files));
      return;
    }
    let filePath;
    if (url.pathname === '/') {
      filePath = resolve(root, 'preview', 'index.html');
    } else if (url.pathname.startsWith('/runtime/')) {
      filePath = resolve(inkRoot, decodeURIComponent(url.pathname.slice('/runtime/'.length)));
      if (!filePath.startsWith(inkRoot + sep)) throw new Error('Invalid path');
    } else {
      response.writeHead(404);
      response.end('Not found');
      return;
    }
    const bytes = await readFile(filePath);
    response.writeHead(200, { 'Content-Type': mime[extname(filePath)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(bytes);
  } catch {
    response.writeHead(404);
    response.end('Not found');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Native Ink preview: http://127.0.0.1:${port} (loopback only; Ctrl+C to stop)`);
});
