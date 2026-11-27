import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('./dist/', import.meta.url));
const port = Number(process.argv[2] || process.env.PORT || 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('Puerto inválido. Usa: node server.mjs 4173');
  process.exit(1);
}
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png' };
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const requested = decodeURIComponent(url.pathname);
    const file = path.resolve(root, '.' + (requested === '/' ? '/index.html' : requested));
    const relative = path.relative(root, file);
    if (relative.startsWith('..') || path.isAbsolute(relative)) { res.writeHead(403).end(); return; }
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(body);
  } catch { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Página no encontrada'); }
});
server.on('error', error => {
  if (error.code === 'EADDRINUSE') {
    console.error(`El puerto ${port} ya está ocupado. Si Outfitly ya está abierto, entra a http://localhost:${port}.`);
    console.error(`Para usar otro puerto: npm start -- ${port === 4174 ? 4175 : 4174}`);
  } else {
    console.error(`No se pudo iniciar Outfitly: ${error.message}`);
  }
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log(`Outfitly disponible en http://localhost:${port}`);
  console.log(`Dirección alternativa: http://127.0.0.1:${port}`);
  console.log('Servidor activo. Mantén esta terminal abierta mientras usas la demo.');
  console.log('Para detenerlo, pulsa Ctrl+C. No debe volver el símbolo $ mientras está activo.');
});
function stop(signal) {
  console.log(`\nDeteniendo el servidor (${signal})...`);
  server.close(() => console.log('Servidor detenido. Ejecuta npm start para volver a abrir la demo.'));
}
process.once('SIGTERM', () => stop('SIGTERM'));
process.once('SIGINT', () => stop('Ctrl+C'));
