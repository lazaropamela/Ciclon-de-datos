/**
 * ==========================================================================
 * AMBIENTIA v2 · SRC/COMPONENTS/MATCHESVIEW.JS
 * PASO 3 (Comparar perfiles) y PASO 4 (Explicar el match):
 * - Izquierda: Mapa interactivo de Arcos de Conexión + Ranking clickable.
 * - Derecha: Explicación fundamentada (Por qué se parecen, En qué se diferencian,
 *   Pregunta clave para el intercambio, 13 variables del modelo Gower,
 *   Evidencia abierta: Soluciones + Casos + 202 Noticias reales, y Galería
 *   científica de validación del modelo para investigadores).
 * ==========================================================================
 */

window.AMBIENTIA_MATCHES_VIEW = (function () {
  const { LENS_LABELS, MODEL_CHARTS } = window.AMBIENTIA_ATLAS;
  const {
    formatNumber,
    formatMetric,
    explainMatchNarrative,
    matchEvidence,
    matchNews,
  } = window.AMBIENTIA_INSIGHTS;

  function render({
    container,
    landPaths,
    origin,
    matches,
    activeTargetId,
    allSolutions,
    allCasos,
    allNews,
    methodInfo,
    activeLens,
    availableLenses,
    rankingPool,
    detailTab,
    readingMode,
    onSelectMatch,
    onChangeLens,
    onChangeRankingPool,
    onChangeDetailTab,
    onChangeReadingMode,
    onOpenChartLightbox,
    onBackToExplorer,
    onBackToIntro,
    onDownloadJSON,
  }) {
    if (!origin) {
      container.innerHTML = '';
      return;
    }

    const activeMatch =
      matches.find((m) => Number(m.target_geoname_id) === Number(activeTargetId)) || matches[0] || null;
    const lensLabel = LENS_LABELS[activeLens] || activeLens;

    const lensPills = availableLenses
      .filter((k) => LENS_LABELS[k])
      .map(
        (k) => `
          <button type="button" class="lens-pill-btn ${activeLens === k ? 'is-active' : ''}" data-lens="${k}">
            ${LENS_LABELS[k]}
          </button>
        `
      )
      .join('');

    const rankListMarkup = matches
      .map((m, idx) => {
        const isSel = activeMatch && Number(m.target_geoname_id) === Number(activeMatch.target_geoname_id);
        return `
          <button type="button" class="match-list-card ${isSel ? 'is-selected' : ''}" data-select-match="${m.target_geoname_id}">
            <div class="match-list-left">
              <span class="match-list-rank">#${m.rank || idx + 1}</span>
              <div style="min-width:0;">
                <div class="match-list-name">${m.target_name}</div>
                <div class="match-list-meta">${m.target_country} · ${formatNumber(m.distance_km, 0)} km · ${m.coverage_n}/${m.coverage_total} vars</div>
              </div>
            </div>
            <div class="match-list-score">
              <strong>${formatNumber(m.score, 1)}</strong>
              <span>/100</span>
            </div>
          </button>
        `;
      })
      .join('');

    let rightPanelBody = '';
    if (activeMatch) {
      const narrative = explainMatchNarrative(origin, activeMatch, lensLabel);

      if (detailTab === 'explain') {
        const simItems = (activeMatch.top_similarities || [])
          .slice(0, 3)
          .map(
            (s) => `
              <div class="mini-kv">
                <span>${s.label}</span>
                <strong>${formatMetric(s.origin_val, s.unit, 1)} vs ${formatMetric(s.target_val, s.unit, 1)} (${formatNumber(s.similarity_pct, 0)}%)</strong>
              </div>
            `
          )
          .join('');

        const diffItems = (activeMatch.top_differences || [])
          .slice(0, 3)
          .map(
            (d) => `
              <div class="mini-kv">
                <span>${d.label}</span>
                <strong>${formatMetric(d.origin_val, d.unit, 1)} vs ${formatMetric(d.target_val, d.unit, 1)} (${formatNumber(d.similarity_pct, 0)}%)</strong>
              </div>
            `
          )
          .join('');

        const rows = (activeMatch.breakdown || [])
          .map((row) => {
            const pct = Number.isFinite(row.similarity_pct) ? Math.round(row.similarity_pct) : 0;
            return `
              <tr>
                <td>
                  <strong>${row.label}</strong>
                  ${
                    readingMode === 'investigador'
                      ? `<br><span style="font-family:var(--font-mono); font-size:0.65rem; color:var(--ink-muted);">${row.variable} · peso ${(row.weight * 100).toFixed(0)}%</span>`
                      : ''
                  }
                </td>
                <td>${formatMetric(row.origin_val, row.unit, 2)}</td>
                <td>${formatMetric(row.target_val, row.unit, 2)}</td>
                <td>
                  <div style="display:flex; align-items:center; gap:7px;">
                    <div class="compare-bar-track"><div class="compare-bar-fill" style="width:${pct}%"></div></div>
                    <strong>${pct}%</strong>
                  </div>
                </td>
              </tr>
            `;
          })
          .join('');

        rightPanelBody = `
          ${
            activeMatch.is_fragile
              ? `<div class="fragile-notice">Aviso de cautela: este match es sensible a cambios de pesos (simulación Dirichlet). Conviene contrastar cada variable antes de extrapolar medidas.</div>`
              : ''
          }

          <div class="explain-pair-grid">
            <article class="explain-card">
              <span class="status-chip"><span class="dot dot--lime"></span>Por qué se parecen</span>
              <h4>Afinidades territoriales verificadas</h4>
              <p>${narrative.similarityText}</p>
              <div class="mini-kv-list">${simItems}</div>
            </article>

            <article class="explain-card">
              <span class="status-chip"><span class="dot dot--coral"></span>Qué las diferencia</span>
              <h4>Contrastes que importan</h4>
              <p>${narrative.diffText}</p>
              <div class="mini-kv-list">${diffItems}</div>
            </article>
          </div>

          <article class="explain-card explain-card--question">
            <span class="status-chip"><span class="dot dot--cobalt"></span>Pregunta que abre este match</span>
            <h4>¿Qué podemos investigar o conversar entre ambas comunidades?</h4>
            <p>${narrative.exchangeQuestion}</p>
            <p style="font-size:0.74rem; color:var(--ink-secondary);"><strong>Criterio de adaptación:</strong> ${narrative.adaptabilityTip}</p>
          </article>

          <div>
            <h4 class="evidence-section-title">Desglose de variables del modelo estadístico (${activeMatch.coverage_n}/${activeMatch.coverage_total})</h4>
            <p style="margin:4px 0 8px; font-size:0.74rem; color:var(--ink-secondary);">
              ${
                readingMode === 'investigador'
                  ? `Incertidumbre Dirichlet: ±${formatNumber(activeMatch.score_sd_dirichlet, 2)} · Percentil: P${formatNumber(activeMatch.percentile, 1)} · Estabilidad Top-5: ${formatNumber(activeMatch.stability_top5_pct, 1)}% · Clúster destino: ${activeMatch.target_typology_v2}`
                  : 'Compara los valores reales de cada subcuenca (BasinATLAS v1.0 · GeoNames). Si faltara un dato, se excluye sin inventar ceros.'
              }
            </p>
            <table class="compare-table">
              <thead>
                <tr>
                  <th>Variable ambiental</th>
                  <th>${origin.name}</th>
                  <th>${activeMatch.target_name}</th>
                  <th>Afinidad</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        `;
      } else if (detailTab === 'evidence') {
        const { solutions, casos } = matchEvidence(origin, allSolutions, allCasos);
        const news = matchNews(origin, activeMatch, allNews);

        rightPanelBody = `
          <h4 class="evidence-section-title"><span class="dot dot--lime"></span>Soluciones transferibles en territorios compatibles</h4>
          <p style="margin:0; font-size:0.76rem; color:var(--ink-secondary);">
            Experiencias documentadas en América Latina filtradas según la altitud, precipitación y amenazas de <strong>${origin.name}</strong>.
          </p>
          <div class="evidence-grid">
            ${solutions
              .map(
                (s) => `
                  <article class="evidence-card">
                    <span class="status-chip">${s.localidad} (${s.pais_iso2}) · ${s.etiqueta_amenaza}</span>
                    <h5>${s.categoria_solucion}</h5>
                    <p><strong>Qué hicieron:</strong> ${s.solucion_aplicada}</p>
                    <p><strong>Condición clave:</strong> ${s.criterios_transferibilidad?.condicion_clave || ''}</p>
                    <p style="font-size:0.69rem; color:var(--ink-muted);"><strong>Fuente:</strong> ${s.fuente_referencia}</p>
                  </article>
                `
              )
              .join('')}
          </div>

          <h4 class="evidence-section-title"><span class="dot dot--cobalt"></span>Casos institucionales auditados (evidencia abierta)</h4>
          <div class="evidence-grid">
            ${casos
              .map(
                (c) => `
                  <article class="evidence-card">
                    <span class="status-chip">${c.ciudad}, ${c.pais} · ${c.tema}</span>
                    <h5>${c.titulo}</h5>
                    <p><strong>Problema:</strong> ${c.problema}</p>
                    <p><strong>Acción:</strong> ${c.accion}</p>
                    <p style="font-size:0.69rem; color:var(--ink-muted);"><strong>Actor:</strong> ${c.actor}</p>
                  </article>
                `
              )
              .join('')}
          </div>

          <h4 class="evidence-section-title"><span class="dot dot--coral"></span>Noticias ambientales recolectadas (${allNews.length} en base)</h4>
          <div class="evidence-grid">
            ${news
              .map(
                (n) => `
                  <a class="news-item" href="${n.enlace}" target="_blank" rel="noopener noreferrer">
                    <span class="news-item-title">${n.titular}</span>
                    <span class="news-item-meta">${n.pais} · ${n.localidad_vinculada || n.provincia || ''} · Tema: ${n.amenaza}</span>
                  </a>
                `
              )
              .join('')}
          </div>
        `;
      } else {
        rightPanelBody = `
          <div class="explain-card">
            <span class="status-chip"><span class="dot dot--cobalt"></span>Rigor Estadístico · Modelo AmbientIA v2</span>
            <h4>32.854 comunidades · 16.904 subcuencas · 48 países y territorios de LAC</h4>
            <p><strong>Método:</strong> ${methodInfo?.similarity || ''}</p>
            <p><strong>Incertidumbre:</strong> ${methodInfo?.uncertainty || ''} · Frente a una línea base por latitud, reduce el error mediano en <strong>-75% temperatura</strong>, <strong>-81% precipitación</strong> y <strong>-80% elevación</strong>.</p>
            <p><strong>Política de nulos y límites:</strong> ${methodInfo?.null_policy || ''} · ${(methodInfo?.assumptions || []).join(' ')}</p>
          </div>

          <h4 class="evidence-section-title">Gráficos y mapas reales de validación (clic para ampliar)</h4>
          <div class="model-charts-grid">
            ${MODEL_CHARTS.map(
              (ch, i) => `
                <article class="model-chart-card" data-chart-idx="${i}">
                  <img src="${ch.image}" alt="${ch.title}" loading="lazy" />
                  <span>${ch.title}</span>
                </article>
              `
            ).join('')}
          </div>
        `;
      }
    }

    container.innerHTML = `
      <header class="matches-topbar">
        <div class="matches-topbar-left">
          <button type="button" class="back-pill-subtle" id="matches-back-explorer">↑ Volver al mapa</button>
          <div class="game-stepper" aria-label="Progreso">
            <button type="button" class="step-pill is-done" id="step-go-intro"><span class="step-num">✓</span>Inicio</button>
            <button type="button" class="step-pill is-done" id="step-go-profile"><span class="step-num">2</span>Perfil</button>
            <button type="button" class="step-pill is-active"><span class="step-num">4</span>Explicar Match</button>
          </div>
        </div>

        <div class="matches-topbar-right">
          <div class="mode-switch" role="group" aria-label="Nivel de lectura">
            <button type="button" class="mode-switch-btn ${readingMode === 'comunidad' ? 'is-active' : ''}" data-match-mode="comunidad">Comunidad</button>
            <button type="button" class="mode-switch-btn ${readingMode === 'investigador' ? 'is-active' : ''}" data-match-mode="investigador">Investigador</button>
          </div>
          <div class="brand-inline brand-inline--glass"><span>AmbientIA</span></div>
        </div>
      </header>

      <div class="matches-toolbar">
        <div class="segmented-tabs">
          <button type="button" class="segmented-tab-btn ${rankingPool === 'global' ? 'is-active' : ''}" data-pool="global">Top 5 Global</button>
          <button type="button" class="segmented-tab-btn ${rankingPool === 'byCountry' ? 'is-active' : ''}" data-pool="byCountry">Mejor por País</button>
        </div>
        <div class="lens-filters" aria-label="Enfoque del modelo estadístico">${lensPills}</div>
      </div>

      <div class="matches-split-grid">
        <!-- Izquierda: Mapa de arcos de conexión + Ranking -->
        <div class="matches-left-col">
          <div class="match-arcs-map-card">
            <span class="match-map-badge">Mapa de conexiones · ${origin.name} → ${matches.length} gemelas</span>
            <div class="match-arcs-svg-wrap" id="match-arcs-map-host"></div>
          </div>
          <div class="match-rank-list" aria-label="Ranking de comunidades gemelas">
            ${rankListMarkup}
          </div>
        </div>

        <!-- Derecha: Explicación fundamentada del match seleccionado -->
        <div class="matches-right-col">
          ${
            activeMatch
              ? `
                <div class="match-detail-header">
                  <div>
                    <span class="atlas-id-tag">Enfoque ${lensLabel} · ${formatNumber(activeMatch.distance_km, 0)} km · ${activeMatch.coverage_n}/${activeMatch.coverage_total} variables</span>
                    <h2 class="match-detail-title">${origin.name} (${origin.country}) ↔ ${activeMatch.target_name} (${activeMatch.target_country})</h2>
                  </div>
                  <span class="match-detail-score-pill">${formatNumber(activeMatch.score, 1)}/100</span>
                </div>

                <div class="detail-subtabs" role="tablist">
                  <button type="button" class="detail-subtab-btn ${detailTab === 'explain' ? 'is-active' : ''}" data-detail-tab="explain">Explicación y Preguntas</button>
                  <button type="button" class="detail-subtab-btn ${detailTab === 'evidence' ? 'is-active' : ''}" data-detail-tab="evidence">Soluciones y Noticias</button>
                  <button type="button" class="detail-subtab-btn ${detailTab === 'model' ? 'is-active' : ''}" data-detail-tab="model">Validación del Modelo</button>
                </div>

                <div class="match-detail-scroll">
                  ${rightPanelBody}

                  <div class="detail-footer-bar no-print">
                    <span style="font-size:0.71rem; color:var(--ink-muted);">Datos abiertos: BasinATLAS v1.0 · GeoNames · Natural Earth · Evidencia CoAfina (CC BY 4.0)</span>
                    <div style="display:flex; gap:7px;">
                      <button type="button" class="btn-glass-sm" id="btn-print-report">Imprimir / PDF</button>
                      <button type="button" class="btn-obsidian" id="btn-export-json">Descargar JSON</button>
                    </div>
                  </div>
                </div>
              `
              : ''
          }
        </div>
      </div>
    `;

    // Renderizar mapa interactivo de arcos
    const mapHost = container.querySelector('#match-arcs-map-host');
    if (mapHost && activeMatch) {
      window.AMBIENTIA_MAP_3D.renderMatchArcsMap({
        container: mapHost,
        landPaths,
        origin,
        matches,
        activeTargetId: activeMatch.target_geoname_id,
        onSelectMatch,
      });
    }

    container.querySelector('#matches-back-explorer').addEventListener('click', onBackToExplorer);
    container.querySelector('#step-go-intro')?.addEventListener('click', onBackToIntro);
    container.querySelector('#step-go-profile')?.addEventListener('click', onBackToExplorer);

    container.querySelectorAll('[data-match-mode]').forEach((btn) =>
      btn.addEventListener('click', () => onChangeReadingMode(btn.getAttribute('data-match-mode')))
    );
    container.querySelectorAll('[data-pool]').forEach((btn) =>
      btn.addEventListener('click', () => onChangeRankingPool(btn.getAttribute('data-pool')))
    );
    container.querySelectorAll('[data-lens]').forEach((btn) =>
      btn.addEventListener('click', () => onChangeLens(btn.getAttribute('data-lens')))
    );
    container.querySelectorAll('[data-select-match]').forEach((btn) =>
      btn.addEventListener('click', () => onSelectMatch(Number(btn.getAttribute('data-select-match'))))
    );
    container.querySelectorAll('[data-detail-tab]').forEach((btn) =>
      btn.addEventListener('click', () => onChangeDetailTab(btn.getAttribute('data-detail-tab')))
    );
    container.querySelectorAll('[data-chart-idx]').forEach((card) =>
      card.addEventListener('click', () => {
        const ch = MODEL_CHARTS[Number(card.getAttribute('data-chart-idx'))];
        if (ch) onOpenChartLightbox(ch);
      })
    );
    container.querySelector('#btn-print-report')?.addEventListener('click', () => window.print());
    container.querySelector('#btn-export-json')?.addEventListener('click', () => {
      if (activeMatch) onDownloadJSON(activeMatch);
    });
  }

  return { render };
})();
