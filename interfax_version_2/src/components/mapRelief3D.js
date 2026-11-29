/**
 * ==========================================================================
 * AMBIENTIA v2 · SRC/COMPONENTS/MAPRELIEF3D.JS
 * Centro cartográfico interactivo:
 * 1. Mapa principal Relieve 3D con polígonos reales Natural Earth LAC +
 *    selector superior de múltiples mapas (ATLAS H01/H02/C02 + Clústeres v2
 *    + Incertidumbre v2).
 * 2. Mapa de Arcos de Coincidencias para Vista 4 (conecta la comunidad origen
 *    con todas sus gemelas internacionales en un clic).
 * ==========================================================================
 */

window.AMBIENTIA_MAP_3D = (function () {
  const REGION = { x: 575, y: 565, width: 935, height: 920 };
  const { MAP_LAYERS, getLayerByKey } = window.AMBIENTIA_ATLAS;

  function place(lat, lng) {
    return { x: (lng + 180) * 10, y: (90 - lat) * 10 };
  }

  function buildArcPath(origin, target) {
    const a = place(origin.lat, origin.lng);
    const b = place(target.lat, target.lng);
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const lift = Math.min(185, Math.max(42, dist * 0.24));
    const cx = mx + (b.y - a.y) * 0.08;
    const cy = my - lift;
    return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }

  function renderExplorerMap({
    container,
    landPaths,
    communities,
    selectedId,
    is3D,
    zoom,
    activeLayerKey,
    useAltAtlasImage,
    onSelectCommunity,
    onChangeLayer,
    onToggleAltAtlas,
    onOpenLightbox,
  }) {
    const selected = communities.find((c) => c.id === selectedId) || null;
    const activeLayer = activeLayerKey && activeLayerKey !== 'relief3d' ? getLayerByKey(activeLayerKey) : null;

    let tx = 0;
    let ty = 0;
    let effectiveZoom = zoom;
    const centerX = REGION.x + REGION.width / 2;
    const centerY = REGION.y + REGION.height / 2;

    if (selected) {
      const pt = place(selected.lat, selected.lng);
      effectiveZoom = Math.max(zoom, 1.3);
      tx = (centerX - pt.x) * 0.3;
      ty = (centerY - pt.y) * 0.3;
    }

    const pathsMarkup = (landPaths || []).map((d) => `<path d="${d}" fill-rule="evenodd" />`).join('');

    const markersMarkup = communities
      .map((c) => {
        const { x, y } = place(c.lat, c.lng);
        const isSel = c.id === selectedId;
        return `
          <g class="map-marker ${isSel ? 'is-selected' : ''}" data-community-id="${c.id}" tabindex="0" role="button" aria-label="${c.name}, ${c.country}">
            ${isSel ? `<circle class="map-marker-glow" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="36"></circle>` : ''}
            <circle class="map-marker-halo" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isSel ? 26 : 14}"></circle>
            <circle class="map-marker-core" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isSel ? 10.5 : 6.8}"></circle>
            ${isSel ? `<text class="map-marker-label" x="${(x + 20).toFixed(1)}" y="${(y + 6).toFixed(1)}">${c.name}</text>` : ''}
          </g>
        `;
      })
      .join('');

    const layerPillsMarkup = MAP_LAYERS.map(
      (layer) => `
        <button
          type="button"
          class="map-layer-pill ${(activeLayerKey || 'relief3d') === layer.key ? 'is-active' : ''}"
          data-map-layer="${layer.key}"
        >
          ${layer.pillLabel}
        </button>
      `
    ).join('');

    const overlayMarkup = activeLayer
      ? (() => {
          const imgSrc = useAltAtlasImage && activeLayer.altImage ? activeLayer.altImage : activeLayer.image;
          return `
            <div class="atlas-overlay-viewer" role="region" aria-label="${activeLayer.fullTitle}">
              <div class="atlas-viewer-header">
                <div>
                  <span class="atlas-id-tag">${activeLayer.atlasId} · ${activeLayer.columnName}</span>
                  <h3 class="atlas-viewer-title">${activeLayer.fullTitle}</h3>
                </div>
                <div class="atlas-viewer-actions">
                  ${
                    activeLayer.altImage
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
                <div class="atlas-sheet-frame" id="atlas-sheet-trigger" title="Clic para ampliar mapa">
                  <img class="atlas-sheet-img" src="${imgSrc}" alt="${activeLayer.fullTitle}" />
                </div>
                <div class="atlas-viewer-caption">
                  <span><strong>Fuente:</strong> ${activeLayer.source}</span>
                  <span><strong>Licencia:</strong> ${activeLayer.license}</span>
                </div>
              </div>
            </div>
          `;
        })()
      : '';

    const combinedTransform = `scale(${effectiveZoom.toFixed(2)}) translate(${(tx / 4.2).toFixed(1)}px, ${(ty / 4.2).toFixed(1)}px)`;

    container.innerHTML = `
      <div class="map-layer-bar" role="tablist" aria-label="Capas de mapas disponibles">
        ${layerPillsMarkup}
      </div>

      <div class="map-3d-viewport ${activeLayer ? 'is-dimmed' : ''}">
        <div class="map-3d-plane ${is3D ? 'is-3d' : ''}">
          <svg
            class="lac-relief-svg"
            viewBox="${REGION.x} ${REGION.y} ${REGION.width} ${REGION.height}"
            xmlns="http://www.w3.org/2000/svg"
            style="transform: ${combinedTransform}; transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);"
            role="img"
            aria-label="Mapa satelital en relieve 3D de América Latina y el Caribe"
          >
            <defs>
              <clipPath id="lac-explorer-clip">${pathsMarkup}</clipPath>
              <linearGradient id="lac-explorer-shade" x1="0" y1="0" x2="1" y2="0.65">
                <stop offset="0%" stop-color="#8a7550" stop-opacity="0.2" />
                <stop offset="35%" stop-color="#3f6830" stop-opacity="0.06" />
                <stop offset="78%" stop-color="#244320" stop-opacity="0.16" />
                <stop offset="100%" stop-color="#141615" stop-opacity="0.22" />
              </linearGradient>
            </defs>

            <g fill="#2b3828" opacity="0.58" transform="translate(0, 12)">${pathsMarkup}</g>
            <g fill="#3d4e36" opacity="0.7" transform="translate(0, 7)">${pathsMarkup}</g>
            <g fill="#536846" opacity="0.82" transform="translate(0, 3)">${pathsMarkup}</g>

            <g clip-path="url(#lac-explorer-clip)">
              <rect x="${REGION.x}" y="${REGION.y}" width="${REGION.width}" height="${REGION.height}" fill="#3f6830" />
              <image href="./assets/terrain/satellite-relief-tex.jpg" x="${REGION.x}" y="${REGION.y}" width="${REGION.width}" height="${REGION.height}" preserveAspectRatio="xMidYMid slice" />
              <rect x="${REGION.x}" y="${REGION.y}" width="${REGION.width}" height="${REGION.height}" fill="url(#lac-explorer-shade)" />
            </g>

            <g fill="none" stroke="rgba(255, 255, 255, 0.44)" stroke-width="1.4">${pathsMarkup}</g>
            <g class="map-markers-layer">${markersMarkup}</g>
          </svg>
        </div>
      </div>

      ${overlayMarkup}
    `;

    container.querySelectorAll('[data-map-layer]').forEach((btn) =>
      btn.addEventListener('click', () => onChangeLayer(btn.getAttribute('data-map-layer')))
    );

    container.querySelectorAll('.map-marker[data-community-id]').forEach((el) => {
      const id = el.getAttribute('data-community-id');
      el.addEventListener('click', () => onSelectCommunity(id));
      el.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          onSelectCommunity(id);
        }
      });
    });

    container.querySelector('#atlas-close-btn')?.addEventListener('click', () => onChangeLayer('relief3d'));
    container.querySelector('#atlas-toggle-alt-btn')?.addEventListener('click', onToggleAltAtlas);

    const openZoom = () => {
      if (!activeLayer) return;
      const src = useAltAtlasImage && activeLayer.altImage ? activeLayer.altImage : activeLayer.image;
      onOpenLightbox(activeLayer, src);
    };
    container.querySelector('#atlas-zoom-btn')?.addEventListener('click', openZoom);
    container.querySelector('#atlas-sheet-trigger')?.addEventListener('click', openZoom);
  }

  /**
   * Mapa interactivo de Arcos de Conexión en Vista 4 (muestra origen + todas las gemelas)
   */
  function renderMatchArcsMap({ container, landPaths, origin, matches, activeTargetId, onSelectMatch }) {
    if (!origin) return;
    const pathsMarkup = (landPaths || []).map((d) => `<path d="${d}" fill-rule="evenodd" />`).join('');
    const oPt = place(origin.lat, origin.lng);

    const arcsMarkup = matches
      .map((m) => {
        const isActive = Number(m.target_geoname_id) === Number(activeTargetId);
        return `<path class="map-arc-line ${isActive ? 'is-active' : ''}" d="${buildArcPath(origin, m)}" />`;
      })
      .join('');

    const targetsMarkup = matches
      .map((m) => {
        const tPt = place(m.lat, m.lng);
        const isActive = Number(m.target_geoname_id) === Number(activeTargetId);
        return `
          <g class="map-marker ${isActive ? 'is-match-active' : 'is-match'}" data-match-pin="${m.target_geoname_id}" tabindex="0" role="button" aria-label="Ver match ${m.target_name}">
            <circle class="map-marker-halo" cx="${tPt.x.toFixed(1)}" cy="${tPt.y.toFixed(1)}" r="${isActive ? 24 : 15}"></circle>
            <circle class="map-marker-core" cx="${tPt.x.toFixed(1)}" cy="${tPt.y.toFixed(1)}" r="${isActive ? 10 : 7}"></circle>
            ${
              isActive
                ? `<text class="map-marker-label" x="${(tPt.x + 18).toFixed(1)}" y="${(tPt.y + 6).toFixed(1)}">${m.target_name}</text>`
                : ''
            }
          </g>
        `;
      })
      .join('');

    container.innerHTML = `
      <svg class="match-arcs-svg" viewBox="${REGION.x} ${REGION.y} ${REGION.width} ${REGION.height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mapa de arcos entre ${origin.name} y sus comunidades gemelas">
        <defs>
          <clipPath id="lac-arcs-clip">${pathsMarkup}</clipPath>
        </defs>
        <g fill="#3d4e36" opacity="0.55" transform="translate(0, 7)">${pathsMarkup}</g>
        <g clip-path="url(#lac-arcs-clip)">
          <rect x="${REGION.x}" y="${REGION.y}" width="${REGION.width}" height="${REGION.height}" fill="#3f6830" />
          <image href="./assets/terrain/satellite-relief-tex.jpg" x="${REGION.x}" y="${REGION.y}" width="${REGION.width}" height="${REGION.height}" preserveAspectRatio="xMidYMid slice" />
        </g>
        <g fill="none" stroke="rgba(255, 255, 255, 0.45)" stroke-width="1.3">${pathsMarkup}</g>
        ${arcsMarkup}
        ${targetsMarkup}
        <g class="map-marker is-selected">
          <circle class="map-marker-glow" cx="${oPt.x.toFixed(1)}" cy="${oPt.y.toFixed(1)}" r="30"></circle>
          <circle class="map-marker-core" cx="${oPt.x.toFixed(1)}" cy="${oPt.y.toFixed(1)}" r="10"></circle>
          <text class="map-marker-label" x="${(oPt.x + 18).toFixed(1)}" y="${(oPt.y + 6).toFixed(1)}">${origin.name}</text>
        </g>
      </svg>
    `;

    container.querySelectorAll('[data-match-pin]').forEach((el) => {
      const id = Number(el.getAttribute('data-match-pin'));
      el.addEventListener('click', () => onSelectMatch(id));
    });
  }

  return { renderExplorerMap, renderMatchArcsMap };
})();
