/**
 * ==========================================================================
 * AMBIENTIA v2 · SRC/DATA/ATLASCATALOG.JS
 * Capas cartográficas disponibles en el explorador (Relieve 3D + BasinATLAS +
 * Mapas reales del Modelo Python v2) y galería de validación científica.
 * ==========================================================================
 */

window.AMBIENTIA_ATLAS = (function () {
  const MAP_LAYERS = [
    {
      key: 'relief3d',
      atlasId: '3D LAC',
      shortLabel: 'Relieve 3D',
      pillLabel: 'Relieve 3D',
      isBase3D: true,
    },
    {
      key: 'temperature',
      atlasId: 'ID-C02/C03',
      shortLabel: 'temp.',
      pillLabel: 'Clima (C02)',
      fullTitle: 'Temperatura y Estratos Climáticos (WorldClim / GEnS)',
      columnName: 'tmp_dc_syr · cls_cl_cmj',
      source: 'BasinATLAS / RiverATLAS v1.0 · WorldClim v1.4 & GEnS',
      license: 'CC BY 4.0',
      image: './assets/atlas/atlas-c02-climate.png',
      rawField: 'temp_media_anual_subcuenca_c',
      unit: '°C',
    },
    {
      key: 'discharge',
      atlasId: 'ID-H01',
      shortLabel: 'caudal',
      pillLabel: 'Caudal (H01)',
      fullTitle: 'Natural Discharge · Caudal Natural Anual de Cuenca',
      columnName: 'dis_m3_pyr',
      source: 'BasinATLAS v1.0 · WaterGAP v2.2 (Döll et al. 2003)',
      license: 'CC BY 4.0',
      image: './assets/atlas/atlas-h01-discharge.png',
      altImage: './assets/atlas/atlas-h01-river.png',
      rawField: 'caudal_natural_anual_m3s',
      unit: 'm³/s',
    },
    {
      key: 'runoff',
      atlasId: 'ID-H02',
      shortLabel: 'escorrentía',
      pillLabel: 'Escorrentía (H02)',
      fullTitle: 'Land Surface Runoff · Escorrentía Superficial Anual',
      columnName: 'run_mm_syr',
      source: 'BasinATLAS v1.0 · WaterGAP v2.2 (Döll et al. 2003)',
      license: 'CC BY 4.0',
      image: './assets/atlas/atlas-h02-runoff.png',
      rawField: 'escorrentia_superficial_anual_mm',
      unit: 'mm/año',
    },
    {
      key: 'clusters',
      atlasId: 'MODELO v2',
      shortLabel: 'clústeres',
      pillLabel: 'Clústeres (v2)',
      fullTitle: 'Mapa Continental de Tipología de Subcuencas LAC (k = 5, 16.904 subcuencas)',
      columnName: 'PCA 7 comp. (91,2% var) · K-Means validado espacialmente',
      source: 'Modelo estadístico AmbientIA v2 · 01_tipologia_subcuencas.py',
      license: 'MIT / Datos CC BY 4.0',
      image: './assets/model/05_mapa_clusters_v2.png',
      rawField: null,
      unit: '',
    },
    {
      key: 'uncertainty',
      atlasId: 'CONFIANZA',
      shortLabel: 'incertidumbre',
      pillLabel: 'Incertidumbre (v2)',
      fullTitle: 'Mapa de Incertidumbre y Confianza Espacial (Típica / Intermedia / Frontera)',
      columnName: 'Estabilidad espacial 81,1%–92,7% en 10 bloques 5°×5°',
      source: 'Modelo estadístico AmbientIA v2 · 01_tipologia_subcuencas.py',
      license: 'MIT / Datos CC BY 4.0',
      image: './assets/model/06_mapa_incertidumbre_v2.png',
      rawField: null,
      unit: '',
    },
    {
      key: 'catalog',
      atlasId: '56 VARS',
      shortLabel: 'catálogo',
      pillLabel: 'Catálogo 56 vars',
      fullTitle: 'BasinATLAS Attributes (v1.0) · 56 Variables / 281 Atributos',
      columnName: 'H01–H10 · P01–P03 · C01–C09 · L01–L17 · S01–S08 · A01–A09',
      source: 'HydroATLAS v1.0 (Linke et al. 2019 · Figshare 9890531)',
      license: 'CC BY 4.0',
      image: './assets/atlas/atlas-catalog-basin.png',
      altImage: './assets/atlas/atlas-catalog-river.png',
      rawField: null,
      unit: '',
    },
  ];

  // Los 4 botones compactos de la tarjeta en Paso 2
  const CARD_LAYER_KEYS = ['temperature', 'discharge', 'runoff', 'clusters'];

  // Gráficos científicos reales generados por el pipeline Python (para investigadores y jurado)
  const MODEL_CHARTS = [
    { title: 'Mapa de Clústeres LAC (16.904 subcuencas, k=5)', image: './assets/model/05_mapa_clusters_v2.png' },
    { title: 'Mapa de Incertidumbre y Fronteras Tipológicas', image: './assets/model/06_mapa_incertidumbre_v2.png' },
    { title: 'Gemelas de Villa Yacanto y Contraste Control', image: './assets/model/08_gemelas_villa_yacanto_y_contraste.png' },
    { title: 'Importancia de Variables del Modelo Estadístico', image: './assets/model/08_importancia_variables_modelo.png' },
    { title: 'Correlaciones entre Variables (Control Colinealidad)', image: './assets/model/01_correlaciones_v2.png' },
    { title: 'Validación Espacial por Bloques (k=3 a k=5)', image: './assets/model/02_validacion_espacial_k3_k5.png' },
    { title: 'Calibración Empírica de Confianza y Margen', image: './assets/model/03_calibracion_confianza.png' },
    { title: 'Perfiles Mediana + IQR por Clúster', image: './assets/model/04_perfiles_mediana_iqr.png' },
    { title: 'Espacio PCA (91,2% varianza) y Distancias', image: './assets/model/07_pca_y_distancias_v2.png' },
  ];

  const LENS_LABELS = {
    balanceado: 'Balanceado',
    climatico: 'Clima',
    hidrologico: 'Agua',
    presion_humana: 'Presión humana',
    costero_manglar: 'Costa y manglar',
  };

  function getLayerByKey(key) {
    return MAP_LAYERS.find((l) => l.key === key) || MAP_LAYERS[0];
  }

  return {
    MAP_LAYERS,
    CARD_LAYER_KEYS,
    MODEL_CHARTS,
    LENS_LABELS,
    getLayerByKey,
  };
})();
