'use strict';

const fs = require('node:fs');
const path = require('node:path');

const output = path.join(__dirname, 'pages-assets');
const assets = new Set([
  '_headers', '_routes.json',
  'index.html', 'styles.css', 'map.css', 'guia.css', 'bienvenida.css', 'map.js', 'app.js', 'guia.js',
  'modelo-ciclon.js', 'buscador.js', 'comparacion-worker.js',
  'assets/hero.png', 'assets/hero-57e385053c4a.webp', 'assets/molinerito.png', 'assets/molinerito-reposo.png',
  'assets/soluciones.js', 'assets/soluciones.css', 'assets/soluciones-ambientales.json', 'assets/aportes-comunitarios.json',
  'assets/soluciones/agua.jpg', 'assets/soluciones/aportes.jpg', 'assets/soluciones/barrios.jpg',
  'assets/soluciones/bosque.jpg', 'assets/soluciones/huertos.jpg', 'assets/soluciones/manglar.jpg',
  'assets/soluciones/verde.jpg',
  'assets/maps/natural-earth-lac.json', 'assets/maps/relieve-lac.webp',
  'data/catalogo-ciclon.json', 'data/metodo-ciclon.json',
]);

function checkOutput(directory, parent = '') {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const relative = parent + entry.name;
    if (entry.isDirectory() && [...assets].some(asset => asset.startsWith(relative + '/'))) {
      checkOutput(path.join(directory, entry.name), relative + '/');
    } else if (!entry.isFile() || !assets.has(relative)) {
      throw new Error(`Archivo inesperado en pages-assets: ${relative}`);
    }
  }
}

fs.mkdirSync(output, { recursive: true });
checkOutput(output);
for (const asset of assets) {
  const destination = path.join(output, asset);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(path.join(__dirname, asset), destination);
}
console.log(`${assets.size} archivos preparados para Cloudflare Pages.`);
