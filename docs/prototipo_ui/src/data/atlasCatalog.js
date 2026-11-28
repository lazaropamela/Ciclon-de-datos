/**
 * ==========================================================================
 * AMBIENTIA · SRC/DATA/ATLASCATALOG.JS
 * Catálogo de variables y láminas extraídas de `datos_reto_5.docx`
 * (BasinATLAS_Catalog_v10.pdf y RiverATLAS_Catalog_v10.pdf).
 *
 * CÓMO AGREGAR MÁS LÁMINAS DE ATLAS:
 * 1. Coloca la imagen extraída del PDF en `assets/atlas/`
 * 2. Agrega o actualiza la propiedad `image` en el objeto correspondiente aquí.
 * ==========================================================================
 */

window.AMBIENTIA_ATLAS = (function () {
  /**
   * 4 botones principales que aparecen en Pantalla 3 ("Problemas ambientales de tu comunidad...")
   * Al hacer click en cualquiera, el mapa satélite 3D cambia para mostrar la lámina del ATLAS.
   */
  const LAYERS = [
    {
      key: 'temperature',
      atlasId: 'ID-C03 / C02',
      shortLabel: 'Temp. / Clima',
      fullTitle: 'Estratos Climáticos y Temperatura (GEnS / WorldClim)',
      columnName: 'cls_cl_cmj · tmp_dc_syr',
      category: 'Climate · Clima',
      source: 'RiverATLAS v1.0 · GEnS (Metzger et al. 2013) & WorldClim v1.4',
      unit: '°C / 125 clases',
      license: 'CC BY 4.0',
      image: './assets/atlas/atlas-c02-climate.png',
      sampleNote:
        'Muestra oficial de datos_reto_5.docx (ID-C02 Climate Strata). Reemplazable por la lámina ID-C03 Air Temperature del PDF completo.',
    },
    {
      key: 'discharge',
      atlasId: 'ID-H01',
      shortLabel: 'Caudal',
      fullTitle: 'Natural Discharge · Caudal Natural de Cuenca',
      columnName: 'dis_m3_pyr',
      category: 'Hydrology · Hidrología',
      source: 'BasinATLAS v1.0 · WaterGAP v2.2 (Döll et al. 2003)',
      unit: 'm³/s',
      license: 'CC BY 4.0',
      image: './assets/atlas/atlas-h01-discharge.png',
      altImage: './assets/atlas/atlas-h01-river.png',
      sampleNote: 'Lámina oficial BasinATLAS v1.0 ID-H01 extraída de datos_reto_5.docx.',
    },
    {
      key: 'precipitation',
      atlasId: 'ID-H02',
      shortLabel: 'Escorrentía',
      fullTitle: 'Land Surface Runoff · Escorrentía y Lluvia Superficial',
      columnName: 'run_mm_syr · pre_mm_syr',
      category: 'Hydrology / Climate',
      source: 'BasinATLAS v1.0 · WaterGAP v2.2 (Döll et al. 2003)',
      unit: 'mm/año',
      license: 'CC BY 4.0',
      image: './assets/atlas/atlas-h02-runoff.png',
      sampleNote: 'Lámina oficial BasinATLAS v1.0 ID-H02 extraída de datos_reto_5.docx.',
    },
    {
      key: 'catalog',
      atlasId: '56 VARS',
      shortLabel: 'Catálogo',
      fullTitle: 'BasinATLAS Attributes (v1.0) · 56 Variables / 281 Atributos',
      columnName: 'H01–H10 · P01–P03 · C01–C09 · L01–L17 · S01–S08 · A01–A09',
      category: 'Catálogo Completo HydroATLAS',
      source: 'HydroATLAS v1.0 (Linke et al. 2019 · Figshare 9890531)',
      unit: '281 atributos',
      license: 'CC BY 4.0',
      image: './assets/atlas/atlas-catalog-basin.png',
      altImage: './assets/atlas/atlas-catalog-river.png',
      sampleNote: 'Índice maestro oficial de BasinATLAS v1.0 extraído de datos_reto_5.docx.',
    },
  ];

  const INDICATORS_META = [
    {
      id: 'temperature',
      label: 'Temperatura Media',
      shortLabel: 'Temp.',
      unit: '°C',
      atlasId: 'ID-C03',
      column: 'tmp_dc_syr',
      layerKey: 'temperature',
    },
    {
      id: 'precipitation',
      label: 'Precipitación Anual',
      shortLabel: 'Lluvia',
      unit: 'mm/año',
      atlasId: 'ID-C04 / H02',
      column: 'pre_mm_syr',
      layerKey: 'precipitation',
    },
    {
      id: 'discharge',
      label: 'Caudal de Cuenca',
      shortLabel: 'Caudal',
      unit: 'm³/s',
      atlasId: 'ID-H01',
      column: 'dis_m3_pyr',
      layerKey: 'discharge',
    },
    {
      id: 'elevation',
      label: 'Elevación Media',
      shortLabel: 'Relieve',
      unit: 'm s.n.m.',
      atlasId: 'ID-P01',
      column: 'ele_mt_sav',
      layerKey: 'catalog',
    },
    {
      id: 'forestCover',
      label: 'Cobertura Forestal',
      shortLabel: 'Bosque',
      unit: '%',
      atlasId: 'ID-L07',
      column: 'for_pc_sse',
      layerKey: 'catalog',
    },
    {
      id: 'urbanExtent',
      label: 'Presión Urbana (GHSL)',
      shortLabel: 'Urbano',
      unit: '%',
      atlasId: 'ID-A03',
      column: 'urb_pc_sse',
      layerKey: 'catalog',
    },
  ];

  function getLayerByKey(key) {
    return LAYERS.find((l) => l.key === key) || LAYERS[0];
  }

  return {
    LAYERS,
    INDICATORS_META,
    getLayerByKey,
  };
})();
