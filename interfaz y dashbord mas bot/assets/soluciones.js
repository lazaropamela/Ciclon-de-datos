(() => {
  'use strict';

  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
  const percent = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const suggestionTypes = ['similar', 'regional'];
  const typeLabel = { similar: 'Caso de una comunidad del clúster', regional: 'Referencia regional del clúster' };
  const placeName = (place) => `${place.name}, ${place.country}`;
  const sourceLocation = (record) => `${record.scope} · ${record.country}`;

  function registeredCases(cases, places, model, lens) {
    const entries = [];
    for (const record of cases) {
      const locations = places.filter(place => record.localityIds.includes(place.id));
      const [reference] = locations;
      if (!reference) continue;
      const place = places.find(candidate => !locations.includes(candidate) && candidate.cluster === reference.cluster);
      const score = place ? model.comparison(place, reference, lens)?.score : undefined;
      entries.push({ record, locations, type: 'local', place, reference, score });
    }
    return entries;
  }

  function relevantCases(cases, place, model, lens, excluded) {
    const entries = [];
    for (const record of cases) {
      if (excluded.has(record.id) || !record.clusters.includes(place.cluster)) continue;
      if (!record.localityIds.length) {
        entries.push({ record, place, type: 'regional' });
      } else {
        const candidates = record.localityIds.map(id => model.communities[id])
          .filter(reference => reference?.cluster === place.cluster)
          .map(reference => ({ reference, score: model.comparison(place, reference, lens)?.score }));
        candidates.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
        if (candidates.length) entries.push({ record, place, type: 'similar', ...candidates[0] });
      }
    }
    return entries.sort((a, b) => suggestionTypes.indexOf(a.type) - suggestionTypes.indexOf(b.type)
      || (b.score ?? -1) - (a.score ?? -1) || a.record.id.localeCompare(b.record.id));
  }

  function guideCase({ record, place, reference, score }, sources) {
    const source = sources[record.source];
    const lines = [`${record.title}. El informe documenta el caso en ${sourceLocation(record)}.`,
      `El problema fue ${record.problem}.`, `La medida consistió en ${record.action}.`,
      `El informe reporta ${record.outcome}.`];
    const similarity = Number.isFinite(score)
      ? `La similitud ambiental de ${place.name} con ${reference.name} es de ${percent.format(score)} por ciento. Puedes revisar las condiciones locales antes de adaptar la medida.` : '';
    if (similarity) lines.push(similarity);
    lines.push(`La referencia es ${source.publisher}, ${source.year}, ${record.page}.`);
    return { lines, url: source.url, record, similarity };
  }

  function proposalButton(place, hasCase) {
    const label = hasCase ? 'Proponer otra solución' : 'Contactar al equipo';
    return `<button class="button ${hasCase ? 'secondary' : 'primary'}" type="button" data-solution-contact="${escape(place.id)}"
      aria-label="${label} · ${escape(placeName(place))}" aria-haspopup="dialog" aria-controls="solution-proposal">${label}</button>`;
  }

  function renderCard(entry, source, withGuide) {
    const { record, locations, place, reference, type, score } = entry;
    const heading = type === 'local' ? 'h3' : 'h4';
    const label = locations ? `Caso registrado en ${locations.map(item => item.name).join(' y ')}` : typeLabel[type];
    const similarity = Number.isFinite(score) ? `<strong>${percent.format(score)} %</strong> de similitud ambiental con ${escape(placeName(reference))}` : '';
    const relationship = type === 'local' && place ? `<strong>Referencia para ${escape(placeName(place))}</strong>` : '';
    const actions = [
      ...(locations?.map(item => proposalButton(item, true)) ?? []),
      ...(!withGuide ? [`<button class="button secondary" type="button" data-solution-ask="${escape(record.id)}" aria-haspopup="dialog" aria-controls="guide">Preguntar a Molinerito</button>`] : []),
    ];
    return `<article class="solution-case" data-solution-id="${escape(record.id)}">
      <p class="solution-kind" data-kind="${type}">${escape(label)}</p>
      <${heading} class="solution-case-title">${escape(record.title)}</${heading}>
      <p class="solution-location">${escape(sourceLocation(record))}</p>
      ${relationship || similarity ? `<p class="solution-similarity">${[relationship, similarity].filter(Boolean).join(' · ')}</p>` : ''}
      <dl class="solution-facts">
        <div><dt>Problema ambiental</dt><dd>${escape(record.problem)}</dd></div>
        <div><dt>Qué hicieron</dt><dd>${escape(record.action)}</dd></div>
        <div><dt>Resultado o mecanismo reportado</dt><dd>${escape(record.outcome)}</dd></div>
      </dl>
      <div class="solution-source">
        <a href="${escape(source.url)}" target="_blank" rel="noopener">Ver informe <span aria-hidden="true">↗</span></a>
        <span>${escape(source.publisher)} · ${escape(source.year)} · ${escape(record.page)}</span>
      </div>
      <details class="solution-credit">
        <summary>Crédito y licencia</summary>
        <p>${escape(source.author)}. <cite>${escape(source.title)}</cite>. ${escape(source.publisher)}, ${escape(source.year)}. ${escape(record.page)}.</p>
        <p>Ficha en español del equipo Ciclón de Datos. <a href="${escape(source.licenseUrl)}" target="_blank" rel="noopener">${escape(record.license)}</a>.</p>
      </details>
      ${actions.length ? `<div class="solution-case-actions">${actions.join('')}</div>` : ''}
    </article>`;
  }

  const guideMarkup = (record) => `<div class="context-guide solution-guide">
    <span class="context-mascot" aria-hidden="true">
      <img src="assets/molinerito-reposo.png" width="256" height="256" alt="">
      <img class="cauce-avatar-speaking" src="assets/molinerito.png" width="256" height="256" alt="">
    </span>
    <div class="context-bubble">
      <p>¿Te cuento qué hicieron en este caso?</p>
      <div class="context-actions">
        <button class="context-ask" type="button" data-solution-ask="${escape(record.id)}" aria-haspopup="dialog" aria-controls="guide">Preguntar<span class="sr-only"> a Molinerito sobre esta solución</span></button>
        <button class="context-listen" type="button" data-solution-voice aria-label="Escuchar a Molinerito" title="Escuchar a Molinerito" aria-pressed="false">
          <svg class="ui-icon" aria-hidden="true"><use href="#icon-audio"/></svg>
        </button>
      </div>
      <p class="context-voice-status" role="status" hidden></p>
    </div>
  </div>`;

  function create(section, { readModel, guide }) {
    const content = section.querySelector('#solutions-content');
    const proposal = document.getElementById('solution-proposal');
    const form = document.getElementById('solution-proposal-form');
    const proposalPlace = document.getElementById('solution-proposal-place');
    const proposalStatus = document.getElementById('solution-proposal-status');
    const proposalOutput = document.getElementById('solution-proposal-output');
    const draft = proposalOutput.querySelector('textarea');
    let places = [], placeIndex, lens;
    let data, dataRequest, loading = false, loadError = false;
    let selectedCase = '', visibleEntries = [];

    if ('IntersectionObserver' in window) {
      const visibility = new IntersectionObserver(([entry]) => {
        document.body.toggleAttribute('data-solutions-visible', entry.isIntersecting);
      }, { threshold: 0.01 });
      visibility.observe(section);
    }

    function renderCase(entry, withGuide) {
      const card = renderCard(entry, data.sources[entry.record.source], withGuide);
      return withGuide ? `<div class="solution-layout">${card}${guideMarkup(entry.record)}</div>` : card;
    }

    function render() {
      guide.clearSolution();
      section.hidden = !places.length;
      visibleEntries = [];
      if (!places.length) {
        content.replaceChildren();
        return;
      }
      if (!data) {
        content.innerHTML = loadError
          ? '<p class="solution-empty" role="status">No se pudieron cargar los casos. <button class="button secondary" type="button" data-solution-retry>Reintentar</button></p>'
          : '<p class="solution-empty" role="status">Cargando soluciones…</p>';
        return;
      }

      const model = readModel();
      const registered = registeredCases(data.cases, places, model, lens);
      const missing = places.filter(place => !registered.some(entry => entry.locations.includes(place)));
      placeIndex ??= missing.length ? places.indexOf(missing[0]) : 0;
      const place = places[placeIndex];
      const entries = relevantCases(data.cases, place, model, lens, new Set(registered.map(({ record }) => record.id)));
      const suggestion = entries.find(entry => entry.record.id === selectedCase) ?? entries[0];
      selectedCase = suggestion?.record.id ?? '';
      visibleEntries = suggestion ? [...registered, suggestion] : registered;

      const placeChoices = places.length > 1 ? `<div class="solution-places" role="group" aria-label="Mostrar sugerencias para">
        ${places.map((item, index) => `<button type="button" data-solution-place="${index}" aria-label="Sugerencias para ${escape(placeName(item))}" aria-pressed="${index === placeIndex}">${escape(item.name)}</button>`).join('')}
      </div>` : '';
      const caseChoices = entries.length > 1 ? `<div class="solution-picker"><label for="solution-case-select">Casos del clúster</label>
        <div class="select-wrap"><select id="solution-case-select">${suggestionTypes.map(type => {
          const options = entries.filter(entry => entry.type === type).map(({ record }) =>
            `<option value="${escape(record.id)}"${record.id === selectedCase ? ' selected' : ''}>${escape(record.title)}</option>`).join('');
          return options ? `<optgroup label="${typeLabel[type]}">${options}</optgroup>` : '';
        }).join('')}</select></div></div>` : '';
      const own = registered.map((entry, index) => renderCase(entry, index === 0)).join('');
      const contacts = missing.map(item => `<aside class="solution-contact">
        <div><h3>Todavía no hay una solución registrada en ${escape(item.name)}</h3><p>Si conoces una, cuéntale al equipo qué se hizo.</p></div>
        ${proposalButton(item, false)}
      </aside>`).join('');
      content.innerHTML = `<div class="solution-local-cases">${own}${contacts}</div>
        <section class="solution-related" aria-labelledby="solution-related-heading">
          <h3 id="solution-related-heading">Soluciones de comunidades parecidas</h3>
          ${placeChoices}${caseChoices}
          ${suggestion ? renderCase(suggestion, !registered.length)
            : '<p class="solution-empty">El catálogo aún no reúne otros casos para este clúster.</p>'}
        </section>`;
    }

    function readCatalogue() {
      dataRequest ??= fetch('assets/soluciones-ambientales.json').then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const downloaded = await response.json();
        if (downloaded.catalogueRevision !== readModel().definition.revision
            || !Array.isArray(downloaded.cases) || !downloaded.sources) throw new Error('Catálogo de soluciones incompatible');
        return downloaded;
      }).catch((error) => {
        dataRequest = undefined;
        throw error;
      });
      return dataRequest;
    }

    async function load() {
      if (loading) return;
      loading = true;
      loadError = false;
      render();
      try {
        data = await readCatalogue();
      } catch (error) {
        console.error('AmbientIA, soluciones:', error);
        loadError = true;
      } finally {
        loading = false;
        render();
      }
    }

    section.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-solution-place')) {
        const next = Number(button.dataset.solutionPlace);
        if (next === placeIndex) return;
        placeIndex = next;
        selectedCase = '';
        render();
        section.querySelector('[data-solution-place="' + next + '"]').focus({ preventScroll: true });
      } else if (button.hasAttribute('data-solution-retry')) {
        load();
      } else if (button.hasAttribute('data-solution-contact')) {
        const place = places.find(item => item.id === button.dataset.solutionContact);
        if (!place) return;
        guide.stopSolutionVoice();
        proposalPlace.textContent = placeName(place);
        form.reset();
        proposalStatus.hidden = true;
        proposalOutput.hidden = true;
        proposal.showModal();
      } else if (button.hasAttribute('data-solution-voice')) {
        guide.listenSolution(button);
      } else if (button.hasAttribute('data-solution-ask')) {
        const entry = visibleEntries.find(item => item.record.id === button.dataset.solutionAsk);
        if (!entry) return;
        guide.openSolution(button, guideCase(entry, data.sources));
      }
    });

    content.addEventListener('change', (event) => {
      if (event.target.id !== 'solution-case-select') return;
      selectedCase = event.target.value;
      render();
      content.querySelector('#solution-case-select').focus({ preventScroll: true });
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const fields = new FormData(form);
      const problem = fields.get('problem').trim();
      const action = fields.get('action').trim();
      const source = fields.get('source').trim();
      if (!problem || !action) {
        proposalStatus.textContent = 'Completa el problema y la solución para preparar tu propuesta.';
        proposalStatus.hidden = false;
        return;
      }
      draft.value = ['Propuesta para AmbientIA', `Localidad: ${proposalPlace.textContent}`, `Problema ambiental: ${problem}`,
        `Qué hicieron: ${action}`, ...(source ? [`Fuente: ${source}`] : [])].join('\n\n');
      proposalOutput.hidden = false;
      try {
        await navigator.clipboard.writeText(draft.value);
        proposalStatus.textContent = 'Borrador copiado. Ya puedes compartirlo con el equipo.';
      } catch {
        draft.focus();
        draft.select();
        proposalStatus.textContent = 'Selecciona y copia el borrador para compartirlo con el equipo.';
      }
      proposalStatus.hidden = false;
    });

    return {
      async readForGuide(place, lens) {
        const model = readModel();
        if (!model || !place) return null;
        const { cases, sources } = await readCatalogue();
        const registered = registeredCases(cases, [place], model, lens);
        const excluded = new Set(registered.map(({ record }) => record.id));
        const [suggestion] = relevantCases(cases, place, model, lens, excluded);
        return {
          place: placeName(place),
          group: place.group,
          cases: registered.map(entry => guideCase(entry, sources)),
          suggestion: suggestion && {
            ...guideCase(suggestion, sources),
            type: suggestion.type,
          },
        };
      },
      show(nextPlaces, nextLens) {
        if (lens === nextLens && places.length === nextPlaces.length && places.every((place, i) => place.id === nextPlaces[i].id)) return;
        places = nextPlaces;
        lens = nextLens;
        placeIndex = undefined;
        selectedCase = '';
        if (places.length && !data && !loading && !loadError) load();
        else render();
      },
    };
  }

  window.AmbientiaSolutions = Object.freeze({ create });
})();
