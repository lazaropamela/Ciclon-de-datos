/**
 * ==========================================================================
 * AMBIENTIA v2 · SRC/DATA/TERRITORYINSIGHTS.JS
 * Motor explicativo y traductor ciudadano/científico:
 * - Relato humano de cada comunidad basado en sus 21 indicadores reales.
 * - Justificación fundamentada de POR QUÉ se parecen y EN QUÉ se diferencian
 *   dos comunidades, formulando la pregunta de intercambio (pista de Agustina).
 * - Cruce con evidencia abierta: soluciones reales (`soluciones-casos.json`),
 *   casos institucionales (`casos-verificados.json`) y 202 noticias reales
 *   (`noticias-ambientales.json`).
 * ==========================================================================
 */

window.AMBIENTIA_INSIGHTS = (function () {
  function formatNumber(val, decimals = 1) {
    if (val === null || val === undefined || !Number.isFinite(val)) return 'Sin dato';
    const formatter = new Intl.NumberFormat('es-PE', { maximumFractionDigits: decimals });
    return formatter
      .formatToParts(val)
      .map(({ type, value }) => (type === 'group' ? '.' : type === 'decimal' ? ',' : value))
      .join('');
  }

  function formatMetric(val, unit, decimals = 1) {
    if (val === null || val === undefined || !Number.isFinite(val)) return 'Sin dato';
    return `${formatNumber(val, decimals)} ${unit}`.trim();
  }

  function describeTerritory(community) {
    const r = community?.indicators_raw || {};
    const elev = Number.isFinite(r.elevacion_media_subcuenca_m)
      ? `${formatNumber(r.elevacion_media_subcuenca_m, 0)} m de altura`
      : 'altitud variable';
    const rain = Number.isFinite(r.lluvia_anual_subcuenca_mm)
      ? `${formatNumber(r.lluvia_anual_subcuenca_mm, 0)} mm de lluvia al año`
      : 'régimen de lluvia propio';
    const temp = Number.isFinite(r.temp_media_anual_subcuenca_c)
      ? `${formatNumber(r.temp_media_anual_subcuenca_c, 1)} °C de temperatura media`
      : 'clima templado';
    const coastText =
      r.es_subcuenca_costera === 1
        ? 'Es una subcuenca costera'
        : r.elevacion_media_subcuenca_m >= 1200
          ? 'Es un territorio serrano o de montaña'
          : 'Es un territorio continental de valle o llanura';
    return `${coastText} (${elev}) con ${temp} y ${rain}. El modelo la clasifica en el grupo "${community?.typology_v2?.name || 'subcuenca LAC'}".`;
  }

  function deriveProblems(community) {
    const r = community?.indicators_raw || {};
    const list = [];

    if (Number.isFinite(r.indice_aridez_subcuenca) && r.indice_aridez_subcuenca < 0.65) {
      list.push({ label: 'Estrés hídrico y sequía estacional', severity: 'high', threatKey: 'sequias_incendios' });
    }
    if (Number.isFinite(r.estacionalidad_lluvia_cv) && r.estacionalidad_lluvia_cv >= 0.55) {
      list.push({ label: 'Lluvias muy concentradas / meses secos prolongados', severity: 'high', threatKey: 'sequias_incendios' });
    }
    if (Number.isFinite(r.pendiente_media_subcuenca_grados) && r.pendiente_media_subcuenca_grados >= 8) {
      list.push({ label: 'Laderas empinadas sensibles a deslizamientos', severity: 'medium', threatKey: 'deslizamientos' });
    }
    if (Number.isFinite(r.erosion_suelo_subcuenca_kg_ha_anio) && r.erosion_suelo_subcuenca_kg_ha_anio >= 3000) {
      list.push({
        label: `Erosión de suelo elevada (${formatNumber(r.erosion_suelo_subcuenca_kg_ha_anio, 0)} kg/ha·año)`,
        severity: r.erosion_suelo_subcuenca_kg_ha_anio >= 6000 ? 'high' : 'medium',
        threatKey: 'deslizamientos',
      });
    }
    if (r.es_subcuenca_costera === 1) {
      list.push({
        label:
          r.manglar_subcuenca_pct > 0
            ? `Costa con manglar (${formatNumber(r.manglar_subcuenca_pct, 1)}%) y riesgo costero`
            : 'Exposición costera e inundaciones pluviales',
        severity: 'high',
        threatKey: 'tormentas_costeras',
      });
    }
    if (Number.isFinite(r.escorrentia_superficial_anual_mm) && r.escorrentia_superficial_anual_mm >= 650) {
      list.push({ label: 'Alta escorrentía superficial y crecidas rápidas', severity: 'high', threatKey: 'inundaciones' });
    }
    if (
      (Number.isFinite(r.huella_humana_2009_subcuenca) && r.huella_humana_2009_subcuenca >= 12) ||
      (Number.isFinite(r.extension_urbana_subcuenca_pct) && r.extension_urbana_subcuenca_pct >= 3)
    ) {
      list.push({ label: 'Presión urbana y cambio de uso del suelo', severity: 'medium', threatKey: 'inundaciones' });
    }
    if (Number.isFinite(r.bosque_2000_subcuenca_pct) && r.bosque_2000_subcuenca_pct >= 35) {
      list.push({ label: `Interfaz con cobertura boscosa (${formatNumber(r.bosque_2000_subcuenca_pct, 0)}%)`, severity: 'medium', threatKey: 'sequias_incendios' });
    }

    if (!list.length) {
      list.push(
        { label: `Entorno ${community?.typology_v2?.name || 'territorial'}`, severity: 'medium', threatKey: 'sequias_incendios' },
        { label: 'Gestión preventiva de cuenca y agua', severity: 'low', threatKey: 'inundaciones' }
      );
    }
    return list.slice(0, 4);
  }

  function cleanLabel(label) {
    if (!label) return 'variables clave';
    return label
      .replace(/\(BasinATLAS\)/gi, '')
      .replace(/\(año 2000\)/gi, '')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^[A-ZÁÉÍÓÚÑ]/, (ch) => ch.toLowerCase());
  }

  /**
   * Genera la explicación fundamentada del match (Afinidades + Diferencias + Pregunta clave)
   * respondiendo directamente al reto planteado por Agustina y el jurado.
   */
  function explainMatchNarrative(origin, match, lensLabel) {
    const rawSims = match.top_similarities || [];
    // Priorizar afinidades físicas con valor distinto de 0 antes de empates 0 vs 0
    const nonZeroSims = rawSims.filter((s) => (s.origin_val || 0) !== 0 || (s.target_val || 0) !== 0);
    const sims = nonZeroSims.length >= 2 ? nonZeroSims : [...nonZeroSims, ...rawSims.filter((s) => !nonZeroSims.includes(s))];
    const diffs = match.top_differences || [];
    const s1 = sims[0];
    const s2 = sims[1];
    const d1 = diffs[0];
    const d2 = diffs[1];

    const s1Name = cleanLabel(s1?.label);
    const s2Name = cleanLabel(s2?.label);
    const d1Name = cleanLabel(d1?.label);
    const d2Name = cleanLabel(d2?.label);

    const similarityText = s1
      ? `${origin.name} y ${match.target_name} alcanzan ${formatNumber(match.score, 1)}/100 bajo el enfoque ${lensLabel} porque comparten condiciones clave como ${s1Name} (${formatMetric(s1.origin_val, s1.unit, 2)} vs ${formatMetric(s1.target_val, s1.unit, 2)}, ${formatNumber(s1.similarity_pct, 0)}% de afinidad)${
          s2
            ? ` y ${s2Name} (${formatMetric(s2.origin_val, s2.unit, 2)} vs ${formatMetric(s2.target_val, s2.unit, 2)})`
            : ''
        }. Esto sugiere que sus subcuencas responden de forma parecida ante eventos climáticos e hídricos.`
      : 'Ambas subcuencas comparten un perfil físico comparable dentro del modelo Gower.';

    const diffText = d1
      ? `La brecha principal está en ${d1Name}: ${origin.name} registra ${formatMetric(d1.origin_val, d1.unit, 2)} frente a ${formatMetric(d1.target_val, d1.unit, 2)} en ${match.target_name} (${formatNumber(d1.similarity_pct, 0)}% de afinidad)${
          d2
            ? `, seguido por ${d2Name} (${formatMetric(d2.origin_val, d2.unit, 2)} vs ${formatMetric(d2.target_val, d2.unit, 2)})`
            : ''
        }. Esta diferencia explica por qué una misma medida no debe copiarse automáticamente, sino adaptarse.`
      : 'No se observan diferencias extremas en las variables principales evaluadas.';

    let exchangeQuestion = `Aunque comparten ${s1Name}, ¿cómo modifica su diferencia en ${d1Name} la forma en que cada comunidad gestiona el agua y el riesgo ambiental?`;

    const diffVar = d1?.variable || '';
    if (diffVar.includes('bosque')) {
      const moreForest = (d1.target_val ?? 0) > (d1.origin_val ?? 0) ? match.target_name : origin.name;
      exchangeQuestion = `Con ${s1Name} muy parecida, ${moreForest} conserva mayor cobertura boscosa (${formatMetric(Math.max(d1.origin_val, d1.target_val), d1.unit, 0)} vs ${formatMetric(Math.min(d1.origin_val, d1.target_val), d1.unit, 0)}). ¿Cómo ayuda ese bosque a amortiguar sequías, erosión o incendios y qué prácticas de restauración son transferibles?`;
    } else if (diffVar.includes('urbana') || diffVar.includes('huella') || diffVar.includes('densidad')) {
      exchangeQuestion = `Bajo condiciones físicas similares (${s1Name}), cambia la presión humana y urbana entre ambas localidades. ¿Qué normas de ordenamiento territorial o infraestructura verde evitarían que la expansión urbana agrave inundaciones o estrés hídrico?`;
    } else if (diffVar.includes('amplitud') || diffVar.includes('temp')) {
      const forestPair = (diffs.find((x) => (x.variable || '').includes('bosque')));
      const extraForest = forestPair
        ? ` y distinta cobertura boscosa (${formatMetric(forestPair.origin_val, forestPair.unit, 0)} vs ${formatMetric(forestPair.target_val, forestPair.unit, 0)})`
        : '';
      exchangeQuestion = `Pese a su fuerte afinidad en ${s1Name}, presentan distinta variabilidad térmica (${formatMetric(d1.origin_val, d1.unit, 1)} vs ${formatMetric(d1.target_val, d1.unit, 1)})${extraForest}. ¿Cómo ajusta cada comunidad sus calendarios de prevención, manejo forestal o almacenamiento de agua frente a esos extremos?`;
    } else if (diffVar.includes('elevacion') || diffVar.includes('pendiente')) {
      exchangeQuestion = `Aunque coinciden en ${s1Name}, su relieve y pendiente son distintos. ¿Qué obras de contención, drenaje o monitoreo comunitario funcionan mejor según la pendiente de cada ladera?`;
    }

    const adaptabilityTip = d1
      ? `Al evaluar soluciones de ${match.target_name} u otros casos de la región para ${origin.name}, conviene ajustar el diseño considerando la diferencia en ${d1Name} y confirmar localmente factores sociales no incluidos en BasinATLAS.`
      : 'Valida siempre la escala municipal, la capacidad institucional y la vulnerabilidad social local antes de adaptar una experiencia.';

    return { similarityText, diffText, exchangeQuestion, adaptabilityTip };
  }

  function matchEvidence(origin, solutions = [], casos = []) {
    if (!origin) return { solutions: [], casos: [] };
    const r = origin.indicators_raw || {};
    const elev = r.elevacion_media_subcuenca_m;
    const rain = r.lluvia_anual_subcuenca_mm;
    const threats = new Set(deriveProblems(origin).map((p) => p.threatKey));

    const rankedSolutions = (solutions || [])
      .map((sol) => {
        let score = 0;
        const crit = sol.criterios_transferibilidad || {};
        if (threats.has(sol.tipo_amenaza)) score += 45;
        if (
          Number.isFinite(elev) &&
          Array.isArray(crit.elevacion_rango_m) &&
          elev >= crit.elevacion_rango_m[0] - 250 &&
          elev <= crit.elevacion_rango_m[1] + 250
        ) {
          score += 30;
        }
        if (
          Number.isFinite(rain) &&
          Array.isArray(crit.precipitacion_anual_mm) &&
          rain >= crit.precipitacion_anual_mm[0] - 200 &&
          rain <= crit.precipitacion_anual_mm[1] + 250
        ) {
          score += 25;
        }
        return { ...sol, relevance: score };
      })
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 4);

    const rankedCasos = (casos || [])
      .map((caso) => {
        const tema = (caso.tema || '').toLowerCase();
        let score = 10;
        if (threats.has('sequias_incendios') && (tema.includes('sequ') || tema.includes('calor'))) score += 40;
        if (threats.has('inundaciones') && (tema.includes('inund') || tema.includes('drenaj') || tema.includes('fluvial'))) score += 40;
        if (threats.has('tormentas_costeras') && (tema.includes('agua') || tema.includes('bah'))) score += 35;
        if (caso.pais === origin.country) score += 10;
        return { ...caso, relevance: score };
      })
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 4);

    return { solutions: rankedSolutions, casos: rankedCasos };
  }

  function matchNews(origin, activeMatch, newsList = []) {
    if (!origin || !Array.isArray(newsList) || !newsList.length) return [];
    const threats = new Set(deriveProblems(origin).map((p) => p.threatKey));
    const originCode = origin.country_code;
    const targetCode = activeMatch?.target_country_code || '';

    return newsList
      .map((item) => {
        let score = 0;
        if (item.pais_iso2 === originCode) score += 35;
        if (targetCode && item.pais_iso2 === targetCode) score += 40;
        if (threats.has(item.amenaza)) score += 45;
        if (item.amenaza !== 'general') score += 15;
        return { ...item, relevance: score };
      })
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 6);
  }

  return {
    formatNumber,
    formatMetric,
    describeTerritory,
    deriveProblems,
    explainMatchNarrative,
    matchEvidence,
    matchNews,
  };
})();
