/**
 * ==========================================================================
 * AMBIENTIA · SRC/COMPONENTS/MATCHESGALLERY.JS
 * VISTA 4: Dashboard 100vh de coincidencias con otras comunidades.
 * ==========================================================================
 */

window.AMBIENTIA_MATCHES = (function () {
  const { formatValue } = window.AMBIENTIA_ENGINE;
  const { LENSES } = window.AMBIENTIA_DATA;

  function createTerrainThumbSVG(community) {
    const elev = community.indicators.elevation || 1200;
    const peakY = Math.max(22, Math.min(72, 84 - elev / 48));
    return `
      <svg class="match-card-photo" viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg-${community.id}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#dfe3e1" />
            <stop offset="100%" stop-color="#c6cdc9" />
          </linearGradient>
          <linearGradient id="mtn-a-${community.id}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#8a7550" />
            <stop offset="45%" stop-color="#4e753b" />
            <stop offset="100%" stop-color="#244320" />
          </linearGradient>
          <linearGradient id="mtn-b-${community.id}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#6f8e46" />
            <stop offset="100%" stop-color="#1d351a" />
          </linearGradient>
        </defs>
        <rect width="360" height="180" fill="url(#bg-${community.id})" />
        <path d="M-10 180 L90 ${peakY + 34} L178 ${peakY} L274 ${peakY + 42} L370 180 Z" fill="url(#mtn-a-${community.id})" />
        <path d="M178 ${peakY} L196 ${peakY + 26} L168 ${peakY + 36} L182 ${peakY + 58} L150 ${peakY + 82}" fill="none" stroke="#d5f346" stroke-width="2" stroke-opacity="0.72" />
        <path d="M-10 180 L65 ${peakY + 62} L152 ${peakY + 86} L245 ${peakY + 56} L370 112 L370 180 Z" fill="url(#mtn-b-${community.id})" opacity="0.88" />
      </svg>
    `;
  }

  function render({
    container,
    origin,
    matches,
    activeLensId,
    activeTab,
    favorites,
    onChangeLens,
    onChangeTab,
    onToggleFavorite,
    onOpenComparison,
    onBackToExplorer,
  }) {
    if (!origin) {
      container.innerHTML = '';
      return;
    }

    const lensMarkup = LENSES.map(
      (l) => `
        <button type="button" class="lens-pill-btn ${activeLensId === l.id ? 'is-active' : ''}" data-lens-id="${l.id}">
          ${l.label}
        </button>
      `
    ).join('');

    const cardsMarkup = matches
      .slice(0, 8)
      .map((m, idx) => {
        const isFav = favorites.has(m.target.id);
        const affinityDot = m.score >= 82 ? 'dot--lime' : m.score >= 70 ? 'dot--amber' : 'dot--coral';
        const affinityText = m.score >= 82 ? 'Alta afinidad' : m.score >= 70 ? 'Afinidad media' : 'Contraste';
        const sharedText = m.topShared.map((s) => `${s.shortLabel} (${s.similarity}%)`).join(' · ');
        const markerPos = Math.max(8, Math.min(92, m.score));

        return `
          <article class="match-card ${idx === 0 ? 'is-top-match' : ''}" data-match-id="${m.target.id}" tabindex="0" role="button">
            <div class="match-card-body">
              <div class="match-card-top">
                <div>
                  <div class="match-card-region">${m.target.country} · ${m.target.region}</div>
                  <h3 class="match-card-name">${m.target.name}</h3>
                </div>
                <button type="button" class="favorite-circle-btn ${isFav ? 'is-liked' : ''}" data-fav-id="${m.target.id}" aria-label="Guardar">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.1">
                    <path d="M12 21s-7-4.35-9.33-8.36C.7 9.25 2.4 5 6.3 5c2.1 0 3.6 1.15 4.7 2.5C12.1 6.15 13.6 5 15.7 5c3.9 0 5.6 4.25 3.63 7.64C19 16.65 12 21 12 21z" />
                  </svg>
                </button>
              </div>

              <div class="match-card-score-wrap">
                <span class="match-card-score">${m.score}</span><span class="match-card-score-unit">%</span>
              </div>

              <div class="match-card-meta-row">
                <span class="status-chip"><span class="dot ${affinityDot}"></span>${affinityText}</span>
                <span>${m.coverageCount} vars</span>
              </div>

              <div class="match-card-reasons">
                <span>${sharedText}</span>
                ${
                  m.missingItems.length > 0
                    ? `<span style="color: var(--accent-coral); font-weight: 700;">• ${m.missingItems.length} sin dato</span>`
                    : `<span style="color: var(--ink-muted);">${m.distanceKm.toLocaleString('es-AR')} km</span>`
                }
              </div>
            </div>

            <div class="match-card-visual">
              ${
                m.target.photo
                  ? `<img class="match-card-photo" src="${m.target.photo}" alt="${m.target.name}" loading="lazy" />`
                  : createTerrainThumbSVG(m.target)
              }
              <div class="match-card-spectrum">
                <div class="spectrum-labels">
                  <span>Clima</span>
                  <span>Cuenca</span>
                  <span>Urbano</span>
                </div>
                <div class="spectrum-bar">
                  <span class="spectrum-marker" style="left: ${markerPos}%"></span>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    const assumptionsMarkup = `
      <div class="assumptions-grid">
        <div class="assumption-card">
          <h4>1. Subcuenca vs. comunidad</h4>
          <p>Los valores físicos provienen de BasinATLAS v1.0 a escala de subcuenca; la realidad barrial puede variar internamente.</p>
        </div>
        <div class="assumption-card">
          <h4>2. Promedios históricos</h4>
          <p>Climatologías de referencia (1950–2000 / 1971–2000). No es pronóstico ni alerta temprana.</p>
        </div>
        <div class="assumption-card">
          <h4>3. Datos faltantes transparentes</h4>
          <p>Los valores nulos nunca se reemplazan por 0; se re-ponderan y se declaran en cada tarjeta.</p>
        </div>
        <div class="assumption-card">
          <h4>4. Fuentes abiertas (CC BY 4.0)</h4>
          <p>BasinATLAS / HydroATLAS v1.0 · GeoNames · GHSL (JRC).</p>
        </div>
      </div>
    `;

    container.innerHTML = `
      <header class="matches-header">
        <div class="matches-header-left">
          <button type="button" class="back-pill-subtle" id="change-origin-btn">↑ Volver al mapa</button>
          <h2 class="matches-title">Coincidencias · ${origin.name}</h2>
        </div>

        <div class="brand-inline brand-inline--glass">
          <span>AmbientIA</span>
        </div>
      </header>

      <div class="matches-toolbar">
        <div class="segmented-tabs" role="tablist">
          <button type="button" class="segmented-tab-btn ${activeTab === 'matches' ? 'is-active' : ''}" data-tab="matches">
            Comunidades (${matches.length})
          </button>
          <button type="button" class="segmented-tab-btn ${activeTab === 'assumptions' ? 'is-active' : ''}" data-tab="assumptions">
            Datos y Supuestos
          </button>
        </div>

        <div class="lens-filters">${lensMarkup}</div>
      </div>

      <div class="matches-scroll-area">
        ${activeTab === 'matches' ? `<div class="matches-cards-grid">${cardsMarkup}</div>` : assumptionsMarkup}
      </div>
    `;

    container.querySelector('#change-origin-btn').addEventListener('click', onBackToExplorer);
    container.querySelectorAll('[data-tab]').forEach((btn) =>
      btn.addEventListener('click', () => onChangeTab(btn.getAttribute('data-tab')))
    );
    container.querySelectorAll('[data-lens-id]').forEach((btn) =>
      btn.addEventListener('click', () => onChangeLens(btn.getAttribute('data-lens-id')))
    );
    container.querySelectorAll('[data-fav-id]').forEach((btn) =>
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onToggleFavorite(btn.getAttribute('data-fav-id'));
      })
    );
    container.querySelectorAll('[data-match-id]').forEach((card) => {
      const id = card.getAttribute('data-match-id');
      card.addEventListener('click', () => onOpenComparison(id));
    });
  }

  function buildComparisonModalHTML(match) {
    const rows = match.breakdown
      .map((item) => {
        const simLabel = item.missing ? 'Sin dato' : `${item.similarity}%`;
        const barWidth = item.missing ? 0 : item.similarity;
        return `
          <tr>
            <td>
              <strong>${item.label}</strong><br />
              <span style="font-family: var(--font-mono); font-size: 0.72rem; color: var(--ink-muted);">${item.atlasId} · ${item.column}</span>
            </td>
            <td>${formatValue(item.id, item.originVal)}</td>
            <td>${formatValue(item.id, item.targetVal)}</td>
            <td style="min-width: 140px;">
              <div style="display:flex; align-items:center; gap:8px;">
                <div class="compare-bar-track"><div class="compare-bar-fill" style="width:${barWidth}%"></div></div>
                <strong style="min-width:44px; text-align:right;">${simLabel}</strong>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    const missingBlock =
      match.missingItems.length > 0
        ? `
          <div class="missing-alert">
            <strong>Datos faltantes (${match.coverageCount}):</strong>
            ${match.missingItems
              .map(
                (it) =>
                  `${it.label} (${match.target.missingNotes[it.id] || match.origin.missingNotes[it.id] || 'Sin dato'})`
              )
              .join(' · ')}
          </div>
        `
        : '';

    return `
      <div class="compare-header">
        <div>
          <h2 style="margin: 0; font-size: 1.35rem;">${match.origin.name} ↔ ${match.target.name}</h2>
          <p style="margin: 4px 0 0; font-size: 0.84rem; color: var(--ink-secondary);">
            ${match.origin.country} vs. ${match.target.country} · ${match.coverageCount} variables
          </p>
        </div>
        <div class="compare-score-badge">${match.score}%</div>
      </div>

      <table class="compare-table">
        <thead>
          <tr>
            <th>Variable BasinATLAS / GHSL</th>
            <th>${match.origin.name}</th>
            <th>${match.target.name}</th>
            <th>Afinidad</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>

      ${missingBlock}

      <div style="display:flex; justify-content:flex-end; margin-top:16px;">
        <button type="button" class="btn-obsidian" id="export-match-json-btn">Descargar JSON</button>
      </div>
    `;
  }

  return { render, buildComparisonModalHTML };
})();
