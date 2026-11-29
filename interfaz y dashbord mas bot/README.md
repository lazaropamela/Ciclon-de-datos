# AmbientIA · Ciclón de Datos

AmbientIA compara el entorno de **32.854 localidades de América Latina y el Caribe** a partir de **16.904 subcuencas**. El explorador muestra cinco clústeres, el Top 10 de coincidencias, la comparación de indicadores y 21 fichas de soluciones ambientales. El mapa permite acercar con la rueda, con dos dedos o con los botones.

**Autor:** Equipo Ciclón de Datos. **Potenciado por Codex**, usado como asistencia durante el desarrollo.

## Abrir la carpeta en local

Con Node.js disponible, abre `iniciar.cmd` en Windows o ejecuta `node server.js` desde esta carpeta. La dirección predeterminada es [http://127.0.0.1:4183/](http://127.0.0.1:4183/). Si el puerto está ocupado, configura `PORT` para elegir otro. El servidor acepta conexiones de la misma computadora.

1. En la portada, pulsa **Buscar mi comunidad** y elige **Lima**. Debajo del mapa aparece el caso de Chacrita Productiva y las sugerencias de su clúster.
2. Pulsa **Ver comunidades parecidas**. El mapa alterna entre **Todas** y **Top 10**. Abre una coincidencia para comparar las subcuencas y consultar sus soluciones.
3. Prueba **Fuentes y método** o abre **Preguntar** en un caso. Molinerito incluye respuestas locales y usa la voz disponible en el navegador o el dispositivo.

**Contactar al equipo** prepara un borrador copiable. La demo aún carece de un canal de recepción de propuestas.

## Preparar Cloudflare Pages

Desde esta carpeta, `node preparar-pages.cjs` genera `pages-assets/`. La carpeta de salida se reconstruye a partir de archivos enumerados y está ignorada por Git. `functions/api/guia.js` contiene la función de Molinerito y `_routes.json` dirige a la función únicamente `/api/guia`.

| Ajuste de Cloudflare Pages con GitHub | Valor |
| --- | --- |
| Repositorio del equipo | `lazaropamela/Ciclon-de-datos` |
| Directorio raíz | `interfaz y dashbord mas bot` |
| Comando de compilación | `node preparar-pages.cjs` |
| Directorio de salida | `pages-assets` |
| Enlace de Workers AI | `AI`, declarado en `wrangler.jsonc` |

Cloudflare Pages necesita acceso al repositorio y Workers AI habilitado en la cuenta para usar Gemma. El nombre configurado en `wrangler.jsonc` es `ambientia-coafina`. Si se vincula otro proyecto de Pages, usa su nombre. El explorador y la guía local pueden funcionar cuando el modelo no está disponible. [Configuración de compilación de Pages](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Enlaces de Workers AI](https://developers.cloudflare.com/pages/functions/bindings/#workers-ai)

La cuenta de Cloudflare está sujeta a sus condiciones de servicio y a la cuota de Workers AI. El navegador usa `/api/guia` para interpretar ciertas preguntas. Los indicadores, los puntajes y la búsqueda de coincidencias se calculan con el catálogo del proyecto. [Cuotas de Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/)

## Datos y mantenimiento

La web lee `data/catalogo-ciclon.json` y `data/metodo-ciclon.json`, derivados del CSV final de Ciclón de Datos. Usa similitud de Gower con tres enfoques, **Balanceado**, **Clima** y **Agua**. La ficha de cada solución identifica el ámbito del caso, el informe y la página de referencia.

| Archivo o carpeta | Función |
| --- | --- |
| `app.js`, `modelo-ciclon.js`, `comparacion-worker.js` | Navegación, perfiles y cálculo de similitud. |
| `map.js`, `map.css`, `assets/maps/` | Mapa interactivo, fronteras y relieve sombreado. |
| `guia.js`, `functions/api/guia.js` | Guía local e interpretación opcional con Gemma 4. |
| `assets/soluciones-ambientales.json`, `assets/soluciones.js` | Casos documentados, sugerencias por clúster y borrador. |
| `generar-datos.py`, `generar-soluciones.py` | Generadores opcionales de los JSON de la web. |

Para regenerar los JSON con Python, ejecuta `python generar-datos.py` con el CSV final de `../model/resultados/` disponible. Luego ejecuta `python generar-soluciones.py` con los dos CSV de `../noticia_final/` disponibles. Ambos scripts aceptan también la ruta del insumo como argumento. Las versiones y condiciones se detallan en [LICENCIAS.md](LICENCIAS.md).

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
| Ilustraciones del paisaje y Molinerito | Sin licencia abierta específica documentada | Recursos incluidos en la interfaz para revisión del equipo. |

El inventario completo por archivo, los avisos de los informes y las licencias de las herramientas están en [LICENCIAS.md](LICENCIAS.md). La trazabilidad de las columnas de datos figura en [ATRIBUCIONES_Y_LICENCIAS.md](../ATRIBUCIONES_Y_LICENCIAS.md).
