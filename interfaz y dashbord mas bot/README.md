# AmbientIA · Ciclón de Datos

AmbientIA compara el entorno de **32.854 localidades de América Latina y el Caribe** a partir de **16.904 subcuencas**. El explorador muestra cinco grupos ambientales, las diez comunidades más parecidas, la comparación de indicadores y 21 fichas de soluciones ambientales.

**Autor:** Equipo Ciclón de Datos. **Potenciado por Codex**, usado como asistencia durante el desarrollo.

## Ejecutar en local

1. Clona el repositorio del equipo o descarga y extrae su ZIP. Instala una versión LTS de Node.js y comprueba la instalación con `node --version`. Esta versión se probó con Node.js **24.20.0**. [Descargar Node.js](https://nodejs.org/en/download)
2. Abre una terminal en la raíz del repositorio y ejecuta estos comandos.

   ```sh
   cd "interfaz y dashbord mas bot"
   node server.js
   ```

3. Abre [AmbientIA en local](http://127.0.0.1:4183/) y mantén abierta la terminal. Pulsa `Ctrl+C` cuando quieras detener el servidor. En Windows también puedes abrir `iniciar.cmd` dentro de esta carpeta para iniciar el servidor y el navegador.

Los datos, el mapa y las ilustraciones ya vienen en el repositorio. Para abrir el explorador basta con Node.js y un navegador. Si el puerto está ocupado, ejecuta `$env:PORT = "4195"` y después `node server.js` en PowerShell, o `PORT=4195 node server.js` en macOS o Linux. Abre la URL que indique la terminal.

**Prueba rápida.** Pulsa **Buscar mi comunidad** y elige **Villa Yacanto**. Baja a **Soluciones ambientales** para ver la lista de aportes, cambia el caso recomendado y pulsa **Preguntar** junto a Molinerito. Para probar una ficha de la propia localidad, busca **Lima, Perú** y abre **Chacrita Productiva**. En **Ver comunidades parecidas** puedes consultar las coincidencias y comparar los indicadores.

En **Aportes de la comunidad**, el botón **Contactar al equipo** abre el formulario de la localidad seleccionada. **Abrir correo para revisión** prepara un mensaje dirigido al equipo, que se envía desde la aplicación de correo. **Copiar propuesta** permite preparar el envío manualmente.

## Molinerito en local y en Cloudflare

- **Con `node server.js`**, Molinerito abre y responde con reglas y datos incluidos en el catálogo. Puedes consultar casos documentados, indicadores históricos y comunidades parecidas. Prueba «¿Qué solución se aplicó en Lima, Perú?» o «¿Cuál es la precipitación anual de Lima, Perú?». La lectura en voz alta y el dictado dependen del navegador y del dispositivo.
- **En Cloudflare Pages**, la función `/api/guia` usa Gemma 4 mediante el enlace `AI` de Workers AI. Esa integración añade interpretación de preguntas abiertas y respuestas generales. Requiere una cuenta de Cloudflare con Workers AI habilitado. [Probar la versión publicada](https://ambientia-coafina.pages.dev/) · [Enlace Workers AI para Pages](https://developers.cloudflare.com/pages/functions/bindings/#workers-ai)

## Preparar Cloudflare Pages

Desde esta carpeta, `node preparar-pages.cjs` genera `pages-assets/`. La carpeta de salida se reconstruye a partir de archivos enumerados y está ignorada por Git. `functions/api/guia.js` contiene la función de Molinerito y `_routes.json` dirige a la función únicamente `/api/guia`.

La página precarga el catálogo y la portada WebP sin pérdida. `_headers` reserva la caché de un año para la URL de esa imagen, cuyo nombre contiene su huella SHA-256. Al cambiarla, usa una huella nueva, actualiza la URL en el HTML, el CSS, `_headers` y el listado de compilación, y vuelve a generar `pages-assets/` desde una salida limpia. [Caché de Cloudflare Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/#caching-and-performance)

| Ajuste de Cloudflare Pages con GitHub | Valor |
| --- | --- |
| Repositorio del equipo | `lazaropamela/Ciclon-de-datos` |
| Directorio raíz | `interfaz y dashbord mas bot` |
| Comando de compilación | `node preparar-pages.cjs` |
| Directorio de salida | `pages-assets` |
| Enlace de Workers AI | `AI`, declarado en `wrangler.jsonc` |

El proyecto [ambientia-coafina](https://ambientia-coafina.pages.dev/) usa carga directa. Desde esta carpeta, ejecuta `node preparar-pages.cjs` y luego `npx wrangler pages deploy pages-assets --project-name ambientia-coafina --branch main` con una cuenta autorizada. El comando toma el enlace de Workers AI de `wrangler.jsonc`. Si se crea otro proyecto con integración Git, usa los valores de la tabla. [Carga directa con Wrangler](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Enlaces de Workers AI](https://developers.cloudflare.com/pages/functions/bindings/#workers-ai)

La cuenta de Cloudflare está sujeta a sus condiciones de servicio y a la cuota de Workers AI. El navegador usa `/api/guia` para interpretar ciertas preguntas. Los indicadores, los puntajes y la búsqueda de coincidencias se calculan con el catálogo del proyecto. [Cuotas de Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/)

## Datos y mantenimiento

La web lee `data/catalogo-ciclon.json` y `data/metodo-ciclon.json`, derivados del CSV final de Ciclón de Datos. Usa similitud de Gower con tres enfoques, **Balanceado**, **Clima** y **Agua**. La ficha de cada solución identifica el ámbito del caso, el informe y la página de referencia.

| Archivo o carpeta | Función |
| --- | --- |
| `app.js`, `modelo-ciclon.js`, `comparacion-worker.js` | Navegación, perfiles y cálculo de similitud. |
| `map.js`, `map.css`, `assets/maps/` | Mapa interactivo, fronteras y relieve sombreado. |
| `guia.js`, `functions/api/guia.js` | Guía local e interpretación opcional con Gemma 4. |
| `assets/soluciones-ambientales.json`, `assets/soluciones.js` | Casos documentados, sugerencias de comunidades parecidas y propuestas por correo. |
| `assets/aportes-comunitarios.json` | Aportes vecinales revisados por el equipo. |
| `assets/soluciones/` | Ilustraciones temáticas para los casos y la invitación vecinal. |
| `generar-datos.py`, `generar-soluciones.py` | Generadores opcionales de los JSON de la web. |

La regeneración es opcional. Desde esta carpeta, usa `python generar-datos.py "ruta/al/resultado_final_variables_modelo.csv"` y luego `python generar-soluciones.py "ruta/a/noticia_final"`. La segunda ruta debe contener `catalogo_fuentes_y_casos.csv` y `casos_comunitarios_extraidos.csv`. Los insumos se referencian por revisión en el inventario. Para ejecutar el explorador se usan los JSON incluidos. [Versiones, insumos y condiciones](LICENCIAS.md)

El equipo puede publicar un aporte revisado en `assets/aportes-comunitarios.json` con el identificador de la localidad en `localityId`, un `title`, una `description` y, si se acordó publicarlo, un `credit`. El archivo empieza vacío.

## Licencias

| Componente | Licencia o términos | Disponibilidad |
| --- | --- |
| Código de la interfaz y del modelo estadístico | [MIT](../LICENSE) | Abierta. |
| GeoNames y el compendio HydroATLAS/BasinATLAS v1.0 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Abierta con atribución. |
| SoilGrids1km, GRIP v4 en el conjunto maestro y catálogo derivado de la web | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) | Abierta con atribución y compartir igual para la base derivada. |
| Natural Earth, fronteras y relieve | [Dominio público](https://www.naturalearthdata.com/about/terms-of-use/) | Reutilización libre. |
| Google Gemma 4 26B A4B IT | [Apache 2.0](https://gemma.ai/resources/apache-2/) | Pesos disponibles bajo licencia abierta. |
| Cloudflare Pages y Workers AI | [Términos de Cloudflare](https://www.cloudflare.com/terms/) | Servicios administrados. Sus condiciones y cuotas se aplican al alojamiento y a la inferencia. |
| OpenAI Codex | [Términos de OpenAI](https://openai.com/policies/terms-of-use/) | Servicio de asistencia al desarrollo. El [cliente Codex CLI](https://github.com/openai/codex/blob/main/LICENSE) tiene licencia Apache 2.0. |
| Informes de las soluciones | CC BY 3.0 IGO, CC BY 4.0 y CC BY-NC-SA 3.0 IGO, según la fuente | Las dos licencias BY son abiertas. La licencia BY-NC-SA y un aviso del Banco Mundial restringen el uso comercial. |
| Diez ilustraciones de la web | [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/deed.es) | Incluye las siete imágenes temáticas generadas con IA, el paisaje de portada y las dos imágenes de Molinerito. [Archivos y condiciones](LICENCIAS.md#ilustraciones-de-ambientia) |

El inventario completo por archivo, los avisos de los informes y las licencias de las herramientas están en [LICENCIAS.md](LICENCIAS.md). La trazabilidad de las columnas de datos figura en [ATRIBUCIONES_Y_LICENCIAS.md](../ATRIBUCIONES_Y_LICENCIAS.md).
