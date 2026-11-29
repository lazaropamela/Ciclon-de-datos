(() => {
  'use strict';

  const botName = 'Molinerito';
  const topics = [
    ['outside', /\b(?:pronostico|llovera|va a llover|manana|hoy|tiempo real|riesgos?|inundacion)\b/],
    ['coverage', /\b(?:cobertura|sin datos?|faltan|faltantes|cuantas variables)\b/],
    ['sources', /\b(?:fuentes?|basinatlas|geonames|gower|licencias?|metodo|de donde salen)\b/],
    ['example', /\bejemplo\b/],
    ['score', /\b(?:puntaje|puntuacion|score)\b/],
    ['difference', /\b(?:diferencias?|difieren|que cambia)\b/],
    ['comparison', /\b(?:parec\w*|compar\w*|coinciden\w*|similitud|similares?)\b/],
    ['start', /\b(?:mapa|ayuda|emp(?:ie|e)z\w*|com(?:ie|e)nz\w*|buscar|selector)\b/],
  ];
  const scoreMeaning = 'El puntaje resume el parecido de las subcuencas con los indicadores y pesos del enfoque elegido.';
  const labelByAction = {
    details: 'Ver indicadores y fuentes',
    sources: 'Abrir Fuentes y método',
    example: 'Abrir el ejemplo de Huancayo',
  };
  const countryAliases = [
    [/\b(?:brasil|brazil|brasileir[ao]s?|brasilen[ao]s?|brasiler[ao]s?|brazilians?)\b/, 'BR'],
    [/\b(?:peru|peruan[ao]s?)\b/, 'PE'],
    [/\b(?:argentina|argentin[ao]s?)\b/, 'AR'],
    [/\b(?:bolivia|bolivian[ao]s?)\b/, 'BO'],
    [/\b(?:chile|chilen[ao]s?)\b/, 'CL'],
    [/\b(?:mexico|mexican[ao]s?)\b/, 'MX'],
    [/\b(?:panama|panamen[ao]s?)\b/, 'PA'],
  ];
  const centralAmerica = {
    names: /\b(?:centro\s*america|america central|centroamerican[oa]s?)\b/,
    countries: new Set(['BZ', 'CR', 'SV', 'GT', 'HN', 'NI', 'PA']),
  };
  const listQuestion = /\b(?:cidades?|ciudad(?:es)?|localidades?|poblacion(?:es)?|comunidades?|pueblos?|lugares?|hay|tenemos|tienes|algun[ao]s?|cuales|disponibles)\b/;
  const similarityQuestion = /\b(?:compatib\w*|parec\w*|compar\w*\s+(?:con|entre)|coinciden\w*|simil\w*|semej\w*|afines?)\b/;
  const membershipQuestion = /\b(?:es|seria|esta|queda|pertenece|forma parte|se considera)\b/;
  const countryQuestion = /\b(?:(?:que|cual) pais|cual es el pais|donde (?:esta|queda))\b/;
  const referredPlace = /\b(?:(?:ese|esa|este|esta|aquel|aquella) (?:lugar|pais|localidad|comunidad|zona|ciudad)|los de (?:ahi|alli|alla)|las de (?:ahi|alli|alla))\b/;
  const greeting = /^(?:(?:hola|buenos dias|buenas tardes|buenas noches)(?: |$))+/;
  const navigationCommand = /^(?:(?:oye|molinerito|por favor) )*(?:(?:me )?(?:puedes|podrias) )?(?:muestra(?:me)?|mostrar(?:me)?|ubica(?:me)?|ubicar(?:me)?|lleva(?:me)?|llevar(?:me)?|abre(?:me)?|abrir(?:me)?|busca(?:me|s)?|buscar(?:me)?|encuentra(?:me)?|encontrar(?:me)?)\b(?: me\b)?/;
  const overviewPrefix = /^(?:que (?:hay|tenemos) en|cuentame (?:de|sobre)) /;
  const overviewSuffix = / que (?:hay|tenemos)$/;
  const readAloudCommand = /^(?:molinerito )?(?:leeme|lee|dime en voz alta)\b/;
  const currentProfileQuestion = /\b(?:esta ficha|este perfil|estos indicadores|estos datos)\b/;
  const solutionQuestion = /\b(?:solucion(?:es)?|casos? (?:ambientales?|documentados?|registrados?|de)|intervencion(?:es)?|que (?:hicieron|aplicaron|implementaron)|que se (?:hizo|aplico|implemento|uso))\b/;
  const similarSolutionQuestion = /\b(?:parecid[oa]s?|similares?|(?:otro|mismo) cluster|otras? (?:comunidades?|localidades?|ciudades?|casos|soluciones))\b/;
  const historicalProfileQuestion = /\b(?:perfil ambiental|indicadores?(?: ambientales?)?|a que (?:cluster|grupo)|(?:cual|que) (?:es su |es el )?(?:grupo ambiental|cluster))\b/;
  const profileIndicators = [
    [/\bamplitud termica\b/, 'amplitud_termica_anual_c'],
    [/\btemperatura(?: media)?\b/, 'temp_media_anual_subcuenca_c'],
    [/\b(?:precipitacion|lluvia anual)\b/, 'lluvia_anual_subcuenca_mm'],
    [/\bevapotranspiracion\b/, 'evapot_potencial_anual_subcuenca_mm'],
    [/\bescorrentia\b/, 'escorrentia_superficial_anual_mm'],
    [/\bestacionalidad\b/, 'estacionalidad_lluvia_cv'],
    [/\b(?:elevacion|altitud|altura)\b/, 'elevacion_media_subcuenca_m'],
    [/\bpendiente\b/, 'pendiente_media_subcuenca_grados'],
    [/\barcilla\b/, 'suelo_arcilla_subcuenca_pct'],
    [/\barena\b/, 'suelo_arena_subcuenca_pct'],
    [/\bcarbono organico\b/, 'carbono_organico_suelo_subcuenca_t_ha'],
    [/\berosion\b/, 'erosion_suelo_subcuenca_kg_ha_anio'],
    [/\b(?:bosque|cobertura boscosa)\b/, 'bosque_2000_subcuenca_pct'],
  ];
  const list = new Intl.ListFormat('es', { type: 'conjunction' });
  const alphabetical = (a, b) => a.localeCompare(b, 'es');
  const count = new Intl.NumberFormat('es-ES', { useGrouping: 'always' });

  const normalize = window.AmbientiaModel.normalize;
  function questionTopic(text) {
    return topics.find(([, pattern]) => pattern.test(text))?.[0];
  }

  function countriesMentioned(text, countries) {
    const codes = new Map();
    const phrase = ' ' + text + ' ';
    for (const { code, name } of countries.values()) {
      const index = phrase.indexOf(' ' + normalize(name) + ' ');
      if (index >= 0) codes.set(code, index);
    }
    for (const [alias, code] of countryAliases) {
      const index = text.search(alias);
      if (countries.has(code) && index >= 0 && index < (codes.get(code) ?? Infinity)) codes.set(code, index);
    }
    return [...codes.entries()].sort((a, b) => a[1] - b[1]).map(([code]) => countries.get(code));
  }

  function requestedPlace(question) {
    const tail = question.match(
      /\b(?:compatibles?\s+con|(?:parecid[oa]s?|similares?|afines?|se\s+parecen?)\s+(?:a|al)|coincidencias?\s+(?:para|de|del|con))\s+(.+)/iu,
    )?.[1];
    if (!tail) return '';
    return tail.split(/\s+(?:y\s+)?(?:(?:en|de|por)\s+)?(?:qu[eé]|cu[aá]l(?:es)?|c[oó]mo)(?=\s|[?!.;]|$)|\s+(?:por favor|(?:por|en|según)\s+(?:el enfoque de\s+)?(?:clima|agua|balanceado|presi[oó]n humana|costa y manglar))(?=\s|[?!.;]|$)|[?!.;]/iu, 1)[0].trim();
  }

  function matchesNamedPlace(name, findPlaces, countryCode) {
    const matches = findPlaces(name, countryCode);
    const exact = matches.filter(place => normalize(place.name) === normalize(name));
    return exact.length ? exact : matches;
  }

  function localityRequest(text, findPlaces, countries) {
    const command = navigationCommand.exec(text);
    const phrase = text.slice(command?.[0].length ?? 0).trim()
      .replace(/(?: en el mapa| por favor)+$/, '');
    const overview = overviewPrefix.test(phrase) || overviewSuffix.test(phrase);
    const name = phrase.replace(overviewPrefix, '').replace(overviewSuffix, '')
      .replace(/^(?:en|la de|el de|me refiero a) /, '').trim();
    const country = countryAsPlace(name, countries);
    return {
      command: Boolean(command), overview, country,
      places: name && !country ? matchesNamedPlace(name, findPlaces) : [],
    };
  }

  function cataloguePlaces(question, findPlaces, countryCode) {
    const text = question.replace(/[?!.]+\s*$/, '');
    for (const preposition of text.matchAll(/\b(?:en|de|para)\s+/giu)) {
      const name = text.slice(preposition.index + preposition[0].length).trim();
      const matches = matchesNamedPlace(name, findPlaces, countryCode);
      if (matches.length) return matches;
    }
    return [];
  }

  async function interpret(question, context, { previousOrigin, place, possiblePlaces, pendingTopic, lastGeneralTurn }) {
    try {
      const response = await fetch('./api/guia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question, currentOrigin: context.originId, currentLens: context.lens, previousOrigin,
          hasOpenComparison: Boolean(context.comparison), namedOrigin: place?.id,
          possiblePlaces: possiblePlaces.slice(0, 5).map(({ id, name }) => ({ id, name })),
          pendingTopic, lastGeneralTurn,
        }),
        signal: AbortSignal.timeout(12000),
      });
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  }

  function explainSearch(place, result, candidate = '') {
    if (result === undefined) {
      return { lines: ['La búsqueda estará disponible cuando se carguen las comunidades.'] };
    }
    if (!result) {
      return { lines: [`No encontré «${place}» como localidad de origen en esta demo. Puedes consultar las localidades disponibles en el selector.`] };
    }

    if (result.alternatives) return explainAmbiguity(place, result.alternatives);
    const { community, comparison, destination, matches, total, lens, lensLabel } = result;
    const name = `${community.name}, ${community.country}`;
    const openMatches = {
      action: 'matches', originId: community.id, lens, countryCode: destination?.code,
      actionLabel: `Ver clúster de ${community.name} (${count.format(total)})`,
    };
    if (candidate) {
      const lines = comparison
        ? explain('comparison', { comparison }).lines
        : [`Para comparar «${candidate}» con ${community.name}, elige otra localidad con datos suficientes.`];
      return { ...openMatches, lines };
    }
    if (!matches.length) {
      return total ? { ...openMatches, lines: [`El clúster de ${name} tiene localidades disponibles. Prueba otro enfoque para calcular su similitud.`] }
        : { lines: ['No hay otras localidades de este clúster con el filtro de país elegido.'] };
    }

    const scope = destination ? ` en ${destination.name}` : '';
    const lines = [`Estas son las mejores coincidencias en el clúster de ${name}${scope} con el enfoque ${lensLabel}.`];
    for (const match of matches) {
      const { similarity } = match;
      const summary = `${match.name}, ${match.country} · ${match.score}.`;
      lines.push(similarity
        ? `${summary} En ${similarity.label.toLocaleLowerCase('es')}, el modelo registra ${similarity.origin} en ${community.name} y ${similarity.target} en ${match.name}.`
        : summary);
    }
    lines.push('Los indicadores describen las subcuencas de las localidades.');
    return { ...openMatches, lines };
  }

  function explainCountry(result) {
    if (!result) return { lines: ['Dime el país o territorio que quieres explorar.'] };
    const { name, code, origins } = result;
    const examples = [{ id: 'pe-3941584' }, { id: 'pe-3939459' }, { id: 'ar-3832594' }]
      .flatMap(({ id }) => origins.find(place => place.id === id)?.name ?? []);
    const names = [...new Set([...examples, ...origins.slice(0, 12).map(place => place.name)])].slice(0, 4);
    return {
      lines: [`${name} tiene ${count.format(origins.length)} ${origins.length === 1 ? 'localidad que puedes explorar' : 'localidades que puedes explorar'} en la base de Ciclón de Datos.`,
        `Por ejemplo, ${list.format(names)}.`],
      action: 'country', countryCode: code, actionLabel: `Ver ${name} en el mapa`,
    };
  }

  function mapAction(origins) {
    if (origins.length !== 1) return {};
    const { id, name } = origins[0];
    return { action: 'origin', originId: id, actionLabel: `Ver ${name} en el mapa` };
  }

  function explainCentralAmerica(countries) {
    const members = [...countries.values()].filter(({ code }) => centralAmerica.countries.has(code));
    const origins = members.flatMap(country => country.origins);
    const names = list.format(members.map(({ name }) => name).sort(alphabetical));
    const lines = [`La base tiene ${count.format(origins.length)} localidades en Centroamérica. Puedes explorar ${names}.`];
    return { lines, ...mapAction(origins) };
  }

  function explainAmbiguity(place, alternatives) {
    const countries = [...new Set(alternatives.map(locality => locality.country))];
    if (alternatives.length <= 4) {
      return {
        lines: [`Encontré ${alternatives.length} localidades con este nombre. ¿A cuál te refieres?`],
        choices: alternatives.map(locality => ({
          action: 'origin', originId: locality.id,
          actionLabel: `${locality.name} · ${locality.country} · ${locality.group} (${locality.lat.toFixed(3)}, ${locality.lng.toFixed(3)})`,
        })),
      };
    }
    const qualifier = countries.length > 1 ? ` Indica el país. Aparece en ${list.format(countries.slice(0, 6))}.`
      : ' Usa el buscador para elegir la que corresponde por sus coordenadas.';
    return { lines: [`Encontré ${count.format(alternatives.length)} localidades que coinciden con «${place}».${qualifier}`] };
  }

  function explainPlaceCountry(place) {
    const region = centralAmerica.countries.has(place.country_code) ? ', en Centroamérica' : '';
    return { lines: [`${place.name} está en ${place.country}${region}.`], ...mapAction(place.id ? [place] : []) };
  }

  function answerGeography(text, topic, countries, country, place) {
    if (!countries || topic === 'outside' || similarityQuestion.test(text)) return null;
    if (countryQuestion.test(text) && place) return explainPlaceCountry(place);
    const region = centralAmerica.names.exec(text)?.[0];
    if (region && country && membershipQuestion.test(text) && !listQuestion.test(text)) {
      return centralAmerica.countries.has(country.code)
        ? { lines: [`Sí, ${country.name} está en Centroamérica.`], ...mapAction(country.origins) }
        : { lines: [`${country.name} está fuera de Centroamérica.`] };
    }
    if (region && (listQuestion.test(text) || text === region)) return explainCentralAmerica(countries);
    const hasDistinctLocality = place && place.country_code === country?.code && !countryAsPlace(place.name, countries);
    if (country && !hasDistinctLocality && (listQuestion.test(text) || text === normalize(country.name))) {
      return explainCountry(country);
    }
    return null;
  }

  function referencedCountry(originCode, context, previousCountryCode) {
    const onMap = context.screen === 'explorer';
    const codes = new Set([
      previousCountryCode,
      onMap && context.originCountryCode,
      onMap && context.comparison?.targetCountryCode,
    ].filter(code => code && code !== originCode));
    return codes.size === 1 ? codes.values().next().value : '';
  }

  function countryAsPlace(text, countries) {
    const name = normalize(text).replace(/^(?:(?:las|los) de(?:l)? )?(?:(?:el )?pais )?/, '');
    return [...(countries?.values() ?? [])].find(country => normalize(country.name) === name);
  }

  function lensForQuestion(text, currentLens) {
    const name = text.match(/\b(?:por|en|segun) (?:el enfoque (?:de )?)?(balanceado|clima|climatico|agua|hidrologico)\b/)?.[1];
    return {
      balanceado: 'balanceado', clima: 'climatico', climatico: 'climatico', agua: 'hidrologico',
      hidrologico: 'hidrologico',
    }[name] ?? currentLens;
  }

  function explainCountryMatches(result, lensLabel) {
    const { originCountry, targetCountry, evaluated, total, rows } = result;
    if (originCountry === targetCountry) {
      return { lines: ['La comparación busca localidades de distintos países. Elige otro país para buscar coincidencias.'] };
    }
    if (!rows.length) {
      return { lines: [`Entre los resultados disponibles del enfoque ${lensLabel} para ${originCountry} no aparecen localidades de ${targetCountry}. Puedes consultar con otro enfoque.`] };
    }
    const lines = [`Estas son coincidencias entre ${originCountry} y ${targetCountry} con el enfoque ${lensLabel}. Se encontraron coincidencias para ${count.format(evaluated)} de ${count.format(total)} subcuencas de origen.`];
    for (const { origin, name, score, indicator } of rows) {
      const heading = `${origin} → ${name}, ${targetCountry} · ${score}.`;
      lines.push(indicator
        ? `${heading} ${indicator.label} · ${indicator.origin} en ${origin} y ${indicator.target} en ${name}.`
        : heading);
    }
    lines.push('El puntaje compara indicadores de las subcuencas.');
    return { lines };
  }

  function explain(topic, { comparison: pair, exampleAvailable, profile }, text = '') {
    const lines = [];
    const answer = (action, pairId) => ({ lines, action, pairId });
    if (topic === 'sources') {
      lines.push('AmbientIA usa el CSV final de Ciclón de Datos. BasinATLAS v1.0 aporta indicadores de subcuenca, SoilGrids1km aporta datos de suelo y GeoNames aporta nombres y coordenadas.',
        'Los casos ambientales reúnen fichas con informes del Banco Mundial y la FAO. En cada ficha puedes abrir el informe y consultar su página y licencia.');
      return answer('sources');
    }
    if (topic === 'outside') {
      lines.push('La demo compara indicadores ambientales de subcuencas. Para saber qué cubren los datos y de qué periodos provienen, abre «Fuentes y método».');
      return answer('sources');
    }
    if (topic === 'profile' && profile) {
      lines.push(`La ficha de ${profile.name} resume el entorno de su subcuenca${profile.group ? `, del grupo «${profile.group}»` : ''}.`);
      const keys = new Set(profileIndicators.filter(([pattern]) => pattern.test(text)).map(([, key]) => key));
      const metrics = profile.metrics.filter(({ key, featured, value }) => keys.size ? keys.has(key) : featured && value);
      for (const { label, value } of metrics) {
        lines.push(value ? `El catálogo registra ${value} de ${label}.` : `El catálogo no tiene un valor de ${label} para esta subcuenca.`);
      }
      lines.push('Los indicadores describen la subcuenca y corresponden a los periodos históricos de la fuente.');
      return answer('sources');
    }
    if (topic === 'start') {
      lines.push('Toca una comunidad del mapa para ver su clúster. También puedes elegirla en el buscador y pulsar «Ver comunidades parecidas». En el mapa puedes pasar de «Todas» a «Top 10».');
      return answer(exampleAvailable ? 'example' : undefined);
    }
    if (topic === 'clarify' || topic === 'matches' || topic === 'pair') {
      lines.push('Dime qué localidad quieres explorar. Puedes probar con «¿Qué localidades se parecen a Cusco?»');
      return answer();
    }
    if (topic === 'score') {
      lines.push(pair ? `${pair.origin} y ${pair.target} obtuvieron ${pair.score} con el enfoque ${pair.lens}.` : scoreMeaning);
      if (pair) lines.push(scoreMeaning);
      lines.push('Se interpreta como una medida de similitud dentro del modelo. Para decidir si una experiencia sirve en otro lugar, revisa también los indicadores y el contexto local.');
      return answer(pair ? 'details' : undefined, pair?.id);
    }
    if (['comparison', 'difference', 'coverage'].includes(topic)) {
      if (!pair) {
        lines.push('Abre una comparación para que pueda consultar su puntaje y sus indicadores. Puedes probar con el ejemplo de Huancayo.');
        return answer(exampleAvailable ? 'example' : undefined);
      }
      lines.push(`${pair.origin} y ${pair.target} · ${pair.lens} · ${pair.score}`);
      if (pair.sameBasin) lines.push('Las dos localidades comparten los indicadores de la misma subcuenca.');
      if (topic !== 'coverage') {
        const indicators = topic === 'difference'
          ? [['Una diferencia', pair.difference]]
          : [['Un parecido', pair.similarity], ['Una diferencia', pair.difference]];
        for (const [heading, row] of indicators) {
          if (row) lines.push(`${heading} está en ${row.label.toLocaleLowerCase('es')}, con ${row.origin} en ${pair.origin} y ${row.target} en ${pair.target}.`);
        }
      }
      if (Number.isInteger(pair.coverage) && Number.isInteger(pair.total)) {
        lines.push(`Se usaron ${pair.coverage} de ${pair.total} variables. Los indicadores describen las subcuencas.`);
      }
      return answer('details', pair.id);
    }
    lines.push('Puedo buscar localidades, explicar sus indicadores y consultar soluciones documentadas. Prueba con «¿Qué solución ambiental se aplicó en Lima, Perú?»');
    return answer();
  }

  function contextPrompt({ screen, view, originId, originName, countryName, comparison, destinationName, lens }) {
    if (comparison) {
      const pair = `${comparison.origin} y ${comparison.target}`;
      return {
        key: `${view}/${comparison.id}`,
        hint: view === 'details' ? `¿Te explico los indicadores de ${pair}?` : `¿Te explico la comparación entre ${pair}?`,
        welcome: view === 'details'
          ? `Estás viendo los indicadores de ${pair}. Dime cuál quieres revisar.`
          : `Estás comparando ${pair}. Puedo explicarte en qué se parecen y qué cambia.`,
      };
    }
    if (screen === 'explorer' && originName) {
      const onResults = view === 'results';
      const destination = destinationName ? ` en ${destinationName}` : '';
      return {
        key: onResults ? `${view}/${originId}/${lens}/${destinationName}` : `${view}/${originId}`,
        hint: onResults ? '¿Te explico el puntaje de similitud?' : `¿Quieres que te explique los datos de ${originName}?`,
        welcome: onResults
          ? `Estás viendo las coincidencias de ${originName}${destination}. Pregúntame por el puntaje o por lo que tienen en común.`
          : `Estás viendo la ficha de ${originName}. Puedo explicarte qué indican la temperatura, la lluvia y la elevación que aparecen aquí.`,
      };
    }
    if (screen === 'explorer') {
      return {
        key: `${screen}/${countryName}`,
        hint: countryName ? `¿Te ayudo a explorar ${countryName}?` : '¿Buscamos una comunidad?',
        welcome: countryName ? `Estás explorando ${countryName}. Elige un punto del mapa o dime qué localidad buscas.`
          : 'Elige una localidad en el mapa o dime cuál quieres explorar.',
      };
    }
    return {
      key: 'home',
      hint: '¡Hola! ¿Te ayudo a buscar una localidad en el mapa?',
      welcome: `Hola, soy ${botName}. Te ayudo a explorar el mapa y entender qué se parece y qué cambia entre dos comunidades.`,
    };
  }

  const voiceSetting = 'ambientia.molinerito.voice';
  const speechUnavailable = 'La voz no está disponible en este momento.';
  const dictationUnavailable = 'El dictado no está disponible en este momento. Puedes escribir tu pregunta.';
  const dictationErrors = {
    'not-allowed': 'Permite el micrófono en tu navegador o escribe tu pregunta.',
    'audio-capture': 'No encontré un micrófono disponible. Puedes escribir tu pregunta.',
    'no-speech': 'No alcancé a oírte. Pulsa el micrófono para volver a intentar.',
  };
  const regionNames = new Intl.DisplayNames('es', { type: 'region' });
  const voiceLanguage = (voice) => voice.lang.toLowerCase().replaceAll('_', '-');

  function voicePriority(voice) {
    const language = voiceLanguage(voice);
    const natural = /\b(?:natural|neural|premium|enhanced|mejorad[ao])\b/i.test(voice.name);
    const name = normalize(voice.name);
    if (name === 'google espanol') return 0;
    if (/^google\b/.test(name)) return language === 'es-us' ? 1 : 2;
    if (natural && language === 'es-pe') return /\balex\b/.test(name) ? 3 : 4;
    if (natural && !['es-es', 'es-gq'].includes(language)) return 5;
    if (natural) return 6;
    return language === 'es-pe' ? 7 : 8;
  }

  function spanishVoices(synth) {
    return synth.getVoices().filter(voice => /^es(?:-|$)/.test(voiceLanguage(voice)))
      .sort((a, b) => voicePriority(a) - voicePriority(b) || Number(b.default) - Number(a.default));
  }

  function voiceLabel(voice) {
    const [, region] = voiceLanguage(voice).split('-');
    const name = voice.name.replace(/^Microsoft\s+/i, '').replace(/\s+(?:Online\s+\(Natural\)|-\s*Spanish\b).*$/i, '');
    if (!region || /^google\b/i.test(name)) return name;
    return /^[a-z]{2}$|^\d{3}$/i.test(region) ? `${name} (${regionNames.of(region.toUpperCase())})` : name;
  }

  function speechText(message) {
    const phrases = Array.from(message.querySelectorAll('p'), paragraph => {
      const text = paragraph.textContent.trim()
        .replace(/(\d+(?:,\d+)?)\/100\b/g, '$1 sobre cien')
        .replace(/(?<=\d)\.(?=\d{3}(?:\D|$))/g, '')
        .replace(/\s*·\s*/g, ', ')
        .replace(/\s*→\s*/g, ' con ')
        .replace(/mm\/año/g, 'milímetros al año')
        .replace(/hab\/km²/g, 'habitantes por kilómetro cuadrado')
        .replace(/m s\.n\.m\./g, 'metros sobre el nivel del mar');
      return !text || /[.!?…]$/.test(text) ? text : text + '.';
    });
    return phrases.filter(Boolean).join(' ');
  }

  function create({ readContext, readProfile, readSolutions, searchMatches, readGeography, findPlaces, mentionPlaces, compareCountries, readLensLabel,
    showCountry, showOrigin, showMatches, showExample, showDetails, showSources }) {
    const launcher = document.getElementById('cauce-open');
    const homeSlot = document.getElementById('hero-guide-slot');
    const workspaceSlot = document.getElementById('workspace-guide-slot');
    const resultsSlot = document.getElementById('results-guide-slot');
    const floatingSlot = document.getElementById('floating-guide-slot');
    const launcherHint = document.getElementById('cauce-launcher-hint');
    const bubble = launcher.querySelector('.cauce-launcher-bubble');
    const inlineQuestion = document.getElementById('cauce-inline-question');
    const inlineText = document.getElementById('cauce-inline-text');
    const inlineWorkspace = document.getElementById('workspace-guide-question');
    const contextGuide = document.getElementById('context-guide');
    const contextHint = document.getElementById('context-hint');
    const contextListen = document.getElementById('context-listen');
    const contextVoiceStatus = document.getElementById('context-voice-status');
    const isSolutionVoice = (button) => button?.hasAttribute('data-solution-voice');
    const isInlineVoice = (button) => button === contextListen || isSolutionVoice(button);
    const dialog = document.getElementById('guide');
    const form = document.getElementById('cauce-form');
    const input = document.getElementById('cauce-question');
    const micButton = document.getElementById('cauce-mic');
    const submitButton = form.querySelector('button[type="submit"]');
    const mode = document.getElementById('cauce-mode');
    const status = document.getElementById('cauce-status');
    const contextLabel = document.getElementById('cauce-context');
    const log = document.getElementById('cauce-log');
    const welcome = document.getElementById('cauce-welcome');
    const welcomeScreen = document.getElementById('welcome');
    const welcomeListen = document.getElementById('welcome-listen');
    const welcomeVoiceLabel = document.getElementById('welcome-voice-label');
    const welcomeVoiceStatus = document.getElementById('welcome-voice-status');
    const profileButton = dialog.querySelector('[data-cauce-prompt="profile"]');
    const exampleButton = dialog.querySelector('[data-cauce-prompt="example"]');
    const comparisonButton = dialog.querySelector('[data-cauce-prompt="comparison"]');
    const scoreButton = dialog.querySelector('[data-cauce-prompt="score"]');
    const closeButton = dialog.querySelector('.cauce-close');
    const voiceOptions = document.getElementById('cauce-voice-options');
    const voiceSelect = document.getElementById('cauce-voice-select');
    const compact = window.matchMedia('(max-width: 42rem)');
    const floating = window.matchMedia('(max-width: 900px)');
    const synth = typeof window.SpeechSynthesisUtterance === 'function' ? window.speechSynthesis : null;
    const SpeechRecognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    let trigger;
    let previousOrigin = '';
    let previousCountryCode = '';
    let pendingCountryComparison;
    let pendingLocality;
    let lastGeneralTurn;
    let dictation;
    let dictatedDraft = false;
    let speaking;
    let preferredVoice = '';
    // A null voice means the browser's Spanish default started successfully.
    let activeVoice;
    let lastOpenedContext = '';
    let invitationKey = '';
    let invitationScroll = 0;
    let invitationDismissed = false;
    let welcomeAttempted = false;
    let solutionConversation;

    if (synth) {
      try { preferredVoice = localStorage.getItem(voiceSetting) ?? ''; } catch {}
    }

    function setStatus(text = '') {
      status.textContent = text;
      status.hidden = !text;
    }

    function finishDictation(recognition) {
      if (dictation !== recognition) return false;
      dictation = undefined;
      micButton.setAttribute('aria-pressed', 'false');
      micButton.setAttribute('aria-label', 'Dictar por voz');
      micButton.title = 'Dictar por voz';
      return true;
    }

    function cancelDictation() {
      if (!dictation) return;
      const recognition = dictation;
      finishDictation(recognition);
      recognition.abort();
      setStatus();
    }

    function toggleDictation() {
      if (dictation) {
        dictation.stop();
        return;
      }
      stopSpeech();
      let recognition;
      try {
        recognition = new SpeechRecognition();
        recognition.lang = 'es-PE';
        recognition.continuous = false;
        recognition.interimResults = false;
        dictation = recognition;
        let heardSpeech = false;
        setStatus('Activando el micrófono…');
        micButton.setAttribute('aria-pressed', 'true');
        micButton.setAttribute('aria-label', 'Detener dictado');
        micButton.title = 'Detener dictado';
        recognition.onstart = () => {
          if (dictation === recognition) setStatus('Escuchando…');
        };
        recognition.onresult = ({ results, resultIndex }) => {
          if (dictation !== recognition) return;
          const transcript = Array.from(results).slice(resultIndex)
            .filter(result => result.isFinal).map(result => result[0].transcript.trim()).join(' ');
          if (!transcript) return;
          heardSpeech = true;
          const currentText = input.value.trim();
          const draft = [currentText, transcript].filter(Boolean).join(' ').slice(0, input.maxLength).trimEnd();
          if (draft === currentText) {
            setStatus('La pregunta alcanzó el límite de caracteres. Puedes editarla antes de enviarla.');
            return;
          }
          input.value = draft;
          dictatedDraft = true;
          setStatus('Revisa el texto y pulsa Enviar.');
        };
        recognition.onerror = ({ error }) => {
          if (finishDictation(recognition)) setStatus(dictationErrors[error] ?? dictationUnavailable);
        };
        recognition.onend = () => {
          if (!finishDictation(recognition)) return;
          if (!heardSpeech) setStatus(dictationErrors['no-speech']);
        };
        recognition.start();
      } catch {
        if (recognition) finishDictation(recognition);
        setStatus(dictationUnavailable);
      }
    }

    function setSpeakingButton(button, playing) {
      if (isInlineVoice(button)) {
        const label = playing ? 'Detener audio' : 'Escuchar a Molinerito';
        button.setAttribute('aria-label', label);
        button.title = label;
      } else {
        const label = button === welcomeListen ? welcomeVoiceLabel : button;
        label.textContent = playing ? 'Detener audio' : 'Escuchar';
      }
      button.setAttribute('aria-pressed', String(playing));
    }

    function setSpeechStatus(button, text = '') {
      const voiceStatus = button === welcomeListen ? welcomeVoiceStatus
        : button === contextListen ? contextVoiceStatus
          : isSolutionVoice(button) ? button.closest('.context-bubble').querySelector('[role="status"]') : null;
      if (voiceStatus) {
        voiceStatus.textContent = text;
        voiceStatus.hidden = !text;
      } else if (text || status.textContent === speechUnavailable) setStatus(text);
    }

    function animateSpeech(button, playing) {
      if (button === welcomeListen) welcomeScreen.classList.toggle('welcome-speaking', playing);
      else if (isInlineVoice(button)) button.closest('.context-guide').classList.toggle('cauce-speaking', playing);
      else {
        dialog.classList.toggle('cauce-speaking', playing);
        launcher.classList.toggle('cauce-speaking', playing);
      }
    }

    function finishSpeech() {
      if (!speaking) return;
      const { button, timeout } = speaking;
      speaking = undefined;
      clearTimeout(timeout);
      setSpeakingButton(button, false);
      animateSpeech(button, false);
    }

    function stopSpeech() {
      if (!speaking) return;
      finishSpeech();
      synth.cancel();
    }

    function playSpeech(button, text, voice, fallback, automatic) {
      const utterance = new SpeechSynthesisUtterance(text);
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang ?? 'es-PE';
      utterance.rate = 1.04;
      utterance.pitch = 1.07;
      utterance.onstart = () => {
        if (speaking?.utterance !== utterance) return;
        speaking.started = true;
        clearTimeout(speaking.timeout);
        activeVoice = voice;
        refreshVoiceOptions();
        setSpeakingButton(button, true);
        animateSpeech(button, true);
        setSpeechStatus(button);
      };
      utterance.onend = () => {
        if (speaking?.utterance === utterance) finishSpeech();
      };
      utterance.onerror = ({ error }) => {
        if (speaking?.utterance !== utterance) return;
        const canceled = error === 'canceled' || error === 'interrupted';
        const useFallback = fallback && !canceled && error !== 'not-allowed' && !speaking.started;
        finishSpeech();
        if (useFallback) playSpeech(button, text, fallback, undefined, automatic);
        else if (!canceled && !automatic) setSpeechStatus(button, speechUnavailable);
      };
      speaking = { button, utterance, automatic, started: false };
      if (button === welcomeListen || isInlineVoice(button)) {
        speaking.timeout = setTimeout(() => {
          if (speaking?.utterance !== utterance || speaking.started) return;
          stopSpeech();
          if (!automatic) setSpeechStatus(button, speechUnavailable);
        }, 6000);
      }
      if (!automatic) setSpeakingButton(button, true);
      try {
        synth.speak(utterance);
      } catch {
        finishSpeech();
        if (!automatic) setSpeechStatus(button, speechUnavailable);
      }
    }

    function selectVoice(voices) {
      if (activeVoice === null) return null;
      return voices.find(voice => voice.voiceURI === activeVoice?.voiceURI)
        ?? voices.find(voice => voice.voiceURI === preferredVoice)
        ?? voices[0] ?? null;
    }

    function listen(button, automatic = false) {
      if (!synth) return;
      if (button === welcomeListen) welcomeAttempted = true;
      cancelDictation();
      const wasPlaying = speaking?.button === button && (!speaking.automatic || speaking.started);
      stopSpeech();
      if (wasPlaying) return;
      const voices = spanishVoices(synth);
      const voice = selectVoice(voices);
      const alternatives = voices.filter(candidate => candidate.voiceURI !== voice?.voiceURI);
      const fallback = alternatives.find(candidate => candidate.localService) ?? alternatives[0];
      const text = button === welcomeListen
        ? `${document.getElementById('welcome-heading').textContent} ${document.getElementById('welcome-copy').textContent}`
        : isInlineVoice(button) ? button.closest('.context-bubble').querySelector('p').textContent : speechText(button.closest('article'));
      playSpeech(button, text, voice, fallback, automatic);
    }

    function setWelcomeActive(visible) {
      if (!visible) {
        if (speaking?.button === welcomeListen) stopSpeech();
      } else if (synth && !welcomeAttempted && !speaking && spanishVoices(synth).length) {
        listen(welcomeListen, true);
      }
    }

    function refreshVoiceOptions() {
      const voices = spanishVoices(synth);
      voiceOptions.hidden = !voices.length;
      if (voiceOptions.hidden) return;
      const selected = selectVoice(voices);
      const manual = selected && selected.voiceURI === preferredVoice;
      const automatic = manual ? voices[0] : selected;
      const label = automatic ? voiceLabel(automatic) : 'Voz en español del dispositivo';
      voiceSelect.replaceChildren(new Option(`Automática · ${label}`, ''),
        ...voices.map(voice => new Option(voiceLabel(voice), voice.voiceURI)));
      voiceSelect.value = manual ? preferredVoice : '';
    }

    function showInvitation(show) {
      launcher.classList.toggle('cauce-inviting', show);
      if (show) launcher.setAttribute('aria-describedby', launcherHint.id);
      else launcher.removeAttribute('aria-describedby');
    }

    function arrangeInvitation(hint, available) {
      inlineQuestion.hidden = true;
      showInvitation(available);
      if (!available || !floating.matches) return;
      const { left, right, top, bottom } = bubble.getBoundingClientRect();
      const coversContent = [...document.querySelectorAll('.workspace-title, .workspace-toolbar, .workspace-content')].some((element) => {
        const area = element.getBoundingClientRect();
        return area.width > 0 && area.height > 0 && left < area.right && right > area.left
          && top < area.bottom && bottom > area.top;
      });
      if (!coversContent) return;
      showInvitation(false);
      if (inlineQuestion.parentElement !== inlineWorkspace) inlineWorkspace.append(inlineQuestion);
      inlineText.textContent = hint;
      inlineQuestion.hidden = false;
    }

    function refresh(navigated = false) {
      const context = readContext();
      const { comparison, countryName, exampleAvailable, originName, profile, screen, view } = context;
      const prompt = contextPrompt(context);
      const onResults = screen === 'explorer' && view === 'results';
      const hasContextGuide = screen === 'home' || onResults;
      if (speaking?.button === contextListen && (!hasContextGuide || contextHint.textContent !== prompt.hint)) stopSpeech();
      contextGuide.hidden = !hasContextGuide;
      launcher.hidden = hasContextGuide || screen === 'welcome';
      if (hasContextGuide) {
        const slot = onResults ? resultsSlot : homeSlot;
        if (contextGuide.parentElement !== slot) slot.append(contextGuide);
        if (contextHint.textContent !== prompt.hint) {
          contextHint.textContent = prompt.hint;
          setSpeechStatus(contextListen);
        }
      }
      const launcherSlot = launcher.hidden || floating.matches ? floatingSlot : workspaceSlot;
      if (launcher.parentElement !== launcherSlot) launcherSlot.append(launcher);
      if (launcherHint.textContent !== prompt.hint) launcherHint.textContent = prompt.hint;
      const nextKey = !launcher.hidden && (originName || countryName || floating.matches) ? prompt.key : '';
      const entering = navigated || nextKey !== invitationKey;
      if (entering) {
        invitationKey = nextKey;
        invitationDismissed = false;
      }
      if (!nextKey || !invitationDismissed) arrangeInvitation(prompt.hint, Boolean(nextKey));
      if (entering) invitationScroll = window.scrollY;
      if (!dialog.open) return;
      const currentPlace = screen === 'explorer' ? originName : '';
      contextLabel.hidden = !comparison && !currentPlace;
      contextLabel.textContent = comparison ? `${comparison.origin} · ${comparison.target} · ${comparison.lens}`
        : currentPlace ? `${currentPlace} · ${view === 'results' ? 'Coincidencias' : 'Perfil territorial'}` : '';
      if (log.childElementCount === 1 && welcome.textContent !== prompt.welcome) welcome.textContent = prompt.welcome;
      profileButton.hidden = !profile;
      scoreButton.hidden = Boolean(profile);
      exampleButton.hidden = Boolean(comparison);
      exampleButton.disabled = !currentPlace && !exampleAvailable;
      exampleButton.textContent = currentPlace ? `Buscar parecidas a ${currentPlace}` : 'Ver un ejemplo';
      comparisonButton.hidden = !comparison;
      for (const button of log.querySelectorAll('[data-cauce-pair]')) {
        button.hidden = button.dataset.caucePair !== comparison?.id;
      }
    }

    function open(opener) {
      if (!dialog.open) {
        if (speaking?.button === welcomeListen || isInlineVoice(speaking?.button)) stopSpeech();
        trigger = opener;
        if (synth) refreshVoiceOptions();
        if (compact.matches) dialog.showModal();
        else dialog.show();
        launcher.setAttribute('aria-expanded', 'true');
        const prompt = contextPrompt(readContext());
        if (log.childElementCount > 1 && prompt.key !== 'home' && prompt.key !== lastOpenedContext) {
          addMessage(botName, { lines: [prompt.welcome] });
        }
        lastOpenedContext = prompt.key;
      }
      refresh();
      closeButton.focus({ preventScroll: true });
    }

    function openSolution(opener, solution) {
      stopSpeech();
      open(opener);
      trigger = opener;
      solutionConversation = solution;
      addMessage(botName, { lines: solution.lines, sourceUrl: solution.url });
    }

    function solutionAnswer(text) {
      if (!solutionConversation) return null;
      const { lines, url, record, similarity } = solutionConversation;
      const answer = [
        [/\b(?:problema|amenaza)\b/, `El problema descrito en «${record.title}» es ${record.problem}.`],
        [/\b(?:que hicieron|como lo hicieron|medida|herramienta)\b/, `La medida documentada fue ${record.action}.`],
        [/\b(?:resultado|impacto|funciono|lograron)\b/, `Para el caso de ${record.scope}, el informe reporta: ${record.outcome}.`],
        [/\b(?:adaptar|replicar|aplicar aqui)\b/, `Antes de adaptar la medida, revisa si en tu localidad se presenta esta amenaza: ${record.problem}. Contrasta también los recursos y las condiciones que describe la fuente.`],
        [/\b(?:similitud|porcentaje)\b/, similarity],
      ].filter(([pattern, line]) => line && pattern.test(text)).map(([, line]) => line);
      if (answer.length) return { lines: answer, sourceUrl: url };
      return /\b(?:este caso|esta solucion|informe|fuente del caso)\b/.test(text) ? { lines, sourceUrl: url } : null;
    }

    async function answerFromCatalogue(topic, id, lens, text) {
      if (topic === 'profile') {
        solutionConversation = undefined;
        const profile = id && readProfile(id);
        return profile ? explain('profile', { profile }, text)
          : { lines: ['Indícame una localidad del mapa para consultar su clúster e indicadores históricos.'] };
      }
      const result = id && await readSolutions(id, lens);
      if (!result) return { lines: ['¿Sobre qué localidad del mapa quieres consultar las soluciones ambientales?'] };
      previousOrigin = id;
      const { place, group, cases, suggestion } = result;
      const lines = [];
      if (!cases.length) lines.push(`El catálogo todavía no registra una solución ambiental propia en ${place}.`);
      const showRelated = !cases.length || similarSolutionQuestion.test(text);
      const entries = showRelated ? [suggestion].filter(Boolean) : cases;
      if (showRelated) {
        if (suggestion) {
          const label = suggestion.type === 'regional' ? 'Una referencia regional' : 'Un caso de otra comunidad';
          lines.push(`${label} del clúster «${group}» es el siguiente.`);
        } else {
          lines.push(`El catálogo todavía no reúne otros casos para el clúster «${group}».`);
        }
      }
      solutionConversation = entries[0];
      for (const entry of entries) lines.push(...entry.lines);
      const sourceLinks = entries.map(({ url, record }) => ({
        url, label: entries.length > 1 ? `Ver informe · ${record.title}` : 'Ver informe',
      }));
      return { lines, sourceLinks };
    }

    function addMessage(author, { lines, choices = [], sourceUrl, sourceLinks = sourceUrl ? [{ url: sourceUrl, label: 'Ver informe' }] : [], ...answer }) {
      const message = document.createElement('article');
      message.className = `cauce-message${author === 'Tú' ? ' cauce-message-user' : ''}`;
      message.setAttribute('aria-label', author);
      for (const line of lines) {
        const paragraph = document.createElement('p');
        paragraph.textContent = line;
        message.append(paragraph);
      }
      const controls = document.createElement('div');
      controls.className = 'cauce-message-controls';
      for (const { action, pairId, originId, actionLabel, lens, countryCode } of answer.action ? [answer, ...choices] : choices) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'cauce-action';
        button.dataset.cauceAction = action;
        if (pairId) button.dataset.caucePair = pairId;
        if (originId) button.dataset.cauceOrigin = originId;
        if (countryCode) button.dataset.cauceCountry = countryCode;
        if (lens) button.dataset.cauceLens = lens;
        button.textContent = actionLabel ?? labelByAction[action];
        controls.append(button);
      }
      for (const { url, label } of sourceLinks) {
        const link = document.createElement('a');
        link.className = 'cauce-action';
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = label;
        controls.append(link);
      }
      if (author === botName && synth) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'cauce-listen';
        button.dataset.cauceVoice = '';
        button.setAttribute('aria-pressed', 'false');
        button.textContent = 'Escuchar';
        controls.append(button);
      }
      if (controls.childElementCount) message.append(controls);
      log.append(message);
      log.scrollTop = log.scrollHeight;
      return message;
    }

    function answerQuestion(question, topic) {
      addMessage('Tú', { lines: [question] });
      const context = readContext();
      if (topic === 'example' && context.screen === 'explorer' && context.originId) {
        const result = searchMatches(context.originId, context.lens);
        if (result?.community) previousOrigin = result.community.id;
        addMessage(botName, explainSearch(context.originName, result));
        return;
      }
      if (topic === 'example') showExample();
      addMessage(botName, explain(topic === 'example' ? 'comparison' : topic, readContext()));
    }

    function closeForNavigation(afterClose) {
      trigger = null;
      if (afterClose) dialog.addEventListener('close', afterClose, { once: true });
      dialog.close();
    }

    function openLocality(place, reply) {
      reply({ lines: [`Abrí el perfil de ${place.name}, ${place.country}. Puedes ver la localidad marcada en el mapa.`] },
        () => showOrigin(place.id));
    }

    async function replyForLocality(place, { topic, lens, text }, reply) {
      previousOrigin = place.id;
      previousCountryCode = place.country_code;
      if (topic === 'navigate') {
        openLocality(place, reply);
        return;
      }
      const answer = await answerFromCatalogue(topic === 'overview' ? 'solutions' : topic, place.id, lens, text);
      if (topic === 'overview') {
        const intro = `${place.name}, ${place.country}, pertenece al clúster «${place.group}».`;
        reply({ ...answer, ...mapAction([place]), lines: [intro, ...answer.lines] });
      } else {
        reply(answer);
      }
    }

    function followNavigation(text, topic, context, country, place, explicitPlace, reply) {
      if (!navigationCommand.test(text) || ['outside', 'sources', 'coverage', 'difference', 'score'].includes(topic)) return false;
      if (similarityQuestion.test(text)) {
        if (!place && (country || explicitPlace)) return false;
        const originId = place ? place.id : context.originId || previousOrigin;
        if (!originId) return false;
        const result = searchMatches(originId, lensForQuestion(text, context.lens));
        if (!result?.matches?.length) return false;
        previousOrigin = result.community.id;
        reply(explainSearch(result.community.name, result),
          () => showMatches(result.community.id, result.lens, result.destination?.code));
        return true;
      }
      if (!place?.id) return false;
      previousOrigin = place.id;
      openLocality(place, reply);
      return true;
    }

    input.addEventListener('input', () => {
      if (!input.value.trim()) dictatedDraft = false;
    });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const question = input.value.trim();
      if (!question || submitButton.disabled) return;
      const wasDictated = dictatedDraft;
      dictatedDraft = false;
      cancelDictation();
      stopSpeech();
      input.value = '';
      const context = readContext();
      addMessage('Tú', { lines: [question] });
      submitButton.disabled = true;
      micButton.disabled = true;
      const waitingForReply = `${botName} está leyendo tu pregunta…`;
      setStatus(waitingForReply);
      try {
        const countries = readGeography() ?? new Map();
        const text = normalize(question).replace(greeting, '').replace(/\bpais([a-z]+)\b/g, (word, name) =>
          countryAsPlace(name, countries) ? 'pais ' + name : word);
        const localTopic = text ? questionTopic(text) : 'start';
        const readAloud = readAloudCommand.test(text);
        const reply = (answer, navigate) => {
          const message = addMessage(botName, answer);
          const voiceButton = (wasDictated || readAloud) && dialog.open
            && message.querySelector('[data-cauce-voice]');
          if (navigate) {
            closeForNavigation(voiceButton ? () => listen(voiceButton) : undefined);
            navigate();
            if (voiceButton) lastOpenedContext = contextPrompt(readContext()).key;
          } else if (voiceButton) {
            listen(voiceButton);
          }
        };
        const namedCountries = countriesMentioned(text, countries);
        const country = namedCountries.length === 1 ? namedCountries[0] : null;
        const explicitPlace = requestedPlace(question);
        const similar = similarityQuestion.test(text);
        const asksForIndicators = !similar && localTopic !== 'outside' && localTopic !== 'sources'
          && (historicalProfileQuestion.test(text) || profileIndicators.some(([pattern]) => pattern.test(text)));
        const asksForCase = solutionQuestion.test(text) && !/\b(?:pronostico|tiempo real|manana|hoy)\b/.test(text);
        const exact = explicitPlace ? findPlaces(explicitPlace) : [];
        const locality = localityRequest(text, findPlaces, countries);
        const priorLocality = pendingLocality;
        pendingLocality = undefined;
        const wantedLens = lensForQuestion(text, context.lens);
        const followup = !locality.command && !locality.overview && priorLocality;
        const matchingPlaces = followup && locality.country && priorLocality.choices
          ? priorLocality.choices.filter(item => item.country_code === locality.country.code) : locality.places;
        const namedCataloguePlaces = asksForCase || asksForIndicators ? cataloguePlaces(question, findPlaces, country?.code) : [];
        const mentioned = exact.length ? exact : namedCataloguePlaces.length ? namedCataloguePlaces : mentionPlaces(text);
        const inCountry = country ? mentioned.filter(place => place.country_code === country.code) : [];
        const places = inCountry.length && !exact.length ? inCountry : mentioned;
        const place = places.length === 1 ? places[0]
          : namedCataloguePlaces.length ? places.find(item => item.id === (context.originId || previousOrigin)) : null;
        const plan = await interpret(question, context, {
          previousOrigin, place: matchingPlaces.length ? matchingPlaces.length === 1 ? matchingPlaces[0] : null : place,
          possiblePlaces: matchingPlaces.length ? matchingPlaces : places, pendingTopic: priorLocality?.topic, lastGeneralTurn,
        });
        lastGeneralTurn = undefined;
        mode.textContent = plan ? 'Guía de AmbientIA · Gemma 4' : 'Guía de AmbientIA · Modo local';
        if (!similar && matchingPlaces.length && (!pendingCountryComparison || locality.command || locality.overview || followup)) {
          pendingCountryComparison = undefined;
          const modelTopic = ['navigate', 'profile', 'solutions'].includes(plan?.topic) ? plan.topic : 'overview';
          const topic = locality.overview ? 'overview' : locality.command ? 'navigate' : modelTopic;
          const request = followup || { topic, lens: plan?.lens || wantedLens, text };
          const found = matchingPlaces.length === 1 ? matchingPlaces[0]
            : matchingPlaces.find(item => item.id === (context.originId || previousOrigin));
          if (found) {
            await replyForLocality(found, request, reply);
          } else {
            pendingLocality = { ...request, choices: matchingPlaces };
            reply(explainAmbiguity(matchingPlaces[0].name, matchingPlaces));
          }
          return;
        }
        const contextPlace = !country && (!/\b(?:de|en|para)\b/.test(text) || referredPlace.test(text)
          || /\b(?:aqui|mi localidad|mi comunidad|mi ciudad|mismo cluster|otro cluster|(?:este|ese) caso|(?:esta|esa) solucion)\b/.test(text));
        const caseAnswer = contextPlace && !places.length && !asksForIndicators && !/^(?:fuentes?|metodo)\b/.test(text)
          ? solutionAnswer(text) : null;
        if (caseAnswer) {
          reply(caseAnswer);
          return;
        }
        const catalogueTopic = asksForCase && (localTopic !== 'sources' || place) ? 'solutions' : asksForIndicators ? 'profile' : null;
        const catalogueOrigin = place?.id || (contextPlace ? context.originId || previousOrigin : '');
        if (plan?.topic === 'general' && plan.answer && !(catalogueTopic && namedCataloguePlaces.length)) {
          solutionConversation = undefined;
          lastGeneralTurn = { question, answer: plan.answer };
          reply({ lines: plan.answer.split(/\n\s*\n/) });
          return;
        }
        if (catalogueTopic) {
          if (places.length > 1 && !place) {
            const names = new Set(places.map(item => normalize(item.name)));
            if (names.size === 1) {
              pendingLocality = { topic: catalogueTopic, lens: wantedLens, text, choices: places };
              reply(explainAmbiguity(places[0].name, places));
            } else {
              reply({ lines: ['Menciona una localidad a la vez para consultar sus indicadores o casos.'] });
            }
          } else {
            if (catalogueOrigin) previousOrigin = catalogueOrigin;
            else pendingLocality = { topic: catalogueTopic, lens: wantedLens, text };
            reply(await answerFromCatalogue(catalogueTopic, catalogueOrigin, wantedLens, text));
          }
          return;
        }
        const replyCountryMatches = async (originCode, targetCode, lens, originId) => {
          if (originCode === targetCode) {
            reply({ lines: ['Elige un país distinto para buscar coincidencias internacionales.'] });
            return;
          }
          const result = await compareCountries(originCode, targetCode, lens, originId);
          if (result) {
            previousCountryCode = targetCode;
            reply(explainCountryMatches(result, readLensLabel(result.lens)));
          } else {
            reply({ lines: ['No pude cargar las coincidencias entre esos países. Puedes volver a intentar.'] });
          }
        };
        if (similar && /\b(?:presion humana|costa y manglar)\b/.test(text)) {
          reply({ lines: ['Con los indicadores de Ciclón de Datos puedes comparar con los enfoques Balanceado, Clima y Agua.'] });
          return;
        }
        const pending = pendingCountryComparison;
        pendingCountryComparison = undefined;
        const clarifiedName = pending ? text.replace(/^(?:en|con|es|seria|me referia a) /, '') : '';
        const clarifiedPlace = place && [normalize(place.name), normalize(place.name + ' ' + place.country)].includes(clarifiedName);
        const clarifiedCountryCode = clarifiedName && (countryAsPlace(clarifiedName, countries)?.code
          || (clarifiedPlace ? place.country_code : ''));
        const comparisonOrigin = clarifiedCountryCode ? pending.origin
          : country && localTopic !== 'outside' && similar && referredPlace.test(text) ? country : null;
        if (comparisonOrigin) {
          const targetCode = clarifiedCountryCode || referencedCountry(comparisonOrigin.code, context, previousCountryCode);
          const lens = clarifiedCountryCode ? lensForQuestion(text, pending.lens) : wantedLens;
          if (!targetCode) {
            pendingCountryComparison = { origin: comparisonOrigin, lens };
            reply({ lines: [`¿Con qué localidad o país quieres comparar las localidades de ${comparisonOrigin.name}?`] });
            return;
          }
          await replyCountryMatches(comparisonOrigin.code, targetCode, lens);
          return;
        }
        if (similar && localTopic !== 'outside' && namedCountries.length === 2) {
          const tail = text.match(/\bcon (?:las|los) de(?:l)? (.+)$/)?.[1];
          const mentionedOrigin = tail && countriesMentioned(tail, countries)[0];
          const originCode = mentionedOrigin?.code ?? namedCountries[0].code;
          const targetCode = namedCountries.find(({ code }) => code !== originCode).code;
          await replyCountryMatches(originCode, targetCode, wantedLens);
          return;
        }
        if (similar && localTopic !== 'outside' && country && place && country.code !== place.country_code) {
          previousOrigin = place.id;
          await replyCountryMatches(place.country_code, country.code, wantedLens, place.id);
          return;
        }
        if ((similar || ['comparison', 'difference', 'score'].includes(localTopic)) && localTopic !== 'outside' && !exact.length) {
          const names = question.replace(/[?!.]+\s*$/, '').match(/\b(?:entre|compara)\s+(.+?)\s+(?:y|con)\s+(.+)$/iu);
          if (names) {
            const originChoices = matchesNamedPlace(names[1], findPlaces, country?.code);
            const targetChoices = matchesNamedPlace(names[2], findPlaces, country?.code);
            const first = originChoices.length === 1 ? originChoices[0] : null;
            const second = targetChoices.length === 1 ? targetChoices[0] : null;
            if (first && second && first.id !== second.id) {
              previousOrigin = first.id;
              reply(explainSearch(first.name, searchMatches(first.id, wantedLens, second.id), second.name));
              return;
            }
            const alternatives = originChoices.length > 1 ? originChoices : targetChoices;
            if (alternatives.length > 1) {
              reply(explainAmbiguity(alternatives[0].name, alternatives));
              return;
            }
          }
        }
        if (localTopic !== 'outside') previousCountryCode = country?.code ?? place?.country_code ?? previousCountryCode;
        if (navigationCommand.test(text) && country && !similar && (!place || countryAsPlace(place.name, countries))) {
          reply({ lines: [`Abrí las localidades de ${country.name} en el mapa.`] }, () => showCountry(country.code));
          return;
        }
        if ((navigationCommand.test(text) || countryQuestion.test(text) || exact.length) && places.length > 1
            && !['outside', 'sources', 'coverage', 'difference', 'score'].includes(localTopic)) {
          const localityName = exact.length ? explicitPlace : places[0].name;
          reply(explainAmbiguity(localityName, places));
          return;
        }
        if (followNavigation(text, localTopic, context, country, place, explicitPlace, reply)) return;
        if (context.profile && !localTopic && currentProfileQuestion.test(text)
            && (!places.length || places.some(item => item.id === context.originId))) {
          reply(explain('profile', context));
          return;
        }
        if (readAloud && context.comparison && ['comparison', 'difference', 'score', 'coverage'].includes(localTopic)) {
          const topic = /\b(?:que se parece|parecidos?|semejanzas?|en comun)\b/.test(text) ? 'comparison' : localTopic;
          reply(explain(topic, context));
          return;
        }
        const directAnswer = answerGeography(text, localTopic, countries, country, place);
        if (directAnswer) {
          reply(directAnswer);
          return;
        }
        if (similar && exact.length === 1 && localTopic !== 'outside') {
          previousOrigin = place.id;
          reply(explainSearch(place.name, searchMatches(place.id, wantedLens)));
          return;
        }
        if (['start', 'score', 'coverage', 'sources', 'outside'].includes(localTopic) || (context.comparison && localTopic === 'difference')) {
          reply(explain(localTopic, context));
          return;
        }
        if (['navigate', 'overview', 'solutions', 'profile'].includes(plan?.topic)) {
          const plannedPlaces = plan.place ? matchesNamedPlace(plan.place, findPlaces) : [];
          const modelPlace = plan.originId ? findPlaces(plan.originId)[0] : plannedPlaces.length === 1 ? plannedPlaces[0] : null;
          const candidates = plannedPlaces.length ? plannedPlaces : places;
          const request = { topic: plan.topic, lens: plan.lens || wantedLens, text };
          if (modelPlace && (candidates.length <= 1 || modelPlace.id === place?.id)) {
            await replyForLocality(modelPlace, request, reply);
          } else if (candidates.length > 1) {
            pendingLocality = { ...request, choices: candidates };
            reply(explainAmbiguity(candidates[0].name, candidates));
          } else if (!plan.place && catalogueOrigin && findPlaces(catalogueOrigin).length === 1) {
            await replyForLocality(findPlaces(catalogueOrigin)[0], request, reply);
          } else {
            pendingLocality = request;
            reply({ lines: ['Indícame la localidad y, si recuerdas, su país.'] });
          }
          return;
        }
        if (plan?.topic === 'country_matches' && plan.countryCode && (plan.originCountryCode || place)) {
          await replyCountryMatches(place?.country_code ?? plan.originCountryCode, plan.countryCode,
            plan.lens || wantedLens, place?.id);
          return;
        }
        if (plan?.topic === 'country' && plan.countryCode && !explicitPlace) {
          const cityMentioned = !country ? places
            : places.filter(item => item.country_code === country.code && !countryAsPlace(item.name, countries));
          if (cityMentioned.length === 1) {
            await replyForLocality(cityMentioned[0], { topic: 'overview', lens: wantedLens, text }, reply);
          } else if (cityMentioned.length > 1) {
            pendingLocality = { topic: 'overview', lens: wantedLens, text, choices: cityMentioned };
            reply(explainAmbiguity(cityMentioned[0].name, cityMentioned));
          } else {
            reply(explainCountry(countries.get(plan.countryCode)));
          }
          return;
        }
        const lookup = plan?.originId || explicitPlace || plan?.place;
        const lookupCountry = lookup && countryAsPlace(lookup, countries);
        if (lookupCountry) {
          reply(similarityQuestion.test(text)
            ? { lines: [`¿Con qué localidad o país quieres comparar las localidades de ${lookupCountry.name}?`] }
            : explainCountry(lookupCountry));
          return;
        }
        if (lookup) {
          const candidate = !explicitPlace && plan?.topic === 'pair' ? plan.candidate : '';
          const result = searchMatches(lookup, plan?.lens, candidate);
          if (result?.community) previousOrigin = result.community.id;
          reply(explainSearch(lookup, result, candidate));
        } else if (localTopic === 'example') {
          showExample();
          reply(explain('comparison', readContext()));
        } else {
          const topic = plan?.topic ?? localTopic;
          const otherOrigin = plan?.originId && plan.originId !== context.originId;
          if (otherOrigin && ['comparison', 'difference', 'coverage', 'score'].includes(topic)) {
            const result = searchMatches(plan.originId, plan.lens);
            if (result?.community) previousOrigin = result.community.id;
            reply(explainSearch(plan.originId, result));
          } else {
            reply(explain(topic, context));
          }
        }
      } catch (error) {
        console.error('Molinerito:', error);
        addMessage(botName, { lines: ['No pude completar esa consulta. Puedes volver a intentarlo.'] });
      } finally {
        if (status.textContent === waitingForReply) setStatus();
        submitButton.disabled = false;
        micButton.disabled = false;
      }
    });
    dialog.addEventListener('click', (event) => {
      const voice = event.target.closest('[data-cauce-voice]');
      if (voice) {
        listen(voice);
        return;
      }
      const prompt = event.target.closest('[data-cauce-prompt]');
      if (prompt) {
        const topic = prompt.dataset.caucePrompt;
        answerQuestion(prompt.textContent, topic);
        if (topic === 'example' && !comparisonButton.hidden) comparisonButton.focus({ preventScroll: true });
        return;
      }
      const button = event.target.closest('[data-cauce-action]');
      if (!button) return;
      const action = button.dataset.cauceAction;
      if (action === 'example') {
        showExample();
        addMessage(botName, explain('comparison', readContext()));
      } else if (['sources', 'matches', 'origin', 'country'].includes(action) || button.dataset.caucePair === readContext().comparison?.id) {
        closeForNavigation();
        if (action === 'sources') showSources();
        else if (action === 'matches') showMatches(button.dataset.cauceOrigin, button.dataset.cauceLens, button.dataset.cauceCountry);
        else if (action === 'origin') {
          previousOrigin = button.dataset.cauceOrigin;
          showOrigin(previousOrigin);
        }
        else if (action === 'country') showCountry(button.dataset.cauceCountry);
        else showDetails();
      }
    });
    dialog.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !dialog.matches(':modal')) dialog.close();
    });
    dialog.addEventListener('close', () => {
      cancelDictation();
      stopSpeech();
      solutionConversation = undefined;
      pendingLocality = undefined;
      lastGeneralTurn = undefined;
      voiceOptions.open = false;
      launcher.setAttribute('aria-expanded', 'false');
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
      trigger = null;
    });
    if (typeof SpeechRecognition === 'function') {
      micButton.hidden = false;
      micButton.addEventListener('click', toggleDictation);
    }
    if (synth) {
      welcomeListen.addEventListener('click', () => listen(welcomeListen));
      contextListen.addEventListener('click', () => listen(contextListen));
      log.querySelector('[data-cauce-voice]').hidden = false;
      synth.addEventListener('voiceschanged', () => {
        refreshVoiceOptions();
        setWelcomeActive(!welcomeScreen.hidden);
      });
      refreshVoiceOptions();
      voiceSelect.addEventListener('change', () => {
        stopSpeech();
        preferredVoice = voiceSelect.value;
        activeVoice = undefined;
        try { localStorage.setItem(voiceSetting, preferredVoice); } catch {}
        refreshVoiceOptions();
      });
    } else {
      welcomeListen.disabled = true;
      setSpeechStatus(welcomeListen, speechUnavailable);
      contextListen.disabled = true;
      contextListen.title = speechUnavailable;
    }
    floating.addEventListener('change', () => refresh(true));
    window.addEventListener('resize', () => {
      if (floating.matches && !dialog.open) refresh();
    });
    window.addEventListener('scroll', () => {
      if (floating.matches && launcher.classList.contains('cauce-inviting') && Math.abs(window.scrollY - invitationScroll) > 28) {
        invitationDismissed = true;
        showInvitation(false);
      }
    }, { passive: true });
    document.addEventListener('focusin', (event) => {
      if (floating.matches && event.target.matches('main input, main select')) {
        invitationDismissed = true;
        showInvitation(false);
      }
    });
    launcher.setAttribute('aria-expanded', 'false');
    return {
      open, refresh, setWelcomeActive, openSolution,
      listenSolution(button) {
        if (synth) listen(button);
        else setSpeechStatus(button, speechUnavailable);
      },
      stopSolutionVoice() { if (isSolutionVoice(speaking?.button)) stopSpeech(); },
      clearSolution() {
        if (isSolutionVoice(speaking?.button)) stopSpeech();
        solutionConversation = undefined;
      },
    };
  }

  window.AmbientiaGuide = { create };
})();
