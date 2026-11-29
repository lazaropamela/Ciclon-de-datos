'use strict';

/**
 * Servidor local seguro sin dependencias externas para AmbientIA · interfax_version_2.
 * Puerto por defecto: 4190.
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const { realpathSync } = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const host = '127.0.0.1';
const configuredPort = process.env.PORT ?? '4190';
const port = Number(configuredPort);
const root = realpathSync(__dirname);

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.geojson': 'application/geo+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function isInside(directory, filename) {
  const relative = path.relative(directory, filename);
  return (
    Boolean(relative) &&
    relative !== '..' &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}

const server = http.createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Método no permitido');
    return;
  }

  let urlPath;
  try {
    urlPath = decodeURIComponent((request.url ?? '/').split('?', 1)[0]);
  } catch {
    response.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('URL inválida');
    return;
  }

  const safeRel = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  const candidate = path.join(root, safeRel === path.sep || safeRel === '.' ? 'index.html' : safeRel);

  try {
    const realFile = await fs.realpath(candidate);
    if (!isInside(root, realFile) || !(await fs.stat(realFile)).isFile()) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Archivo no encontrado');
      return;
    }

    const ext = path.extname(realFile).toLowerCase();
    const mime = contentTypes[ext];
    if (!mime) {
      response.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Tipo no permitido');
      return;
    }

    const contents = await fs.readFile(realFile);
    response.writeHead(200, {
      'Content-Type': mime,
      'Content-Length': contents.length,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    });
    response.end(request.method === 'HEAD' ? undefined : contents);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Archivo no encontrado');
  }
});

server.on('error', (error) => {
  console.error(
    error.code === 'EADDRINUSE'
      ? `El puerto ${port} está ocupado. Usa otro con PORT=4191 node server.js`
      : `Error del servidor: ${error.message}`
  );
  process.exitCode = 1;
});

server.listen(port, host, () => {
  const url = `http://${host}:${port}/`;
  console.log(`AmbientIA interfax_version_2 disponible en ${url}`);
  if (process.argv.includes('--open') && process.platform === 'win32') {
    const browser = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], {
      stdio: 'ignore',
      windowsHide: true,
      detached: true,
    });
    browser.unref();
  }
});
