# Licencias y atribuciones de AmbientIA

**Autor:** Equipo Ciclón de Datos · CoAfina 2026. **Potenciado por Codex** como asistencia al desarrollo. Inventario de esta versión del explorador y de las herramientas que lo preparan, verificado el 29 de noviembre de 2026.

## Código, plataforma e inteligencia artificial

| Componente | Licencia o términos | Aplicación en AmbientIA |
| --- | --- | --- |
| Código web propio, Pages Function y generadores | **MIT**, abierta | Se aplica al software del equipo. Conserva el aviso del [LICENSE del repositorio](../LICENSE). |
| Código del modelo estadístico y sus scripts | **MIT**, abierta | Tipología de subcuencas y cálculo de similitud. [Licencia del modelo](../model/LICENSE) · [Ficha metodológica](../model/FICHA_METODOLOGICA.md). |
| Google DeepMind, **Gemma 4 26B A4B IT** | **Apache License 2.0**, abierta | Pesos abiertos. Cloudflare ejecuta `@cf/google/gemma-4-26b-a4b-it` para interpretar preguntas de Molinerito. Esta carpeta incluye el código de llamada al servicio. [Ficha de Google](https://gemma.ai/models/gemma-4/model-card/) · [Apache 2.0](https://gemma.ai/resources/apache-2/) · [Modelo en Workers AI](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/). |
| **Cloudflare Pages y Workers AI** | **Términos de suscripción y condiciones del servicio**, acceso administrado | Pages sirve la web y aloja `/api/guia`. La inferencia usa el enlace `AI` de la cuenta. [Condiciones de Cloudflare](https://www.cloudflare.com/terms/) · [Cuotas de Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [Tratamiento de datos](https://developers.cloudflare.com/workers-ai/platform/data-usage/). |
| **OpenAI Codex** | **Términos de OpenAI** para el servicio. **Apache License 2.0** para el cliente de código abierto Codex CLI | Asistencia al desarrollo acreditada en el pie de página. [Términos de OpenAI](https://openai.com/policies/terms-of-use/) · [Licencia de Codex CLI](https://github.com/openai/codex/blob/main/LICENSE). |
| Voz y dictado | Condiciones del navegador, sistema y proveedor de voz | La web usa la Web Speech API del dispositivo. Las voces disponibles dependen de la configuración del visitante. |

El modelo estadístico alimenta los indicadores y los puntajes. Gemma interpreta la intención de algunas preguntas. El cálculo, el mapa y las respuestas locales funcionan con el catálogo que se entrega aquí.

## Datos ambientales y cartografía

| Recurso y versión | Licencia | Atribución y uso |
| --- | --- | --- |
| **GeoNames** | **CC BY 4.0**, abierta | GeoNames Geographical Database. Nombres y coordenadas de localidades de América Latina y el Caribe. [GeoNames](https://www.geonames.org/about.html) · [Aviso de la fuente](../data/licencias/GeoNames_README.txt). |
| **HydroATLAS/BasinATLAS v1.0** | **CC BY 4.0**, abierta. Las capas indicadas abajo conservan ODbL | Linke et al. (2019), *Global hydro-environmental sub-basin and river reach characteristics at high spatial resolution*. Indicadores por subcuenca. [Compendio](https://doi.org/10.6084/m9.figshare.9890531.v1) · [Artículo](https://doi.org/10.1038/s41597-019-0300-6) · [Metadatos](../data/licencias/HydroATLAS_metadata.json). |
| **SoilGrids1km**, capas `S01–S04` incorporadas a BasinATLAS | **ODbL 1.0**, abierta con compartir igual | Hengl et al. (2014). La web usa arcilla, arena y carbono orgánico del suelo. [Publicación](https://doi.org/10.1371/journal.pone.0105992) · [Aviso de datos ODbL](../data/licencias/ODbL_1.0_AVISO_Y_CONDICIONES.txt). |
| **GRIP v4**, capa `A05` del conjunto maestro | **ODbL 1.0**, abierta con compartir igual | Meijer et al. (2018). Densidad vial archivada en el conjunto maestro. Los tres enfoques de esta web prescinden de esas columnas. [Publicación](https://doi.org/10.1088/1748-9326/aabd42) · [Trazabilidad del conjunto](../ATRIBUCIONES_Y_LICENCIAS.md). |
| **Catálogo web y definición de sus indicadores** | **ODbL 1.0**, abierta con compartir igual | `catalogo-ciclon.json` y `metodo-ciclon.json` conservan la atribución a Ciclón de Datos, GeoNames, BasinATLAS y SoilGrids1km. Ambos se pueden descargar desde **Fuentes y método** al abrir la web. [Catálogo](data/catalogo-ciclon.json) · [Definición](data/metodo-ciclon.json) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). |
| **Natural Earth, Admin 0 Countries 1:110m v5.1.1** y **Natural Earth I Shaded Relief 1:50m v3.2.0** | **Dominio público**, reutilización libre | Fronteras adaptadas a SVG y relieve recortado, optimizado y servido como WebP. El mapa muestra el crédito Natural Earth. [Datos vectoriales](https://www.naturalearthdata.com/downloads/110m-cultural-vectors/) · [Relieve](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-natural-earth-1/) · [Condiciones de uso](https://www.naturalearthdata.com/about/terms-of-use/). |
| `assets/hero.png`, `assets/molinerito.png` y `assets/molinerito-reposo.png` | **Sin licencia abierta específica documentada** | El README anterior registra el paisaje como una ilustración generada para AmbientIA. La procedencia y el permiso de redistribución de cada ilustración deben constar en el registro del equipo si se les quiere asignar una licencia abierta o autorizar su reutilización fuera del proyecto. |

**Transformaciones del catálogo.** La web agrupa los indicadores por subcuenca, conserva las etiquetas del CSV del equipo, declara unidades y calcula los rangos P1–P99 para estandarizar las comparaciones. Usa las tres variables edáficas de SoilGrids1km en el enfoque Balanceado. [CSV final fijado por commit](https://github.com/lazaropamela/Ciclon-de-datos/blob/88964db1ee6a5fc1b221a15622e040612c578655/model/resultados/resultado_final_variables_modelo.csv) · [Generador](generar-datos.py).

## Informes citados en las fichas de soluciones

El catálogo web contiene fichas en español preparadas a partir del trabajo de Ciclón de Datos. Cada ficha incluye la localidad o región, la intervención descrita, la página, el informe original y su crédito. La descarga de cada PDF se hace en el sitio de su editor. [Catálogo servido por la web](assets/soluciones-ambientales.json) · [CSV de casos del equipo](https://github.com/lazaropamela/Ciclon-de-datos/blob/94f22400f6c5a6a45f58181827bb41f36b390888/noticia_final/casos_comunitarios_extraidos.csv) · [Registro de licencias del equipo](https://github.com/lazaropamela/Ciclon-de-datos/blob/94f22400f6c5a6a45f58181827bb41f36b390888/noticia_final/LICENCIAS_Y_ATRIBUCIONES.md).

| Fuente | Fichas | Licencia documentada |
| --- | --- | --- |
| Banco Mundial, *Pro-Poor Urban Adaptation to Climate Change* (2010) | `NF-01` | **CC BY 3.0 IGO**, abierta. [Registro de la publicación](https://openknowledge.worldbank.org/handle/10986/11089). |
| Banco Mundial, *Adapting to Adversity* (2026) | `NF-02` a `NF-09` | **CC BY 3.0 IGO**, abierta. [Informe](https://documents1.worldbank.org/curated/en/099062626161597993/pdf/P506095-4299ea3d-d7ac-4469-b6b6-34ccf6b0793a.pdf). |
| Banco Mundial, *A Catalogue of Nature-based Solutions for Urban Resilience* (2021) | `NF-10` a `NF-13` | **CC BY 3.0 IGO en metadatos**. El aviso del PDF, p. 2, permite reproducción con atribución para fines no comerciales. Se conserva esa restricción en el inventario. [Informe](https://documents1.worldbank.org/curated/en/502101636360985715/pdf/A-Catalogue-of-Nature-based-Solutions-for-Urban-Resilience.pdf). |
| Banco Mundial, *Hoja de ruta para la acción climática en América Latina y el Caribe 2021–2025* (2022) | `NF-14` | **CC BY 3.0 IGO**, abierta. [Informe](https://documents1.worldbank.org/curated/en/099720409072239232/pdf/P175739-3b207cc1-29b1-49cf-a7e0-099d63f371b7.pdf). |
| Banco Mundial, *Mangroves as Coastal Protection for Local Economic Activities from Hurricanes in the Caribbean* (2021) | `NF-15` | **CC BY 3.0 IGO**, abierta. [Informe](https://documents1.worldbank.org/curated/en/174441638210732041/pdf/Mangroves-as-Coastal-Protection-for-Local-Economic-Activities-from-Hurricanes-in-the-Caribbean.pdf). |
| Banco Mundial, *Mangroves as Protection from Storm Surges in a Changing Climate* (2016) | `NF-16` | **CC BY 3.0 IGO**, abierta. [Informe](https://documents1.worldbank.org/curated/en/703121468000269119/pdf/WPS7596.pdf). |
| Banco Mundial/GFDRR, *Nature-Based Solutions for Improving Resilience in the Caribbean* (2021) | `NF-17`, `NF-18` | **CC BY 3.0 IGO**, abierta. [Informe](https://documents1.worldbank.org/curated/en/779381635295766132/pdf/360-Resilience-A-Guide-to-Prepare-the-Caribbean-for-a-New-Generation-of-Shocks-Nature-Based-Solutions-for-Improving-Resilience-in-the-Caribbean.pdf). |
| FAO, *Guatemala y Haití: Análisis del impacto de la sequía, mayo–julio 2024* (2025) | `NF-19` | **CC BY 4.0**, abierta. [Publicación](https://openknowledge.fao.org/handle/20.500.14283/cd5026es). |
| FAO, *Guía práctica para la formulación de planes de alerta y acción temprana ante la sequía agrícola* (2020) | `NF-20`, `NF-21` | **CC BY-NC-SA 3.0 IGO**, restringida a usos no comerciales. Las adaptaciones cubiertas por la licencia conservan esas condiciones y el compartir igual. [Publicación](https://doi.org/10.4060/cb0624es) · [Licencia](https://creativecommons.org/licenses/by-nc-sa/3.0/igo/). |

[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) y [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/) permiten el uso con atribución conforme a cada aviso. Las fotos, portadas, logotipos u otro material acreditado a terceros pueden tener condiciones propias. Esta versión presenta las fichas de texto y enlaces a los informes.

## Herramientas de ejecución y reproducción

| Herramienta | Licencia | Uso |
| --- | --- | --- |
| **Node.js** | **MIT** y avisos de componentes incluidos, código abierto | Servidor local y compilación estática. [Licencia](https://github.com/nodejs/node/blob/main/LICENSE). |
| **Wrangler** y **workerd** | Wrangler **MIT o Apache 2.0** según los metadatos del paquete. workerd **Apache 2.0**, ambos de código abierto | Herramientas para compilar y previsualizar Pages Functions. [Wrangler](https://www.npmjs.com/package/wrangler) · [workerd](https://github.com/cloudflare/workerd/blob/main/LICENSE). |
| **Python** | **Python Software Foundation License** y avisos incluidos, código abierto | Generación opcional de los JSON y reproducción del modelo estadístico. [Licencia](https://docs.python.org/3/license.html). |
| **NumPy**, **pandas**, **SciPy**, **scikit-learn**, **Seaborn**, **joblib** | **BSD de 3 cláusulas**, abierta | Dependencias declaradas para reproducir el modelo. [NumPy](https://numpy.org/doc/stable/license.html) · [pandas](https://github.com/pandas-dev/pandas/blob/main/LICENSE) · [SciPy](https://github.com/scipy/scipy/blob/main/LICENSE.txt) · [scikit-learn](https://scikit-learn.org/stable/about.html) · [Seaborn](https://github.com/mwaskom/seaborn/blob/master/LICENSE.md) · [joblib](https://github.com/joblib/joblib/blob/main/LICENSE.txt). |
| **Matplotlib** y **openpyxl** | **Licencia Matplotlib basada en PSF** y **MIT**, respectivamente. Ambas abiertas | Visualización y lectura de hojas de cálculo en el entorno del modelo. [Matplotlib](https://matplotlib.org/stable/project/license.html) · [openpyxl](https://openpyxl.readthedocs.io/en/stable/) · [Dependencias del modelo](../model/requirements.txt). |

El navegador usa los recursos estáticos de esta carpeta y las funciones que ofrece el propio navegador. Wrangler y las bibliotecas Python se obtienen por separado para preparar o reproducir el proyecto. El inventario de insumos históricos de investigación se mantiene en la [documentación de licencias del repositorio](../ATRIBUCIONES_Y_LICENCIAS.md).
