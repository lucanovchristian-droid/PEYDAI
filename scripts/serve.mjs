import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg'
};

export async function makeServer(publicDir = fileURLToPath(new URL('../public/', import.meta.url))) {
  const root = await realpath(publicDir);
  return createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    try {
      const url = new URL(req.url, 'http://localhost');
      const path = decodeURIComponent(url.pathname);
      if (path === '/ai' || path === '/ai/') {
        res.writeHead(308, { Location: '/' + url.search }).end();
        return;
      }
      if (path.split('/').some(part => part.startsWith('.')) || path.includes('\\')) {
        res.writeHead(404).end();
        return;
      }
      const requested = resolve(root, '.' + (path === '/' ? '/index.html' : path));
      const file = await realpath(requested);
      const contentType = mime[extname(file)];
      if (!file.startsWith(root + sep) || !contentType) {
        res.writeHead(404).end();
        return;
      }
      const info = await stat(file);
      if (!info.isFile()) {
        res.writeHead(404).end();
        return;
      }
      res.writeHead(200, { 'Content-Type': contentType, 'Content-Length': info.size });
      if (req.method === 'HEAD') res.end();
      else createReadStream(file).on('error', () => res.destroy()).pipe(res);
    } catch {
      res.writeHead(404).end();
    }
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const port = Number(process.argv[2] ?? 8252);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new RangeError('Choose a port between 1 and 65535');
  const server = await makeServer();
  server.listen(port, '127.0.0.1', () => console.log(`PEYDAI preview: http://127.0.0.1:${port}/`));
}
