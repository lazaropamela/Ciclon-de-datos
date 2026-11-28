/**
 * ==========================================================================
 * AMBIENTIA · SRC/APP.JS
 * Orquestador de la App / Dashboard (deslizamiento automático entre vistas 0, 1 y 2).
 * ==========================================================================
 */

(function () {
  const { COMMUNITIES, getById } = window.AMBIENTIA_DATA;
  const { getLayerByKey } = window.AMBIENTIA_ATLAS;
  const { rankMatches } = window.AMBIENTIA_ENGINE;

  const state = {
    step: 0, // 0 = Vista 1 (Inicio), 1 = Vista 2/3 (Mapa + Diagnóstico), 2 = Vista 4 (Coincidencias)
    selectedCommunityId: null,
    activeAtlasKey: null,
    useAltAtlasImage: false,
    activeLensId: 'balanced',
    activeMatchesTab: 'matches',
    is3D: true,
    zoom: 1,
    isAnalyzing: false,
    favorites: new Set(['ar-villa-yacanto']),
  };

  const els = {
    appTrack: document.getElementById('app-track'),
    btnVamos: document.getElementById('btn-vamos'),
    btnBackIntro: document.getElementById('btn-back-intro'),
    mapContainer: document.getElementById('map-relief-container'),
    panelContainer: document.getElementById('problem-panel-container'),
    matchesContainer: document.getElementById('matches-gallery-container'),
    communitySelect: document.getElementById('community-dropdown'),
    ctrl3D: document.getElementById('map-ctrl-3d'),
    ctrlZoomIn: document.getElementById('map-ctrl-zoom-in'),
    ctrlZoomOut: document.getElementById('map-ctrl-zoom-out'),
    ctrlReset: document.getElementById('map-ctrl-reset'),
    modalBackdrop: document.getElementById('app-modal-backdrop'),
    modalBody: document.getElementById('app-modal-body'),
    modalClose: document.getElementById('app-modal-close'),
  };

  function goToStep(stepIndex) {
    state.step = stepIndex;
    els.appTrack.setAttribute('data-step', String(stepIndex));
  }

  function populateDropdown() {
    els.communitySelect.innerHTML = [
      '<option value="">Selecciona tu comunidad...</option>',
      ...COMMUNITIES.map((c) => `<option value="${c.id}">${c.name} (${c.country})</option>`),
    ].join('');
  }

  function openModal(htmlContent) {
    els.modalBody.innerHTML = htmlContent;
    els.modalBackdrop.classList.remove('is-hidden');
  }

  function closeModal() {
    els.modalBackdrop.classList.add('is-hidden');
  }

  function downloadJSON(filename, data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function renderAll() {
    const selectedCommunity = state.selectedCommunityId
      ? getById(state.selectedCommunityId)
      : null;

    els.communitySelect.value = state.selectedCommunityId || '';
    els.ctrl3D.classList.toggle('is-active', state.is3D);

    // Mapa 3D + visor de láminas ATLAS
    window.AMBIENTIA_MAP_3D.render({
      container: els.mapContainer,
      communities: COMMUNITIES,
      selectedId: state.selectedCommunityId,
      is3D: state.is3D,
      zoom: state.zoom,
      activeAtlasLayer: state.activeAtlasKey ? getLayerByKey(state.activeAtlasKey) : null,
      useAltAtlasImage: state.useAltAtlasImage,
      onSelectCommunity: (id) => {
        state.selectedCommunityId = id;
        state.activeAtlasKey = null;
        state.useAltAtlasImage = false;
        renderAll();
      },
      onCloseAtlas: () => {
        state.activeAtlasKey = null;
        state.useAltAtlasImage = false;
        renderAll();
      },
      onToggleAltAtlas: () => {
        state.useAltAtlasImage = !state.useAltAtlasImage;
        renderAll();
      },
      onOpenLightbox: (layer, imgSrc) => {
        openModal(`
          <div style="padding-right: 40px;">
            <span class="atlas-id-tag">${layer.atlasId} · ${layer.columnName}</span>
            <h2 style="margin: 6px 0 12px; font-size: 1.25rem;">${layer.fullTitle}</h2>
          </div>
          <div style="background:#ffffff; border-radius: 14px; border: 1px solid var(--glass-border-subtle); padding: 8px;">
            <img src="${imgSrc}" alt="${layer.fullTitle}" style="width:100%; height:auto; border-radius:8px;" />
          </div>
        `);
      },
    });

    // Panel derecho (Vista 2 -> Vista 3)
    window.AMBIENTIA_PROBLEM_PANEL.render({
      container: els.panelContainer,
      community: selectedCommunity,
      activeAtlasKey: state.activeAtlasKey,
      isAnalyzing: state.isAnalyzing,
      onClearCommunity: () => {
        state.selectedCommunityId = null;
        state.activeAtlasKey = null;
        state.zoom = 1;
        renderAll();
      },
      onSelectAtlasLayer: (key) => {
        state.activeAtlasKey = key;
        state.useAltAtlasImage = false;
        renderAll();
      },
      onAnalyzeMatches: () => {
        if (!selectedCommunity || state.isAnalyzing) return;
        state.isAnalyzing = true;
        renderAll();
        window.setTimeout(() => {
          state.isAnalyzing = false;
          state.activeMatchesTab = 'matches';
          renderAll();
          goToStep(2);
        }, 380);
      },
    });

    // Vista 4 (Coincidencias)
    const matches = selectedCommunity
      ? rankMatches(selectedCommunity.id, COMMUNITIES, state.activeLensId)
      : [];

    window.AMBIENTIA_MATCHES.render({
      container: els.matchesContainer,
      origin: selectedCommunity,
      matches,
      activeLensId: state.activeLensId,
      activeTab: state.activeMatchesTab,
      favorites: state.favorites,
      onChangeLens: (lensId) => {
        state.activeLensId = lensId;
        renderAll();
      },
      onChangeTab: (tab) => {
        state.activeMatchesTab = tab;
        renderAll();
      },
      onToggleFavorite: (id) => {
        if (state.favorites.has(id)) state.favorites.delete(id);
        else state.favorites.add(id);
        renderAll();
      },
      onOpenComparison: (targetId) => {
        const match = matches.find((m) => m.target.id === targetId);
        if (!match) return;
        openModal(window.AMBIENTIA_MATCHES.buildComparisonModalHTML(match));
        const exportBtn = document.getElementById('export-match-json-btn');
        if (exportBtn) {
          exportBtn.addEventListener('click', () => {
            downloadJSON(`ambientia-${match.origin.id}-vs-${match.target.id}.json`, {
              origen: match.origin,
              comunidadGemela: match.target,
              similitud: match.score,
              cobertura: match.coverageCount,
              variables: match.breakdown,
            });
          });
        }
      },
      onBackToExplorer: () => goToStep(1),
    });
  }

  function bindEvents() {
    // Click en VAMOS -> desliza automáticamente a Vista 2
    els.btnVamos.addEventListener('click', () => goToStep(1));
    els.btnBackIntro.addEventListener('click', () => goToStep(0));

    els.communitySelect.addEventListener('change', (ev) => {
      state.selectedCommunityId = ev.target.value || null;
      state.activeAtlasKey = null;
      if (!state.selectedCommunityId) state.zoom = 1;
      renderAll();
    });

    els.ctrl3D.addEventListener('click', () => {
      state.is3D = !state.is3D;
      state.activeAtlasKey = null;
      renderAll();
    });

    els.ctrlZoomIn.addEventListener('click', () => {
      state.zoom = Math.min(2.1, Number((state.zoom + 0.22).toFixed(2)));
      renderAll();
    });

    els.ctrlZoomOut.addEventListener('click', () => {
      state.zoom = Math.max(0.85, Number((state.zoom - 0.22).toFixed(2)));
      renderAll();
    });

    els.ctrlReset.addEventListener('click', () => {
      state.zoom = 1;
      state.activeAtlasKey = null;
      renderAll();
    });

    els.modalClose.addEventListener('click', closeModal);
    els.modalBackdrop.addEventListener('click', (ev) => {
      if (ev.target === els.modalBackdrop) closeModal();
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') closeModal();
    });
  }

  populateDropdown();
  bindEvents();
  goToStep(0);
  renderAll();
})();
