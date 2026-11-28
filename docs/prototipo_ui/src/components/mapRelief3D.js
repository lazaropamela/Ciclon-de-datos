/**
 * ==========================================================================
 * AMBIENTIA · SRC/COMPONENTS/MAPRELIEF3D.JS
 * Mapa Satelital Relieve 3D exclusivo de América Latina y el Caribe (LAC).
 * - Textura satelital real enmascarada a las costas geográficas de LAC.
 * - Extrusión 3D + inclinación interactiva (botón 3D) + zoom (+/-) y foco automático.
 * - Visor integrado de láminas ATLAS (`datos_reto_5.docx`) al hacer click en variables.
 * ==========================================================================
 */

window.AMBIENTIA_MAP_3D = (function () {
  const VIEW_W = 500;
  const VIEW_H = 540;
  const LNG_MIN = -119;
  const LNG_MAX = -32;
  const LAT_MAX = 34;
  const LAT_MIN = -57;

  // Polígonos geográficos [lng, lat] exclusivos de América Latina y el Caribe
  const LANDMASSES = {
    mexicoCentral: [
      [-117.1, 32.5], [-116.8, 31.3], [-115.6, 29.8], [-114.2, 27.9], [-112.1, 25.0],
      [-110.2, 23.0], [-109.4, 23.2], [-110.9, 25.6], [-112.9, 28.6], [-114.8, 31.7],
      [-112.6, 30.2], [-110.9, 27.9], [-109.1, 25.5], [-106.4, 23.2], [-105.4, 20.6],
      [-104.3, 19.0], [-101.5, 17.6], [-98.5, 16.3], [-95.2, 16.1], [-92.2, 14.5],
      [-89.9, 13.7], [-87.7, 13.1], [-85.7, 10.6], [-84.1, 9.4], [-82.9, 8.2],
      [-80.9, 7.3], [-79.5, 8.9], [-78.1, 7.8], [-77.4, 8.7], [-78.9, 9.4],
      [-81.7, 9.1], [-83.0, 10.0], [-83.7, 12.1], [-83.2, 14.9], [-85.6, 15.9],
      [-88.2, 15.8], [-88.3, 18.2], [-87.1, 20.6], [-86.8, 21.5], [-89.6, 21.3],
      [-90.5, 19.8], [-92.5, 18.5], [-95.5, 18.9], [-97.3, 21.5], [-97.8, 23.9],
      [-97.2, 25.9], [-99.5, 27.5], [-101.4, 29.8], [-103.5, 29.1], [-106.5, 31.8],
      [-111.0, 31.3], [-114.7, 32.7],
    ],
    southAmerica: [
      [-77.4, 8.7], [-76.0, 9.6], [-74.8, 11.1], [-71.6, 12.2], [-70.0, 11.6],
      [-66.9, 10.6], [-63.2, 10.7], [-61.7, 10.1], [-60.0, 8.6], [-58.2, 6.8],
      [-55.2, 5.9], [-52.3, 4.9], [-51.1, 2.2], [-49.8, 0.2], [-48.2, -0.6],
      [-44.3, -2.4], [-40.8, -2.9], [-38.5, -3.7], [-35.2, -5.8], [-34.8, -7.2],
      [-35.0, -9.6], [-37.1, -11.2], [-38.5, -13.0], [-39.1, -15.8], [-39.7, -18.5],
      [-40.9, -21.2], [-41.9, -22.9], [-43.3, -23.0], [-46.3, -24.0], [-48.6, -26.8],
      [-48.9, -28.6], [-50.9, -31.0], [-52.4, -32.9], [-53.5, -33.8], [-55.0, -34.9],
      [-57.8, -34.4], [-58.5, -34.6], [-56.8, -36.3], [-57.5, -38.1], [-60.5, -38.9],
      [-62.3, -39.6], [-64.8, -41.0], [-63.6, -42.5], [-65.2, -43.5], [-65.7, -45.5],
      [-67.4, -46.8], [-65.9, -47.9], [-67.8, -49.5], [-68.4, -52.3], [-66.5, -54.5],
      [-65.2, -54.8], [-67.4, -55.8], [-70.2, -55.3], [-72.8, -53.8], [-74.7, -51.7],
      [-74.9, -48.6], [-74.1, -45.6], [-73.7, -42.5], [-73.6, -39.5], [-73.2, -37.2],
      [-72.0, -34.4], [-71.6, -32.2], [-71.3, -29.0], [-70.5, -24.5], [-70.2, -20.5],
      [-70.3, -18.4], [-72.5, -16.6], [-75.2, -14.8], [-77.1, -12.0], [-79.1, -8.2],
      [-81.3, -4.7], [-80.2, -2.8], [-80.9, -1.2], [-80.0, 1.4], [-78.8, 2.7],
      [-77.4, 5.2], [-77.9, 7.4],
    ],
    cuba: [
      [-84.9, 21.9], [-83.2, 22.9], [-80.5, 23.1], [-77.4, 21.9], [-74.2, 20.2],
      [-75.5, 19.9], [-77.6, 19.9], [-79.4, 21.4], [-82.2, 22.4], [-84.2, 21.7],
    ],
    hispaniola: [
      [-74.4, 18.4], [-72.8, 19.9], [-70.5, 19.8], [-68.4, 18.6], [-69.1, 18.2],
      [-71.5, 17.6], [-72.6, 18.2], [-74.1, 18.1],
    ],
    jamaica: [
      [-78.3, 18.3], [-76.9, 18.4], [-76.2, 17.9], [-77.4, 17.8],
    ],
    puertoRico: [
      [-67.2, 18.4], [-65.6, 18.4], [-65.7, 18.0], [-67.1, 18.0],
    ],
  };

  function project(lat, lng) {
    const x = 22 + ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * (VIEW_W - 44);
    const y = 20 + ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * (VIEW_H - 40);
    return { x, y };
  }

  function polyToPath(coords) {
    return (
      coords
        .map((pt, i) => {
          const { x, y } = project(pt[1], pt[0]);
          return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join(' ') + ' Z'
    );
  }

  const ALL_PATHS = Object.values(LANDMASSES).map(polyToPath);

  function render({ container, communities, selectedId, is3D, zoom, activeAtlasLayer, useAltAtlasImage, onSelectCommunity, onCloseAtlas, onToggleAltAtlas, onOpenLightbox }) {
    const selected = communities.find((c) => c.id === selectedId) || null;

    // Calcular encuadre suave: cuando hay una comunidad seleccionada, enfoca suavemente su región
    let tx = 0;
    let ty = 0;
    let effectiveZoom = zoom;
    if (selected) {
      const pt = project(selected.lat, selected.lng);
      effectiveZoom = Math.max(zoom, 1.38);
      tx = (VIEW_W / 2 - pt.x) * 0.42;
      ty = (VIEW_H / 2 - pt.y) * 0.42;
    }

    const markersMarkup = communities
      .map((c) => {
        const { x, y } = project(c.lat, c.lng);
        const isSel = c.id === selectedId;
        const rHalo = isSel ? 17 : 10;
        const rCore = isSel ? 6.2 : 4.2;

        return `
          <g class="map-marker ${isSel ? 'is-selected' : ''}" data-community-id="${c.id}" tabindex="0" role="button" aria-label="Seleccionar ${c.name}, ${c.country}">
            ${isSel ? `<circle class="map-marker-glow" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="22"></circle>` : ''}
            <circle class="map-marker-halo" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rHalo}"></circle>
            <circle class="map-marker-core" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rCore}"></circle>
            ${
              isSel
                ? `<text class="map-marker-label" x="${(x + 14).toFixed(1)}" y="${(y + 4).toFixed(1)}">${c.name}</text>`
                : ''
            }
          </g>
        `;
      })
      .join('');

    const atlasMarkup = activeAtlasLayer
      ? (() => {
          const imgSrc =
            useAltAtlasImage && activeAtlasLayer.altImage
              ? activeAtlasLayer.altImage
              : activeAtlasLayer.image;
          return `
            <div class="atlas-overlay-viewer" role="region" aria-label="Lámina oficial ATLAS ${activeAtlasLayer.atlasId}">
              <div class="atlas-viewer-header">
                <div class="atlas-viewer-title-group">
                  <span class="atlas-id-tag">${activeAtlasLayer.atlasId} · ${activeAtlasLayer.columnName}</span>
                  <h3 class="atlas-viewer-title">${activeAtlasLayer.fullTitle}</h3>
                </div>
                <div class="atlas-viewer-actions">
                  ${
                    activeAtlasLayer.altImage
                      ? `<button type="button" class="atlas-chip-btn" id="atlas-toggle-alt-btn">${
                          useAltAtlasImage ? 'Ver BasinATLAS' : 'Ver RiverATLAS'
                        }</button>`
                      : ''
                  }
                  <button type="button" class="atlas-chip-btn" id="atlas-zoom-btn">Ampliar</button>
                  <button type="button" class="atlas-chip-btn" id="atlas-close-btn">✕ Relieve 3D</button>
                </div>
              </div>
              <div class="atlas-viewer-body">
                <div class="atlas-sheet-frame" id="atlas-sheet-trigger" title="Click para ampliar lámina ATLAS">
                  <img class="atlas-sheet-img" src="${imgSrc}" alt="${activeAtlasLayer.fullTitle}" />
                </div>
                <div class="atlas-viewer-caption">
                  <span><strong>Fuente:</strong> ${activeAtlasLayer.source}</span>
                  <span><strong>Licencia:</strong> ${activeAtlasLayer.license}</span>
                </div>
              </div>
            </div>
          `;
        })()
      : '';

    const combinedTransform = `scale(${effectiveZoom.toFixed(2)}) translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`;

    container.innerHTML = `
      <div class="map-3d-viewport ${activeAtlasLayer ? 'is-dimmed' : ''}">
        <div class="map-3d-plane ${is3D ? 'is-3d' : ''}">
          <svg
            class="lac-relief-svg"
            viewBox="0 0 ${VIEW_W} ${VIEW_H}"
            xmlns="http://www.w3.org/2000/svg"
            style="transform: ${combinedTransform}; transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);"
            role="img"
            aria-label="Mapa satelital en relieve 3D de América Latina y el Caribe"
          >
            <defs>
              <clipPath id="lac-land-clip">
                ${ALL_PATHS.map((d) => `<path d="${d}" />`).join('')}
              </clipPath>

              <linearGradient id="lac-ridge-shade" x1="0" y1="0" x2="1" y2="0.6">
                <stop offset="0%" stop-color="#8a7550" stop-opacity="0.22" />
                <stop offset="28%" stop-color="#3f6830" stop-opacity="0.06" />
                <stop offset="72%" stop-color="#244320" stop-opacity="0.16" />
                <stop offset="100%" stop-color="#141615" stop-opacity="0.24" />
              </linearGradient>

              <filter id="coastal-glow" x="-10%" y="-10%" width="120%" height="120%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <!-- Halo suave costero sobre el mar satélite -->
            <g opacity="0.55" filter="url(#coastal-glow)">
              ${ALL_PATHS.map((d) => `<path d="${d}" fill="rgba(166, 178, 174, 0.42)" transform="translate(0, 12)" />`).join('')}
            </g>

            <!-- Capas de extrusión 3D (relieve físico elevado) -->
            <g>
              ${ALL_PATHS.map((d) => `<path d="${d}" fill="#2b3828" opacity="0.62" transform="translate(0, 7)" />`).join('')}
              ${ALL_PATHS.map((d) => `<path d="${d}" fill="#3d4e36" opacity="0.72" transform="translate(0, 4)" />`).join('')}
              ${ALL_PATHS.map((d) => `<path d="${d}" fill="#536846" opacity="0.82" transform="translate(0, 2)" />`).join('')}
            </g>

            <!-- Textura satelital real de relieve 3D enmascarada a LAC -->
            <g clip-path="url(#lac-land-clip)">
              <rect x="0" y="0" width="${VIEW_W}" height="${VIEW_H}" fill="#3f6830" />
              <image
                href="./assets/terrain/satellite-relief-tex.jpg"
                x="15"
                y="10"
                width="470"
                height="520"
                preserveAspectRatio="xMidYMid slice"
              />
              <rect x="0" y="0" width="${VIEW_W}" height="${VIEW_H}" fill="url(#lac-ridge-shade)" />
            </g>

            <!-- Borde superior luminoso que acentúa el volumen 3D -->
            <g fill="none" stroke="rgba(255, 255, 255, 0.48)" stroke-width="1.15">
              ${ALL_PATHS.map((d) => `<path d="${d}" />`).join('')}
            </g>

            <!-- Marcadores interactivos de comunidades -->
            <g class="map-markers-layer">
              ${markersMarkup}
            </g>
          </svg>
        </div>
      </div>

      ${atlasMarkup}
    `;

    // Listeners de marcadores en el mapa
    container.querySelectorAll('.map-marker').forEach((el) => {
      const id = el.getAttribute('data-community-id');
      el.addEventListener('click', () => onSelectCommunity(id));
      el.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          onSelectCommunity(id);
        }
      });
    });

    // Listeners del visor ATLAS
    const closeBtn = container.querySelector('#atlas-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', onCloseAtlas);

    const toggleAltBtn = container.querySelector('#atlas-toggle-alt-btn');
    if (toggleAltBtn) toggleAltBtn.addEventListener('click', onToggleAltAtlas);

    const openZoom = () => {
      if (!activeAtlasLayer) return;
      const src =
        useAltAtlasImage && activeAtlasLayer.altImage
          ? activeAtlasLayer.altImage
          : activeAtlasLayer.image;
      onOpenLightbox(activeAtlasLayer, src);
    };

    const zoomBtn = container.querySelector('#atlas-zoom-btn');
    if (zoomBtn) zoomBtn.addEventListener('click', openZoom);

    const sheetFrame = container.querySelector('#atlas-sheet-trigger');
    if (sheetFrame) sheetFrame.addEventListener('click', openZoom);
  }

  return { render };
})();
