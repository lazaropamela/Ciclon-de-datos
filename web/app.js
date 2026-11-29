(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const refs = Object.fromEntries([
    'hero-select', 'hero-search', 'hero-map', 'origin-select', 'lens-select',
    'lens-control', 'workspace-search', 'workspace-back', 'workspace-heading',
    'workspace-grid', 'workspace-panel', 'workspace-map', 'workspace-map-title',
    'view-tabs', 'tab-results', 'tab-map', 'status', 'sources', 'sources-content',
    'guide', 'guide-content', 'hero', 'hero-heading', 'explorer', 'explorer-link',
    'workspace-footer', 'workspace-map-instruction', 'skip-link',
  ].map((id) => [id, byId(id)]));
  const get = (id) => refs[id];
  const lensLabels = {
    balanceado: 'Balanceado',
    climatico: 'Clima',
    hidrologico: 'Agua',
    presion_humana: 'Presión humana',
    costero_manglar: 'Costa y manglar',
  };
  const state = {
    data: null, originId: '', lens: 'balanceado', view: 'profile',
    targetKey: '', mobile: 'results', loading: false,
  };
  const precise = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 });
  const scoreFormat = new Intl.NumberFormat('es-PE', {
    minimumFractionDigits: 1, maximumFractionDigits: 1,
  });
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
  const number = (value, formatter = precise) => Number.isFinite(value)
    ? formatter.formatToParts(value).map(({ type, value: part }) =>
      type === 'group' ? '.' : type === 'decimal' ? ',' : part).join('')
    : 'Sin dato';
  // The display uses Spanish decimal commas and dots for thousands.
  const metric = (value, unit) => Number.isFinite(value) ? `${number(value)} ${escape(unit)}` : 'Sin dato';
  const score = (value) => Number.isFinite(value) ? `${number(value, scoreFormat)}/100` : 'Sin dato';
  const origin = () => state.data?.communities[state.originId];
  const targetKey = (match) => `target-${match.target_geoname_id}`;
  const matches = () => state.data?.matches_top5_global[state.originId]?.[state.lens] ?? [];
  const target = () => matches().find((match) => targetKey(match) === state.targetKey);
  const localeName = (c) => `${escape(c.name)}, ${escape(c.country)}`;
  const targetName = (m) => `${escape(m.target_name)}, ${escape(m.target_country)}`;
  let screen = 'home';

  let heroMap;
  let workspaceMap;
  let mapWarning = false;
  function setStatus(message = '', retry = false) {
    const status = get('status');
    status.hidden = !message;
    status.innerHTML = message
      ? `<span>${escape(message)}</span>${retry ? ' <button class="button secondary" type="button" data-retry>Reintentar</button>' : ''}`
      : '';
  }

  function screenFromLocation() {
    return location.hash === '#explorer' ? 'explorer' : 'home';
  }

  function showScreen(next, moveFocus = true) {
    screen = next;
    const exploring = screen === 'explorer';
    document.body.dataset.screen = screen;
    get('hero').hidden = exploring;
    get('explorer').hidden = !exploring;
    get('workspace-footer').hidden = !exploring;
    const brand = document.querySelector('.brand');
    if (exploring) {
      brand.removeAttribute('aria-current');
      get('explorer-link').setAttribute('aria-current', 'page');
    } else {
      brand.setAttribute('aria-current', 'page');
      get('explorer-link').removeAttribute('aria-current');
    }
    const heading = get(exploring ? 'workspace-heading' : 'hero-heading');
    get('skip-link').href = `#${heading.id}`;
    if (moveFocus) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      heading.focus({ preventScroll: true });
    }
  }

  function navigate(next) {
    if (screenFromLocation() !== next) {
      const url = new URL(location.href);
      url.hash = next === 'explorer' ? '#explorer' : '';
      history.pushState(null, '', url);
    }
    showScreen(next);
  }

  function syncScreen() {
    const next = screenFromLocation();
    if (screen !== next) showScreen(next);
  }

  function chooseOrigin(id, scroll = false) {
    state.originId = state.data?.communities[id] ? id : '';
    state.targetKey = '';
    state.view = 'profile';
    state.lens = 'balanceado';
    state.mobile = 'results';
    render();
    if (scroll) navigate('explorer');
  }

  function runSearch(select) {
    if (!origin()) {
      select.setCustomValidity('Elige una comunidad para ver las coincidencias.');
      select.reportValidity();
      select.focus();
      return;
    }
    state.view = 'results';
    state.targetKey = targetKey(matches()[0] ?? {});
    state.mobile = 'results';
    render();
    navigate('explorer');
  }

  function openComparison(id) {
    if (!matches().some((item) => targetKey(item) === id)) return;
    state.targetKey = id;
    state.view = 'compare';
    render();
    navigate('explorer');
  }

  function setTab(name) {
    state.mobile = name;
    const grid = get('workspace-grid');
    grid.dataset.mobile = name;
    for (const key of ['results', 'map']) {
      const button = get(`tab-${key}`);
      button.setAttribute('aria-pressed', String(key === name));
      if (button.getAttribute('role') === 'tab') {
        button.setAttribute('aria-selected', String(key === name));
      }
    }
  }

  const originPoint = (c) => ({
    id: c.id, name: c.name, country: c.country, lat: c.lat, lng: c.lng, kind: 'origin',
  });
  function showMaps() {
    if (!state.data) return;
    const selected = origin();
    const active = target();
    if (!window.AmbientiaMap) {
      if (!mapWarning) {
        mapWarning = true;
        for (const id of ['hero-map', 'workspace-map']) {
          get(id).innerHTML = '<p class="empty-state">El mapa no está disponible. Puedes seguir usando el selector y las coincidencias.</p>';
        }
      }
      return;
    }
    const points = Object.values(state.data.communities).map(originPoint);
    heroMap ??= window.AmbientiaMap.create(get('hero-map'), {
      label: 'Mapa de comunidades de América Latina y el Caribe',
      onSelect: (id) => chooseOrigin(id, true),
    });
    workspaceMap ??= window.AmbientiaMap.create(get('workspace-map'), {
      label: 'Mapa del explorador de AmbientIA',
      onSelect: (id) => {
        if (id.startsWith('target-')) openComparison(id);
        else if (id !== state.originId || state.view === 'profile') chooseOrigin(id);
      },
    });
    heroMap.set(points, { selectedId: state.originId, focus: 'region' });
    if (!selected || state.view === 'profile') {
      workspaceMap.set(points, { selectedId: selected?.id, focus: 'region' });
      return;
    }
    const visibleMatches = state.view === 'results' ? matches() : active ? [active] : [];
    const candidates = visibleMatches.map((match) => ({
      id: targetKey(match), name: match.target_name, country: match.target_country,
      lat: match.lat, lng: match.lng, kind: targetKey(match) === state.targetKey ? 'target' : 'candidate',
    }));
    workspaceMap.set([originPoint(selected), ...candidates], {
      selectedId: selected.id, targetId: state.targetKey,
      focus: state.view === 'results' ? 'results' : active ? 'pair' : 'origin',
    });
  }

  function profileMarkup(c) {
    if (!c) return `<div class="empty-state">
      <span class="panel-eyebrow">Perfil territorial</span>
      <h2 class="panel-title">Elige una comunidad</h2>
      <p>Consulta el clima, el relieve y el agua de su subcuenca.</p>
      ${state.data ? `<div class="empty-examples">
        <p>Prueba con un ejemplo</p>
        <div class="empty-example-actions">
          ${['pe-3939459', 'ar-3832594'].filter((id) => state.data.communities[id]).map((id) =>
            `<button class="button secondary" type="button" data-example="${id}">${escape(state.data.communities[id].name)}</button>`).join('')}
        </div>
      </div>` : ''}
    </div>`;
    const fields = [
      ['Precipitación anual', 'lluvia_anual_subcuenca_mm', 'mm/año'],
      ['Elevación media', 'elevacion_media_subcuenca_m', 'm s.n.m.'],
      ['Temperatura media anual', 'temp_media_anual_subcuenca_c', '°C'],
    ];
    return `<h2 class="panel-title">${localeName(c)}</h2>
      <p class="panel-meta">Perfil de la subcuenca</p>
      <dl class="metric-list">${fields.map(([label, key, unit]) => `
        <div class="metric-row"><dt>${label}</dt><dd>${metric(c.indicators_raw?.[key], unit)}</dd></div>
      `).join('')}</dl>
      <p class="source-note">Los indicadores describen la subcuenca.<br>BasinATLAS v1.0 · GeoNames</p>`;
  }

  function resultsMarkup() {
    const rows = matches();
    if (!rows.length) return '<div class="empty-state"><h2 class="panel-title">Sin coincidencias</h2><p>Prueba con otro enfoque o comunidad.</p></div>';
    return `<h2 class="panel-title">${rows.length} coincidencias en otros países</h2>
      <ol class="results-list">${rows.map((m) => {
        const key = targetKey(m);
        return `<li class="match-row${key === state.targetKey ? ' is-active' : ''}">
          <button type="button" class="match-button" data-match="${escape(key)}" aria-label="Comparar con ${targetName(m)}">
            <span class="match-label"><strong class="match-name">${escape(m.target_name)}</strong>
            <span class="match-country"> · ${escape(m.target_country)}</span></span>
            <span class="match-score">${score(m.score)}</span>
          </button>
          ${key === state.targetKey ? `<div class="panel-action"><button type="button" class="button primary" data-match="${escape(key)}">Comparar con ${escape(m.target_name)}</button></div>` : ''}
        </li>`;
      }).join('')}</ol>
      <p class="source-note">Puntaje de similitud con el enfoque ${escape(lensLabels[state.lens].toLowerCase())}.</p>`;
  }

  function insightMarkup(heading, row, c, m) {
    if (!row) return '';
    return `<section class="insight"><span class="panel-eyebrow">${heading}</span>
      <h3>${escape(row.label)}</h3>
      <dl class="pair-values">
        <div><dt>${escape(c.name)}</dt><dd>${metric(row.origin_val, row.unit)}</dd></div>
        <div><dt>${escape(m.target_name)}</dt><dd>${metric(row.target_val, row.unit)}</dd></div>
      </dl></section>`;
  }

  function comparisonMarkup(c, m) {
    const similarities = m.top_similarities ?? [];
    const similarity = similarities.find((row) => row.variable === 'lluvia_anual_subcuenca_mm') ?? similarities[0];
    const difference = m.top_differences?.[0];
    return `<div class="score-block">
      <div><h2 class="panel-title">Similitud ambiental</h2><p class="panel-meta">${localeName(c)} · ${targetName(m)}</p></div>
      <div><strong class="score-value">${score(m.score)}</strong>
      <span class="coverage">${number(m.coverage_n)} de ${number(m.coverage_total)} variables</span></div>
    </div>
    ${m.is_fragile ? '<p class="notice">Toma esta coincidencia con cautela. Su posición es sensible a cambios en los pesos.</p>' : ''}
    <div class="insight-grid">${insightMarkup('Qué se parece', similarity, c, m)}
    ${insightMarkup('Qué cambia', difference, c, m)}</div>
    <p class="source-note">Los indicadores describen las subcuencas.</p>
    <div class="panel-action"><button class="button primary" type="button" data-details>Ver detalles y fuentes</button></div>`;
  }

  function detailsMarkup(c, m) {
    return `<div class="detail-layout">
      <div class="detail-main"><h2 class="panel-title">Indicadores de subcuenca</h2>
      <p class="panel-meta">${localeName(c)} · ${targetName(m)}</p>
      <div class="detail-scroll">
      <table class="detail-table">
        <thead><tr><th scope="col">Indicador</th><th scope="col">${escape(c.name)}</th><th scope="col">${escape(m.target_name)}</th></tr></thead>
        <tbody>${(m.breakdown ?? []).map((row) => `
          <tr><th scope="row">${escape(row.label)}</th>
          <td data-label="${escape(c.name)}">${metric(row.origin_val, row.unit)}</td>
          <td data-label="${escape(m.target_name)}">${metric(row.target_val, row.unit)}</td></tr>`).join('')}
        </tbody>
      </table></div>
      <section class="detail-sources"><h3>Fuentes y método</h3><p>BasinATLAS v1.0 · GeoNames</p>
      <p>Similitud de Gower ponderada. Se compararon ${number(m.coverage_n)} de ${number(m.coverage_total)} variables.</p>
      <div class="panel-action"><button type="button" class="button secondary" data-sources>Consultar fuentes y límites</button></div></section></div>
      <aside class="detail-help" aria-label="Guía de la comparación">
        <h2 class="panel-title">Guía de AmbientIA</h2>
        ${guideMarkup(true)}
      </aside>
      </div>`;
  }

  function render() {
    const c = origin();
    const m = target();
    for (const id of ['origin-select', 'hero-select']) {
      get(id).value = state.originId;
      get(id).setCustomValidity('');
    }
    get('lens-select').value = state.lens;
    get('lens-control').hidden = state.view !== 'results';
    get('workspace-search').hidden = state.view !== 'profile';
    get('workspace-search').disabled = !c;
    get('workspace-map-instruction').hidden = state.view !== 'profile' || Boolean(c);
    get('workspace-back').hidden = !['compare', 'details'].includes(state.view);
    get('workspace-back').textContent = state.view === 'details' ? 'Volver a la comparación' : 'Volver a coincidencias';
    get('workspace-heading').textContent = {
      profile: 'Explorar comunidades',
      results: `Coincidencias de ${c?.name ?? ''}`,
      compare: 'Comparar comunidades',
      details: 'Detalles de la comparación',
    }[state.view];
    get('workspace-map-title').textContent = {
      profile: 'Mapa de comunidades', results: 'Mapa de coincidencias',
      compare: 'Origen y coincidencia', details: 'Origen y coincidencia',
    }[state.view];
    const mapCount = byId('workspace-count');
    if (state.data && mapCount) {
      mapCount.hidden = state.view !== 'profile' && state.view !== 'results';
      mapCount.textContent = state.view === 'results'
        ? `${matches().length} coincidencias`
        : `${Object.keys(state.data.communities).length} comunidades disponibles`;
    }
    get('workspace-grid').dataset.view = state.view;
    get('view-tabs').hidden = state.view !== 'results';
    setTab(state.mobile);
    get('workspace-panel').innerHTML = state.view === 'results' ? resultsMarkup()
      : state.view === 'compare' && m ? comparisonMarkup(c, m)
      : state.view === 'details' && m ? detailsMarkup(c, m)
      : profileMarkup(c);
    showMaps();
  }

  function openSources() {
    const method = state.data?.method;
    get('sources-content').innerHTML = `<h3>De dónde salen los datos</h3>
      <p><a href="https://www.hydrosheds.org/hydroatlas" target="_blank" rel="noopener">BasinATLAS v1.0</a> aporta los indicadores de subcuenca. <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a> aporta las localidades y coordenadas.</p>
      <p>${escape(method?.sources_license ?? 'BasinATLAS v1.0 y GeoNames, CC BY 4.0.')} La tipología de subcuencas (Capa 1) incorpora además 3 variables edáficas de SoilGrids1km (Hengl et al., 2014) distribuidas dentro de BasinATLAS v1.0 bajo <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL 1.0</a>; los 5 enfoques de similitud de Gower usan únicamente columnas CC BY 4.0.</p>
      <p>Cartografía base de <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a>, de dominio público. El paisaje de la cabecera es una imagen ilustrativa generada para la interfaz.</p>
      <h3>Cómo se comparan</h3>
      <p>El modelo v2 utiliza una similitud de Gower ponderada. El enfoque cambia las variables y sus pesos. Solo se muestran coincidencias de otro país y otra subcuenca.</p>
      <p>La plataforma consulta resultados precalculados para ${Object.keys(state.data?.communities ?? {}).length || 'la muestra de'} localidades de origen.</p>
      <h3>Límites</h3>
      <ul>${(method?.assumptions ?? ['Las variables describen subcuencas y no mediciones puntuales de la ciudad.']).map((note) => `<li>${escape(note)}</li>`).join('')}</ul>
      <p>${escape(method?.null_policy ?? '')}</p>
      <p>El puntaje expresa el parecido según el método y los indicadores usados. No certifica que una solución ambiental se pueda trasladar de un lugar a otro.</p>`;
    get('sources').showModal();
  }

  function guideMarkup(contextual = false) {
    const c = origin();
    const m = target();
    const items = [
      ['¿Cómo empiezo?', 'Elige una comunidad desde el selector o toca un punto del mapa. Después, pulsa «Ver comunidades parecidas».'],
      ['¿Qué significa el puntaje?', 'Resume el parecido entre las subcuencas según los indicadores del enfoque que elegiste. Un puntaje más alto indica mayor parecido dentro de esa comparación.'],
      ['¿De dónde salen los datos?', 'BasinATLAS aporta los indicadores de subcuenca y GeoNames las coordenadas y nombres. Puedes consultar los límites y la procedencia en «Fuentes y método».'],
    ];
    if (c && m) items.splice(1, 0, ['¿Cómo leo esta comparación?',
      `Empieza por «Qué se parece» y «Qué cambia» para contrastar ${c.name} y ${m.target_name}. Luego abre los detalles para ver todos los indicadores disponibles y sus unidades.`]);
    const visible = contextual ? items.slice(-2) : items;
    return visible.map(([question, answer], index) =>
      `<details${(contextual ? index === 0 : m ? index === 1 : index === 0) ? ' open' : ''}><summary>${escape(question)}</summary><p>${escape(answer)}</p></details>`).join('');
  }

  function openGuide() {
    get('guide-content').innerHTML = guideMarkup();
    get('guide').showModal();
  }

  async function loadData() {
    if (state.loading) return;
    state.loading = true;
    setStatus('Cargando comunidades…');
    for (const id of ['hero-select', 'origin-select', 'hero-search', 'workspace-search']) get(id).disabled = true;
    try {
      const response = await fetch('./data/ambientia-v2.json');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (data.schema_version !== 'ambientia-v2.0' || !Object.keys(data.communities ?? {}).length
        || !data.matches_top5_global || !data.lenses?.balanceado) throw new Error('Datos incompatibles');
      state.data = data;
      const options = Object.values(data.communities)
        .sort((a, b) => a.name.localeCompare(b.name, 'es'))
        .map((c) => `<option value="${escape(c.id)}">${localeName(c)}</option>`).join('');
      for (const id of ['hero-select', 'origin-select']) {
        get(id).innerHTML = '<option value="">Selecciona una localidad</option>' + options;
        get(id).required = true;
      }
      get('lens-select').innerHTML = Object.keys(data.lenses).filter((key) => lensLabels[key])
        .map((key) => `<option value="${key}">${lensLabels[key]}</option>`).join('');
      for (const id of ['hero-count', 'workspace-count']) {
        const badge = byId(id);
        if (!badge) continue;
        badge.textContent = `${Object.keys(data.communities).length} comunidades disponibles`;
        badge.hidden = false;
      }
      for (const example of document.querySelectorAll('[data-example]')) {
        example.disabled = !data.communities[example.dataset.example];
      }
      for (const id of ['hero-select', 'origin-select', 'hero-search']) get(id).disabled = false;
      setStatus();
      render();
    } catch (error) {
      console.error('AmbientIA:', error);
      setStatus(location.protocol === 'file:'
        ? 'Abre AmbientIA con iniciar.cmd o ejecuta node server.js y entra a http://127.0.0.1:4182.'
        : 'No se pudieron cargar los datos de la v2. Comprueba el servidor local e inténtalo de nuevo.', true);
    } finally { state.loading = false; }
  }

  for (const id of ['hero-select', 'origin-select']) {
    get(id).addEventListener('change', (event) => chooseOrigin(event.target.value));
  }
  get('hero-search').addEventListener('click', () => runSearch(get('hero-select')));
  get('workspace-search').addEventListener('click', () => runSearch(get('origin-select')));
  get('lens-select').addEventListener('change', (event) => {
    if (!state.data?.lenses[event.target.value]) return;
    state.lens = event.target.value;
    state.targetKey = targetKey(matches()[0] ?? {});
    render();
  });
  get('workspace-back').addEventListener('click', () => {
    state.view = state.view === 'details' ? 'compare' : 'results';
    render();
    navigate('explorer');
  });
  get('tab-results').addEventListener('click', () => setTab('results'));
  get('tab-map').addEventListener('click', () => setTab('map'));
  document.addEventListener('click', (event) => {
    const screenLink = event.target.closest('[data-screen-link]');
    if (screenLink) {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      navigate(screenLink.dataset.screenLink);
      return;
    }
    const example = event.target.closest('[data-example]');
    const match = event.target.closest('[data-match]');
    if (example && state.data) chooseOrigin(example.dataset.example, true);
    else if (match) openComparison(match.dataset.match);
    else if (event.target.closest('[data-details]')) { state.view = 'details'; render(); navigate('explorer'); }
    else if (event.target.closest('#sources-open, [data-sources]')) { event.preventDefault(); openSources(); }
    else if (event.target.closest('#guide-open, [data-guide]')) { event.preventDefault(); openGuide(); }
    else if (event.target.closest('[data-close-dialog]')) event.target.closest('dialog')?.close();
    else if (event.target.closest('[data-retry]')) loadData();
  });

  get('skip-link').addEventListener('click', (event) => {
    event.preventDefault();
    get(screen === 'explorer' ? 'workspace-heading' : 'hero-heading').focus();
  });
  window.addEventListener('popstate', syncScreen);
  window.addEventListener('hashchange', syncScreen);
  showScreen(screenFromLocation(), false);
  loadData();
})();
