/**
 * ==========================================================================
 * AMBIENTIA v2 · SRC/COMPONENTS/DIAGNOSISPANEL.JS
 * Paso 1 (Selecciona tu comunidad + barco + accesos rápidos) y
 * Paso 2 (Perfil de la comunidad: relato humano, problemas detectados,
 * botones rápidos de mapas, climograma SVG en modo Investigador y botón
 * azul "BUSCAR MATCHES (MODELO v2)").
 * ==========================================================================
 */

window.AMBIENTIA_DIAGNOSIS_PANEL = (function () {
  const { CARD_LAYER_KEYS, getLayerByKey } = window.AMBIENTIA_ATLAS;
  const { formatNumber, formatMetric, describeTerritory, deriveProblems } = window.AMBIENTIA_INSIGHTS;
  const MONTHS = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

  function buildClimogramSVG(monthly) {
    if (!monthly || !Array.isArray(monthly.pre_mm) || !Array.isArray(monthly.tmp_c)) return '';
    const pre = monthly.pre_mm;
    const tmp = monthly.tmp_c;
    const maxPre = Math.max(40, ...pre);
    const minTmp = Math.min(...tmp);
    const maxTmp = Math.max(minTmp + 2, ...tmp);

    const W = 380;
    const H = 84;
    const padL = 10;
    const padR = 10;
    const padT = 10;
    const padB = 16;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const step = plotW / 12;

    const bars = pre
      .map((val, i) => {
        const bh = Math.max(2, (val / maxPre) * plotH);
        const x = padL + i * step + 4;
        const y = padT + plotH - bh;
        return `
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(step - 8).toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="#1640f2" opacity="0.72" />
          <text x="${(x + (step - 8) / 2).toFixed(1)}" y="${H - 3}" text-anchor="middle" font-size="8.2" fill="#505754" font-weight="700">${MONTHS[i]}</text>
        `;
      })
      .join('');

    const linePoints = tmp
      .map((val, i) => {
        const x = padL + i * step + step / 2;
        const y = padT + plotH - ((val - minTmp) / (maxTmp - minTmp)) * (plotH - 8) - 4;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

    return `
      <div class="climogram-wrap">
        <div class="climogram-header">
          <span>Climograma mensual (BasinATLAS)</span>
          <span>Máx ${formatNumber(maxPre, 0)} mm · ${formatNumber(minTmp, 1)}–${formatNumber(maxTmp, 1)} °C</span>
        </div>
        <svg viewBox="0 0 ${W} ${H}" width="100%" height="84" xmlns="http://www.w3.org/2000/svg">
          ${bars}
          <polyline points="${linePoints}" fill="none" stroke="#df5649" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>
    `;
  }

  function render({
    container,
    community,
    readingMode,
    activeLayerKey,
    isAnalyzing,
    onSelectQuickCommunity,
    onClearCommunity,
    onSelectLayer,
    onAnalyzeMatches,
  }) {
    // ==================== PASO 1: SELECCIONA TU COMUNIDAD ====================
    if (!community) {
      container.innerHTML = `
        <div class="empty-selection-free">
          <span class="status-chip"><span class="dot dot--lime"></span>Paso 1 · Elige tu punto de partida</span>

          <h2 class="empty-selection-title">
            Selecciona tu comunidad y ....
          </h2>

          <svg class="sailboat-svg" viewBox="0 0 140 104" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M68 14L68 62L36 62L68 14Z" fill="#ffffff" stroke="#141615" stroke-width="2" stroke-linejoin="round" />
            <path d="M73 24L100 62L73 62L73 24Z" fill="#d5f346" stroke="#141615" stroke-width="2" stroke-linejoin="round" />
            <line x1="70" y1="11" x2="70" y2="68" stroke="#141615" stroke-width="2.2" stroke-linecap="round" />
            <path d="M28 68H112L101 82H39L28 68Z" fill="#141615" stroke="#141615" stroke-width="2" stroke-linejoin="round" />
            <line x1="40" y1="74" x2="100" y2="74" stroke="#ffffff" stroke-width="1.4" stroke-opacity="0.55" />
            <path d="M18 90C30 85 42 95 54 90C66 85 78 95 90 90C102 85 114 95 124 90" stroke="#767d7a" stroke-width="1.8" stroke-linecap="round" />
            <path d="M32 98C44 94 56 102 68 98C80 94 92 102 104 98" stroke="#767d7a" stroke-width="1.4" stroke-opacity="0.6" stroke-linecap="round" />
          </svg>

          <div class="quick-start-pills" aria-label="Ejemplos rápidos">
            <button type="button" class="quick-start-btn" data-quick-id="ar-3832594">Villa Yacanto · AR</button>
            <button type="button" class="quick-start-btn" data-quick-id="pe-3939459">Huancayo · PE</button>
            <button type="button" class="quick-start-btn" data-quick-id="pa-3713959">Bocas del Toro · PA</button>
          </div>
        </div>
      `;

      container.querySelectorAll('[data-quick-id]').forEach((btn) =>
        btn.addEventListener('click', () => onSelectQuickCommunity(btn.getAttribute('data-quick-id')))
      );
      return;
    }

    // ==================== PASO 2: CONSTRUIR Y CONOCER SU PERFIL ====================
    const raw = community.indicators_raw || {};
    const problems = deriveProblems(community);
    const problemsMarkup = problems
      .map((p) => {
        const dotClass =
          p.severity === 'high' ? 'dot--coral' : p.severity === 'medium' ? 'dot--amber' : 'dot--lime';
        return `<span class="problem-tag"><span class="dot ${dotClass}"></span>${p.label}</span>`;
      })
      .join('');

    const atlasButtonsMarkup = CARD_LAYER_KEYS.map((key) => {
      const layer = getLayerByKey(key);
      const isActive = activeLayerKey === key;
      const valText = layer.rawField
        ? formatMetric(raw[layer.rawField], layer.unit, key === 'discharge' ? 2 : 1)
        : `Clúster ${community.typology_v2?.cluster ?? '-'}`;
      return `
        <button type="button" class="atlas-var-btn ${isActive ? 'is-active' : ''}" data-card-layer="${key}">
          <span class="atlas-var-id">${layer.atlasId}</span>
          <span class="atlas-var-name">${layer.shortLabel}</span>
          <span class="atlas-var-val">${valText}</span>
        </button>
      `;
    }).join('');

    const researcherBlock =
      readingMode === 'investigador'
        ? `
          <div class="tech-drawer-inline">
            <div class="tech-meta-line">
              <span>HYBAS: ${community.hybas_id}</span>
              <span>GeoNames: ${community.geoname_id}</span>
              <span>Estabilidad: ${formatNumber((community.typology_v2?.spatial_stability || 0) * 100, 0)}% (${community.typology_v2?.confidence || ''})</span>
            </div>
            ${buildClimogramSVG(community.climate_monthly)}
            <div class="tech-mini-grid">
              <div class="tech-mini-cell"><span>Aridez P/PET</span><strong>${formatNumber(raw.indice_aridez_subcuenca, 2)}</strong></div>
              <div class="tech-mini-cell"><span>Pendiente</span><strong>${formatMetric(raw.pendiente_media_subcuenca_grados, '°', 1)}</strong></div>
              <div class="tech-mini-cell"><span>Huella hum.</span><strong>${formatNumber(raw.huella_humana_2009_subcuenca, 1)}</strong></div>
            </div>
          </div>
        `
        : '';

    container.innerHTML = `
      <article class="community-diagnosis-card" aria-label="Perfil ambiental de ${community.name}">
        <button type="button" class="diagnosis-close-float" id="clear-community-btn" title="Elegir otra comunidad">✕</button>

        <div class="diagnosis-card-top">
          <div class="diagnosis-eyebrow">Paso 2 · ${community.country} · ${community.climate_zone || 'LAC'}</div>
          <h2 class="diagnosis-heading">${community.name}</h2>
          <p class="diagnosis-story">${describeTerritory(community)}</p>

          <div class="problems-list">${problemsMarkup}</div>

          ${researcherBlock}

          <div class="atlas-triggers-grid" aria-label="Cambiar capa cartográfica del mapa">
            ${atlasButtonsMarkup}
          </div>
        </div>

        <div class="diagnosis-bridge-wrap">
          <button type="button" class="diagnosis-bridge-btn" id="bridge-analyze-btn" title="Buscar comunidades gemelas">↓</button>
        </div>

        <div class="diagnosis-card-cobalt">
          <div class="cobalt-metrics-row">
            <div>
              <span class="cobalt-metric-label">Lluvia anual</span>
              <span class="cobalt-metric-value">${formatMetric(raw.lluvia_anual_subcuenca_mm, 'mm', 0)}</span>
            </div>
            <div>
              <span class="cobalt-metric-label">Elevación</span>
              <span class="cobalt-metric-value">${formatMetric(raw.elevacion_media_subcuenca_m, 'm', 0)}</span>
            </div>
            <div>
              <span class="cobalt-metric-label">Bosque</span>
              <span class="cobalt-metric-value">${formatMetric(raw.bosque_2000_subcuenca_pct, '%', 0)}</span>
            </div>
          </div>

          <button type="button" class="btn-cobalt" id="analyze-matches-btn">
            <span>${isAnalyzing ? 'CALCULANDO MATCHES...' : '▶ ANALIZAR COINCIDENCIAS'}</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </article>
    `;

    container.querySelector('#clear-community-btn').addEventListener('click', onClearCommunity);
    container.querySelector('#bridge-analyze-btn').addEventListener('click', onAnalyzeMatches);
    container.querySelector('#analyze-matches-btn').addEventListener('click', onAnalyzeMatches);

    container.querySelectorAll('[data-card-layer]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-card-layer');
        onSelectLayer(activeLayerKey === key ? 'relief3d' : key);
      })
    );
  }

  return { render };
})();
