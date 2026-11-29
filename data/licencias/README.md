# Paquete de Licencias y Respaldos Oficiales (`GeoNames` + `BasinATLAS v1.0`)

Esta carpeta reúne los respaldos de **GeoNames (`cities500` + ancla `3832594`)** y **BasinATLAS v1.0 (`HydroATLAS`)**, las bases de localidades y subcuencas que utiliza AmbientIA en el modelo y en el explorador.

> **Separación clave entre código y datos:**
> - El **código propio** de este repositorio se distribuye bajo **[MIT License](../../LICENSE)**.
> - Los **datos de terceros y bases derivadas** conservan sus licencias originales (**CC BY 4.0** y **ODbL 1.0**). La presencia de columnas bajo **ODbL 1.0** aplica a las bases de datos derivadas que las incorporan y **no** obliga a relicenciar el código fuente bajo ODbL.

## Archivos incluidos en esta carpeta

| Archivo | Función y respaldo | Licencia respaldada |
|---|---|---|
| [`GeoNames_README.txt`](GeoNames_README.txt) | Copia íntegra del README oficial de GeoNames (`download.geonames.org/export/dump/readme.txt`, verificada con SHA-256 del kit oficial). | **CC BY 4.0** |
| [`HydroATLAS_metadata.json`](HydroATLAS_metadata.json) | Copia íntegra de los metadatos oficiales de Figshare para **HydroATLAS v1.0** (`DOI: 10.6084/m9.figshare.9890531.v1`), que es el repositorio oficial donde se distribuye **BasinATLAS v1.0** (junto con RiverATLAS v1.0). | **CC BY 4.0** (compendio y 288 cols de BasinATLAS) |
| [`CC_BY_4.0_REFERENCIA.txt`](CC_BY_4.0_REFERENCIA.txt) | Enlace oficial al texto legal de CC BY 4.0, citas obligatorias e indicación formal de cambios realizados. | **CC BY 4.0** |
| [`ODbL_1.0_AVISO_Y_CONDICIONES.txt`](ODbL_1.0_AVISO_Y_CONDICIONES.txt) | Aviso formal de cumplimiento ODbL v1.0 para las **10 columnas** de **SoilGrids1km (`S01–S04`)** y **GRIP v4 (`A05`)** dentro de BasinATLAS v1.0 y para las bases derivadas publicadas en este repositorio (incluido el `.zip` maestro y los CSV finales de `model/resultados/`). | **ODbL 1.0** |
| [`fuentes_geonames_basinatlas.csv`](fuentes_geonames_basinatlas.csv) | Manifiesto tabular auditable de fuentes activas, versiones, épocas, licencias, URLs oficiales y derivados publicados. | Mixta (ver columna `licencia`) |

> **¿Por qué el archivo se llama `HydroATLAS_metadata.json` y no `BasinATLAS`?** Porque **BasinATLAS v1.0** no se publica como un depósito independiente: forma parte del paquete oficial **HydroATLAS v1.0** en Figshare (`BasinATLAS_Data_v10.gdb.zip`, `BasinATLAS_Data_v10_shp.zip` y `BasinATLAS_Catalog_v10.pdf`), listado dentro de [`HydroATLAS_metadata.json`](HydroATLAS_metadata.json).

## Documento maestro de trazabilidad

El documento maestro detalla las columnas utilizadas, las transformaciones, las bases derivadas bajo ODbL 1.0, las fuentes complementarias y las huellas SHA-256. Su primera sección reúne también las licencias del explorador, Molinerito, las ilustraciones y los informes. [Atribuciones y licencias de AmbientIA](../../ATRIBUCIONES_Y_LICENCIAS.md)

El kit original de la retadora conserva sus propios avisos y el verificador `verificar_copias.py`. [Kit de AmbientIA](../kit_ambientia/)
