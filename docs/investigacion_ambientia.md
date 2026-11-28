# 05 · AmbientIA — investigación profunda para CoAfina 2026

Investigación documental del 18 de noviembre de 2026. AmbientIA es el primero de los cinco retos que se estudiarán en profundidad. El reto y la composición del equipo siguen por decidir. Este informe reúne rutas de datos, métodos, ejemplos de otros proyectos y pruebas propuestas para tomar esa decisión. Se contrastaron fichas, manuales y repositorios. La extracción y el cruce de las localidades reales, los tiempos de procesamiento y las pruebas con usuarios quedan pendientes.

## Recomendación para decidir el día del evento

**Haría un comparador de comunidades pequeñas con tres indicadores principales, datos preparados fuera de la aplicación y una web pública que pueda explicar cada coincidencia.** El rasgo a defender sería que cualquier persona pueda seguir una diferencia desde el mapa hasta su valor, unidad, escala y fuente. Para distinguir el proyecto añadiría una ficha de intercambio descargable y, si el recorrido principal está listo, un panel que muestre cuándo cambia la recomendación al variar las prioridades.

- **Primera puerta de decisión.** Una localidad de partida y al menos dos candidatas de otro país muestran tres indicadores compatibles, tienen identidad y coordenadas verificadas, y producen un resultado que otra persona puede reconstruir. Probar también una localidad de cada país como origen si hay tiempo. Es una condición interna de viabilidad. El catálogo admite una muestra bien documentada.
- **Ruta de menor carga local.** Usar Earth Engine para extraer una tabla pequeña de BasinATLAS y GHSL si el acceso está habilitado. Hacer el cálculo auditable en Python. Publicar HTML, CSS, JavaScript y Leaflet con datos pequeños ya preparados. QGIS y archivos oficiales son el respaldo.
- **Alcance posterior a la prueba.** Si funciona, ampliar a unas 8–12 localidades válidas, en dos o tres países, con tres indicadores principales y contexto adicional. La lámina propone esa escala de trabajo. Una cobertura más amplia depende de que las nuevas localidades sigan siendo comparables.

[Catálogo operativo 2026](https://github.com/laa-hecap/coafina/blob/main/retos.json) · [Lámina del reto](CoAfina_Investigacion_2022-2026/2026/Imagenes_11_retos/Reto_05_AmbientIA_Comunidades_en_Dialogo.png) · [Condición de viabilidad anterior](11_Anexo_08_Respuesta_y_metodo.md).

## 1. Qué cubriría el entregable

La Dirección de Ambiente de Villa Yacanto de Calamuchita propone que una comunidad pueda descubrir otras de un país distinto con condiciones ambientales comparables. La ficha pide aplicación o tablero público, selección de localidad, mapa, comparación visual, método reproducible y fuentes. El enunciado también pide que se entiendan las semejanzas, las diferencias y la información faltante. El catálogo propone combinar BasinATLAS, GeoNames y GHSL. [Ficha operativa](https://raw.githubusercontent.com/laa-hecap/coafina/main/retos.json).

| Parte del encargo | Evidencia que dejaría visible en la demo |
|---|---|
| Seleccionar una comunidad | Buscador de una muestra, con nombre, país y región administrativa. Distinguir nombres repetidos y mostrar cuántas candidatas son elegibles. |
| Explorar coincidencias de otro país | Los candidatos se filtran por país antes de ordenar. Mostrar hasta tres, con opción de abrir y comparar una. Si faltan perfiles comparables, la pantalla explica por qué. |
| Mostrar mapa y comparación | Marcadores para origen y candidata, subcuencas si aportan contexto y una tabla o gráfico de puntos con las unidades originales. Cada variable indica qué se midió, dónde y cuándo. |
| Explicar semejanzas, diferencias y faltantes | En una pareja resaltar los indicadores que más se acercan y los que más se separan. Marcar explícitamente valores pendientes, cobertura incompleta y empates sensibles a la elección del método. |
| Dar método y fuentes | Enlaces por dato, tabla descargable, configuración del cálculo y pasos que regeneran el resultado. La URL pública abre el caso desde una sesión sin cuenta. |

Un usuario plausible es una persona del área ambiental de una municipalidad que busca con quién conversar sobre condiciones de partida similares. El resultado debe ayudarla a escoger una conversación y formular una pregunta. Para recomendar una política pública haría falta evidencia local sobre intervenciones y resultados, fuera del alcance de este comparador.

## 2. Qué significa «comunidad» en la aplicación

Conviene mantener tres geometrías distintas. El **centro de localidad** ubica un asentamiento identificado. La **subcuenca que contiene ese punto** describe su contexto hidroambiental. El **entorno de radio definido alrededor del centro** permite resumir una capa como GHSL con una regla idéntica. Un municipio administrativo puede ser otra unidad, con límites e implicaciones diferentes. Una persona debe poder ver esas diferencias en la ficha de cada indicador.

### Selección de la muestra

1. Definir una pregunta y un tipo comparable de asentamiento. Por ejemplo, comparar localidades pequeñas de entornos de valle o sierra para entender cómo se combinan clima, relieve y ocupación. Establecer el criterio antes de ver sus resultados.
2. **Villa Yacanto, Calamuchita, Córdoba** es una candidata natural por ser la localidad proponente. La tabla oficial argentina lista el código de localidad **14007360** y un punto en **−32,10378 de latitud y −64,75410 de longitud**. GeoNames identifica la localidad como **3832594**, con punto en **−32,09561 y −64,75261**. La separación aproximada es de **0,9 km**. Confirmar un punto de asentamiento defendible con una referencia local. Conservar ambos puntos para comprobar si cambia la subcuenca o el resultado del radio. Separar el registro de localidad de un registro municipal y del homónimo Yacanto en San Javier. [Tabla oficial argentina](https://www.argentina.gob.ar/normativa/364965_res798-2_pdf/archivo) · [GeoNames 3832594](https://www.geonames.org/3832594/villa-yacanto.html) · [Tipos de localidad en Georef](https://www.argentina.gob.ar/georef/localidades-y-asentamientos).
3. La primera criba propuesta es **Villa Yacanto y La Cumbrecita** en Córdoba y **Maras y Ollantaytambo** en Cusco. En Perú, GeoNames registra Maras como **3935375** y Ollantaytambo como **3934055**, ambos puntos de cabeceras en el nomenclátor. Cotejar su identidad y tipo con una fuente peruana. Los cuatro son candidatos a verificar. La cobertura y las coincidencias quedan por calcular. Si los insumos favorecen otro país, una muestra Argentina–Chile también cabe en el planteamiento. [GeoNames Maras](https://www.geonames.org/3935375/maras.html) · [GeoNames Ollantaytambo](https://www.geonames.org/3934055/ollantaytambo.html) · [Compendio INEI Cusco](https://www.inei.gob.pe/media/MenuRecursivo/publicaciones_digitales/Est/CompDptal2025/Cusco2025.pdf) · [Visor oficial de centros poblados de Perú](https://geosdot.servicios.gob.pe/visor/).
4. Si pasan las primeras cuatro, una lista de ampliación a verificar puede incluir Los Reartes y Villa General Belgrano en Argentina, y Chinchero y Pisac en Perú. Seleccionar perfiles y subcuencas distintos. Incluir una candidata de contraste deliberado para que la demo muestre diferencias y casos débiles. Si se incorpora una isla o costa, revisar cómo afecta el agua a la fracción construida y si la definición sigue siendo comparable. La inclusión del Caribe sería una ampliación condicionada a esa revisión.

La tabla maestra debe incluir identificador interno, `geonameid`, país ISO, región administrativa, nombre preferido y alias, tipo de entidad, coordenadas WGS84, fuente de control, fecha de extracción y estado de la verificación. GeoNames separa clase `P` para lugares poblados de entidades administrativas y emplea códigos de tipo. Evitar usar población del nomenclátor como si fuera un censo de fecha uniforme. [Diccionario del extracto GeoNames](https://download.geonames.org/export/dump/readme.txt) · [GeoNames, datos y condiciones](https://www.geonames.org/export/).

## 3. Núcleo de datos y variables

### Qué tomaría de cada fuente

| Fuente | Producto y uso recomendado | Qué debe constar en la ficha |
|---|---|---|
| **GeoNames** | Extracto TSV por país. Selección de lugares poblados y revisión de homónimos. Su API de búsqueda es útil para explorar, con cuenta y límites, si el extracto no basta. | Identificador, código de tipo, coordenadas y fecha del extracto. El proveedor publica el extracto bajo CC BY 4.0. [Extractos del proveedor](https://download.geonames.org/export/dump/) · [Documentación de búsqueda](https://www.geonames.org/export/geonames-search.html). |
| **BasinATLAS v1.0** | Polígonos enriquecidos con atributos hidroambientales. Elegir un nivel jerárquico común. Probar nivel 8 como candidato y revisar nivel 9 en un subconjunto para entender sensibilidad de escala. Registrar área y nivel. | `HYBAS_ID`, `SUB_AREA` en km², campo original, unidad, cuando corresponda factor de conversión, fuente primaria y periodo. La licencia del compendio y de los campos aquí propuestos es CC BY 4.0. Otras columnas pueden tener ODbL según la ficha. [Datos en Figshare](https://figshare.com/articles/dataset/HydroATLAS_version_1_0/9890531) · [Manual del productor](https://data.hydrosheds.org/file/technical-documentation/HydroATLAS_TechDoc_v10_1.pdf). |
| **GHSL GHS-BUILT-S R2023A, época 2020** | La banda `built_surface` expresa m² construidos por celda de 100 m en la copia de Earth Engine. Sumar superficie construida en un entorno definido y expresarla como proporción del área válida comparable. | Producto, banda, época, resolución, proyección, radio, regla para píxeles parciales y porcentaje de cobertura válida. El productor interpola o extrapola la serie según época. Atribuir a la Comisión Europea y JRC. [Ficha GEE](https://developers.google.com/earth-engine/datasets/catalog/JRC_GHSL_P2023A_GHS_BUILT_S) · [Datos y condiciones JRC](https://human-settlement.emergency.copernicus.eu/GHSLhowToCite.php). |
| **GHSL GHS-POP R2023A, época 2020** | `population_count` estima habitantes por celda. Usarlo para contexto o para delimitar un tipo de localidad si esa decisión está justificada. | Es una estimación distribuida espacialmente con ayuda del entorno construido. Las épocas 2025 y 2030 son proyecciones en esta edición del producto. Mantenerla aparte del conteo censal y evitar duplicar con ella el peso del entorno construido. [Ficha GEE](https://developers.google.com/earth-engine/datasets/catalog/JRC_GHSL_P2023A_GHS_POP) · [DOI de GHS-POP](https://doi.org/10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE). |

### Tres indicadores para el primer ranking

| Papel | Variable de arranque | Alternativa útil y decisión |
|---|---|---|
| **Clima** | **Precipitación anual climática** `pre_mm_syr`, en mm/año. Resume el contexto climático dentro de la subcuenca. La fuente WorldClim v1.4 usa registros principalmente de 1950–2000. | Si la pregunta se centra en balance hídrico, estudiar `cmi_ix_syr` y su escala adimensional. La conversión es valor bruto dividido por 100. Usar uno como señal principal del bloque o repartir un solo peso del bloque. No representa agua disponible para personas ni riesgo de sequía por sí solo. |
| **Relieve** | **Elevación media de subcuenca** `ele_mt_sav`, en metros sobre el nivel del mar. Describe el contexto topográfico, incluido lo que queda fuera del asentamiento. | Si importan más las laderas que la altitud, usar pendiente media `slp_dg_sav`, en grados, con valor bruto dividido por 10. Ambas fichas remiten a EarthEnv-DEM90. Probar qué enfoque responde mejor a la pregunta. |
| **Entorno construido** | **Proporción de superficie construida en el entorno de la localidad** con `built_surface` GHSL 2020. Empezar con un radio geodésico común de 2 km como hipótesis de trabajo. | La población 2020 y el cambio construido entre dos épocas pueden aparecer como contexto. Para cambio usar el mismo polígono, rejilla y producto y expresar la diferencia en puntos porcentuales. El radio es una decisión a validar y se puede contrastar con otro, como 5 km. |

**Variables ampliables.** `tmp_dc_syr` da temperatura media anual de la subcuenca en décimas de °C. Dividir por 10 y conservar su periodo histórico. `for_pc_sse` da porcentaje de bosque alrededor de 2000 según GLC2000. Sirve como contexto histórico si responde a la pregunta. Evitar usarlo para describir la cobertura actual. Si se añaden temperatura y elevación, comprobar que su relación no duplique una señal. Empezar con una variable por bloque hace más clara la demo. El [catálogo de atributos del productor](https://wp.geog.mcgill.ca/hydrolab/files/2019/12/BasinATLAS_Catalog_v10_low_res.pdf) detalla las fichas P01/P02, C03/C04/C08 y L07. El [artículo de Linke y colaboradores](https://doi.org/10.1038/s41597-019-0300-6) describe la compilación y las fuentes.

**Detalle que cambia la interpretación.** En el esquema original de HydroATLAS, `s` significa valores agregados dentro de la subcuenca, `p` se refiere a su punto de salida y `u` representa el agregado aguas arriba. El catálogo de Earth Engine etiqueta varios campos con `s` como si fueran del punto de salida. Para definir los indicadores, aplicar el manual original. El nivel Pfafstetter tampoco fija una superficie igual en todos los lugares. Mostrar área aproximada y revisar candidatos cuyo contexto hidrográfico resulte demasiado distinto para sostener la comparación. [Especificación HydroATLAS, sección 3c](https://data.hydrosheds.org/file/technical-documentation/HydroATLAS_TechDoc_v10_1.pdf) · [Catálogo de Earth Engine](https://developers.google.com/earth-engine/datasets/catalog/WWF_HydroATLAS_v1_Basins_level08).

## 4. Cómo conseguir y cruzar los datos

### Ruta A con acceso a Google Earth Engine

Earth Engine cataloga la tabla enriquecida `WWF/HydroATLAS/v1/Basins/level08`, con otras capas por nivel. También ofrece GHSL R2023A. Una persona del equipo necesita un proyecto Cloud registrado para Earth Engine, API habilitada, permisos y los requisitos de acceso vigentes. Comprobar primero que puede consultar una localidad y exportar pocas filas. El sitio público puede funcionar con esos archivos reducidos y mantener la credencial fuera de la entrega. [BasinATLAS nivel 08](https://developers.google.com/earth-engine/datasets/catalog/WWF_HydroATLAS_v1_Basins_level08) · [Nivel 09](https://developers.google.com/earth-engine/datasets/catalog/WWF_HydroATLAS_v1_Basins_level09) · [Requisitos de acceso](https://developers.google.com/earth-engine/guides/access) · [Exportación de tablas](https://developers.google.com/earth-engine/guides/exporting_tables).

1. Preparar la tabla corta de puntos validados. Para cada punto filtrar polígonos del mismo nivel y contar resultados antes de seleccionar. Revisar aparte casos en borde, fuera de cobertura o con más de un polígono candidato. Registrar el motivo de exclusión en vez de adjudicar la subcuenca más cercana.
2. Exportar los campos elegidos y sus valores brutos, con `HYBAS_ID`, nivel y área. Conservar geometrías solo para verificaciones y polígonos que se mostrarán. **HydroBASINS** ofrece geometría y topología. Los atributos enriquecidos provienen de **BasinATLAS**. Elegir el producto correcto antes de extraer lluvia o relieve. [HydroBASINS](https://www.hydrosheds.org/hydrobasins).
3. Construir radios geodésicos de la misma longitud. Procesar GHSL con una rejilla fijada y la máscara de cobertura, declarando resolución y proyección. Evitar cambiar la resolución por localidad y el remuestreo bilineal de conteos por celda. Exportar sumas y área válida para que el porcentaje se pueda reconstruir fuera de Earth Engine. [Reducciones y ponderación por área](https://developers.google.com/earth-engine/guides/reducers_reduce_region).
4. En QGIS comprobar el mapa, el orden longitud–latitud y un par de cruces. Comparar una suma de GHSL con el cálculo local o con una operación independiente sobre el mismo recorte. Los resultados definitivos dependen de esas pruebas.

### Ruta B local con QGIS, GDAL y archivos oficiales

El proveedor lista el BasinATLAS global en una geodatabase de **2,51 GB** y en shapefile de **3,98 GB** comprimidos. A una tasa sostenida de 20 Mbps, transferir 2,51 GB tomaría unos 17 minutos en condiciones ideales, más el tiempo de servidor y extracción. Abrir un solo nivel, consultar por zonas cercanas a las localidades de cada país y limitar las columnas. Exportar un GeoPackage reducido. Conservar espacio adicional en disco para ZIP, extracción y temporales. Para una máquina con 24 GB de RAM, limitar las lecturas al recorte y evitar cargar las capas mundiales completas. [Tamaños del proveedor](https://www.hydrosheds.org/hydroatlas) · [OpenFileGDB en GDAL](https://gdal.org/en/stable/drivers/vector/openfilegdb.html) · [Filtros y columnas en Pyogrio](https://pyogrio.readthedocs.io/en/latest/api.html).

Para GHSL, consultar únicamente las teselas 2020 de 100 m que intersectan los radios, incluidas las adyacentes si un círculo cruza el borde de una tesela. La cuadrícula Mollweide conserva áreas. Construir radios con distancias geodésicas o una proyección local adecuada antes de llevarlos a la cuadrícula de cálculo. Procesar por ventanas con Rasterio y usar exactextract si el equipo conoce su tratamiento de celdas parciales. Comprobar el `NoData` en los metadatos del archivo concreto. El manual reporta 65535 para la superficie construida y −200 para población en esas grillas. Confirmar también cómo se representan las máscaras si se cambia a la copia de Earth Engine. [Manual JRC](https://publications.jrc.ec.europa.eu/repository/bitstream/JRC133256/JRC133256_01.pdf) · [Teselas GHS-BUILT-S 2020](https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/GHSL/GHS_BUILT_S_GLOBE_R2023A/GHS_BUILT_S_E2020_GLOBE_R2023A_54009_100/V1-0/tiles/) · [Lectura por ventanas](https://rasterio.readthedocs.io/en/stable/topics/windowed-rw.html) · [exactextract](https://isciences.github.io/exactextract/).

### Regla de cálculo para GHSL que dejaría documentada

Para un círculo, estimar la superficie construida con la suma del valor en m² de cada celda multiplicado por su fracción dentro del círculo. Dividir por la superficie de las celdas válidas dentro del mismo círculo y multiplicar por 100. El prorrateo supone distribución uniforme dentro de la celda parcial. La salida describe el **entorno definido**, con una estimación de edificios y su resolución, y no una medición catastral ni toda superficie impermeable. Guardar también `area_total_m2`, `area_valida_m2`, `fraccion_cobertura` y `radio_m`. Para una muestra interior, un piso de cobertura válida como 95 % podría ser una regla operativa inicial si se publica y se revisa. Un cero válido queda como cero. Un pixel ausente queda marcado y fuera del denominador válido. Si se comparan costas e interiores, acordar si se usa una máscara terrestre común y explicar su efecto antes de ordenar.

Para el entorno de un centro alternativo, repetir la misma regla y mostrar cuánto varía el resultado. Para otra época, usar la misma fuente, geometría y procesamiento. Documentar si la época es interpolada, estimada o proyectada. [JRC, GHS-BUILT-S](https://doi.org/10.2905/9F06F36F-4B11-47EC-ABB0-4F8B7B1D72EA) · [Metodología GHSL](https://doi.org/10.1080/17538947.2024.2390454).

### Datos adicionales, según la pregunta

| Fuente | Cuándo tendría sentido | Límite y decisión para el hackathon |
|---|---|---|
| **CHIRPS v3 final** | Comparar no solo la lluvia anual, sino la época lluviosa o la fracción de lluvia que cae en los meses más húmedos, con ventana común como 1991–2020. | Rejilla terrestre de 0,05°. Conservar versión y periodo, escoger producto final y revisar la representación en relieve abrupto o islas. Si se usa como indicador de clima, sustituir el dato principal de lluvia en todas las localidades o mantenerlo en un panel de sensibilidad. [Proveedor UCSB](https://www.chc.ucsb.edu/data/chirps3). |
| **WorldClim 2.1** | Panel con climatología mensual 1970–2000, temperatura y precipitación de resolución nominal hasta 30 segundos de arco. | La versión y el soporte espacial difieren del WorldClim v1.4 compilado en BasinATLAS. Útil para una pregunta temporal explícita si el equipo verifica condiciones de reutilización y evita mezclarlos como una misma serie. [Producto y periodos](https://www.worldclim.org/data/worldclim21.html). |
| **ESA WorldCover 2021 v200** | Describir hectáreas o proporciones de clases como bosque, cultivos y construido en un entorno común. | Clases de cobertura modeladas a 10 m. La ESA advierte que 2020 y 2021 se generaron con algoritmos distintos. Para la primera versión elegir una época y tratarla como contexto. [ESA WorldCover](https://esa-worldcover.org/en/data-access) · [Capa en Earth Engine](https://developers.google.com/earth-engine/datasets/catalog/ESA_WorldCover_v200). |
| **Copernicus DEM GLO-30** | Si la pregunta se enfoca en topografía local, estimar perfil o variación de elevación en un entorno común. | Es un modelo de superficie. Acceso y aviso de atribución dependen de las condiciones de Copernicus. Por simplicidad, ya existe relieve medio en BasinATLAS para el primer ranking. [Producto, acceso y atribución](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM). |
| **Open-Meteo Historical Weather API** | Extra de consulta puntual para explorar una serie común con un volumen pequeño. Fijar explícitamente el mismo producto de reanálisis, fechas y unidades. | Una consulta por coordenadas representa la aproximación de una rejilla, con resolución distinta por modelo. Verificar términos del servicio y guardar resultados y metadatos. Mantenerla fuera de la ruta crítica de publicación. [API histórica](https://open-meteo.com/en/docs/historical-weather-api). |
| **GeoRef, INEI y geoportales municipales** | Contrastar topónimo, tipo, centro y contexto que explique diferencias. | Cada país tiene unidades administrativas, épocas y criterios propios. La revisión local complementa al registro armonizado. Registrar licencia, fecha y qué afirmación soporta cada enlace. [Georef](https://www.argentina.gob.ar/georef) · [Centros poblados del INEI](https://www.gob.pe/24116-consultar-informacion-sobre-centros-poblados). |

Priorizaría **una sola fuente opcional según la pregunta** tras comprobar las tres principales. Por ejemplo, CHIRPS para estacionalidad o WorldCover para contexto de cobertura. Si una fuente falla, cambiar un bloque completo con la misma definición para toda la muestra. Si falta el trío de fuentes propuesto, consultar al retador antes de tratar una sustitución como entrega suficiente.

## 5. Método para ordenar candidatas y explicar cada resultado

### Elegibilidad primero

Trabajar con una cohorte congelada antes de mirar el orden. Para cada origen, excluir el mismo identificador y las localidades del mismo país. Para el ranking principal, exigir las tres variables con la misma definición, periodo por variable, método y cobertura aceptable, y un cruce geográfico revisado. La vista secundaria puede mostrar perfiles incompletos con la causa concreta. No convertir un faltante en cero ni cambiar los pesos según qué columnas aparecen para cada par. Indicar cuántas candidatas quedaron fuera por país, cruce ambiguo o cobertura. Los centros que comparten una subcuenca pueden tener los mismos valores de clima y relieve. Tratar esa repetición como rasgo de escala y mostrarla.

### Distancia principal

Para una variable numérica, calcular la diferencia con signo en su unidad original. Para ordenar, dividir la diferencia absoluta por una escala común y combinar contribuciones ponderadas.

```text
delta_j = valor_candidata_j - valor_origen_j
d_j = abs(delta_j) / escala_j
contribucion_j = peso_j × d_j
distancia_total = suma de las contribuciones
```

Menor distancia indica mayor parecido según los datos elegidos. Cada peso es positivo en la especificación base y su suma es uno. Con clima, relieve y entorno construido se puede partir de un tercio por bloque. Si se usan dos indicadores climáticos, repartir el peso del bloque en vez de duplicarlo. Explicar cada escala. Puede ser una tolerancia física revisada, o un rango de referencia congelado con la versión de datos si todavía se está explorando. En el segundo caso, publicar cómo se obtuvo el rango y mantenerlo fijo al cambiar país o candidata. Una variable constante se revisa para detectar un error de escala o alcance. Si se retira y el núcleo queda por debajo de tres variables, repetir la prueba de viabilidad.

**Ejemplo sintético.** En el orden clima, relieve y entorno construido, A tiene diferencias escaladas de 0,10, 0,20 y 0,60. B tiene 0,30, 0,40 y 0,10. Con pesos iguales, B queda ligeramente más cerca, con 0,27 frente a 0,30. Si se da 50 % a clima, 30 % a relieve y 20 % a entorno construido, A pasa primero con 0,23 frente a 0,29. La interfaz debería explicar **qué prioridad cambió la decisión** y mostrar las unidades físicas debajo del cálculo. Estas cifras ilustran el método, sin representar localidades de la muestra.

### Qué probaría además

| Variante | Para qué usarla |
|---|---|
| **Referencias simples** | Ordenar el mismo grupo elegible solo por precipitación y por cercanía geográfica. Mostrar cuando una candidata con perfil parecido queda lejos o cuando el método completo apenas cambia el orden. Esto describe el efecto del método. La utilidad para el usuario se comprueba con otra prueba. |
| **Euclídea escalada o mayor diferencia escalada** | La euclídea penaliza más las diferencias grandes en un indicador. Mirar la mayor diferencia ayuda cuando un desajuste importante puede invalidar la conversación. Elegir una medida principal antes de ver el resultado. Usar las otras como sensibilidad. |
| **Gower si incorporan categorías** | Aporta una vía cuando se quiere añadir una categoría como tipo de asentamiento. Mantener rangos fijos y revisar cómo se tratan los faltantes. La distancia por pares puede favorecer comparaciones sobre un conjunto distinto de variables si se aplica de manera automática. |
| **Series o distribuciones** | Para una segunda versión que compare meses o distribuciones de clima, explorar una distancia temporal bien definida y el módulo de análogos de xclim. Su costo y supuestos son más adecuados cuando ya se dispone de series. |

[Manual OCDE/JRC sobre indicadores compuestos](https://www.oecd.org/en/publications/handbook-on-constructing-composite-indicators-methodology-and-user-guide_9789264043466-en.html) · [Distancias numéricas en SciPy](https://docs.scipy.org/doc/scipy/reference/generated/scipy.spatial.distance.cdist.html) · [Gower en la documentación de `daisy`](https://stat.ethz.ch/R-manual/R-devel/library/cluster/html/daisy.html) · [Análogos en xclim](https://xclim.readthedocs.io/en/stable/notebooks/analogs.html).

### Sensibilidad que sí merece verse en la app

- Cambiar los pesos por bloques con unos pocos escenarios fijados de antemano. Probar pesos iguales y una prioridad climática o de asentamiento. Mostrar el rango de posición y cuántas veces cada candidata quedó primera. Al ampliar la muestra, también puede servir la frecuencia entre las dos primeras.
- Retirar un indicador en un cálculo auxiliar con **el mismo grupo**. Comparar el nivel de subcuenca 8 con el 9 en un subconjunto, el radio de 2 km con otro radio y, para Villa Yacanto, los dos centros de referencia. Primero variar un supuesto por vez para que el cambio se pueda explicar.
- Si cambian las candidatas elegibles, mostrar ese cambio aparte. Si dos distancias están cerca, presentar ambas y describir el margen. Usar un orden estable por identificador para la presentación de empates.
- Una candidata puede ser la más próxima dentro del grupo y seguir teniendo diferencias grandes. Etiquetar el resultado como mejor parecido relativo. Una afirmación de que ningún parecido es suficiente requiere tolerancias justificadas por el caso de uso. Cuando faltan datos comparables, la aplicación sí puede decir con claridad que no hay una candidata elegible.

La frecuencia de selección pertenece a los escenarios calculados. La evidencia disponible no le da una interpretación probabilística. Un ejemplo real de investigación que contempla análogos débiles o ausentes es el trabajo de Fitzpatrick y Dunn. Sus umbrales responden a una pregunta climática propia. [Estudio de analogías climáticas](https://www.nature.com/articles/s41467-019-08540-3).

## 6. Proyectos y repositorios que vale la pena estudiar

La revisión se centró en documentación, alcances y licencias declaradas. La compatibilidad para reutilizar código, datos o imágenes debe revisarse en la revisión concreta que se adopte.

| Precedente | Qué puede ahorrar tiempo en AmbientIA | Límite de la adaptación |
|---|---|---|
| **[Open Wine Atlas](https://github.com/doma17-wc/open-wine-atlas)** | El README muestra un proyecto web estático con preparación de datos en Python, mapas y comparación de temporadas con regiones vitícolas. Inspira una ficha lateral y datos precalculados. El código declara MIT y las capas se documentan por separado. | Para una muestra pequeña basta GeoJSON. PMTiles y su alojamiento con rangos añaden una dependencia. Las variables y conclusiones pertenecen al dominio vitícola. |
| **[Climate Twins](https://climatetwins.org/methods)** | Buen patrón de experiencia con alternativas geográficas y explicación por variable. Ayuda a diseñar el estado sin candidato cercano y la selección desde el mapa. | Compara clima futuro con clima actual. Licencia del código del portal pendiente de comprobar. Adaptar el patrón general sin importar umbrales ni activos. |
| **[Ouranos Spatial Analogues](https://github.com/Ouranosinc/analogues_spatiaux)** | Separa notebook, criterios de elegibilidad, índices y tablero. Python, Panel y Bokeh. El repositorio declara Apache 2.0. | Su infraestructura usa servicios, datos climáticos en formatos grandes y Docker. Dejar esa integración para una fase que la necesite. |
| **[CIAT/CCAFS analogues](https://github.com/CIAT-DAPA/analogues)** | Ofrece un ejemplo de comparación contemporánea con un punto colombiano, pesos y ventana temporal explícita. | La grilla del ejemplo tiene resolución gruesa para localidades. La licencia raíz y la de `DESCRIPTION` deben conciliarse si se quiere incorporar código. |
| **[NCAR/TNC Climate Analogs](https://github.com/NCAR/TNC_climate_analogs)** y **[analogs](https://github.com/matthewkling/analogs)** | El primero muestra cómo limitar candidatos por un criterio ecológico documentado. El segundo separa distancia geográfica y climática y ayuda a pensar la disponibilidad de candidatos. | Licencia del primero pendiente de verificar. El segundo declara MIT y usa R y C++. Para pocos pares basta un cálculo directo en Python. |
| **[AgClimateAnalog](https://github.com/agroecosystemsmodelingwsu/AgClimateAnalog)** | Inspira elegir variables ligadas a una pregunta real y convertir un resultado en una conversación práctica entre regiones. El [estudio original](https://www.nature.com/articles/s41598-023-35887-x) describe la aplicación agrícola. | Es una analogía de propósito. Sus observaciones y métodos de cultivos requieren adaptación y revisión local. Licencia del código pendiente de verificar. |
| **[TerraMetrics](https://github.com/intent-andy/terrametrics_CoAfina2025/blob/dbaca4b4948bedaac42ca49dee15d757d818311a/README.md)** y **[S-ARIDA](https://github.com/Mariannly/Quark5-CoAfina2025/blob/5fb38e0efc5ae463e6c7947574a9b617680d4bd4/README.md)** | TerraMetrics aporta la secuencia fórmula, mapa y comunicación. S-ARIDA vincula el análisis a una localidad y el lenguaje a quien lo usa. | Los criterios de AmbientIA y los permisos de reutilización son propios. El puesto histórico no establece el efecto de una biblioteca o chatbot. [Matriz CoAfina 2022–2025](13_Entregables_y_aportes_premiados_CoAfina_2022-2025.md). |

El mejor ahorro es tomar ideas de diseño y usar librerías que ya resuelven las piezas comunes. Para el prototipo propuesto, Leaflet puede pintar la geometría y Python puede enumerar todos los pares de una muestra pequeña. El valor específico está en el cruce trazable y la explicación. [GeoJSON en Leaflet](https://leafletjs.com/examples/geojson/).

## 7. Arquitectura y experiencia de uso

### Ruta inicial con un equipo por conformar

| Capa | Función | Herramienta propuesta |
|---|---|---|
| Preparación geográfica | Identificar puntos, cruzar subcuencas, calcular radios y resumir GHSL. Registrar errores y polígonos ambiguos. | Earth Engine si el acceso está operativo. QGIS y GDAL, con GeoPandas o Rasterio cuando aporten repetibilidad, como ruta local. |
| Método reproducible | Conservar valores brutos, convertir unidades, revisar cobertura, generar perfiles, distancias y sensibilidad. | Python y pandas. Un cálculo directo alcanza para la muestra. Guardar dependencias y datos derivados con su huella y versión. |
| Demo pública | Selector, mapa, comparación por variable, fuentes, estados sin datos y enlace a una pareja. | HTML, CSS y JavaScript con Leaflet y GeoJSON reducido. Puede usar contornos locales de Natural Earth para el contexto general. |
| Alternativa de presentación | Construir rápido selectores y gráfica si el equipo domina Python y el alojamiento ya está confirmado. | Streamlit con el mismo CSV o JSON preparado. Verificar autorización del repositorio, acceso público y una presentación de respaldo. |

[Leaflet](https://leafletjs.com/examples/geojson/) · [Natural Earth y condiciones de uso](https://www.naturalearthdata.com/about/terms-of-use/) · [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) · [Publicación en Streamlit](https://docs.streamlit.io/deploy/streamlit-community-cloud/share-your-app).

El mapa usaría puntos, uno o dos polígonos resaltados cuando se necesiten y un fondo liviano. La geometría cartográfica simplificada sirve para mostrar el resultado. Mantener la geometría original en el cálculo. La vista principal debe seguir explicándose con una tabla y etiquetas aun si falla un mapa base externo. Evitar infraestructura de teselas para unas pocas localidades. En GitHub Free, Pages requiere un repositorio público. El equipo puede publicar en un repositorio de entrega independiente con material que pueda abrirse. [Condiciones de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) · [Política de teselas de OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/).

### La interacción que debe quedar fluida

1. **Elegir** un origen con nombre completo y país. Mostrar cuántas candidatas extranjeras cumplen los criterios.
2. **Comparar** el origen y la candidata en el mapa. Dos encabezados fijos y una fila por indicador con valores, unidades, diferencia con signo y contribución. Una tabla legible y un gráfico de puntos por variable son suficientes para la entrega.
3. **Explicar** el par con dos semejanzas o diferencias que estén respaldadas por los datos, y un panel de fuentes que muestre trazabilidad y escala. Un cambio de escenario puede cambiar el orden sin cambiar los valores originales.
4. **Compartir** un enlace a la misma pareja y escenario, o descargar el CSV de evidencia y, si se alcanza el plus, una ficha para una reunión. Usar etiquetas y valores además del color. [Uso del color y accesibilidad en WCAG](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html).

### Archivos que una implementación debería entregar

| Archivo propuesto | Contenido |
|---|---|
| `localidades.csv` | Identidad, país, tipo, punto elegido, fuentes de verificación y motivo de inclusión. |
| `indicadores.csv` | Definición, ID, producto, versión, periodo, unidad, valor bruto, factor, soporte espacial, regla de cálculo y licencia. |
| `observaciones.csv` | Una fila por localidad e indicador, con valor convertido, `HYBAS_ID` o radio, área válida, estado y referencia al insumo. |
| `configuracion.json` | Regla de elegibilidad, escalas, pesos, nivel, radio, método, desempate y escenarios. |
| `coincidencias.json` y `mapa.geojson` | Resultado derivado por origen y par, contribuciones y geometría pequeña para la web. Deben regenerarse con los mismos insumos. |
| `README.md` y créditos | Cómo reconstruir la muestra y el ranking, versiones, controles, enlace público, fuentes y límites. Si los brutos son voluminosos, enlazar versiones oficiales y registrar qué recortes se usaron. |

Los nombres son una propuesta de estructura. Una entrega puede agrupar tablas siempre que conserve la identidad, el diccionario y la reproducción. Separar la licencia del código de las licencias de datos, imágenes y mapas. Conservar las atribuciones y señalar cambios en un recorte o transformación. Para los indicadores de BasinATLAS propuestos, registrar tanto la cita de HydroATLAS como sus fuentes de origen. Para GHSL, citar producto y metodología según JRC. [Manual HydroATLAS, secciones 4.1 y 4.4](https://data.hydrosheds.org/file/technical-documentation/HydroATLAS_TechDoc_v10_1.pdf) · [Cómo citar GHSL](https://human-settlement.emergency.copernicus.eu/GHSLhowToCite.php).

## 8. Pruebas que convertirían la propuesta en evidencia

| Prueba | Qué debe quedar registrado antes de ampliar |
|---|---|
| **Identidad** | Comparar los registros de GeoNames con fuentes locales. Revisar país, entidad, homónimos y desplazamientos. Resolver un punto alternativo con criterio territorial y conservar su fuente. |
| **Cruce** | Cada punto aceptado tiene un solo `HYBAS_ID` del nivel escogido. Los casos de borde, sin polígono o con múltiples candidatos se marcan y revisan. Mostrar un caso sobre el mapa. |
| **Unidades y área** | Verificar un valor bruto y su conversión contra el catálogo. El valor construido queda entre 0 y 100 %. Reconstruir un radio y el área válida en una segunda herramienta o con una muestra de píxeles. |
| **Datos incompletos** | Un lugar sin valor válido sigue apareciendo con su motivo y queda fuera del ranking principal. Un cero observado no se confunde con el dato ausente. |
| **Cálculo** | Un par de prueba idéntico tiene distancia cero. El grupo, escalas y pesos fijos producen la misma distancia al invertir el par. Una hoja independiente reproduce un par y sus tres contribuciones. |
| **Regla internacional** | El sitio nunca lista el origen ni candidatos del mismo país. Mostrar un empate, un candidato excluido y una consulta sin comparables. |
| **Sensibilidad** | Registrar escenarios, pesos, radio, nivel y puntos. Mostrar cuándo cambia el orden y si el cambio se debe a valores, filtros o geometría. |
| **Uso real** | Pedir a otra persona que encuentre una comunidad, explique una similitud y una diferencia, y copie la fuente. Si hay personas con conocimiento de ambos territorios, pedirles una lectura de pares antes de ver el orden y contrastar qué dato adicional pedirían. |

**Prueba mínima ante el jurado.** Elegir una localidad, abrir una candidata de otro país, señalar en el mapa qué representa la subcuenca y qué representa el radio, y reconstruir una contribución desde sus valores. Cambiar el escenario una vez. Terminar abriendo la evidencia y comentando una limitación real. Guardar captura o video de respaldo y comprobar la URL desde otra sesión. Una revisión de dos o tres personas puede señalar problemas de comprensión. La evidencia de ese grupo no permite generalizar al conjunto de municipalidades.

## 9. Qué plus construiría

### Prioridad 1. Ficha de intercambio que se puede reconstruir

Completa la ruta desde explorar una coincidencia hasta llevarla a una conversación. Descargar una ficha corta con las dos localidades, tabla de valores y diferencias, escalas, fechas, geometrías de soporte, versión del ranking, pesos, faltantes y dos preguntas. Cada pregunta apunta a uno o dos identificadores de evidencia. Una debe explorar una similitud y otra debe pedir el dato local necesario para entender un contraste. Una plantilla con cifras verificables basta. Guardar CSV junto a la ficha y generar el enlace al par.

**Demo.** Cambiar de candidata, descargar una nueva ficha y comprobar que se actualizan valores, fuentes y preguntas. Otra persona abre la misma comparación y reconstruye una contribución con el CSV. La extensión se puede hacer en la web estática o con el botón de descarga de Streamlit. [Propuesta de plus original](15_Plus_de_producto_11_retos_CoAfina_2026.md) · [Descargas en Streamlit](https://docs.streamlit.io/develop/api-reference/widgets/st.download_button).

### Prioridad 2. Vista de estabilidad de la recomendación

Para una localidad mostrar la candidata que suele conservarse y una que sube o cae al aplicar escenarios publicados. Mostrar el cambio de radio o nivel en un subconjunto, con el supuesto visible. Si el orden cambia por el punto de referencia, abrir ambos puntos de Villa Yacanto y señalar qué cruce o valor cambió. La persona puede decidir a quién consultar primero al ver qué elección depende de un supuesto.

### Extensiones condicionadas

| Idea | Cuándo entraría y cómo se comprobaría |
|---|---|
| **Comparación estacional** | Si lluvia anual parecida es insuficiente para la pregunta. Mostrar meses lluviosos con misma fuente, ventana y unidad. Verificar una agregación mensual a mano. |
| **Coincidencia recíproca** | Si cada localidad tiene suficientes candidatas extranjeras. Indicar si ambas se eligen entre las primeras bajo la misma configuración y explicar si los universos de candidatas tienen tamaños distintos. |
| **Guion de intercambio con IA** | Gemini podría redactar preguntas bilingües sobre pares y evidencia pública previamente validada. Restringir IDs a los publicados y recuperar cifras y enlaces desde Python o JSON. Exigir revisión humana de la interpretación. Continuar con la plantilla si falta acceso, costo razonable o tiempo para validar. [Salida estructurada en Gemini](https://ai.google.dev/gemini-api/docs/structured-output). |
| **Relieve como apoyo visual** | Solo si la topografía ayuda a explicar el resultado y se dispone de datos con derechos claros. Un perfil de elevación cuesta menos que una escena 3D. [Nota 3D](16_Diseno_3D_opcional_CoAfina_2026.md). |

En la ventana de creación, elegiría **la ficha de intercambio y un solo control de sensibilidad**. La siguiente ampliación depende de la pregunta y del tiempo que reste tras validar el mínimo.

## 10. Secuencia de trabajo si el equipo elige AmbientIA

La convocatoria anuncia 36 horas de creación. Los tramos son orientativos y se cuentan desde el inicio del equipo. Confirmar con la organización qué preparación y temporalidad se permiten antes de trabajar sobre los datos específicos. [Convocatoria CoAfina 2026](https://laconga.redclara.net/hackathon/) · [Información de participación](https://laa-hecap.github.io/coafina/).

| Horas aproximadas | Resultado que permite pasar a la siguiente fase |
|---|---|
| **0–4** | Pregunta y tipo de comunidad definidos, propuesta de cuatro localidades de dos países, acceso comprobado a un recorte y primer ensayo de identidad, datos y licencias. Si el centro o la fuente sigue en duda, resolverlo antes de la interfaz. |
| **4–10** | Tres indicadores válidos por localidad de la prueba, con escala y extracción reproducible. Comprobar un cruce y un cálculo GHSL. Si la cohorte permite ordenar, ampliar con los mismos criterios. |
| **10–18** | Cálculo de pares, exclusión del mismo país y casos sin datos. Otra persona reconstruye un par con la tabla y el diccionario. |
| **18–26** | Un recorrido público completo en móvil y escritorio. Mapa, selección, comparación, explicación, fuentes y estado sin coincidencias elegibles. |
| **26–31** | Ficha de intercambio y una prueba de sensibilidad si el mínimo está listo. Verificar el efecto del plus en la misma demo. |
| **31–36** | Verificación pública desde otra sesión, fuentes y créditos, evidencia de pruebas y una presentación de respaldo. Reservar tiempo para diferencias en datos y preguntas del jurado. |

Dividir responsabilidades entre quien puede defender la identidad y escala territorial, quien produce los datos reproducibles, quien construye la interfaz y quien prueba el recorrido. Una misma persona puede cubrir más de una función. Separar una comprobación independiente de la persona que calculó el resultado reduce errores de interpretación.

### Decisiones que conviene tomar antes de ampliar

- Si el acceso a Earth Engine falla, pasar a un recorte local comprobable. Si la transferencia del archivo de BasinATLAS pone en riesgo el tiempo, verificar si el equipo o el retador dispone de un recorte con procedencia. La disponibilidad de un GeoJSON de límites no resuelve los atributos.
- Si el centro de una localidad es ambiguo, conservar la fila en un registro de pendientes. Si la primera prueba se sostiene con otras localidades válidas de ambos países, mantener el criterio para decidir qué entra.
- Si una variable tiene demasiados faltantes o resulta incompatible entre países, sustituirla para **toda** la muestra por un indicador justificable del mismo bloque y volver a verificar la definición. Los criterios y cambios deben quedar registrados.
- Si las pruebas de usuario muestran que se confunde la subcuenca con el asentamiento, mejorar etiquetas, mapa y fuente antes de sumar más indicadores.
- Preguntar al retador, dentro de los canales del concurso, por el tipo de localidad que considera comparable, si espera un énfasis ambiental particular y qué sustituciones de datos aceptaría si el acceso falla. La rúbrica operativa final y las condiciones de preparación previa quedan por confirmar.

## Resultado de esta investigación

Ya están identificados los productos y campos de arranque, el acceso alternativo que evita mover archivos globales con un proyecto habilitado, el desacuerdo documental sobre la semántica de BasinATLAS, un caso concreto de desplazamiento entre dos fuentes de localidad y varios precedentes reutilizables como ideas. Quedan por comprobar el acceso del equipo, las licencias de cada insumo definitivo, la cobertura en las ubicaciones seleccionadas, los resultados de los cruces, la estabilidad observada y la comprensión de la demo. Esas comprobaciones decidirían si AmbientIA sigue siendo una buena elección el día del evento.
