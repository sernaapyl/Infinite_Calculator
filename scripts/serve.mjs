import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
const port = Number(process.env.PORT || 3000);
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  png: 'image/png',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
};
const prefix = '/Infinite_Calculator/';
createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  let file = pathname.startsWith(prefix) ? pathname.slice(prefix.length) : pathname.slice(1);
  if (!file) file = 'index.html';
  const type = types[file.split('.').pop()];
  if (type && /^(index\.html|og\.png|assets\/[\w/-]+\.[\w]+)$/.test(file)) {
    try {
      let bytes = await readFile(file);
      if (/^(text|image\/svg)/.test(type) && /\bgzip\b/.test(req.headers['accept-encoding'])) {
        bytes = gzipSync(bytes);
        res.setHeader('Content-Encoding', 'gzip');
      }
      res.writeHead(200, { 'Content-Type': type, 'Content-Length': bytes.length, Vary: 'Accept-Encoding' });
      return res.end(bytes);
    } catch {
      /* Missing local file */
    }
  }
  res.writeHead(404).end('404');
}).listen(port, process.env.HOST || '0.0.0.0', () => console.log('http://localhost:' + port + prefix));
