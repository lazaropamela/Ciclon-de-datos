(() => {
  'use strict';

  const botName = 'Molinerito';
  const methodQuestion = /\b(?:metodo|gower|como (?:se )?(?:calcul\w*|mid\w*|compar\w*) (?:el |las )?(?:parecido|similitud|puntaje|comunidades|porcentaje(?: de (?:parecido|similitud))?(?! de)))\b/;
  const topics = [
    ['outside', /\b(?:pronostico|llovera|va a llover|manana|hoy|tiempo real|riesgos?|inundacion)\b/],
    ['coverage', /\b(?:cobertura|sin datos?|faltan|faltantes|cuantas variables)\b/],
    ['sources', methodQuestion],
    ['sources', /\b(?:fuentes?|basinatlas|geonames|soilgrids(?:1km)?|licencias?|de donde salen)\b/],
    ['example', /\bejemplo\b/],
    ['score', /\b(?:puntaje|puntuacion|score|que significa (?:el|ese|este) porcentaje)\b/],
    ['difference', /\b(?:diferencias?|difieren|que cambia)\b/],
    ['comparison', /\b(?:pare[cz]\w*|compar\w*|coinciden\w*|similitud|similares?)\b/],
    ['start', /\b(?:mapa|ayuda|emp(?:ie|e)z\w*|com(?:ie|e)nz\w*|buscar|selector)\b/],
  ];
  const scoreMeaning = 'El porcentaje muestra cuánto se parecen los dos lugares según los datos. Más cerca del 100% significa más parecido.';
  const labelByAction = {
    details: 'Ver los datos de la comparación',
    sources: 'Ver de dónde salen los datos',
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
  const similarityQuestion = /\b(?:compatib\w*|pare[cz]\w*|compar\w*\s+(?:con|entre)|coinciden\w*|simil\w*|semej\w*|afines?)\b/;
  const matchListQuestion = /\b(?:(?:comunidades|lugares|pueblos|ciudades|localidades) (?:que )?(?:mas )?(?:se pare[cz]\w*|parecid[oa]s|similares|afines)|cuales se parecen|mejores coincidencias)\b/;
  const matchReasonQuestion = /\b(?:por que|(?:en que|como) (?:se pare[cz]\w*|son parecid[oa]s?)|que tienen? en comun)\b/;
  const shortReasonQuestion = /^(?:y )?(?:por que(?: (?:estas|esas)(?: tres| comunidades)?)?|que tienen? en comun)$/;
  const ownCommunity = /\b(?:(?:mi|nuestra) (?:comunidad|localidad|pueblo|ciudad|barrio|zona)|la mia|la nuestra)\b/;
  const communityReference = /\b(?:(?:mi|nuestra|esta|esa) (?:comunidad|localidad|pueblo|ciudad|barrio|zona)|la mia|la nuestra|aqui|aca)\b/;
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
  const groupQuestion = /\b(?:a que (?:cluster|grupo)|(?:cual|que) (?:es su |es el )?(?:grupo ambiental|cluster))\b/;
  const historicalProfileQuestion = /\b(?:perfil ambiental|indicadores?(?: ambientales?)?)\b/;
  const profileIndicators = [
    [/\b(?:amplitud termica|cuanto cambia la temperatura)\b/, 'amplitud_termica_anual_c'],
    [/\btemperatura(?: media)?\b/, 'temp_media_anual_subcuenca_c'],
    [/\b(?:precipitacion|cuanto llueve|cuanta lluvia|lluvia (?:anual|al ano))\b/, 'lluvia_anual_subcuenca_mm'],
    [/\bevapotranspiracion\b/, 'evapot_potencial_anual_subcuenca_mm'],
    [/\bescorrentia\b/, 'escorrentia_superficial_anual_mm'],
    [/\bestacionalidad\b/, 'estacionalidad_lluvia_cv'],
    [/\b(?:elevacion|altitud|altura|que tan alt[oa])\b/, 'elevacion_media_subcuenca_m'],
    [/\bpendiente\b/, 'pendiente_media_subcuenca_grados'],
    [/\barcilla\b/, 'suelo_arcilla_subcuenca_pct'],
    [/\barena\b/, 'suelo_arena_subcuenca_pct'],
    [/\bcarbono organico\b/, 'carbono_organico_suelo_subcuenca_t_ha'],
    [/\berosion\b/, 'erosion_suelo_subcuenca_kg_ha_anio'],
    [/\b(?:bosque|cobertura boscosa)\b/, 'bosque_2000_subcuenca_pct'],
  ];
  const simpleFactors = {
    temp_media_anual_subcuenca_c: 'la temperatura promedio durante el año',
    amplitud_termica_anual_c: 'cuánto cambia la temperatura durante el año',
    lluvia_anual_subcuenca_mm: 'cuánto llueve al año',
    evapot_potencial_anual_subcuenca_mm: 'cuánta agua puede pasar al aire desde el suelo y las plantas',
    escorrentia_superficial_anual_mm: 'cuánta agua corre por la superficie del terreno',
    estacionalidad_lluvia_cv: 'cómo se reparte la lluvia a lo largo del año',
    elevacion_media_subcuenca_m: 'la altura del terreno',
    pendiente_media_subcuenca_grados: 'qué tan inclinado es el terreno',
    suelo_arcilla_subcuenca_pct: 'la cantidad de arcilla que hay en el suelo',
    suelo_arena_subcuenca_pct: 'la cantidad de arena que hay en el suelo',
    carbono_organico_suelo_subcuenca_t_ha: 'la cantidad de carbono que guarda el suelo',
    erosion_suelo_subcuenca_kg_ha_anio: 'cuánta tierra pierde el suelo con el tiempo',
    bosque_2000_subcuenca_pct: 'cuánto terreno tenía bosque en el año 2000',
  };
  const list = new Intl.ListFormat('es', { type: 'conjunction' });
  const alphabetical = (a, b) => a.localeCompare(b, 'es');
  const count = new Intl.NumberFormat('es-ES', { useGrouping: 'always' });
  const caseReference = /\b(?:(?:este|ese|del) caso|(?:esta|esa) solucion)\b/;
  const caseDetails = [
    [/\b(?:problemas?|amenaza)\b/, 'problem'],
    [/\b(?:que (?:hicieron|usaron|aplicaron|implementaron)|como lo hicieron|medida|herramienta)\b/, 'summary'],
    [/\b(?:resultados?|impacto|funciono|lograron|sirv(?:e|io)|que paso despues)\b/, 'outcome'],
    [/\b(?:se parecen?|parecido|similitud|porcentaje)\b/, 'similarity'],
    [/\b(?:fuente|informe|referencia)\b/, 'reference'],
  ];

  const { normalize, placeKey } = window.AmbientiaModel;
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
      /\b(?:compatibles?\s+con|(?:parecid[oa]s?|similares?|afines?|se\s+pare(?:cen?|zcan?))\s+(?:a|al)|coincidencias?\s+(?:para|de|del|con))\s+(.+)/iu,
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
    for (const prefix of text.matchAll(/\b(?:en|del?|para|est[aá]|queda|tiene)\s+/giu)) {
      const name = text.slice(prefix.index + prefix[0].length).trim();
      const matches = matchesNamedPlace(name, findPlaces, countryCode);
      if (matches.length) return matches;
    }
    return [];
  }

  async function interpret(question, context, { previousOrigin, place, possiblePlaces, pendingTopic, lastGeneralTurn, hasOpenCase }) {
    try {
      const response = await fetch('./api/guia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question, currentOrigin: context.originId, currentLens: context.lens, previousOrigin,
          hasOpenComparison: Boolean(context.comparison), namedOrigin: place?.id,
          possiblePlaces: possiblePlaces.slice(0, 5).map(({ id, name }) => ({ id, name })),
          pendingTopic, lastGeneralTurn, hasOpenCase,
        }),
        signal: AbortSignal.timeout(12000),
      });
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  }

  const matchItem = ({ name, country, score }) => `${name}, ${country} (${score})`;
  const factorName = ({ key, label }) => simpleFactors[key] ?? label.toLocaleLowerCase('es');

  function metricItem(metric) {
    const name = factorName(metric);
    return `${name[0].toLocaleUpperCase('es')}${name.slice(1)} · ${metric.value ?? 'Dato no disponible'}`;
  }

  function matchReason({ origin, name, similarity, sameBasin }) {
    if (sameBasin) {
      return `${origin} y ${name} comparten los mismos datos del entorno porque están en una zona donde la lluvia corre hacia el mismo lugar.`;
    }
    return similarity
      ? `El entorno de ${origin} y el de ${name} se parecen en ${factorName(similarity)}.`
      : `Faltan datos para explicar el parecido entre ${origin} y ${name}.`;
  }

  function explainMatchReasons(matches) {
    return matches.length === 1
      ? { lines: [matchReason(matches[0])] }
      : { items: matches.map(matchReason) };
  }

  function explainSearch(place, result, { candidate = '', own = false, reason = false, includeScores = false } = {}) {
    if (result === undefined) {
      return { lines: ['La búsqueda estará disponible cuando se carguen las comunidades.'] };
    }
    if (!result) {
      return { lines: [`No encontré «${place}». Puedes buscar tu comunidad por nombre en el mapa.`] };
    }

    if (result.alternatives) return explainAmbiguity(place, result.alternatives);
    const { community, comparison, destination, matches, total, lens } = result;
    const openMatches = {
      action: 'matches', originId: community.id, lens, countryCode: destination?.code,
      actionLabel: 'Ver comunidades parecidas en el mapa',
    };
    if (candidate) {
      if (comparison && reason) return { ...openMatches, lines: [matchReason({ ...comparison, name: comparison.target })] };
      if (comparison) return { ...openMatches, lines: explain('comparison', { comparison }).lines };
      return { ...openMatches, lines: [`Me faltan datos para comparar ${community.name} y ${candidate}.`] };
    }
    if (!matches.length) {
      return total ? { ...openMatches, lines: ['Faltan datos para calcular el parecido. Prueba con otro enfoque.'] }
        : { lines: [destination ? `No encontré comunidades parecidas en ${destination.name}.` : 'No encontré otras comunidades parecidas.'] };
    }

    if (reason && !includeScores) return { ...openMatches, ...explainMatchReasons(matches) };
    const scope = destination ? ` de ${destination.name}` : '';
    return {
      ...openMatches,
      lines: [`Estas son las comunidades${scope} más parecidas a ${own ? 'la tuya' : community.name} 🙂`],
      items: matches.map(match => reason ? `${matchItem(match)}. ${matchReason(match)}` : matchItem(match)),
    };
  }

  function explainCountry(result) {
    if (!result) return { lines: ['Dime el país o territorio que quieres explorar.'] };
    const { name, code, origins } = result;
    const examples = [{ id: 'pe-3941584' }, { id: 'pe-3939459' }, { id: 'ar-3832594' }]
      .flatMap(({ id }) => origins.find(place => place.id === id)?.name ?? []);
    const names = [...new Set([...examples, ...origins.slice(0, 12).map(place => place.name)])].slice(0, 4);
    return {
      lines: [`Puedes explorar ${count.format(origins.length)} ${origins.length === 1 ? 'comunidad' : 'comunidades'} en ${name}.`,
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
    const lines = [`Puedes explorar ${count.format(origins.length)} comunidades en Centroamérica, en ${names}.`];
    return { lines, ...mapAction(origins) };
  }

  function explainAmbiguity(place, alternatives) {
    const countries = [...new Set(alternatives.map(locality => locality.country))];
    if (alternatives.length <= 4) {
      return {
        lines: [`Encontré ${alternatives.length} comunidades con este nombre. ¿A cuál te refieres?`],
        choices: alternatives.map(community => {
          const needsPosition = alternatives.some(other => other !== community && other.country === community.country);
          const position = needsPosition ? ` (${community.lat.toFixed(3)}, ${community.lng.toFixed(3)})` : '';
          return { action: 'origin', originId: community.id, actionLabel: `${community.name}, ${community.country}${position}` };
        }),
      };
    }
    const qualifier = countries.length > 1 ? ` Indica el país. Aparece en ${list.format(countries.slice(0, 6))}.`
      : ' En el mapa puedes ver dónde queda cada una.';
    return { lines: [`Encontré ${count.format(alternatives.length)} comunidades con el nombre «${place}».${qualifier}`] };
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

  function explainCountryMatches({ originCountry, targetCountry, total, rows }) {
    if (originCountry === targetCountry) {
      return { lines: ['Elige dos países distintos para buscar comunidades parecidas.'] };
    }
    if (!rows.length) {
      return { lines: [`No encontré comunidades parecidas en ${targetCountry}. Prueba con otro enfoque.`] };
    }
    if (total === 1) return {
      lines: [`Encontré esta comunidad de ${targetCountry} parecida a ${rows[0].origin} 🙂`],
      items: rows.map(matchItem),
    };
    return {
      lines: [`Estas son las comunidades de ${targetCountry} más parecidas a las de ${originCountry} 🙂`],
      items: rows.map(row => `${matchItem(row)} con ${row.origin}, ${originCountry}`),
    };
  }

  function solutionDetails(solution, text) {
    const lines = caseDetails.flatMap(([pattern, field]) => pattern.test(text) && solution[field] ? [solution[field]] : []);
    if (/\b(?:adaptar|replicar|aplicar aqui)\b/.test(text)) {
      lines.push('Primero, revisa si tu comunidad tiene el mismo problema. El informe cuenta qué necesitaron para hacer el trabajo.');
    }
    return lines;
  }

  function explain(topic, { comparison: pair, exampleAvailable, profile }, text = '') {
    const lines = [];
    const answer = (action, pairId) => ({ lines, action, pairId });
    if (topic === 'sources') {
      if (methodQuestion.test(text)) {
        lines.push('Comparamos datos como la lluvia, la temperatura y el terreno de cada comunidad. Cuanto más se parecen esos datos, más alto es el porcentaje.');
      } else if (/\blicencias?\b/.test(text)) {
        lines.push('Cada fuente tiene sus propias reglas para usar y compartir sus datos. Puedes verlas en «Fuentes y método».');
      } else if (/\bsoilgrids(?:1km)?\b/.test(text)) {
        lines.push('SoilGrids reúne datos sobre el suelo, como cuánta arena o arcilla contiene.');
      } else if (/\bbasinatlas\b/.test(text)) {
        lines.push('BasinATLAS reúne datos del entorno en zonas donde el agua corre hacia un mismo lugar. De ahí usamos datos como la lluvia, la temperatura y el terreno.');
      } else if (/\bgeonames\b/.test(text)) {
        lines.push('GeoNames reúne nombres de lugares y su ubicación. De ahí sacamos los puntos que ves en el mapa.');
      } else {
        lines.push('BasinATLAS nos da datos sobre el entorno. GeoNames indica dónde está cada comunidad. En las fichas puedes abrir el informe de cada solución.');
      }
      return answer('sources');
    }
    if (topic === 'outside') {
      lines.push('Aquí puedes ver cómo ha sido el entorno de tu comunidad en años anteriores. Para saber qué pasa hoy, revisa los avisos y el pronóstico de tu zona.');
      return answer('sources');
    }
    if (topic === 'profile' && profile) {
      if (groupQuestion.test(text) && profile.group) {
        lines.push(`El grupo de ${profile.name} se llama «${profile.group}». El nombre describe el clima y el terreno que tienen en común varias comunidades.`);
        return answer('sources');
      }
      const keys = new Set(profileIndicators.filter(([pattern]) => pattern.test(text)).map(([, key]) => key));
      if (keys.has('amplitud_termica_anual_c') && !/\btemperatura media\b/.test(text)) keys.delete('temp_media_anual_subcuenca_c');
      const metrics = profile.metrics.filter(({ key, featured, value }) => keys.size ? keys.has(key) : featured && value);
      lines.push(metrics.length ? `Estos datos describen el entorno de ${profile.name} en años anteriores.`
        : `Hay pocos datos disponibles sobre el entorno de ${profile.name}.`);
      return { ...answer('sources'), items: metrics.map(metricItem) };
    }
    if (topic === 'start') {
      lines.push('Elige una comunidad en el mapa o búscala por su nombre. Luego pulsa «Ver comunidades parecidas».');
      return answer(exampleAvailable ? 'example' : undefined);
    }
    if (topic === 'clarify' || topic === 'matches' || topic === 'pair') {
      lines.push('Dime el nombre de tu comunidad. Por ejemplo, «¿Qué comunidades se parecen a Cusco?».');
      return answer();
    }
    if (topic === 'score') {
      lines.push(pair ? `El parecido entre ${pair.origin} y ${pair.target} es del ${pair.score} con el enfoque «${pair.lens}».` : scoreMeaning);
      if (pair) lines.push(scoreMeaning);
      return answer(pair ? 'details' : undefined, pair?.id);
    }
    if (['comparison', 'difference', 'coverage'].includes(topic)) {
      if (!pair) {
        lines.push('Elige dos comunidades para que pueda contarte en qué se parecen y qué cambia.');
        return answer(exampleAvailable ? 'example' : undefined);
      }
      if (topic === 'comparison') lines.push(matchReason({ ...pair, name: pair.target }));
      if (topic === 'coverage') {
        lines.push(`Pudimos usar ${pair.coverage} de los ${pair.total} datos previstos para comparar los dos lugares.`);
      } else if (pair.difference) {
        lines.push(`Una diferencia está en ${factorName(pair.difference)}. El dato es ${pair.difference.origin} en ${pair.origin} y ${pair.difference.target} en ${pair.target}.`);
      } else if (topic === 'difference') {
        lines.push('Con los datos disponibles no encontré una diferencia clara entre las dos comunidades.');
      }
      return answer('details', pair.id);
    }
    lines.push('Puedo buscar comunidades parecidas y contarte qué tienen en común. Prueba con «¿Qué comunidades se parecen a Cusco?».');
    return answer();
  }

  function contextPrompt({ screen, view, originId, originName, countryName, comparison, destinationName, lens }) {
    if (comparison) {
      const pair = `${comparison.origin} y ${comparison.target}`;
      return {
        key: `${view}/${comparison.id}`,
        hint: view === 'details' ? `¿Te explico los datos de ${pair}?` : `¿Te explico la comparación entre ${pair}?`,
        welcome: view === 'details'
          ? `Estás viendo los datos de ${pair}. Dime cuál quieres revisar.`
          : `Estás comparando ${pair}. Puedo explicarte en qué se parecen y qué cambia.`,
      };
    }
    if (screen === 'explorer' && originName) {
      const onResults = view === 'results';
      const destination = destinationName ? ` en ${destinationName}` : '';
      return {
        key: onResults ? `${view}/${originId}/${lens}/${destinationName}` : `${view}/${originId}`,
        hint: onResults ? '¿Te cuento en qué se parecen?' : `¿Quieres que te explique los datos de ${originName}?`,
        welcome: onResults
          ? `Estás viendo comunidades parecidas a ${originName}${destination}. Puedo contarte en qué se parecen.`
          : `Estás viendo la ficha de ${originName}. Puedo explicarte los datos de lluvia, temperatura y altura del terreno.`,
      };
    }
    if (screen === 'explorer') {
      return {
        key: `${screen}/${countryName}`,
        hint: countryName ? `¿Te ayudo a explorar ${countryName}?` : '¿Buscamos una comunidad?',
        welcome: countryName ? `Estás explorando ${countryName}. Elige un punto del mapa o dime el nombre de la comunidad que buscas.`
          : 'Elige una comunidad en el mapa o dime cuál quieres explorar.',
      };
    }
    return {
      key: 'home',
      hint: '¡Hola! ¿Buscamos tu comunidad en el mapa?',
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
    const phrases = Array.from(message.querySelectorAll('p, li'), element => {
      const text = element.textContent.trim()
        .replace(/(\d+(?:,\d+)?)\/100\b/g, '$1 sobre cien')
        .replace(/(?<=\d)\.(?=\d{3}(?:\D|$))/g, '')
        .replace(/(\d+)\.(\d+)(?=%)/g, '$1,$2')
        .replace(/(\d)\s*%/g, '$1 por ciento')
        .replace(/\s*·\s*/g, ', ')
        .replace(/\s*→\s*/g, ' con ')
        .replace(/mm\/año/g, 'milímetros al año')
        .replace(/hab\/km²/g, 'habitantes por kilómetro cuadrado')
        .replace(/m s\.n\.m\./g, 'metros sobre el nivel del mar');
      return !text || /[.!?…]$/.test(text) ? text : text + '.';
    });
    return phrases.filter(Boolean).join(' ');
  }

  function create({ readContext, readProfile, readSolutions, searchMatches, readGeography, findPlaces, mentionPlaces, compareCountries,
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
    let recentMatches;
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
        : currentPlace ? `${currentPlace} · ${view === 'results' ? 'Comunidades parecidas' : 'Datos de la comunidad'}` : '';
      if (log.childElementCount === 1 && welcome.textContent !== prompt.welcome) welcome.textContent = prompt.welcome;
      profileButton.hidden = !profile;
      scoreButton.hidden = Boolean(profile);
      exampleButton.hidden = Boolean(comparison);
      exampleButton.disabled = !currentPlace && !exampleAvailable;
      exampleButton.textContent = currentPlace ? 'Ver comunidades parecidas' : 'Ver un ejemplo';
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
      addMessage(botName, { lines: [solution.summary], sourceUrl: solution.url });
    }

    function solutionAnswer(text) {
      if (!solutionConversation) return null;
      const { summary, url } = solutionConversation;
      const lines = solutionDetails(solutionConversation, text);
      if (lines.length) return { lines, sourceUrl: url };
      return caseReference.test(text) ? { lines: [summary], sourceUrl: url } : null;
    }

    async function answerFromCatalogue(topic, id, lens, text) {
      if (topic === 'profile') {
        solutionConversation = undefined;
        const profile = id && readProfile(id);
        return profile ? explain('profile', { profile }, text)
          : { lines: ['Dime el nombre de una comunidad para ver los datos de su entorno.'] };
      }
      const result = id && await readSolutions(id, lens);
      if (!result) return { lines: ['¿En qué comunidad quieres buscar soluciones ambientales?'] };
      previousOrigin = id;
      const { place, cases, suggestion } = result;
      const lines = [];
      if (!cases.length) lines.push(`Todavía no tengo un caso documentado en ${place}.`);
      const showRelated = !cases.length || similarSolutionQuestion.test(text);
      const entries = showRelated ? [suggestion].filter(Boolean) : cases;
      if (showRelated) {
        if (suggestion) {
          lines.push(suggestion.type === 'regional'
            ? 'Puedes consultar este caso regional.'
            : 'Encontré este caso en una comunidad parecida.');
        } else {
          lines.push('Aún no hay casos documentados en comunidades parecidas.');
        }
      }
      solutionConversation = entries[0];
      for (const entry of entries) {
        const details = solutionDetails(entry, text);
        lines.push(...(details.length ? details : [entry.summary]));
      }
      const sourceLinks = entries.map(({ url, record }) => ({
        url, label: entries.length > 1 ? `Ver informe · ${record.title}` : 'Ver informe',
      }));
      return { lines, sourceLinks };
    }

    function addMessage(author, { lines = [], items = [], choices = [], sourceUrl, sourceLinks = sourceUrl ? [{ url: sourceUrl, label: 'Ver informe' }] : [], ...answer }) {
      const message = document.createElement('article');
      message.className = `cauce-message${author === 'Tú' ? ' cauce-message-user' : ''}`;
      message.setAttribute('aria-label', author);
      for (const line of lines) {
        const paragraph = document.createElement('p');
        paragraph.textContent = line;
        message.append(paragraph);
      }
      if (items.length) {
        const results = document.createElement('ul');
        for (const item of items) {
          const entry = document.createElement('li');
          entry.textContent = item;
          results.append(entry);
        }
        message.append(results);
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

    function rememberMatches(rows) {
      if (!rows?.length) {
        recentMatches = undefined;
        return;
      }
      const { originId, lens, destinationName } = readContext();
      recentMatches = { rows, originId, lens, destinationName };
    }

    function searchAnswer(lookup, result, options = {}) {
      if (result?.community) previousOrigin = result.community.id;
      if (!options.candidate) rememberMatches(result?.matches);
      return explainSearch(lookup, result, options);
    }

    function answerQuestion(question, topic) {
      addMessage('Tú', { lines: [question] });
      const context = readContext();
      if (topic === 'example' && context.screen === 'explorer' && context.originId) {
        const result = searchMatches(context.originId, context.lens);
        addMessage(botName, searchAnswer(context.originName, result));
        return;
      }
      if (topic === 'example') showExample();
      addMessage(botName, explain(topic === 'example' ? 'comparison' : topic, readContext(), normalize(question)));
    }

    function closeForNavigation(afterClose) {
      trigger = null;
      if (afterClose) dialog.addEventListener('close', afterClose, { once: true });
      dialog.close();
    }

    function openLocality(place, reply) {
      reply({ lines: [`Abrí la ficha de ${place.name}, ${place.country}. Puedes ver la comunidad en el mapa.`] },
        () => showOrigin(place.id));
    }

    async function replyForLocality(place, { topic, lens, text, own, reason, includeScores }, reply) {
      previousOrigin = place.id;
      previousCountryCode = place.country_code;
      if (topic === 'navigate') {
        openLocality(place, reply);
        return;
      }
      if (topic === 'matches') {
        reply(searchAnswer(place.name, searchMatches(place.id, lens), { own, reason, includeScores }));
        return;
      }
      const answer = await answerFromCatalogue(topic === 'overview' ? 'solutions' : topic, place.id, lens, text);
      reply(topic === 'overview' ? { ...answer, ...mapAction([place]) } : answer);
    }

    function followNavigation(text, topic, context, country, place, explicitPlace, reply) {
      if (!navigationCommand.test(text) || ['outside', 'sources', 'coverage', 'difference', 'score'].includes(topic)) return false;
      if (similarityQuestion.test(text)) {
        if (!place && (country || (explicitPlace && !communityReference.test(normalize(explicitPlace))))) return false;
        const originId = place ? place.id : context.originId || previousOrigin;
        if (!originId) return false;
        const result = searchMatches(originId, lensForQuestion(text, context.lens));
        if (!result?.matches?.length) return false;
        reply(searchAnswer(result.community.name, result, { own: ownCommunity.test(text) }),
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
      const previousMatches = recentMatches;
      recentMatches = undefined;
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
        const replyFromData = (answer) => {
          lastGeneralTurn = undefined;
          solutionConversation = undefined;
          mode.textContent = 'Guía de AmbientIA · Modo local';
          reply(answer);
        };
        const namedCountries = countriesMentioned(text, countries);
        const country = namedCountries.length === 1 ? namedCountries[0] : null;
        const explicitPlace = requestedPlace(question);
        const similar = similarityQuestion.test(text);
        const explicitContext = communityReference.test(normalize(explicitPlace));
        const asksForIndicators = localTopic !== 'outside' && localTopic !== 'sources'
          && (groupQuestion.test(text) || (!similar && (historicalProfileQuestion.test(text)
            || profileIndicators.some(([pattern]) => pattern.test(text)))));
        const asksForCase = solutionQuestion.test(text) && !/\b(?:pronostico|tiempo real|manana|hoy)\b/.test(text);
        const refersToCase = caseReference.test(text);
        const exact = explicitPlace && !explicitContext ? findPlaces(explicitPlace) : [];
        const locality = localityRequest(text, findPlaces, countries);
        const priorLocality = pendingLocality;
        pendingLocality = undefined;
        const wantedLens = lensForQuestion(text, context.lens);
        const followup = !locality.command && !locality.overview && priorLocality;
        const matchingPlaces = followup && locality.country && priorLocality.choices
          ? priorLocality.choices.filter(item => item.country_code === locality.country.code) : locality.places;
        const namedCataloguePlaces = asksForCase || asksForIndicators ? cataloguePlaces(question, findPlaces, country?.code) : [];
        const mentionText = similar ? text.replace(communityReference, ' ') : text;
        const mentioned = exact.length ? exact : namedCataloguePlaces.length ? namedCataloguePlaces : mentionPlaces(mentionText);
        const inCountry = country ? mentioned.filter(place => place.country_code === country.code) : [];
        const places = inCountry.length && !exact.length ? inCountry : mentioned;
        const place = places.length === 1 ? places[0]
          : namedCataloguePlaces.length ? places.find(item => item.id === (context.originId || previousOrigin)) : null;
        const own = ownCommunity.test(text);
        const reason = !asksForCase && !(solutionConversation && refersToCase)
          && !['outside', 'sources'].includes(localTopic) && matchReasonQuestion.test(text);
        const listIndex = text.search(matchListQuestion);
        const includeScores = reason && listIndex >= 0 && listIndex < text.search(matchReasonQuestion);
        const matchOptions = { own, reason, includeScores };

        if (reason && !includeScores) {
          const remembered = previousMatches?.originId === context.originId && previousMatches.lens === context.lens
              && previousMatches.destinationName === context.destinationName ? previousMatches.rows : [];
          const words = ` ${text} `;
          const namedMatches = remembered.filter(({ name }) => {
            const key = placeKey(name);
            return words.includes(` ${key} `)
              && (!explicitPlace || explicitContext || exact.some(place => place.key === key));
          });
          const generalReason = !places.length && (similar || shortReasonQuestion.test(text));
          if (context.comparison && generalReason && !explicitPlace) {
            const pair = context.comparison;
            replyFromData({ lines: [matchReason({ ...pair, name: pair.target })], action: 'details', pairId: pair.id });
            return;
          }
          if (similar && explicitPlace && (exact.length === 1 || (explicitContext && !namedMatches.length))) {
            const originId = explicitContext ? context.originId || previousOrigin : exact[0].id;
            const [candidate, other] = mentionPlaces(text.split(/\bse pare[cz]\w*\b/, 1)[0]);
            if (originId && candidate && !other && candidate.id !== originId) {
              const result = searchMatches(originId, wantedLens, candidate.id);
              replyFromData(searchAnswer(explicitPlace, result, { candidate: candidate.name, reason }));
              return;
            }
          }
          if (namedMatches.length || (remembered.length && generalReason && (!explicitPlace || explicitContext) && !country)) {
            rememberMatches(remembered);
            replyFromData(explainMatchReasons(namedMatches.length ? namedMatches : remembered));
            return;
          }
        }

        const asksForMatches = !asksForCase && !navigationCommand.test(text)
          && !['outside', 'sources', 'score', 'coverage', 'difference'].includes(localTopic)
          && (listIndex >= 0 || (similar && (explicitPlace || reason))
            || (context.view === 'results' && shortReasonQuestion.test(text)));
        const matchesInContext = (explicitContext || !explicitPlace) && !places.length && !namedCountries.length;
        const matchesForNamedPlace = exact.length === 1 && namedCountries.every(({ code }) => code === place?.country_code);
        if (asksForMatches && (matchesInContext || matchesForNamedPlace)) {
          const id = place?.id || context.originId || previousOrigin;
          if (id) {
            replyFromData(searchAnswer(place?.name || context.originName, searchMatches(id, wantedLens), matchOptions));
          } else {
            pendingLocality = { topic: 'matches', lens: wantedLens, text, ...matchOptions };
            replyFromData({ lines: ['¿Cómo se llama tu comunidad? Dime su nombre y, si lo sabes, el país.'] });
          }
          return;
        }

        const plan = followup?.topic === 'matches' && !similar && matchingPlaces.length ? null : await interpret(question, context, {
          previousOrigin, place: matchingPlaces.length ? matchingPlaces.length === 1 ? matchingPlaces[0] : null : place,
          possiblePlaces: matchingPlaces.length ? matchingPlaces : places, pendingTopic: priorLocality?.topic, lastGeneralTurn,
          hasOpenCase: Boolean(solutionConversation),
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
        const caseFollowUp = refersToCase && !country && !namedCataloguePlaces.length;
        const caseAnswer = !asksForIndicators && (caseFollowUp || (contextPlace && !places.length && localTopic !== 'sources'))
          ? solutionAnswer(text) : null;
        if (caseAnswer && (plan?.topic !== 'general' || caseFollowUp)) {
          reply(caseAnswer);
          return;
        }
        const catalogueTopic = asksForCase && (localTopic !== 'sources' || place) ? 'solutions' : asksForIndicators ? 'profile' : null;
        const catalogueOrigin = place?.id || (contextPlace ? context.originId || previousOrigin : '');
        if (plan?.topic === 'general' && plan.answer && !(catalogueTopic && namedCataloguePlaces.length)) {
          solutionConversation = undefined;
          lastGeneralTurn = { question, answer: plan.answer };
          reply({ lines: plan.answer.split(/\n+/).map(line => line.trim()).filter(Boolean) });
          return;
        }
        if (catalogueTopic) {
          if (places.length > 1 && !place) {
            const names = new Set(places.map(item => normalize(item.name)));
            if (names.size === 1) {
              pendingLocality = { topic: catalogueTopic, lens: wantedLens, text, choices: places };
              reply(explainAmbiguity(places[0].name, places));
            } else {
              reply({ lines: ['Dime el nombre de una comunidad a la vez para consultar sus datos o sus casos.'] });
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
            reply({ lines: ['Elige dos países distintos para buscar comunidades parecidas.'] });
            return;
          }
          const result = await compareCountries(originCode, targetCode, lens, originId);
          if (result) {
            previousCountryCode = targetCode;
            rememberMatches(result.rows);
            reply(explainCountryMatches(result));
          } else {
            reply({ lines: ['No pude cargar las comunidades parecidas de esos países. Puedes volver a intentarlo.'] });
          }
        };
        if (similar && /\b(?:presion humana|costa y manglar)\b/.test(text)) {
          reply({ lines: ['Puedes comparar el clima, el agua o mirar varios datos a la vez con la opción «Balanceado».'] });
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
            reply({ lines: [`¿Con qué comunidad o país quieres comparar los lugares de ${comparisonOrigin.name}?`] });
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
              reply(searchAnswer(first.name, searchMatches(first.id, wantedLens, second.id), { candidate: second.name, reason }));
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
          reply({ lines: [`Abrí las comunidades de ${country.name} en el mapa.`] }, () => showCountry(country.code));
          return;
        }
        if ((navigationCommand.test(text) || countryQuestion.test(text) || exact.length) && places.length > 1
            && !['outside', 'sources', 'coverage', 'difference', 'score'].includes(localTopic)) {
          const localityName = exact.length ? explicitPlace : places[0].name;
          if (asksForMatches && exact.length) pendingLocality = { topic: 'matches', lens: wantedLens, text, ...matchOptions, choices: places };
          reply(explainAmbiguity(localityName, places));
          return;
        }
        if (followNavigation(text, localTopic, context, country, place, explicitPlace, reply)) return;
        if (context.profile && !localTopic && currentProfileQuestion.test(text)
            && (!places.length || places.some(item => item.id === context.originId))) {
          reply(explain('profile', context, text));
          return;
        }
        if (readAloud && context.comparison && ['comparison', 'difference', 'score', 'coverage'].includes(localTopic)) {
          const topic = /\b(?:que se parece|parecidos?|semejanzas?|en comun)\b/.test(text) ? 'comparison' : localTopic;
          reply(explain(topic, context, text));
          return;
        }
        const directAnswer = answerGeography(text, localTopic, countries, country, place);
        if (directAnswer) {
          reply(directAnswer);
          return;
        }
        if (similar && exact.length === 1 && localTopic !== 'outside') {
          reply(searchAnswer(place.name, searchMatches(place.id, wantedLens), matchOptions));
          return;
        }
        if (['start', 'score', 'coverage', 'sources', 'outside'].includes(localTopic) || (context.comparison && localTopic === 'difference')) {
          reply(explain(localTopic, context, text));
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
            reply({ lines: ['Dime el nombre de la comunidad y, si lo recuerdas, su país.'] });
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
        const lookup = plan?.originId || (explicitContext ? context.originId || previousOrigin : explicitPlace) || plan?.place;
        const lookupCountry = lookup && countryAsPlace(lookup, countries);
        if (lookupCountry) {
          reply(similarityQuestion.test(text)
            ? { lines: [`¿Con qué comunidad o país quieres comparar los lugares de ${lookupCountry.name}?`] }
            : explainCountry(lookupCountry));
          return;
        }
        if (lookup) {
          const candidate = !explicitPlace && plan?.topic === 'pair' ? plan.candidate : '';
          reply(searchAnswer(lookup, searchMatches(lookup, plan?.lens || wantedLens, candidate), { candidate, ...matchOptions }));
        } else if (localTopic === 'example') {
          showExample();
          reply(explain('comparison', readContext()));
        } else if (!plan && !localTopic) {
          reply({ lines: ['Ahora mismo no puedo responder esa pregunta. Puedo ayudarte a buscar comunidades o a comparar sus datos.'] });
        } else {
          const topic = plan?.topic ?? localTopic;
          const otherOrigin = plan?.originId && plan.originId !== context.originId;
          if (otherOrigin && ['comparison', 'difference', 'coverage', 'score'].includes(topic)) {
            const result = searchMatches(plan.originId, plan.lens);
            reply(searchAnswer(plan.originId, result, { reason }));
          } else {
            reply(explain(topic, context, text));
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
