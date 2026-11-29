'use strict';

const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const { realpathSync } = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const host = '127.0.0.1';
const configuredPort = process.env.PORT ?? '4183';
const port = Number(configuredPort);
const root = realpathSync(__dirname);
const assetsRoot = path.join(root, 'assets');

const pages = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/styles.css', 'styles.css'],
  ['/map.css', 'map.css'],
  ['/app.js', 'app.js'],
  ['/map.js', 'map.js'],
  ['/guia.js', 'guia.js'],
  ['/guia.css', 'guia.css'],
  ['/bienvenida.css', 'bienvenida.css'],
  ['/modelo-ciclon.js', 'modelo-ciclon.js'],
  ['/buscador.js', 'buscador.js'],
  ['/comparacion-worker.js', 'comparacion-worker.js'],
  ['/data/catalogo-ciclon.json', path.join('data', 'catalogo-ciclon.json')],
  ['/data/metodo-ciclon.json', path.join('data', 'metodo-ciclon.json')],
]);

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
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function isInside(directory, filename) {
  const relative = path.relative(directory, filename);
  return Boolean(relative) && relative !== '..' &&
    !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

function resolveRequest(urlPath) {
  const page = pages.get(urlPath);
  if (page) return { file: path.join(root, page), directory: root };

  const parts = urlPath.split('/');
  if (parts[0] !== '' || parts[1] !== 'assets' || parts.length < 3) return null;
  const assetParts = parts.slice(2);
  if (!assetParts.every(part => /^[a-z0-9_-]+(?:\.[a-z0-9_-]+)*$/i.test(part))) return null;

  const file = path.join(assetsRoot, ...assetParts);
  return contentTypes[path.extname(file).toLowerCase()] ? { file, directory: assetsRoot } : null;
}

function message(response, status, text, method, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
    ...headers,
  });
  response.end(method === 'HEAD' ? undefined : text);
}

const server = http.createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    message(response, 405, 'Esta ruta admite GET y HEAD.', request.method, { Allow: 'GET, HEAD' });
    return;
  }

  let urlPath;
  try {
    urlPath = decodeURIComponent((request.url ?? '/').split('?', 1)[0]);
  } catch {
    message(response, 400, 'La dirección no es válida.', request.method);
    return;
  }

  const target = resolveRequest(urlPath);
  if (!target) {
    message(response, 404, 'Archivo no encontrado.', request.method);
    return;
  }

  try {
    const realFile = await fs.realpath(target.file);
    if (!isInside(target.directory, realFile) || !(await fs.stat(realFile)).isFile()) {
      message(response, 404, 'Archivo no encontrado.', request.method);
      return;
    }
    const contents = await fs.readFile(realFile);
    response.writeHead(200, {
      'Content-Type': contentTypes[path.extname(target.file).toLowerCase()],
      'Content-Length': contents.length,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    });
    response.end(request.method === 'HEAD' ? undefined : contents);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
      message(response, 404, 'Archivo no encontrado.', request.method);
      return;
    }
    console.error(`No se pudo abrir un recurso de AmbientIA: ${error.message}`);
    message(response, 500, 'No se pudo abrir el archivo local.', request.method);
  }
});

if (!/^\d+$/.test(configuredPort) || !Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('PORT debe ser un número entero entre 1 y 65535.');
  process.exitCode = 1;
} else {
  server.on('error', error => {
    if (error.code === 'EADDRINUSE') {
      console.error(`El puerto ${port} está ocupado. Define otro puerto con PORT para iniciar este dashboard.`);
    } else {
      console.error(`No se pudo iniciar AmbientIA: ${error.message}`);
    }
    process.exitCode = 1;
  });

  server.listen(port, host, () => {
    const url = `http://${host}:${port}/`;
    console.log(`AmbientIA disponible en ${url}`);
    console.log('Pulsa Ctrl+C para detener el servidor.');
    if (process.argv.includes('--open') && process.platform === 'win32') {
      const browser = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], {
        stdio: 'ignore',
        windowsHide: true,
        detached: true,
      });
      browser.on('error', () => console.error(`Abre ${url} en tu navegador.`));
      browser.unref();
    }
  });
}
