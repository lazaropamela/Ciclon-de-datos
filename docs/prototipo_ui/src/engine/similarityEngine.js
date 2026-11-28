/**
 * ==========================================================================
 * AMBIENTIA · SRC/ENGINE/SIMILARITYENGINE.JS
 * Motor explicable de similitud territorial (Distancia de Gower ponderada).
 * - Filtra estrictamente comunidades de OTRO país dentro de LAC.
 * - Re-pondera con transparencia cuando una variable es `null` (nunca imputa 0).
 * - Genera explicaciones legibles ("En qué se parecen" y "En qué difieren").
 * ==========================================================================
 */

window.AMBIENTIA_ENGINE = (function () {
  const META = window.AMBIENTIA_ATLAS.INDICATORS_META;

  function computeBounds(communities) {
    const bounds = {};
    META.forEach((ind) => {
      const vals = communities
        .map((c) => c.indicators[ind.id])
        .filter((v) => typeof v === 'number' && Number.isFinite(v));
      if (!vals.length) {
        bounds[ind.id] = { min: 0, max: 1 };
      } else {
        const min = Math.min(...vals);
        const max = Math.max(...vals);
        bounds[ind.id] = { min, max: max === min ? min + 1 : max };
      }
    });
    return bounds;
  }

  function formatValue(indicatorId, value) {
    if (value === null || value === undefined || !Number.isFinite(value)) {
      return 'Sin dato';
    }
    const def = META.find((m) => m.id === indicatorId);
    if (!def) return String(value);
    if (indicatorId === 'elevation' || indicatorId === 'precipitation') {
      return `${Math.round(value).toLocaleString('es-AR')} ${def.unit}`;
    }
    return `${value.toFixed(1)} ${def.unit}`;
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const rad = (d) => (d * Math.PI) / 180;
    const dLat = rad(lat2 - lat1);
    const dLng = rad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  function comparePair(origin, target, weights, bounds) {
    let validWeightSum = 0;
    let requestedWeightSum = 0;

    const breakdown = META.map((ind) => {
      const a = origin.indicators[ind.id];
      const b = target.indicators[ind.id];
      const w = Math.max(0, weights[ind.id] ?? 50);
      requestedWeightSum += w;

      const hasA = typeof a === 'number' && Number.isFinite(a);
      const hasB = typeof b === 'number' && Number.isFinite(b);

      if (!hasA || !hasB) {
        return {
          ...ind,
          originVal: a,
          targetVal: b,
          similarity: null,
          weight: w,
          missing: true,
        };
      }

      const { min, max } = bounds[ind.id];
      const normA = (a - min) / (max - min || 1);
      const normB = (b - min) / (max - min || 1);
      const sim = Math.round((1 - Math.abs(normA - normB)) * 100);
      validWeightSum += w;

      return {
        ...ind,
        originVal: a,
        targetVal: b,
        similarity: sim,
        weight: w,
        missing: false,
      };
    });

    const validItems = breakdown.filter((item) => !item.missing);
    const missingItems = breakdown.filter((item) => item.missing);

    const score =
      validWeightSum > 0
        ? Math.round(
            validItems.reduce((acc, item) => acc + item.similarity * item.weight, 0) /
              validWeightSum
          )
        : 0;

    const sortedBySim = [...validItems].sort((x, y) => y.similarity - x.similarity);
    const topShared = sortedBySim.slice(0, 2);
    const mainDiff = sortedBySim[sortedBySim.length - 1] || null;
    const coveragePct =
      requestedWeightSum > 0 ? Math.round((validWeightSum / requestedWeightSum) * 100) : 100;

    return {
      origin,
      target,
      score,
      coverageCount: `${validItems.length}/${META.length}`,
      coveragePct,
      missingItems,
      breakdown,
      topShared,
      mainDiff,
      distanceKm: haversineKm(origin.lat, origin.lng, target.lat, target.lng),
    };
  }

  function rankMatches(originId, communities, lensId) {
    const origin = communities.find((c) => c.id === originId);
    if (!origin) return [];

    const lens =
      window.AMBIENTIA_DATA.LENSES.find((l) => l.id === lensId) ||
      window.AMBIENTIA_DATA.LENSES[0];
    const bounds = computeBounds(communities);

    return communities
      .filter((c) => c.id !== origin.id && c.countryCode !== origin.countryCode)
      .map((target) => comparePair(origin, target, lens.weights, bounds))
      .sort((a, b) => b.score - a.score);
  }

  return {
    formatValue,
    rankMatches,
  };
})();
