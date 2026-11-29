(() => {
  'use strict';

  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
  const percent = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const suggestionTypes = ['similar', 'regional'];
  const typeLabel = { similar: 'Caso de una comunidad parecida', regional: 'Referencia regional' };
  const caseIllustrations = {
    'NF-01': 'barrios', 'NF-02': 'verde', 'NF-03': 'barrios', 'NF-04': 'barrios', 'NF-05': 'barrios',
    'NF-06': 'bosque', 'NF-07': 'agua', 'NF-08': 'agua', 'NF-09': 'agua',
    'NF-10': 'verde', 'NF-11': 'verde', 'NF-12': 'huertos', 'NF-13': 'verde', 'NF-14': 'huertos',
    'NF-15': 'manglar', 'NF-16': 'manglar', 'NF-17': 'manglar', 'NF-18': 'barrios',
    'NF-19': 'agua', 'NF-20': 'agua', 'NF-21': 'agua',
  };
  const caseGuide = {
    'NF-01': {
      action: 'En Estelí, Nicaragua, los vecinos limpiaron desagües, repararon techos y construyeron barreras contra las inundaciones.',
      problem: 'Las lluvias fuertes hacían desbordar los desagües e inundaban las casas.',
      outcome: 'Según el informe, se inundaron menos casas y se protegieron las herramientas de pequeños negocios.',
    },
    'NF-02': {
      action: 'En Medellín, Colombia, sembraron árboles en las laderas y conectaron barrios con un teleférico.',
      problem: 'Los barrios en las laderas sufrían deslizamientos, inundaciones y calor. También era difícil llegar a ellos.',
      outcome: 'El informe dice que hizo menos calor y que las laderas quedaron más firmes. El viaje al trabajo bajó a unos siete minutos.',
    },
    'NF-03': {
      action: 'En Porto Alegre, Brasil, los vecinos ayudaron a elegir obras contra las inundaciones. Buscaron mejorar los desagües y dejar que la lluvia entrara en la tierra.',
      problem: 'Las calles se inundaban porque los desagües no podían llevarse toda el agua de lluvia.',
      outcome: 'La comunidad pudo decidir qué obras contra las inundaciones se harían primero.',
    },
    'NF-04': {
      action: 'En El Progreso, Honduras, el municipio usó mapas de riesgo para decidir dónde evitar nuevas construcciones.',
      problem: 'La ciudad crecía hacia lugares que se inundan con facilidad.',
      outcome: 'El plan ayuda a evitar nuevas viviendas en zonas inundables y a decidir dónde hacen falta obras de protección.',
    },
    'NF-05': {
      action: 'En barrios de Brasil, República Dominicana, Colombia y Perú, se buscó dar a las familias seguridad sobre el terreno donde vivían.',
      problem: 'Las familias de algunos barrios podían perder su vivienda por inundaciones o deslizamientos.',
      outcome: 'Al tener más seguridad sobre la vivienda, las familias pudieron hacer muros y zanjas para protegerla.',
    },
    'NF-06': {
      action: 'En la Amazonía peruana, capacitaron a patrullas de comunidades indígenas y les enviaron avisos cuando se detectaba pérdida de bosque.',
      problem: 'Las comunidades estaban perdiendo parte de sus bosques.',
      outcome: 'El estudio encontró que se perdió menos bosque donde las comunidades recibieron ese apoyo.',
    },
    'NF-07': {
      action: 'En el nordeste de Brasil, se construyeron tanques para que las familias pudieran guardar agua de lluvia.',
      problem: 'En las épocas de sequía, a las familias del campo les costaba conseguir agua.',
      outcome: 'El estudio encontró que las familias quedaron mejor preparadas para la sequía.',
    },
    'NF-08': {
      action: 'En Nicaragua hubo un seguro para agricultores. En Quintana Roo, México, hubo un seguro para los arrecifes de coral.',
      problem: 'Los huracanes y las lluvias fuertes podían dañar los cultivos y los arrecifes.',
      outcome: 'El informe dice que el seguro permitió entregar dinero rápido después de huracanes en Nicaragua y de una tormenta en México.',
    },
    'NF-09': {
      action: 'En Paraguay y Perú, algunas familias del campo recibieron dinero y recursos para producir. También recibieron capacitación.',
      problem: 'Cuando el clima dañaba sus cultivos, hogares del campo perdían parte de sus ingresos.',
      outcome: 'El apoyo buscaba que las familias pudieran recuperarse después de las pérdidas.',
    },
    'NF-10': {
      action: 'En Bogotá, Colombia, recuperaron humedales, zonas donde se junta el agua. También hicieron jardines que recogen la lluvia.',
      problem: 'La ciudad sufría inundaciones y había zonas donde hacía mucho calor.',
      outcome: 'Estas obras ayudan a retener agua de lluvia y a refrescar las zonas cercanas.',
    },
    'NF-11': {
      action: 'En Ciudad de México, crearon caminos con árboles, recuperaron espacios de barrio y apoyaron el cultivo en terrenos rodeados de canales.',
      problem: 'Había mucho calor, el agua de lluvia corría por las calles y faltaba agua en zonas cercanas a la ciudad.',
      outcome: 'Estas acciones ayudaron a que el agua entrara en el suelo, a bajar el calor y a mantener los cultivos.',
    },
    'NF-12': {
      action: 'En Lima, Perú, la Chacrita Productiva cultivó alimentos en espacios pequeños. Para regar, usó agua que había pasado por un tratamiento.',
      problem: 'Faltaba agua y a algunas familias les costaba acceder a alimentos.',
      outcome: 'El proyecto permitió cultivar alimentos sin usar agua potable para regar.',
    },
    'NF-13': {
      action: 'En São Paulo, Brasil, los vecinos ayudaron a hacer un jardín que recoge agua de lluvia y un bosque pequeño.',
      problem: 'La lluvia se acumulaba con rapidez donde el pavimento no dejaba que el agua entrara en la tierra.',
      outcome: 'El jardín ayudó a que el agua entrara en el suelo y se acumulara menos en la calle.',
    },
    'NF-14': {
      action: 'En el Valle de México, volvieron a usar agua tratada para regar. En Colombia, combinaron la ganadería con árboles y pastos.',
      problem: 'Los campos sufrían falta de agua y el suelo se iba deteriorando.',
      outcome: 'El informe registró un aumento del 25% en la producción de leche donde se combinó la ganadería con árboles.',
    },
    'NF-15': {
      action: 'En el Caribe, cuidaron y recuperaron manglares. Son bosques de la costa que ayudan a protegerla de las tormentas.',
      problem: 'Los huracanes hacían subir el agua del mar y afectaban la economía de las zonas costeras.',
      outcome: 'El estudio encontró que, después de los huracanes, las zonas con franjas anchas de manglar perdieron menos actividad económica.',
    },
    'NF-16': {
      action: 'En varias costas de América Latina y el Caribe, combinaron manglares con barreras para frenar el agua del mar.',
      problem: 'Las tormentas empujaban el agua del mar hacia zonas bajas de la costa.',
      outcome: 'El informe encontró que estas medidas redujeron la fuerza del agua del mar durante tormentas en varias zonas.',
    },
    'NF-17': {
      action: 'En la isla de Chira, Costa Rica, mujeres de la comunidad organizaron dos viveros para cultivar plantas de manglar.',
      problem: 'La costa estaba perdiendo manglares y la pesca se veía afectada.',
      outcome: 'Según el informe, se plantaron más de 8.000 plantas de manglar y sobrevivió más del 90%.',
    },
    'NF-18': {
      action: 'En Haití, Jamaica y República Dominicana organizaron avisos para que la gente supiera cuándo ponerse a salvo durante una tormenta.',
      problem: 'Las inundaciones repentinas y los huracanes dejaban poco tiempo para ponerse a salvo.',
      outcome: 'Los avisos dieron a las comunidades más tiempo para salir de zonas de peligro.',
    },
    'NF-19': {
      action: 'En Guatemala y Haití, se planteó mejorar el riego y usar semillas que resisten mejor la falta de agua.',
      problem: 'Una sequía hizo que muchas familias del campo perdieran sus cultivos.',
      outcome: 'Las medidas buscaban ayudar a los pequeños agricultores a volver a producir después de perder sus cultivos.',
    },
    'NF-20': {
      action: 'En el Corredor Seco de Nicaragua, hicieron pequeños depósitos para guardar agua y sembraron cultivos que aguantan mejor la sequía.',
      problem: 'La falta de lluvia dañaba cultivos de maíz y frijol.',
      outcome: 'Las medidas ayudan a guardar humedad en el suelo y a proteger parte de la cosecha cuando pasan muchos días sin llover.',
    },
    'NF-21': {
      action: 'En Puno, Perú, usaron datos de satélite para detectar una posible sequía en los cultivos de avena. Podían avisar unos dos meses y medio antes.',
      problem: 'La sequía reducía la cantidad de alimento disponible para el ganado.',
      outcome: 'El aviso da tiempo para guardar alimento para el ganado y preparar el riego.',
    },
  };
  const placeName = (place) => `${place.name}, ${place.country}`;
  const sourceLocation = (record) => `${record.scope} · ${record.country}`;
  const illustration = (name) => name ? `<figure class="solution-illustration">
    <img src="assets/soluciones/${name}.jpg" width="900" height="600" loading="lazy" decoding="async" alt="">
    <figcaption>Ilustración temática</figcaption>
  </figure>` : '';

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
    const { action, problem, outcome } = caseGuide[record.id] ?? {};
    const summary = action ?? `Encontré el caso «${record.title}». Puedes ver qué hicieron en el informe.`;
    const similarity = Number.isFinite(score)
      ? `${place.name} y ${reference.name} se parecen en un ${percent.format(score)}% según los datos del entorno.` : '';
    return {
      summary, problem, outcome, url: source.url, record, similarity,
      reference: `Puedes leer el informe de ${source.publisher} de ${source.year}. La ficha indica la página del caso.`,
    };
  }

  function proposalButton(place, hasContribution = false) {
    const label = hasContribution ? 'Proponer otra solución' : 'Contactar al equipo';
    return `<button class="button ${hasContribution ? 'secondary' : 'primary'}" type="button" data-solution-contact="${escape(place.id)}"
      aria-label="${label} · ${escape(placeName(place))}" aria-haspopup="dialog" aria-controls="solution-proposal">${label}</button>`;
  }

  function renderCard(entry, source, withGuide) {
    const { record, locations, place, reference, type, score } = entry;
    const label = locations ? `Caso registrado en ${locations.map(item => item.name).join(' y ')}` : typeLabel[type];
    const similarity = Number.isFinite(score) ? `<strong>${percent.format(score)} %</strong> de similitud ambiental con ${escape(placeName(reference))}` : '';
    const relationship = type === 'local' && place ? `<strong>Referencia para ${escape(placeName(place))}</strong>` : '';
    const picture = illustration(caseIllustrations[record.id]);
    return `<article class="solution-case" data-solution-id="${escape(record.id)}">
      <header class="solution-case-header${picture ? ' solution-case-illustrated' : ''}">
        <div>
          <p class="solution-kind" data-kind="${type}">${escape(label)}</p>
          <h4 class="solution-case-title">${escape(record.title)}</h4>
          <p class="solution-location">${escape(sourceLocation(record))}</p>
          ${relationship || similarity ? `<p class="solution-similarity">${[relationship, similarity].filter(Boolean).join(' · ')}</p>` : ''}
        </div>
        ${picture}
      </header>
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
      ${!withGuide ? `<button class="button secondary solution-case-ask" type="button" data-solution-ask="${escape(record.id)}" aria-haspopup="dialog" aria-controls="guide">Preguntar a Molinerito</button>` : ''}
    </article>`;
  }

  function renderContributions(places, contributions, undocumentedPlaces) {
    const entries = places.map(place => ({ place, cases: contributions.filter(entry => entry.localityId === place.id) }));
    const missing = entries.filter(({ cases }) => !cases.length).map(({ place }) => place);
    const published = entries.filter(({ cases }) => cases.length).map(({ place, cases }) => `
      <div class="solution-contribution-list">
        ${cases.map(entry => `<article class="solution-contribution">
          <p class="solution-location">${escape(placeName(place))}</p>
          <h4>${escape(entry.title)}</h4>
          <p>${escape(entry.description)}</p>
          ${entry.credit ? `<p class="solution-contribution-credit">Compartido por ${escape(entry.credit)}</p>` : ''}
        </article>`).join('')}
        ${proposalButton(place, true)}
      </div>`).join('');
    if (!missing.length) return { notice: '', cards: published };
    const names = missing.map(placeName).map(escape).join(' y ');
    const note = missing.every(place => undocumentedPlaces.includes(place))
      ? 'Aún no hay un caso documentado'
      : 'Aún no hay aportes vecinales publicados';
    const notice = `<p class="solution-local-note">${note} en ${names}.</p>`;
    const invitation = `<div class="solution-invitation">
      <div class="solution-invitation-copy">
        <h4>¿Quieres ser la primera persona en compartir una solución de tu comunidad?</h4>
        <p>Para que el equipo pueda revisar tu propuesta, cuéntanos:</p>
        <ul class="solution-invitation-list">
          <li><strong>El problema ambiental.</strong> Qué ocurría y en qué parte de tu comunidad.</li>
          <li><strong>Qué hicieron.</strong> Qué solución pusieron en práctica y quiénes participaron.</li>
          <li><strong>Qué cambió o qué aprendieron.</strong> Si ya observaron algún resultado, cuéntalo junto con lo que hicieron.</li>
          <li><strong>Un enlace de respaldo (opcional).</strong> Puede ser una nota, un informe o fotos del trabajo.</li>
        </ul>
        <div class="solution-contact-actions">${missing.map(place => `<div>
          ${missing.length > 1 ? `<strong>${escape(placeName(place))}</strong>` : ''}${proposalButton(place)}
        </div>`).join('')}</div>
      </div>
      ${illustration('aportes')}
    </div>`;
    return published ? { notice: '', cards: published + notice + invitation } : { notice, cards: invitation };
  }

  const guideMarkup = (record) => `<div class="context-guide solution-guide">
    <span class="context-mascot" aria-hidden="true">
      <img src="assets/molinerito-reposo.png" width="256" height="256" alt="">
      <img class="cauce-avatar-speaking" src="assets/molinerito.png" width="256" height="256" alt="">
    </span>
    <div class="context-bubble">
      <p>¿Te cuento qué hicieron en este caso?</p>
      <div class="context-actions">
        <button class="context-ask" type="button" data-solution-ask="${escape(record.id)}" aria-haspopup="dialog" aria-controls="guide" aria-label="Preguntar a Molinerito sobre ${escape(record.title)}">Preguntar</button>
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
    const proposalRecipient = document.getElementById('solution-proposal-recipient').textContent.trim();
    const proposalStatus = document.getElementById('solution-proposal-status');
    const proposalOutput = document.getElementById('solution-proposal-output');
    const draft = proposalOutput.querySelector('textarea');
    let places = [], placeIndex, lens;
    let data, dataRequest, contributions, loading = false, loadError = false;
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
      const undocumentedPlaces = places.filter(place => !registered.some(entry => entry.locations.includes(place)));
      placeIndex ??= undocumentedPlaces.length ? places.indexOf(undocumentedPlaces[0]) : 0;
      const place = places[placeIndex];
      const entries = relevantCases(data.cases, place, model, lens, new Set(registered.map(({ record }) => record.id)));
      const suggestion = entries.find(entry => entry.record.id === selectedCase) ?? entries[0];
      selectedCase = suggestion?.record.id ?? '';
      visibleEntries = suggestion ? [...registered, suggestion] : registered;

      const placeChoices = places.length > 1 ? `<p class="solution-filter-label" id="solution-place-label">Sugerencias para</p>
        <div class="solution-places" role="group" aria-labelledby="solution-place-label">
        ${places.map((item, index) => `<button type="button" data-solution-place="${index}" aria-label="Sugerencias para ${escape(placeName(item))}" aria-pressed="${index === placeIndex}">${escape(item.name)}</button>`).join('')}
      </div>` : '';
      const caseChoices = entries.length > 1 ? `<div class="solution-picker"><label for="solution-case-select">Explorar casos relacionados</label>
        <div class="select-wrap"><select id="solution-case-select">${entries.map(({ record }) =>
          `<option value="${escape(record.id)}"${record.id === selectedCase ? ' selected' : ''}>${escape(record.title)}</option>`).join('')}</select></div></div>` : '';
      const controls = placeChoices || caseChoices ? `<div class="solution-controls">${placeChoices}${caseChoices}</div>` : '';
      const own = registered.map((entry, index) => renderCase(entry, index === 0)).join('');
      const community = contributions ? renderContributions(places, contributions, undocumentedPlaces) : {
        notice: '',
        cards: loading ? '<p class="solution-empty" role="status">Cargando aportes…</p>'
          : '<p class="solution-empty" role="status">No se pudieron cargar los aportes. <button class="button secondary" type="button" data-solution-retry>Reintentar</button></p>',
      };
      content.innerHTML = `<div class="solution-sections">
        <section class="solution-community" aria-labelledby="solution-community-heading">
          <h3 class="solution-section-title" id="solution-community-heading">Aportes de la comunidad</h3>
          <div class="solution-preface">${community.notice}</div>
          <div class="solution-stack">${community.cards}</div>
        </section>
        <section class="solution-public" aria-labelledby="solution-public-heading">
          <h3 class="solution-section-title" id="solution-public-heading">Soluciones de fuentes públicas</h3>
          <div class="solution-preface">${own ? '' : controls}</div>
          <div class="solution-stack">
            ${own}
            ${own ? controls : ''}
            ${suggestion ? renderCase(suggestion, !registered.length)
              : '<p class="solution-empty">Aún no hay casos documentados en comunidades parecidas.</p>'}
          </div>
        </section>
      </div>`;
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

    async function readContributions() {
      const response = await fetch('assets/aportes-comunitarios.json');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const entries = await response.json();
      const communities = readModel().communities;
      if (!Array.isArray(entries) || entries.some(entry => !entry || !Object.hasOwn(communities, entry.localityId)
          || typeof entry.title !== 'string' || !entry.title.trim()
          || typeof entry.description !== 'string' || !entry.description.trim())) {
        throw new Error('Catálogo de aportes incompatible');
      }
      return entries;
    }

    async function load() {
      if (loading) return;
      loading = true;
      loadError = false;
      render();
      const [publicResult, communityResult] = await Promise.allSettled([
        data ?? readCatalogue(), contributions ?? readContributions(),
      ]);
      if (publicResult.status === 'fulfilled') data = publicResult.value;
      else {
        console.error('AmbientIA, soluciones:', publicResult.reason);
        loadError = true;
      }
      if (communityResult.status === 'fulfilled') contributions = communityResult.value;
      else console.error('AmbientIA, aportes:', communityResult.reason);
      loading = false;
      render();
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
      const locality = proposalPlace.textContent;
      const message = ['Propuesta para AmbientIA', `Comunidad: ${locality}`, `Problema ambiental: ${problem}`,
        `Qué hicieron: ${action}`, ...(source ? [`Fuente: ${source}`] : [])].join('\n\n');
      if (event.submitter?.value !== 'copy') {
        const subject = encodeURIComponent(`Propuesta ambiental · ${locality}`);
        const body = encodeURIComponent(message.replace(/\r?\n/g, '\r\n'));
        proposalOutput.hidden = true;
        proposalStatus.textContent = 'Pulsa Enviar en tu correo. Si no se abre, puedes copiar la propuesta.';
        proposalStatus.hidden = false;
        window.location.href = `mailto:${proposalRecipient}?subject=${subject}&body=${body}`;
        return;
      }

      draft.value = message;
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
