(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const refs = Object.fromEntries([
    'hero-select', 'hero-search', 'hero-map', 'origin-select', 'lens-select',
    'lens-control', 'workspace-search', 'workspace-back', 'workspace-heading', 'workspace-tools',
    'origin-country-field', 'workspace-origin-field', 'destination-control', 'destination-country',
    'workspace-grid', 'workspace-panel', 'workspace-map', 'workspace-map-title',
    'view-tabs', 'tab-results', 'tab-map', 'status', 'sources', 'sources-content',
    'welcome', 'welcome-layout', 'welcome-heading', 'overview-map-card', 'hero-layout',
    'hero', 'hero-heading', 'hero-map-title', 'hero-map-instruction', 'hero-legend', 'hero-clusters',
    'explorer', 'explorer-link', 'menu-toggle', 'site-nav', 'home-back', 'change-origin',
    'workspace-map-instruction',
    'map-scope', 'skip-link',
  ].map((id) => [id, byId(id)]));
  const get = (id) => refs[id];
  const state = {
    data: null, catalogue: null, originCountryFilter: '', originId: '', lens: 'balanceado', view: 'profile',
    results: { all: [], top: [] }, resultMode: 'all', resultPage: 0,
    targetId: '', destinationCode: '', mobile: 'results', loading: false,
  };
  const resultsPerPage = 10;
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
  const guideScore = (value) => `${value.toFixed(1)}%`;
  const origin = () => state.data?.communities[state.originId];
  const target = () => state.data?.communities[state.targetId];
  const matches = () => state.results[state.resultMode];
  const lensLabel = (lens) => state.data?.definition.lenses[lens]?.label;
  const currentComparison = () => ['compare', 'details'].includes(state.view)
    ? state.data?.comparison(origin(), target(), state.lens) : null;
  const featuredSimilarity = (match) => {
    const rows = match.top_similarities ?? [];
    return rows[0];
  };
  const localeName = (c) => `${escape(c.name)}, ${escape(c.country)}`;
  const targetName = (m) => `${escape(m.target_name)}, ${escape(m.target_country)}`;
  const featuredProfileMetrics = new Set(['lluvia_anual_subcuenca_mm', 'elevacion_media_subcuenca_m', 'temp_media_anual_subcuenca_c']);
  const screenHeadings = { welcome: 'welcome-heading', home: 'hero-heading', explorer: 'workspace-heading' };
  let screen = 'welcome';

  let heroMap;
  let workspaceMap;
  let mappedMatches;
  let resultPoints;
  let highlightedIds;
  let mapWarning = false;
  function setStatus(message = '', retry = false) {
    const status = get('status');
    status.hidden = !message;
    status.innerHTML = message
      ? `<span>${escape(message)}</span>${retry ? ' <button class="button secondary" type="button" data-retry>Reintentar</button>' : ''}`
      : '';
  }

  function screenFromLocation() {
    if (location.hash === '#explorer') return 'explorer';
    return location.hash === '#hero' ? 'home' : 'welcome';
  }

  function showSolutions(comparison = currentComparison()) {
    const place = screen === 'welcome' ? null : origin();
    if (!place) {
      solutions.show([], state.lens);
      return;
    }
    const slot = screen === 'home' ? byId('hero-solutions-slot') : explorerSolutionsSlot;
    if (solutionsSection.parentElement !== slot) slot.append(solutionsSection);
    const compared = screen === 'explorer' && comparison ? target() : null;
    solutions.show(compared ? [place, compared] : [place], state.lens);
  }

  function showScreen(next, moveFocus = true) {
    screen = next;
    const welcoming = screen === 'welcome';
    const exploring = screen === 'explorer';
    if (!exploring) {
      const layout = get(welcoming ? 'welcome-layout' : 'hero-layout');
      const map = get('overview-map-card');
      if (map.parentElement !== layout) layout.append(map);
      const legend = get('hero-legend');
      const clusters = get('hero-clusters');
      const legendParent = welcoming ? map : legend;
      if (clusters.parentElement !== legendParent) {
        if (welcoming) legend.before(clusters);
        else legend.append(clusters);
      }
    }
    document.body.dataset.screen = screen;
    get('welcome').hidden = !welcoming;
    get('hero').hidden = screen !== 'home';
    get('explorer').hidden = !exploring;
    const brand = document.querySelector('.brand');
    if (welcoming) brand.setAttribute('aria-current', 'page');
    else brand.removeAttribute('aria-current');
    const explorerLink = get('explorer-link');
    explorerLink.href = welcoming ? '#hero' : '#explorer';
    explorerLink.dataset.screenLink = welcoming ? 'home' : 'explorer';
    if (exploring) explorerLink.setAttribute('aria-current', 'page');
    else explorerLink.removeAttribute('aria-current');
    const heading = get(screenHeadings[screen]);
    get('skip-link').href = `#${heading.id}`;
    if (moveFocus) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      heading.focus({ preventScroll: true });
    }
    showMaps();
    showSolutions();
    guide.refresh(true);
    guide.setWelcomeActive(welcoming);
  }

  function navigate(next) {
    if (screenFromLocation() !== next) {
      const url = new URL(location.href);
      url.hash = { welcome: '', home: '#hero', explorer: '#explorer' }[next];
      history.pushState(null, '', url);
    }
    showScreen(next);
  }

  function syncScreen() {
    const next = screenFromLocation();
    if (screen !== next) showScreen(next);
  }

  function chooseCountry(code, openExplorer = false) {
    state.originCountryFilter = state.data?.countries.has(code) ? code : '';
    const selected = origin();
    if (!openExplorer && selected && (!state.originCountryFilter || selected.country_code === state.originCountryFilter)) {
      render();
      return;
    }
    chooseOrigin('', openExplorer ? 'explorer' : undefined);
  }

  function chooseOrigin(id, destination) {
    const place = state.data?.communities[id];
    state.originId = place?.id ?? '';
    if (place && state.originCountryFilter && place.country_code !== state.originCountryFilter) {
      state.originCountryFilter = '';
    }
    state.results = { all: [], top: [] };
    state.resultMode = 'all';
    state.resultPage = 0;
    state.targetId = '';
    state.destinationCode = '';
    state.view = 'profile';
    state.lens = 'balanceado';
    state.mobile = 'results';
    render();
    if (destination) navigate(destination);
  }

  function runSearch(goToResults = true) {
    const place = origin();
    if (!place) return;
    const rows = state.data.rankCluster(place, state.lens, state.destinationCode);
    state.results = { all: rows, top: rows.slice(0, 10).filter(row => row.score !== null) };
    state.view = 'results';
    state.resultPage = 0;
    state.targetId = '';
    if (goToResults) state.mobile = 'results';
    render();
    if (goToResults) navigate('explorer');
  }

  function openComparison(id) {
    const row = matches().find(({ place }) => place.id === id);
    if (!row) return;
    if (row.score === null) {
      chooseOrigin(id, 'explorer');
      return;
    }
    state.targetId = id;
    state.view = 'compare';
    render();
    navigate('explorer');
  }

  function selectMapMatch(id) {
    const index = matches().findIndex(({ place }) => place.id === id);
    if (index < 0) return;
    if (id === state.targetId) {
      openComparison(id);
      return;
    }
    state.targetId = id;
    state.resultPage = Math.floor(index / resultsPerPage);
    render();
    const row = get('workspace-panel').querySelector('.match-button[aria-current="true"]');
    const list = row?.closest('.results-list');
    if (list && list.scrollHeight > list.clientHeight) {
      list.scrollTop += Math.max(0, row.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom);
    }
  }

  function setResultMode(mode) {
    if (state.view !== 'results' || state.resultMode === mode || !Object.hasOwn(state.results, mode)) return;
    state.resultMode = mode;
    state.resultPage = 0;
    state.targetId = '';
    render();
  }

  function changeResultsPage(offset) {
    const page = state.resultPage + offset;
    if (page < 0 || page * resultsPerPage >= matches().length) return;
    state.resultPage = page;
    state.targetId = '';
    render();
    byId('results-heading').focus();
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

  function showMapGroup(prefix, place) {
    const label = byId(prefix + '-map-group');
    label.hidden = !place;
    if (!place) return;
    label.dataset.cluster = place.cluster;
    label.querySelector('strong').textContent = place.group;
  }

  function showMaps() {
    if (!state.data) return;
    const selected = origin();
    const active = target();
    if (!window.AmbientiaMap) {
      if (!mapWarning) {
        mapWarning = true;
        for (const id of ['hero-map', 'workspace-map']) {
          get(id).innerHTML = '<p class="empty-state">El mapa no está disponible. Puedes seguir buscando comunidades por nombre.</p>';
        }
      }
      return;
    }
    const country = state.data.countries.get(state.originCountryFilter);
    const points = selected ? state.data.localitiesByCluster.get(selected.cluster) ?? [selected]
      : country?.origins ?? state.data.localities;
    const overview = {
      selectedId: selected?.id, viewType: selected ? 'cluster' : country ? 'country' : 'region',
      showCatalogue: true, cluster: selected?.cluster ?? null,
    };
    if (screen !== 'explorer') {
      heroMap ??= window.AmbientiaMap.create(get('hero-map'), {
        label: 'Mapa de comunidades de América Latina y el Caribe',
        onSelect: (id) => chooseOrigin(id, screen === 'welcome' ? 'home' : undefined),
      });
      const welcoming = screen === 'welcome';
      const preview = welcoming ? null : selected;
      const browsingPoints = welcoming ? state.data.localities : points;
      const mapCount = byId('hero-count');
      mapCount.hidden = false;
      mapCount.textContent = `${number(browsingPoints.length)} ${browsingPoints.length === 1 ? 'comunidad' : 'comunidades'}`;
      get('hero-map-title').textContent = preview ? 'Mapa de comunidades parecidas' : 'Mapa de comunidades';
      get('hero-map-instruction').textContent = preview ? 'El mapa muestra comunidades con entornos parecidos.'
        : welcoming ? 'Elige una comunidad en el mapa para ver otras parecidas.' : 'Elige una comunidad en el mapa o búscala por su nombre.';
      get('hero-clusters').hidden = Boolean(preview);
      get('hero-legend').hidden = welcoming || Boolean(preview);
      showMapGroup('hero', preview);
      heroMap.set(browsingPoints, welcoming ? { viewType: 'region', showCatalogue: true } : overview);
      return;
    }
    workspaceMap ??= window.AmbientiaMap.create(get('workspace-map'), {
      label: 'Mapa del explorador de AmbientIA',
      onSelect: (id) => {
        if (state.view === 'profile') chooseOrigin(id);
        else if (state.view === 'results') selectMapMatch(id);
      },
    });
    if (!selected || state.view === 'profile') {
      workspaceMap.set(points, overview);
      return;
    }
    if (state.view === 'results') {
      const rows = matches();
      if (mappedMatches !== rows) {
        mappedMatches = rows;
        resultPoints = [selected, ...rows.map(({ place }) => place)];
        highlightedIds = new Set(state.results.top.map(({ place }) => place.id));
      }
      workspaceMap.set(resultPoints, {
        selectedId: selected.id, destinationId: state.targetId, viewType: state.resultMode === 'top' ? 'top' : 'results',
        showCatalogue: state.resultMode === 'all', cluster: selected.cluster, topIds: highlightedIds,
      });
      return;
    }
    workspaceMap.set(active ? [selected, active] : [selected], {
      selectedId: selected.id, destinationId: state.targetId, viewType: active ? 'pair' : 'origin',
    });
  }

  function profileMarkup(c) {
    const country = state.data?.countries.get(state.originCountryFilter);
    const examples = country ? state.data.suggest('', country.code, 2)
      : ['pe-3939459', 'ar-3832594'].map(id => state.data?.communities[id]).filter(Boolean);
    if (!c) return `<div class="empty-state">
      <span class="panel-eyebrow">Perfil territorial</span>
      <h2 class="panel-title">Elige una comunidad</h2>
      <p>${country
        ? `Explora las ${number(country.origins.length)} comunidades de ${escape(country.name)}. Elige un punto del mapa o escribe un nombre.`
        : 'Elige un país o busca por nombre para ver el perfil ambiental y encontrar comunidades parecidas.'}</p>
      ${examples.length ? `<div class="empty-examples">
        <p>${country ? `Ejemplos de ${escape(country.name)}` : 'Prueba con un ejemplo'}</p>
        <div class="empty-example-actions">
          ${examples.map(({ id, name }) =>
            `<button class="button secondary" type="button" data-example="${escape(id)}">${escape(name)}</button>`).join('')}
        </div>
      </div>` : ''}
    </div>`;
    const { basin, group, indicators } = state.data.profile(c);
    const metrics = (rows) => rows.map(({ label, unit, value }) => `
      <div class="metric-row"><dt>${escape(label)}</dt><dd>${metric(value, unit)}</dd></div>
    `).join('');
    return `<h2 class="panel-title">${localeName(c)}</h2>
      <p class="panel-meta">Subcuenca ${escape(basin)}</p>
      <p class="cluster-chip" data-cluster="${escape(c.cluster)}"><span aria-hidden="true"></span>${escape(group)}</p>
      <dl class="metric-list">${metrics(indicators.filter(({ key }) => featuredProfileMetrics.has(key)))}</dl>
      <details class="profile-more"><summary>Ver todos los indicadores</summary><dl class="metric-list">
        ${metrics(indicators.filter(({ key }) => !featuredProfileMetrics.has(key)))}</dl></details>
      <p class="source-note">Los indicadores describen la subcuenca. Datos del equipo Ciclón de Datos.</p>`;
  }

  function resultsMarkup() {
    const rows = matches();
    if (!rows.length) return `<div class="empty-state"><h2 class="panel-title">Sin comunidades parecidas</h2><p>${state.results.all.length
      ? 'Prueba con otro enfoque o elige «Todas» para ver el mapa completo.'
      : 'Prueba con otro país o elige «Todos».'}</p></div>`;
    const start = state.resultPage * resultsPerPage;
    const end = Math.min(start + resultsPerPage, rows.length);
    const featuredId = state.targetId || (start === 0 ? rows[0].place.id : '');
    const count = `${number(rows.length)} ${rows.length === 1 ? 'comunidad' : 'comunidades'}`;
    const sameBasin = origin().basin;
    return `<div class="results-heading"><h2 class="panel-title" id="results-heading" tabindex="-1">${state.resultMode === 'top' ? 'Las más parecidas' : 'Comunidades parecidas'}</h2><span>${count}</span></div>
      <ol class="results-list" start="${start + 1}">${rows.slice(start, end).map(({ place, score: value }) => {
        const { id, name, country, basin } = place;
        const featured = id === featuredId;
        const action = value === null ? 'Ver ficha de' : 'Comparar con';
        const displayedScore = value === null ? 'Sin puntaje' : score(value);
        const basinNote = basin === sameBasin ? ' · Misma subcuenca' : '';
        return `<li class="match-row${featured ? ' is-active' : ''}">
          <button type="button" class="match-button" data-match="${escape(id)}"
            aria-label="${action} ${localeName(place)}${basinNote}. ${displayedScore}"${id === state.targetId ? ' aria-current="true"' : ''}>
            <span class="match-label"><strong class="match-name">${escape(name)}</strong>
            <span class="match-country">${escape(country)}${basinNote}</span></span>
            <span class="match-result"><span class="match-score">${displayedScore}</span>${featured
              ? `<span class="match-compare" aria-hidden="true">${value === null ? 'Ver ficha' : 'Comparar'}</span>`
              : '<span class="match-arrow" aria-hidden="true">›</span>'}</span>
          </button>
        </li>`;
      }).join('')}</ol>
      ${rows.length > resultsPerPage ? `<nav class="results-pager" aria-label="Páginas de comunidades">
        <button type="button" data-result-page="-1"${start === 0 ? ' disabled' : ''}>Anterior</button>
        <span>${number(start + 1)}–${number(end)} de ${number(rows.length)}</span>
        <button type="button" data-result-page="1"${end === rows.length ? ' disabled' : ''}>Siguiente</button>
      </nav>` : ''}
      <p class="source-note">Puntaje de similitud con el enfoque ${escape(lensLabel(state.lens).toLowerCase())}.</p>`;
  }

  function indicatorTable(rows, c, m, bars = false) {
    const barMetrics = ['lluvia_anual_subcuenca_mm', 'escorrentia_superficial_anual_mm', 'elevacion_media_subcuenca_m'];
    const values = rows.map(row => {
      const pair = [row.origin_val, row.target_val];
      const maximum = bars && barMetrics.includes(row.variable) && pair.every(value => Number.isFinite(value) && value >= 0)
        ? Math.max(...pair) : 0;
      const cells = pair.map((value, index) => `<td class="indicator-value" data-side="${index === 0 ? 'origin' : 'target'}">
        ${metric(value, row.unit)}
        ${maximum > 0 ? `<span class="indicator-bar" data-width="${(100 * value / maximum).toFixed(1)}%" aria-hidden="true"><span></span></span>` : ''}
      </td>`).join('');
      return `<tr><th scope="row">${escape(row.label)}</th>${cells}</tr>`;
    }).join('');
    return `<table class="detail-table${bars ? ' comparison-table' : ''}">
      <caption class="sr-only">Indicadores de subcuenca de ${escape(c.name)} y ${escape(m.target_name)}</caption>
      <thead><tr><th scope="col">Indicador</th><th scope="col">${escape(c.name)}</th><th scope="col">${escape(m.target_name)}</th></tr></thead>
      <tbody>${values}</tbody>
    </table>`;
  }

  function comparisonMarkup(c, m) {
    const sameBasin = c.basin === target()?.basin;
    const similarity = sameBasin ? null : featuredSimilarity(m);
    const difference = m.top_differences?.find(row => row.difference > 0);
    const core = ['temp_media_anual_subcuenca_c', 'lluvia_anual_subcuenca_mm', 'elevacion_media_subcuenca_m'];
    const summary = new Set([...core.map(key => m.breakdown.find(row => row.variable === key)), similarity, difference].filter(Boolean));
    const rows = [...new Set([...summary, ...m.breakdown])].slice(0, 5);
    return `<div class="score-block">
      <div><h2 class="panel-title">Similitud ambiental</h2><p class="panel-meta">${localeName(c)} · ${targetName(m)}</p></div>
      <div><strong class="score-value">${score(m.score)}</strong>
      <span class="coverage">${number(m.coverage_n)} de ${number(m.coverage_total)} variables</span></div>
    </div>
    <section class="pair-indicators" aria-labelledby="pair-indicators-title">
      <h3 id="pair-indicators-title">¿En qué se parecen?</h3>
      ${indicatorTable(rows, c, m, true)}
      ${similarity || difference ? `<dl class="pair-insights">
        ${similarity ? `<div><dt>Más parecido</dt><dd>${escape(similarity.label)}</dd></div>` : ''}
        ${difference ? `<div><dt>Mayor diferencia</dt><dd>${escape(difference.label)}</dd></div>` : ''}
      </dl>` : ''}
    </section>
    <p class="source-note">${sameBasin ? 'Ambas comunidades comparten los datos de la misma subcuenca.' : 'Los indicadores describen las subcuencas.'}</p>
    <div class="panel-action"><button class="button primary" type="button" data-details>Ver detalles y fuentes</button></div>`;
  }

  function detailsMarkup(c, m) {
    return `<div class="detail-layout">
      <div class="detail-main"><h2 class="panel-title">Indicadores de subcuenca</h2>
      <p class="panel-meta">${localeName(c)} · ${targetName(m)}</p>
      ${indicatorTable(m.breakdown ?? [], c, m)}
      <section class="detail-sources"><h3>Fuentes y método</h3><p>CSV del equipo Ciclón de Datos · BasinATLAS v1.0 · GeoNames</p>
      <p>Similitud de Gower con el mismo peso por indicador. Se compararon ${number(m.coverage_n)} de ${number(m.coverage_total)} variables.</p>
      <div class="panel-action"><button type="button" class="button secondary" data-sources>Consultar fuentes y límites</button></div></section></div>
      <aside class="detail-help" aria-label="Guía de la comparación">
        <h2 class="panel-title">Guía de AmbientIA</h2>
        ${guideMarkup(true)}
        <div class="panel-action"><button class="button secondary" type="button" data-guide>Preguntarle a Molinerito</button></div>
      </aside>
      </div>`;
  }

  function render() {
    const c = origin();
    const m = currentComparison();
    heroPicker.update(c, state.originCountryFilter);
    workspacePicker.update(c, state.originCountryFilter);
    get('hero-search').disabled = !heroPicker.hasSelection();
    get('lens-select').value = state.lens;
    const searching = state.view === 'results';
    get('explorer').dataset.view = state.view;
    get('workspace-tools').dataset.view = state.view;
    get('origin-country-field').hidden = state.view !== 'profile';
    get('workspace-origin-field').hidden = searching;
    get('home-back').hidden = searching;
    get('change-origin').hidden = !searching;
    get('lens-control').hidden = !searching;
    get('destination-control').hidden = !searching;
    const destination = get('destination-country');
    if (searching && destination.options.length === 1) {
      const countries = [...state.data.countries.values()];
      countries.sort((a, b) => a.name.localeCompare(b.name, 'es'));
      destination.replaceChildren(new Option('Todos', ''),
        ...countries.map(({ code, name }) => new Option(name, code)));
    }
    destination.value = state.destinationCode;
    get('workspace-search').hidden = state.view !== 'profile';
    get('workspace-search').disabled = !workspacePicker.hasSelection();
    get('workspace-map-instruction').hidden = state.view !== 'profile';
    get('workspace-map-instruction').textContent = c ? 'El mapa muestra comunidades con entornos parecidos.'
      : 'Elige una comunidad en el mapa o búscala por su nombre.';
    get('workspace-back').hidden = !['compare', 'details'].includes(state.view);
    get('workspace-back').textContent = state.view === 'details' ? 'Volver a la comparación' : 'Volver a las comunidades parecidas';
    get('workspace-heading').textContent = {
      profile: c ? `Perfil de ${c.name}` : 'Explorar comunidades',
      results: c?.name ?? 'Comunidades parecidas',
      compare: c && m ? `${c.name} y ${m.target_name}` : 'Comparar comunidades',
      details: 'Detalles de la comparación',
    }[state.view];
    get('workspace-map-title').textContent = {
      profile: c ? 'Mapa de comunidades parecidas' : 'Mapa de comunidades', results: 'Mapa de comunidades parecidas',
      compare: 'Comunidades comparadas', details: 'Comunidades comparadas',
    }[state.view];
    get('map-scope').hidden = !searching;
    for (const button of get('map-scope').querySelectorAll('[data-result-mode]')) {
      button.setAttribute('aria-pressed', String(button.dataset.resultMode === state.resultMode));
    }
    showMapGroup('workspace', searching || state.view === 'profile' ? c : null);
    const mapCount = byId('workspace-count');
    if (state.data && mapCount) {
      const browsingCount = c ? state.data.localitiesByCluster.get(c.cluster)?.length ?? 1
        : state.data.countries.get(state.originCountryFilter)?.origins.length ?? state.data.definition.total;
      const visibilityCount = searching ? matches().length : browsingCount;
      mapCount.hidden = !searching && state.view !== 'profile';
      mapCount.textContent = `${number(visibilityCount)} ${visibilityCount === 1 ? 'comunidad' : 'comunidades'}`;
    }
    get('workspace-grid').dataset.view = state.view;
    get('workspace-grid').dataset.selected = String(Boolean(c));
    byId('workspace-clusters').hidden = !state.data || state.view !== 'profile' || Boolean(c);
    get('view-tabs').hidden = !searching;
    setTab(state.mobile);
    const panel = get('workspace-panel');
    panel.innerHTML = state.view === 'results' ? resultsMarkup()
      : state.view === 'compare' && m ? comparisonMarkup(c, m)
      : state.view === 'details' && m ? detailsMarkup(c, m)
      : profileMarkup(c);
    panel.querySelectorAll('.indicator-bar').forEach(bar => {
      bar.style.setProperty('--value', bar.dataset.width);
    });
    showSolutions(m);
    showMaps();
    guide.refresh();
  }

  function openSources() {
    const definition = state.data?.definition;
    get('sources-content').innerHTML = `<h3>De dónde salen los datos</h3>
      <p>El catálogo, los indicadores y los grupos provienen de <a href="${escape(definition?.source.url ?? 'https://github.com/lazaropamela/Ciclon-de-datos')}" target="_blank" rel="noopener">resultado_final_variables_modelo.csv</a>, del equipo Ciclón de Datos. ${definition ? `Reúne ${number(definition.total)} comunidades en ${number(definition.basins)} subcuencas.` : ''}</p>
      <p>BasinATLAS v1.0 y GeoNames aportan datos bajo <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Las variables de textura y carbono orgánico del suelo provienen de SoilGrids1km, bajo <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL 1.0</a>.</p>
      <p>La base derivada se distribuye bajo ODbL 1.0, con atribución a Linke et al. (BasinATLAS), GeoNames y Hengl et al. (SoilGrids1km). <a href="data/catalogo-ciclon.json" download>Descargar catálogo y perfiles (JSON)</a> · <a href="data/metodo-ciclon.json" download>Descargar diccionario y método (JSON)</a>.</p>
      <p>Fronteras y relieve sombreado de <a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noopener">Natural Earth</a>, de dominio público. Cada ficha de solución cita su informe, página y condiciones de uso.</p>
      <p>Las ilustraciones temáticas de las fichas y de la invitación a compartir una solución se generaron con IA para AmbientIA y se ofrecen bajo <a href="https://creativecommons.org/publicdomain/zero/1.0/deed.es" target="_blank" rel="noopener">CC0 1.0 Universal</a>.</p>
      <h3>Cómo se comparan</h3>
      <p>La similitud de Gower usa el mismo peso por indicador dentro de cada enfoque. Los valores se ajustan a la escala P1–P99 de las subcuencas únicas, con transformación logarítmica en indicadores asimétricos. La comparación requiere datos en común para al menos dos tercios de los indicadores del enfoque.</p>
      ${definition ? `<ul>${Object.values(definition.lenses).map(({ label, columns }) =>
        `<li><strong>${escape(label)}</strong> · ${columns.map(index => escape(definition.variables[index].label)).join(', ')}</li>`).join('')}</ul>` : ''}
      <p>El explorador reúne comunidades del mismo grupo ambiental. El Top 10 se ordena por parecido según el enfoque y el país elegidos. Las comunidades de la misma subcuenca comparten los indicadores ambientales.</p>
      <p>En la consulta de Molinerito entre dos países, cada subcuenca se representa con la comunidad elegible de menor identificador GeoNames.</p>
      <h3>Límites</h3>
      <p>Los indicadores describen las subcuencas y corresponden a los periodos históricos de la fuente. Los grupos territoriales se toman del CSV y el puntaje refleja la cercanía ambiental según el enfoque elegido.</p>`;
    get('sources').showModal();
  }

  function guideMarkup(contextual = false) {
    const c = origin();
    const m = target();
    const items = [
      ['¿Cómo empiezo?', 'Elige una comunidad en el mapa o búscala por su nombre. Luego pulsa «Ver comunidades parecidas».'],
      ['¿Qué significa el puntaje?', 'Resume el parecido entre las subcuencas según los indicadores del enfoque que elegiste. Un puntaje más alto indica mayor parecido dentro de esa comparación.'],
      ['¿De dónde salen los datos?', 'BasinATLAS aporta los indicadores de subcuenca y GeoNames las coordenadas y nombres. Puedes consultar los límites y la procedencia en «Fuentes y método».'],
    ];
    if (c && m) items.splice(1, 0, ['¿Cómo leo esta comparación?',
      `Empieza por «Qué se parece» y «Qué cambia» para contrastar ${c.name} y ${m.name}. Luego abre los detalles para ver todos los indicadores disponibles y sus unidades.`]);
    const visible = contextual ? items.slice(-2) : items;
    return visible.map(([question, answer], index) =>
      `<details${(contextual ? index === 0 : m ? index === 1 : index === 0) ? ' open' : ''}><summary>${escape(question)}</summary><p>${escape(answer)}</p></details>`).join('');
  }

  const guideUnits = {
    '°C': 'grados Celsius',
    'mm/año': 'milímetros al año',
    'm s.n.m.': 'metros sobre el nivel del mar',
    '°': 'grados',
    '%': '%',
    't/ha': 'toneladas por hectárea',
    'kg/ha/año': 'kilos por hectárea al año',
    razón: '',
  };
  function guideValue(value, unit) {
    if (!Number.isFinite(value)) return null;
    const name = guideUnits[unit] ?? unit;
    return name ? `${number(value)} ${name}` : number(value);
  }

  function indicatorReading(row) {
    if (!row || !Number.isFinite(row.origin_val) || !Number.isFinite(row.target_val)) return null;
    return {
      key: row.variable, label: row.label,
      origin: guideValue(row.origin_val, row.unit), target: guideValue(row.target_val, row.unit),
    };
  }

  function readGuidePair(c, m, lens) {
    const sameBasin = c.basin === state.data.communities[m.target_id]?.basin;
    return {
      id: `${c.id}/${lens}/${m.target_id}`,
      origin: c.name, target: m.target_name, lens: lensLabel(lens),
      targetCountryCode: m.target_country_code,
      score: guideScore(m.score), coverage: m.coverage_n, total: m.coverage_total,
      sameBasin, similarity: sameBasin ? null : indicatorReading(featuredSimilarity(m)),
      difference: indicatorReading(m.top_differences?.find(row => row.difference > 0)),
    };
  }

  function readGuideProfile(id) {
    const place = state.data?.communities[id];
    if (!place) return null;
    const { group, indicators } = state.data.profile(place);
    return {
      name: `${place.name}, ${place.country}`,
      group,
      metrics: indicators.map(({ key, label, unit, value }) => ({
        key, label: label.toLocaleLowerCase('es'), featured: featuredProfileMetrics.has(key),
        value: guideValue(value, unit),
      })),
    };
  }

  function readGuideContext() {
    const c = origin();
    const m = screen === 'explorer' ? currentComparison() : null;
    const profile = screen === 'explorer' && state.view === 'profile' ? readGuideProfile(c?.id) : null;
    return {
      screen,
      view: state.view,
      originId: c?.id ?? '',
      originName: c?.name ?? '',
      originCountryCode: c?.country_code ?? state.originCountryFilter,
      countryName: c?.country ?? state.data?.countries.get(state.originCountryFilter)?.name ?? '',
      destinationName: state.data?.countries.get(state.destinationCode)?.name ?? '',
      lens: state.lens,
      exampleAvailable: Boolean(state.data?.communities['pe-3939459']),
      comparison: c && m ? readGuidePair(c, m, state.lens) : null,
      profile,
    };
  }

  function searchGuideMatches(place, requestedLens, candidate = '') {
    if (!state.data) return undefined;
    const choices = state.data.find(place);
    if (choices.length > 1) return { alternatives: choices };
    const [community] = choices;
    if (!community) return null;

    const lens = lensLabel(requestedLens) ? requestedLens : 'balanceado';
    const destination = screen === 'explorer' && state.view === 'results' && community.id === state.originId && !candidate
      ? state.data.countries.get(state.destinationCode) : undefined;
    const rows = state.data.rankCluster(community, lens, destination?.code);
    const candidates = candidate ? state.data.find(candidate) : [];
    const pair = candidates.length === 1 ? state.data.comparison(community, candidates[0], lens) : null;
    return {
      community, destination, lens,
      comparison: pair ? readGuidePair(community, pair, lens) : null,
      total: rows.length,
      matches: rows.slice(0, 3).filter(row => row.score !== null).map(({ place: match, score: value }) => {
        const comparison = state.data.comparison(community, match, lens);
        return {
          origin: community.name, name: match.name, country: match.country, score: guideScore(value),
          sameBasin: community.basin === match.basin, similarity: indicatorReading(featuredSimilarity(comparison)),
        };
      }),
    };
  }

  async function compareGuideCountries(origin, target, requestedLens, locality) {
    if (!state.data || origin === target) return null;
    const lens = lensLabel(requestedLens) ? requestedLens : 'balanceado';
    try {
      return await new Promise((resolve) => {
        const worker = new Worker('./comparacion-worker.js');
        const timer = setTimeout(() => finish(null), 35000);
        function finish(result) {
          clearTimeout(timer);
          worker.terminate();
          resolve(result);
        }
        worker.onerror = () => finish(null);
        worker.onmessage = ({ data }) => {
          const result = data.result;
          finish(result ? { ...result, rows: result.rows.map(({ origin: name, match }) => ({
            origin: name, name: match.target_name, country: match.target_country, score: guideScore(match.score),
            similarity: indicatorReading(featuredSimilarity(match)),
          })) } : null);
        };
        worker.postMessage({ type: 'load', catalogue: state.catalogue, definition: state.data.definition });
        worker.postMessage({ origin, target, lens, locality });
      });
    } catch {
      return null;
    }
  }

  const guide = window.AmbientiaGuide.create({
    readContext: readGuideContext,
    readProfile: readGuideProfile,
    readSolutions: (id, lens) => solutions.readForGuide(state.data?.communities[id], lens),
    searchMatches: searchGuideMatches,
    readGeography: () => state.data?.countries,
    findPlaces: (text, code) => state.data?.find(text, code) ?? [],
    mentionPlaces: (text, code) => state.data?.mentioned(text, code) ?? [],
    compareCountries: compareGuideCountries,
    showCountry: (code) => chooseCountry(code, true),
    showOrigin(id) {
      if (state.data?.communities[id]) chooseOrigin(id, 'explorer');
    },
    showMatches(originId, lens, destinationCode) {
      const place = state.data?.communities[originId];
      if (!place) return;
      chooseOrigin(originId);
      if (lensLabel(lens)) state.lens = lens;
      if (state.data.countries.has(destinationCode)) {
        state.destinationCode = destinationCode;
      }
      runSearch();
    },
    showExample() {
      if (!state.data?.communities['pe-3939459']) return;
      chooseOrigin('pe-3939459');
      runSearch(false);
      const firstMatch = state.results.top[0];
      if (firstMatch) openComparison(firstMatch.place.id);
      else navigate('explorer');
    },
    showDetails() {
      if (!readGuideContext().comparison) return;
      state.view = 'details';
      render();
      navigate('explorer');
    },
    showSources: openSources,
  });

  const solutionsSection = byId('workspace-solutions');
  const explorerSolutionsSlot = solutionsSection.parentElement;
  const solutions = window.AmbientiaSolutions.create(solutionsSection, { readModel: () => state.data, guide });

  const pickerOptions = (buttonId) => ({
    readModel: () => state.data,
    onCountry: chooseCountry,
    onSelect: chooseOrigin,
    onDraft: (draft) => { get(buttonId).disabled = draft || !origin(); },
  });
  const heroPicker = window.AmbientiaPicker.create('hero', pickerOptions('hero-search'));
  const workspacePicker = window.AmbientiaPicker.create('origin', pickerOptions('workspace-search'));

  async function loadData() {
    if (state.loading) return;
    state.loading = true;
    setStatus(screen === 'welcome' ? '' : 'Cargando comunidades…');
    for (const id of ['hero-select', 'origin-select', 'hero-search', 'workspace-search']) get(id).disabled = true;
    try {
      const [catalogue, definition] = await Promise.all(['catalogo-ciclon', 'metodo-ciclon'].map(async file => {
        const response = await fetch('./data/' + file + '.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      }));
      const data = window.AmbientiaModel.create(catalogue, definition);
      state.catalogue = catalogue;
      state.data = data;
      heroPicker.populate(data.countries);
      workspacePicker.populate(data.countries);
      const legend = Object.entries(definition.clusters).map(([id, label]) =>
        `<li data-cluster="${escape(id)}"><span aria-hidden="true"></span>${escape(label)}</li>`).join('');
      get('hero-clusters').innerHTML = legend;
      byId('workspace-clusters').innerHTML = legend;
      get('lens-select').replaceChildren(...Object.entries(definition.lenses).map(([key, { label }]) => new Option(label, key)));
      for (const example of document.querySelectorAll('[data-example]')) {
        example.disabled = !data.communities[example.dataset.example];
      }
      setStatus();
      render();
    } catch (error) {
      console.error('AmbientIA:', error);
      setStatus(location.protocol === 'file:'
        ? 'Abre AmbientIA con iniciar.cmd o ejecuta node server.js y entra a http://127.0.0.1:4183.'
        : 'No se pudo cargar el catálogo de Ciclón de Datos. Vuelve a intentarlo.', true);
    } finally { state.loading = false; }
  }

  get('hero-search').addEventListener('click', () => {
    if (heroPicker.hasSelection()) runSearch();
  });
  get('workspace-search').addEventListener('click', () => runSearch());
  get('lens-select').addEventListener('change', (event) => {
    if (!lensLabel(event.target.value)) return;
    state.lens = event.target.value;
    runSearch(false);
  });
  get('destination-country').addEventListener('change', (event) => {
    state.destinationCode = event.target.value;
    runSearch(false);
  });
  get('map-scope').addEventListener('click', (event) => {
    const button = event.target.closest('[data-result-mode]');
    if (button) setResultMode(button.dataset.resultMode);
  });
  get('workspace-back').addEventListener('click', () => {
    state.view = state.view === 'details' ? 'compare' : 'results';
    render();
    navigate('explorer');
  });
  get('tab-results').addEventListener('click', () => setTab('results'));
  get('tab-map').addEventListener('click', () => setTab('map'));
  const menu = get('menu-toggle');
  const menuIsOpen = () => menu.getAttribute('aria-expanded') === 'true';
  menu.addEventListener('click', () => menu.setAttribute('aria-expanded', String(!menuIsOpen())));
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !menuIsOpen()) return;
    menu.setAttribute('aria-expanded', 'false');
    menu.focus({ preventScroll: true });
  });
  document.addEventListener('click', (event) => {
    const fromMenu = menuIsOpen() && get('site-nav').contains(event.target);
    if (menuIsOpen() && !menu.contains(event.target)) {
      menu.setAttribute('aria-expanded', 'false');
      if (fromMenu) menu.focus({ preventScroll: true });
    }
    const screenLink = event.target.closest('[data-screen-link]');
    if (screenLink) {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      navigate(screenLink.dataset.screenLink);
      return;
    }
    const example = event.target.closest('[data-example]');
    const match = event.target.closest('[data-match]');
    const resultPage = event.target.closest('[data-result-page]');
    if (example && state.data) chooseOrigin(example.dataset.example, screen === 'home' ? undefined : 'explorer');
    else if (match) openComparison(match.dataset.match);
    else if (resultPage) changeResultsPage(Number(resultPage.dataset.resultPage));
    else if (event.target.closest('[data-details]')) { state.view = 'details'; render(); navigate('explorer'); }
    else if (event.target.closest('#sources-open, [data-sources]')) { event.preventDefault(); openSources(); }
    else if (event.target.closest('#guide-open, #cauce-open, [data-guide]')) {
      guide.open(fromMenu ? menu : event.target.closest('button'));
    }
    else if (event.target.closest('[data-close-dialog]')) event.target.closest('dialog')?.close();
    else if (event.target.closest('[data-retry]')) loadData();
  });

  get('skip-link').addEventListener('click', (event) => {
    event.preventDefault();
    get(screenHeadings[screen]).focus();
  });
  window.addEventListener('popstate', syncScreen);
  window.addEventListener('hashchange', syncScreen);
  showScreen(screenFromLocation(), false);
  loadData();
})();
