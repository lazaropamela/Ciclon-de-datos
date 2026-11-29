(() => {
  'use strict';

  function normalize(text) {
    return String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\bcuzco\b/g, 'cusco');
  }

  function placeKey(text) {
    return normalize(text)
      .replace(/^(?:(?:el|la) )?(?:ciudad|localidad|comunidad|poblacion|municipio|pueblo|distrito) (?:de|del) /, '')
      .replace(/^(?:el|la) /, '');
  }

  function create(catalogue, definition) {
    if (!catalogue?.revision || catalogue.revision !== definition?.revision
        || catalogue.communities?.length !== definition.total || catalogue.basins?.length !== definition.basins) {
      throw new Error('El catálogo y el método corresponden a versiones distintas.');
    }
    const { variables, lenses } = definition;
    const stride = variables.length;
    const communities = Object.create(null);
    const countries = new Map(Object.entries(definition.countries)
      .map(([code, name]) => [code, { code, name, origins: [] }]));
    const names = new Map();
    const representatives = new Map();
    for (const [geoId, name, countryCode, lat, lng, basin, cluster] of catalogue.communities) {
      const country = countries.get(countryCode);
      const id = countryCode.toLowerCase() + '-' + geoId;
      const key = placeKey(name);
      const place = {
        id, geoId, name, key, country: country.name, country_code: countryCode,
        lat, lng, basin, cluster, group: definition.clusters[cluster],
      };
      communities[id] = place;
      country.origins.push(place);
      if (!names.has(key)) names.set(key, []);
      names.get(key).push(place);
      const basinKey = countryCode + ':' + basin;
      const previous = representatives.get(basinKey);
      if (!previous || geoId < previous.geoId) representatives.set(basinKey, place);
    }
    const sorted = Object.values(communities).sort((a, b) => a.name.localeCompare(b.name, 'es') || a.geoId - b.geoId);
    const localitiesByCountry = new Map([...countries.keys()].map(code => [code, []]));
    const localitiesByCluster = new Map(Object.keys(definition.clusters).map(id => [Number(id), []]));
    for (const place of sorted) {
      localitiesByCountry.get(place.country_code).push(place);
      localitiesByCluster.get(place.cluster)?.push(place);
    }
    const byCountry = new Map([...countries.keys()].map(code => [code, []]));
    const candidates = [...representatives.values()].sort((a, b) => a.geoId - b.geoId);
    for (const place of candidates) byCountry.get(place.country_code).push(place);

    const normalized = new Float64Array(catalogue.basins.length * stride);
    catalogue.basins.forEach((row, basin) => {
      variables.forEach(({ logarithmic, low, high }, column) => {
        const value = row[column + 1];
        const transformed = logarithmic ? Math.sign(value) * Math.log1p(Math.abs(value)) : value;
        normalized[basin * stride + column] = value == null || high <= low ? NaN
          : Math.min(1, Math.max(0, (transformed - low) / (high - low)));
      });
    });

    function find(text, countryCode) {
      if (Object.hasOwn(communities, text)) return [communities[text]];
      const key = placeKey(text);
      const exact = names.get(key);
      if (exact) return countryCode ? exact.filter(place => place.country_code === countryCode) : exact;
      for (const country of countries.values()) {
        const suffix = ' ' + normalize(country.name);
        for (const separator of [' en', '']) {
          if (!key.endsWith(separator + suffix)) continue;
          const base = key.slice(0, -suffix.length - separator.length);
          return (names.get(base) ?? []).filter(place => place.country_code === country.code);
        }
      }
      return [];
    }

    function mentioned(text, countryCode) {
      const words = normalize(text).split(' ');
      const found = new Map();
      let longest = 0;
      for (let start = 0; start < words.length; start++) {
        let phrase = '';
        for (let end = start; end < Math.min(start + 10, words.length); end++) {
          phrase += (phrase ? ' ' : '') + words[end];
          if (phrase.length < 3 || end - start < longest) continue;
          const exact = names.get(phrase);
          if (!exact) continue;
          const available = countryCode ? exact.filter(place => place.country_code === countryCode) : exact;
          if (!available.length) continue;
          if (end - start > longest) found.clear();
          longest = end - start;
          for (const place of available) found.set(place.id, place);
        }
      }
      return [...found.values()];
    }

    function suggest(text, countryCode, limit = 8) {
      const localities = countryCode ? localitiesByCountry.get(countryCode) ?? [] : sorted;
      const query = placeKey(text);
      if (!query || limit === 0) return localities.slice(0, limit);
      const exact = query.includes(' ') ? find(text, countryCode)
        .filter(place => !countryCode || place.country_code === countryCode) : [];
      const prefix = exact.slice(0, limit), contains = [];
      if (prefix.length === limit) return prefix;
      const exactPlaces = new Set(exact);
      for (const place of localities) {
        if (exactPlaces.has(place)) continue;
        if (place.key.startsWith(query)) {
          prefix.push(place);
          if (prefix.length === limit) break;
        } else if (contains.length < limit && place.key.includes(query)) contains.push(place);
      }
      return prefix.concat(contains).slice(0, limit);
    }

    function rating(a, b, columns) {
      let difference = 0, coverage = 0;
      for (const column of columns) {
        const distance = Math.abs(normalized[a + column] - normalized[b + column]);
        if (Number.isNaN(distance)) continue;
        difference += distance;
        coverage++;
      }
      return coverage * 3 >= columns.length * 2 ? 100 * (1 - difference / coverage) : -1;
    }

    function profile(place) {
      const raw = catalogue.basins[place.basin];
      return { basin: raw[0], group: place.group,
        indicators: variables.map(({ key, label, unit }, column) => ({ key, label, unit, value: raw[column + 1] })) };
    }

    function describe(a, b, columns, score) {
      const aValues = catalogue.basins[a.basin], bValues = catalogue.basins[b.basin];
      const breakdown = columns.map(column => {
        const { key, label, unit } = variables[column];
        return { variable: key, label, unit, origin_val: aValues[column + 1], target_val: bValues[column + 1],
          difference: Math.abs(normalized[a.basin * stride + column] - normalized[b.basin * stride + column]) };
      });
      const valid = breakdown.filter(row => Number.isFinite(row.difference)).sort((a, b) => a.difference - b.difference);
      return {
        target_geoname_id: b.geoId, target_id: b.id, target_name: b.name, target_country: b.country,
        target_country_code: b.country_code, lat: b.lat, lng: b.lng,
        score, coverage_n: valid.length, coverage_total: columns.length,
        top_similarities: valid.slice(0, 3), top_differences: valid.slice(-3).reverse(), breakdown,
      };
    }

    function comparison(a, b, lens) {
      if (!a || !b || a.id === b.id) return null;
      const columns = lenses[lens].columns;
      const score = rating(a.basin * stride, b.basin * stride, columns);
      return score < 0 ? null : describe(a, b, columns, score);
    }

    function keepBest(top, candidate, limit) {
      const index = top.findIndex(row => row.score < candidate.score
        || (row.score === candidate.score && row.place.geoId > candidate.place.geoId));
      if (index === -1) {
        if (top.length < limit) top.push(candidate);
      } else {
        top.splice(index, 0, candidate);
        if (top.length > limit) top.pop();
      }
    }

    function rankCluster(origin, lens, targetCode) {
      const columns = lenses[lens].columns;
      const source = origin.basin * stride;
      const byBasin = new Map();
      const rows = [];
      for (const place of localitiesByCluster.get(origin.cluster) ?? []) {
        if (place.id === origin.id || (targetCode && place.country_code !== targetCode)) continue;
        if (!byBasin.has(place.basin)) byBasin.set(place.basin, rating(source, place.basin * stride, columns));
        const score = byBasin.get(place.basin);
        rows.push({ place, score: score >= 0 ? score : null });
      }
      return rows.sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.place.geoId - b.place.geoId);
    }

    function compareCountries(originCode, targetCode, lens, originId) {
      const first = byCountry.get(originCode), second = byCountry.get(targetCode);
      if (!first || !second || originCode === targetCode) return null;
      const columns = lenses[lens].columns;
      const selected = communities[originId];
      const study = selected?.country_code === originCode ? [selected] : first;
      const rows = [];
      let evaluated = 0;
      for (const origin of study) {
        const source = origin.basin * stride;
        let match, best = -1;
        for (const place of second) {
          if (place.basin === origin.basin) continue;
          const value = rating(source, place.basin * stride, columns);
          if (value > best || (value === best && match && place.geoId < match.geoId)) {
            match = place;
            best = value;
          }
        }
        if (!match) continue;
        evaluated++;
        keepBest(rows, { origin, place: match, score: best }, 3);
      }
      return {
        originCountry: countries.get(originCode).name, targetCountry: countries.get(targetCode).name,
        targetCode, lens, evaluated, total: study.length,
        rows: rows.map(({ origin, place, score }) => ({
          origin: origin.name, match: describe(origin, place, columns, score),
        })),
      };
    }

    return {
      definition, communities, countries, localities: sorted, localitiesByCluster,
      find, mentioned, suggest, profile, comparison, rankCluster, compareCountries,
    };
  }

  globalThis.AmbientiaModel = Object.freeze({ create, normalize, placeKey });
})();
