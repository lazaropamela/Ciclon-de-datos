# AmbientIA · Interfaz Web Modular (`ambientia-web`)

Interfaz gráfica diseñada siguiendo el boceto a mano en 4 pantallas y la paleta de colores exclusiva de la imagen de inspiración (*TheTrail*). Está organizada por módulos independientes y **no requiere compilación** (puedes abrir `index.html` directamente en tu navegador o servirlo con Live Server / Vite).

## Dónde encontrar y cambiar cada parte

| Qué quieres cambiar | Archivo exacto |
| :--- | :--- |
| **Paleta de colores, cristal glass, sombras o tipografía** | `src/styles/01-palette-tokens.css` |
| **Estructura general y scroll por pantallas (100vh)** | `src/styles/02-base-layout.css` |
| **Barra superior, píldoras ODS, botones y modales** | `src/styles/03-components.css` |
| **Pantalla 1 (Hero: pregunta + botón VAMOS)** | `src/styles/04-screen-hero.css` y `index.html` (`#screen-hero`) |
| **Pantallas 2 y 3 (Mapa 3D, barco, tarjeta de problemas)** | `src/styles/05-screen-explorer.css`, `src/components/mapRelief3D.js`, `src/components/problemPanel.js` |
| **Pantalla 4 (Coincidencias con otras comunidades)** | `src/styles/06-screen-matches.css` y `src/components/matchesGallery.js` |
| **Láminas de `ATLAS data.pdf` (`datos_reto_5.docx`)** | `src/data/atlasCatalog.js` + carpeta `assets/atlas/` |
| **Comunidades, problemas ambientales e indicadores** | `src/data/communities.js` |
| **Fórmula de similitud (Gower ponderado y lentes)** | `src/engine/similarityEngine.js` |
| **Flujo interactivo y estado global** | `src/app.js` |

## Láminas oficiales ya integradas desde `datos_reto_5.docx`
- `assets/atlas/atlas-h01-discharge.png` (BasinATLAS ID-H01 · Natural Discharge)
- `assets/atlas/atlas-h01-river.png` (RiverATLAS ID-H01 · Natural Discharge)
- `assets/atlas/atlas-h02-runoff.png` (BasinATLAS ID-H02 · Land Surface Runoff)
- `assets/atlas/atlas-c02-climate.png` (RiverATLAS ID-C02 · Climate Strata)
- `assets/atlas/atlas-catalog-basin.png` y `atlas-catalog-river.png` (Catálogo de 56 variables / 281 atributos)
