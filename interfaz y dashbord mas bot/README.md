# AmbientIA · Explorador ambiental

Dashboard de CoAfina para elegir una comunidad de América Latina o el Caribe, ver su perfil de subcuenca y explorar coincidencias ambientales con comunidades de otros países.

Esta carpeta es una copia de trabajo para que el equipo edite la interfaz. Incluye la guía de lectura del dashboard y los recursos necesarios para ejecutarlo en local.

## Ejecutar en local

Necesitas Node.js. En Windows, puedes abrir `iniciar.cmd` con doble clic. También puedes ejecutar este comando desde esta carpeta en cualquier sistema con Node.js:

```sh
node server.js
```

Abre [AmbientIA en el navegador](http://127.0.0.1:4182/) y mantén el servidor en ejecución. Pulsa Ctrl+C para detenerlo. El servidor escucha solo en tu computadora y usa el puerto 4182 por defecto. Si está ocupado, define la variable de entorno `PORT` antes de iniciarlo.

La aplicación incluye sus recursos y datos. No requiere instalar paquetes, configurar claves ni descargar mapas.

## Recorrido de ejemplo

1. Abre **Explorar** y elige **Huancayo** en el mapa, en el selector o desde los ejemplos. Se muestra el perfil de su subcuenca.
2. Pulsa **Ver comunidades parecidas**. Puedes cambiar el enfoque para dar prioridad al clima, al agua, a la presión humana o a la costa y el manglar. El enfoque **Balanceado** combina indicadores de distintas dimensiones.
3. En el enfoque **Balanceado**, abre **Guaranda, Ecuador**. El modelo le asigna **93,7/100** y usa **13 de 13 variables**. Por ejemplo, la precipitación anual es de **880 mm/año** en la subcuenca asociada a Huancayo y **805 mm/año** en la de Guaranda.
4. Abre **Ver detalles y fuentes** para consultar los indicadores y sus unidades. **Guía** explica cómo leer el puntaje y **Volver al inicio** regresa a la portada.

En pantallas estrechas, las coincidencias se pueden consultar en las pestañas **Resultados** y **Mapa**.

## Archivos principales

| Archivo o carpeta | Función |
| --- | --- |
| `index.html`, `styles.css`, `map.css` | Estructura y diseño de la portada, el explorador y los mapas. |
| `app.js`, `map.js` | Selección de localidades, navegación, resultados y cartografía interactiva. |
| `server.js`, `iniciar.cmd` | Servidor local y lanzador para Windows. |
| `data/`, `assets/` | Resultados del modelo, mapa base y paisaje de fondo. |

## Editar las visualizaciones

- **Resultados y comparación.** En `app.js`, `resultsMarkup()` genera la lista de coincidencias, `comparisonMarkup()` presenta el puntaje, las semejanzas y las diferencias, y `detailsMarkup()` genera la tabla de indicadores y unidades.
- **Mapa interactivo.** Edita `map.js` para cambiar los marcadores, las conexiones o los controles. En `map.css` puedes ajustar los colores y estilos del mapa. El archivo `assets/maps/natural-earth-lac.json` contiene la cartografía base.
- **Diseño adaptable.** Edita `index.html` para cambiar la estructura y `styles.css` para cambiar la presentación, incluidos los ajustes de escritorio y móvil.
- **Resultados del modelo.** `data/ambientia-v2.json` contiene `communities`, `lenses` y `matches_top5_global`. Si se regeneran los resultados, sustituye ese JSON con la exportación del modelo y conserva la estructura que lee `app.js`.

## Datos y método

- [Resultados del modelo v2](data/ambientia-v2.json). Hay 14 comunidades de origen y cinco enfoques. La interfaz consulta las coincidencias precalculadas mediante similitud de Gower ponderada, según las variables y pesos del enfoque. Se comparan localidades de otro país y otra subcuenca. Los valores faltantes se excluyen del cálculo del par.
- [BasinATLAS v1.0](https://doi.org/10.6084/m9.figshare.9890531). Linke et al. (2019). Indicadores de subcuenca. La fuente documenta [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) y la documentación del modelo identifica capas con condiciones [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
- [GeoNames](https://www.geonames.org/export/). Nombres y coordenadas de localidades. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/). Cartografía base de dominio público, recortada y adaptada al mapa de la aplicación.
- [Paisaje de cabecera](assets/hero.png). Ilustración generada para AmbientIA que usa la interfaz como fondo.

Los indicadores describen el entorno de las subcuencas. Los periodos dependen de la variable y los datos de clima son históricos. El puntaje resume el parecido según el enfoque elegido. La [retadora de AmbientIA](https://github.com/agusbrod-cell/AmbientIA-CoAfina/blob/main/RETO.md) describe el recorrido y el alcance del reto.

El código se distribuye bajo la [licencia MIT del repositorio](../LICENSE). Consulta las [atribuciones y licencias](../ATRIBUCIONES_Y_LICENCIAS.md) de los datos.
