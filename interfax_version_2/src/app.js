/**
 * ==========================================================================
 * AMBIENTIA v2 · SRC/APP.JS
 * Orquestador principal de `interfax_version_2`:
 * Carga el modelo real (`ambientia-v2.json`), soluciones, casos auditados,
 * 202 noticias ambientales y Natural Earth LAC, y coordina el recorrido
 * paso a paso con Molinerito.
 * ==========================================================================
 */

(function () {
  const state = {
    step: 0,                      // 0 = Bosque + Molinerito, 1 = Mapa + Perfil, 2 = Coincidencias + Explicación
    readingMode: 'comunidad',     // 'comunidad' | 'investigador'
    data: null,
    solutions: [],
    casos: [],
    news: [],
    landPaths: [],
    selectedCommunityId: '',
    activeLayerKey: 'relief3d',
    useAltAtlasImage: false,
    activeLens: 'balanceado',
    rankingPool: 'global',        // 'global' | 'byCountry'
    activeTargetId: null,
    detailTab: 'explain',         // 'explain' | 'evidence' | 'model'
    is3D: true,
    zoom: 1,
    isAnalyzing: false,
  };

  const els = {
    appTrack: document.getElementById('app-track'),
    statusToast: document.getElementById('status-toast'),
    introMascotSlot: document.getElementById('intro-molinerito-slot'),
    btnVamos: document.getElementById('btn-vamos'),
    btnBackIntro: document.getElementById('btn-back-intro'),
    explorerStepper: document.getElementById('explorer-stepper'),
    modeButtonsExplorer: document.querySelectorAll('#explorer-mode-switch [data-reading-mode]'),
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
    botLauncher: document.getElementById('molinerito-launcher'),
    botLauncherIcon: document.getElementById('molinerito-launcher-icon'),
    botDrawer: document.getElementById('molinerito-drawer'),
  };

  let botController;

  function setToast(msg = '') {
    els.statusToast.textContent = msg;
    els.statusToast.classList.toggle('is-hidden', !msg);
  }

  function getCommunitiesList() {
    if (!state.data?.communities) return [];
    return Object.values(state.data.communities).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }

  function getSelectedCommunity() {
    return state.data?.communities?.[state.selectedCommunityId] || null;
  }

  function getCurrentMatches() {
    if (!state.data || !state.selectedCommunityId) return [];
    const pool =
      state.rankingPool === 'byCountry'
        ? state.data.matches_best_by_country
        : state.data.matches_top5_global;
    return pool?.[state.selectedCommunityId]?.[state.activeLens] || [];
  }

  function getActiveMatch() {
    const list = getCurrentMatches();
    if (!list.length) return null;
    return list.find((m) => Number(m.target_geoname_id) === Number(state.activeTargetId)) || list[0];
  }

  function goToStep(stepIndex) {
    state.step = stepIndex;
    els.appTrack.setAttribute('data-step', String(stepIndex));
    if (botController) botController.setLauncherVisible(stepIndex >= 1);
  }

  function openModal(html) {
    els.modalBody.innerHTML = html;
    els.modalBackdrop.classList.remove('is-hidden');
  }

  function closeModal() {
    els.modalBackdrop.classList.add('is-hidden');
  }

  function downloadJSON(filename, payload) {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function updateExplorerStepper(hasCommunity) {
    els.explorerStepper.innerHTML = `
      <button type="button" class="step-pill ${!hasCommunity ? 'is-active' : 'is-done'}" data-step-jump="choose">
        <span class="step-num">${hasCommunity ? '✓' : '1'}</span>Elegir comunidad
      </button>
      <button type="button" class="step-pill ${hasCommunity ? 'is-active' : ''}" ${!hasCommunity ? 'disabled' : ''}>
        <span class="step-num">2</span>Perfil y mapas
      </button>
      <button type="button" class="step-pill" data-step-jump="matches" ${!hasCommunity ? 'disabled' : ''}>
        <span class="step-num">3</span>Matches y evidencia
      </button>
    `;
    els.explorerStepper.querySelector('[data-step-jump="choose"]')?.addEventListener('click', () => {
      state.selectedCommunityId = '';
      state.activeLayerKey = 'relief3d';
      state.zoom = 1;
      renderAll();
    });
    els.explorerStepper.querySelector('[data-step-jump="matches"]')?.addEventListener('click', () => {
      if (state.selectedCommunityId) goToStep(2);
    });
  }

  function renderAll() {
    const communities = getCommunitiesList();
    const selected = getSelectedCommunity();
    const matches = getCurrentMatches();
    const activeMatch = getActiveMatch();
    if (activeMatch) state.activeTargetId = activeMatch.target_geoname_id;

    els.communitySelect.value = state.selectedCommunityId;
    els.ctrl3D.classList.toggle('is-active', state.is3D);
    els.modeButtonsExplorer.forEach((btn) =>
      btn.classList.toggle('is-active', btn.getAttribute('data-reading-mode') === state.readingMode)
    );
    updateExplorerStepper(Boolean(selected));

    // 1. Mapa Multi-capa 3D en Paso 1 y 2
    window.AMBIENTIA_MAP_3D.renderExplorerMap({
      container: els.mapContainer,
      landPaths: state.landPaths,
      communities,
      selectedId: state.selectedCommunityId,
      is3D: state.is3D,
      zoom: state.zoom,
      activeLayerKey: state.activeLayerKey,
      useAltAtlasImage: state.useAltAtlasImage,
      onSelectCommunity: (id) => {
        state.selectedCommunityId = id;
        state.activeLayerKey = 'relief3d';
        state.activeTargetId = null;
        renderAll();
      },
      onChangeLayer: (key) => {
        state.activeLayerKey = key;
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
            <h2 style="margin: 6px 0 12px; font-size: 1.2rem;">${layer.fullTitle}</h2>
          </div>
          <div style="background:#ffffff; border-radius: 14px; border: 1px solid var(--glass-border-subtle); padding: 8px;">
            <img src="${imgSrc}" alt="${layer.fullTitle}" style="width:100%; height:auto; border-radius:8px;" />
          </div>
        `);
      },
    });

    // 2. Panel Derecho (Barco -> Perfil Ambiental)
    window.AMBIENTIA_DIAGNOSIS_PANEL.render({
      container: els.panelContainer,
      community: selected,
      readingMode: state.readingMode,
      activeLayerKey: state.activeLayerKey,
      isAnalyzing: state.isAnalyzing,
      onSelectQuickCommunity: (id) => {
        state.selectedCommunityId = id;
        state.activeLayerKey = 'relief3d';
        state.activeTargetId = null;
        renderAll();
      },
      onClearCommunity: () => {
        state.selectedCommunityId = '';
        state.activeLayerKey = 'relief3d';
        state.zoom = 1;
        renderAll();
      },
      onSelectLayer: (key) => {
        state.activeLayerKey = key;
        state.useAltAtlasImage = false;
        renderAll();
      },
      onAnalyzeMatches: () => {
        if (!selected || state.isAnalyzing) return;
        state.isAnalyzing = true;
        renderAll();
        window.setTimeout(() => {
          state.isAnalyzing = false;
          state.detailTab = 'explain';
          renderAll();
          goToStep(2);
        }, 320);
      },
    });

    // 3. Vista 4: Dashboard de Matches Fundamentados + Arcos + Noticias + Soluciones + Modelo
    window.AMBIENTIA_MATCHES_VIEW.render({
      container: els.matchesContainer,
      landPaths: state.landPaths,
      origin: selected,
      matches,
      activeTargetId: state.activeTargetId,
      allSolutions: state.solutions,
      allCasos: state.casos,
      allNews: state.news,
      methodInfo: state.data?.method,
      activeLens: state.activeLens,
      availableLenses: Object.keys(state.data?.lenses || { balanceado: true }),
      rankingPool: state.rankingPool,
      detailTab: state.detailTab,
      readingMode: state.readingMode,
      onSelectMatch: (targetId) => {
        state.activeTargetId = targetId;
        renderAll();
      },
      onChangeLens: (lensKey) => {
        state.activeLens = lensKey;
        state.activeTargetId = null;
        renderAll();
      },
      onChangeRankingPool: (pool) => {
        state.rankingPool = pool;
        state.activeTargetId = null;
        renderAll();
      },
      onChangeDetailTab: (tab) => {
        state.detailTab = tab;
        renderAll();
      },
      onChangeReadingMode: (mode) => {
        state.readingMode = mode;
        renderAll();
      },
      onOpenChartLightbox: (chart) => {
        openModal(`
          <div style="padding-right: 40px;">
            <span class="atlas-id-tag">Validación Estadística · Modelo AmbientIA v2</span>
            <h2 style="margin: 6px 0 12px; font-size: 1.2rem;">${chart.title}</h2>
          </div>
          <div style="background:#ffffff; border-radius: 14px; border: 1px solid var(--glass-border-subtle); padding: 10px;">
            <img src="${chart.image}" alt="${chart.title}" style="width:100%; height:auto; border-radius:8px;" />
          </div>
        `);
      },
      onBackToExplorer: () => goToStep(1),
      onBackToIntro: () => goToStep(0),
      onDownloadJSON: (matchObj) => {
        downloadJSON(`ambientia-${selected.id}-vs-${matchObj.target_geoname_id}.json`, {
          modelo: state.data?.schema_version,
          enfoque: state.activeLens,
          origen: selected,
          coincidencia: matchObj,
        });
      },
    });

    if (botController) botController.refresh();
  }

  async function initData() {
    setToast('Cargando modelo estadístico, mapas y evidencia abierta...');
    try {
      const [modelRes, mapRes, solRes, casosRes, newsRes] = await Promise.all([
        fetch('./data/ambientia-v2.json'),
        fetch('./assets/maps/natural-earth-lac.json'),
        fetch('./data/soluciones-casos.json').catch(() => null),
        fetch('./data/casos-verificados.json').catch(() => null),
        fetch('./data/noticias-ambientales.json').catch(() => null),
      ]);

      if (!modelRes.ok || !mapRes.ok) throw new Error('Error al cargar datos principales');

      state.data = await modelRes.json();
      const mapGeo = await mapRes.json();
      state.landPaths = Array.isArray(mapGeo.paths) ? mapGeo.paths : [];
      if (solRes && solRes.ok) state.solutions = await solRes.json();
      if (casosRes && casosRes.ok) state.casos = await casosRes.json();
      if (newsRes && newsRes.ok) state.news = await newsRes.json();

      const communities = getCommunitiesList();
      els.communitySelect.innerHTML = [
        '<option value="">Selecciona tu comunidad...</option>',
        ...communities.map((c) => `<option value="${c.id}">${c.name} (${c.country})</option>`),
      ].join('');

      setToast('');
      renderAll();
    } catch (err) {
      console.error(err);
      setToast('Ejecuta iniciar.cmd o "node server.js" y abre http://127.0.0.1:4190/');
    }
  }

  function bindEvents() {
    // Inyectar Molinerito animado en el bosque de bienvenida y en el botón flotante
    els.introMascotSlot.innerHTML = window.MOLINERITO_MASCOT.getSVG({
      className: 'molinerito-hero-avatar',
      waving: true,
    });
    els.botLauncherIcon.innerHTML = window.MOLINERITO_MASCOT.getSVG({
      className: 'molinerito-mini-icon',
      waving: false,
    });

    // Click en Molinerito en el inicio abre directamente su chat
    els.introMascotSlot.addEventListener('click', () => botController.open());

    els.btnVamos.addEventListener('click', () => goToStep(1));
    els.btnBackIntro.addEventListener('click', () => goToStep(0));

    els.modeButtonsExplorer.forEach((btn) =>
      btn.addEventListener('click', () => {
        state.readingMode = btn.getAttribute('data-reading-mode');
        renderAll();
      })
    );

    els.communitySelect.addEventListener('change', (ev) => {
      state.selectedCommunityId = ev.target.value || '';
      state.activeLayerKey = 'relief3d';
      state.activeTargetId = null;
      if (!state.selectedCommunityId) state.zoom = 1;
      renderAll();
    });

    els.ctrl3D.addEventListener('click', () => {
      state.is3D = !state.is3D;
      state.activeLayerKey = 'relief3d';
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
      state.activeLayerKey = 'relief3d';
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

  botController = window.MOLINERITO_BOT.create({
    launcherEl: els.botLauncher,
    drawerEl: els.botDrawer,
    getContext: () => ({
      community: getSelectedCommunity(),
      activeMatch: getActiveMatch(),
      solutions: state.solutions,
      casos: state.casos,
      news: state.news,
      method: state.data?.method,
      activeLens: state.activeLens,
      readingMode: state.readingMode,
    }),
  });

  bindEvents();
  goToStep(0);
  initData();
})();
