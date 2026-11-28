/**
 * ==========================================================================
 * AMBIENTIA · SRC/COMPONENTS/PROBLEMPANEL.JS
 * Panel derecho exacto al boceto:
 * - Vista 2: "Selecciona tu comunidad y ...." + ilustración del barco (sin textos extra).
 * - Vista 3: "Problemas ambientales de tu comunidad..." + cajas de variables ATLAS
 *   (al hacer click cambia el mapa satélite por las fotos de ATLAS data.pdf)
 *   + bloque azul cobalto con "ANALIZANDO COINCIDENCIA".
 * ==========================================================================
 */

window.AMBIENTIA_PROBLEM_PANEL = (function () {
  const { LAYERS } = window.AMBIENTIA_ATLAS;
  const { formatValue } = window.AMBIENTIA_ENGINE;

  function render({
    container,
    community,
    activeAtlasKey,
    isAnalyzing,
    onClearCommunity,
    onSelectAtlasLayer,
    onAnalyzeMatches,
  }) {
    // ==================== VISTA 2: EXACTO AL BOCETO ====================
    if (!community) {
      container.innerHTML = `
        <div class="empty-selection-free">
          <h2 class="empty-selection-title">
            Selecciona tu comunidad y ....
          </h2>

          <svg class="sailboat-svg" viewBox="0 0 140 104" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M68 14L68 62L36 62L68 14Z" fill="#ffffff" stroke="#141615" stroke-width="2" stroke-linejoin="round" />
            <path d="M73 24L100 62L73 62L73 24Z" fill="#d5f346" stroke="#141615" stroke-width="2" stroke-linejoin="round" />
            <line x1="70" y1="11" x2="70" y2="68" stroke="#141615" stroke-width="2.2" stroke-linecap="round" />
            <path d="M28 68H112L101 82H39L28 68Z" fill="#141615" stroke="#141615" stroke-width="2" stroke-linejoin="round" />
            <line x1="40" y1="74" x2="100" y2="74" stroke="#ffffff" stroke-width="1.4" stroke-opacity="0.55" />
            <path d="M18 90C30 85 42 95 54 90C66 85 78 95 90 90C102 85 114 95 124 90" stroke="#787f7c" stroke-width="1.8" stroke-linecap="round" />
            <path d="M32 98C44 94 56 102 68 98C80 94 92 102 104 98" stroke="#787f7c" stroke-width="1.4" stroke-opacity="0.6" stroke-linecap="round" />
          </svg>
        </div>
      `;
      return;
    }

    // ==================== VISTA 3: PROBLEMAS AMBIENTALES + ATLAS + BOTÓN AZUL ====================
    const problemsMarkup = community.problems
      .map((p) => {
        const dotClass =
          p.severity === 'high' ? 'dot--coral' : p.severity === 'medium' ? 'dot--amber' : 'dot--lime';
        return `<span class="problem-tag"><span class="dot ${dotClass}"></span>${p.label}</span>`;
      })
      .join('');

    const layerValueMap = {
      temperature: formatValue('temperature', community.indicators.temperature),
      discharge: formatValue('discharge', community.indicators.discharge),
      precipitation: formatValue('precipitation', community.indicators.precipitation),
      catalog: '56 vars',
    };

    const atlasButtonsMarkup = LAYERS.map((layer) => {
      const isActive = activeAtlasKey === layer.key;
      const shortName = layer.key === 'temperature' ? 'temp.' : layer.shortLabel.toLowerCase();
      return `
        <button
          type="button"
          class="atlas-var-btn ${isActive ? 'is-active' : ''}"
          data-atlas-key="${layer.key}"
          title="Ver lámina ${layer.atlasId} en el mapa"
        >
          <span class="atlas-var-id">${layer.atlasId}</span>
          <span class="atlas-var-name">${shortName}</span>
          <span class="atlas-var-val">${layerValueMap[layer.key]}</span>
        </button>
      `;
    }).join('');

    container.innerHTML = `
      <article class="community-diagnosis-card" aria-label="Problemas ambientales de ${community.name}">
        <button
          type="button"
          class="diagnosis-close-float"
          id="clear-community-btn"
          title="Quitar selección"
          aria-label="Cerrar selección"
        >✕</button>

        <div class="diagnosis-card-top">
          <div class="diagnosis-eyebrow">${community.country} · ${community.basinName}</div>
          <h2 class="diagnosis-heading">Problemas ambientales de tu comunidad...</h2>
          <p class="diagnosis-community-sub">${community.name}</p>

          <div class="problems-list">${problemsMarkup}</div>

          <div class="atlas-triggers-grid">
            ${atlasButtonsMarkup}
          </div>
        </div>

        <div class="diagnosis-bridge-wrap">
          <button
            type="button"
            class="diagnosis-bridge-btn"
            id="bridge-analyze-btn"
            title="Ir a coincidencias"
            aria-label="Ir a coincidencias"
          >↓</button>
        </div>

        <div class="diagnosis-card-cobalt">
          <div class="cobalt-metrics-row">
            <div class="cobalt-metric">
              <span class="cobalt-metric-label">Elevación</span>
              <span class="cobalt-metric-value">${formatValue('elevation', community.indicators.elevation)}</span>
            </div>
            <div class="cobalt-metric">
              <span class="cobalt-metric-label">Bosque</span>
              <span class="cobalt-metric-value">${formatValue('forestCover', community.indicators.forestCover)}</span>
            </div>
            <div class="cobalt-metric">
              <span class="cobalt-metric-label">Urbano</span>
              <span class="cobalt-metric-value">${formatValue('urbanExtent', community.indicators.urbanExtent)}</span>
            </div>
          </div>

          <button type="button" class="btn-cobalt" id="analyze-matches-btn">
            <span>${isAnalyzing ? 'ANALIZANDO COINCIDENCIA...' : 'ANALIZANDO COINCIDENCIA'}</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </article>
    `;

    container.querySelector('#clear-community-btn').addEventListener('click', onClearCommunity);
    container.querySelector('#bridge-analyze-btn').addEventListener('click', onAnalyzeMatches);
    container.querySelector('#analyze-matches-btn').addEventListener('click', onAnalyzeMatches);

    container.querySelectorAll('.atlas-var-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-atlas-key');
        onSelectAtlasLayer(activeAtlasKey === key ? null : key);
      });
    });
  }

  return { render };
})();
