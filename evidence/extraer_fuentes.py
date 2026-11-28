"""Extrae cinco recursos públicos a un JSON con su procedencia. Python 3.10+.

python extraer_fuentes.py --salida evidencia_actual.json
python extraer_fuentes.py --capturas carpeta_con_originales --salida evidencia_archivada.json

El argumento --capturas espera los nombres de archivo indicados en FUENTES.
El SHA-256 corresponde a los bytes del documento descomprimido. Si las capturas
incluyen un manifiesto descargas.json, se comprueban URL, respuesta HTTP y hash
y se conserva la fecha de descarga. Sin manifiesto se indica la fecha del archivo.
"""

import argparse
import csv
import gzip
import hashlib
import io
import json
import os
import re
import sys
import tempfile
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from urllib.robotparser import RobotFileParser


AGENTE = "CoAfinaResearch/1.0"
NOTICIA = "https://buenosaires.gob.ar/gcaba_historico/noticias/se-realizo-la-conexion-final-de-los-tuneles-del-arroyo-vega"
CSV_OBRAS = "https://cdn.buenosaires.gob.ar/datosabiertos/datasets/secretaria-legal-y-tecnica/ba-obras/dataset_ba_obras_historico.csv"
API_BM = "https://search.worldbank.org/api/v3/projects?format=json&id={}&fl=*"
CC_AR = "https://creativecommons.org/licenses/by/2.5/ar/"
CATALOGO_BM = "https://datacatalog.worldbank.org/search/dataset/0037800/world-bank-projects-operations"
TERMINOS_BM = "https://www.worldbank.org/ext/en/legal/terms-conditions/datasets"


class Noticia(HTMLParser):
    """Acumula únicamente los nodos que identifican los campos en esta noticia."""

    def __init__(self):
        super().__init__()
        self.pila = []
        self.textos = {nombre: [] for nombre in ("titulo", "fecha", "cuerpo", "pie")}

    def handle_starttag(self, tag, atributos):
        if tag in {"area", "base", "br", "col", "embed", "hr", "img", "input",
                   "link", "meta", "param", "source", "track", "wbr"}:
            return
        clases = dict(atributos).get("class", "").split()
        campo = self.pila[-1][1] if self.pila else None
        if tag == "h1":
            campo = "titulo"
        elif "field--name-created" in clases:
            campo = "fecha"
        elif "field--name-body" in clases:
            campo = "cuerpo"
        elif tag == "footer":
            campo = "pie"
        self.pila.append((tag, campo))

    def handle_endtag(self, tag):
        for i in range(len(self.pila) - 1, -1, -1):
            if self.pila[i][0] == tag:
                del self.pila[i:]
                break

    def handle_data(self, fragmento):
        if self.pila and self.pila[-1][1]:
            self.textos[self.pila[-1][1]].append(fragmento)

    def texto(self, nombre):
        return " ".join(" ".join(self.textos[nombre]).split())


def coincidencia(patron, texto, nombre):
    resultado = re.search(patron, texto, re.IGNORECASE)
    if resultado is None:
        raise ValueError(f"El HTML de Buenos Aires ya no permite identificar {nombre}.")
    return resultado


def noticia_gcba(contenido):
    pagina = Noticia()
    pagina.feed(contenido.decode("utf-8-sig"))
    pagina.close()
    titulo = pagina.texto("titulo")
    if "arroyo vega" not in titulo.lower():
        raise ValueError("La noticia recibida no corresponde al Arroyo Vega.")
    aviso = coincidencia(r"Creative Commons Reconocimiento 2\.5 Argentina", pagina.texto("pie"), "la licencia").group()
    fecha = coincidencia(r"(\d+) de ([a-z]+) de (\d{4})", pagina.texto("fecha"), "la fecha de publicación")
    meses = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
    dia, mes, anio = fecha.groups()
    cuerpo = pagina.texto("cuerpo")
    km = coincidencia(r"a lo largo de ([\d,]+) kilómetros", cuerpo, "la longitud del emisario").group(1)
    vecinos = coincidencia(r"beneficia a ([\d.]+) vecinos", cuerpo, "el alcance comunicado").group(1)
    return {
        "titulo": titulo, "fecha_publicacion": f"{anio}-{meses.index(mes.lower()) + 1:02d}-{int(dia):02d}",
        "longitud_km": float(km.replace(",", ".")), "vecinos_segun_gcba": int(vecinos.replace(".", "")),
        "aviso_licencia": aviso,
    }


def obras_gcba(contenido):
    lectores = csv.DictReader(io.StringIO(contenido.decode("utf-8-sig"), newline=""), delimiter=";")
    campos = ("nombre", "entorno", "barrio", "comuna", "etapa", "porcentaje_avance")
    contrato = "LPI 644/2015"
    filas = [{k: fila[k].strip() for k in campos} for fila in lectores
             if fila["nro_contratacion"].strip() == contrato and fila["entorno"].strip() == "Cuenca Arroyo Vega"]
    if not filas:
        raise ValueError("El archivo histórico carece de registros del contrato del segundo emisario.")
    return {"contrato": contrato, "numero_registros": len(filas), "registros": filas}


def indicadores_banco(contenido, proyecto):
    ficha = json.loads(contenido)["projects"][proyecto]
    if ficha["id"] != proyecto:
        raise ValueError("El identificador de la API del Banco Mundial cambió.")
    nombres_esperados = {
        "P145686": ("Length of Vega drainage tunnel constructed",),
        "P151439": ("Start of Construction of Las Esclusas WWTP", "Commissioning of Las Esclusas WWTP"),
    }[proyecto]
    por_nombre = {i["Name"]: i["Current"] for i in ficha["indicators"]}
    indicadores = []
    for nombre in nombres_esperados:
        actual = por_nombre[nombre]
        if actual["Value"] is None or not actual["Date"]:
            raise ValueError(f"El indicador {nombre} carece de valor o fecha.")
        indicadores.append({"nombre": nombre, "valor": actual["Value"], "fecha": actual["Date"][:10]})
    return {"id_proyecto": ficha["id"], "nombre_proyecto": ficha["project_name"], "indicadores": indicadores}


def proyecto_pnud(contenido):
    ficha = json.loads(contenido)
    if ficha["project_id"] != "00103066":
        raise ValueError("El proyecto recibido del PNUD difiere del solicitado.")
    lugar = next((p for p in ficha["subnational"] if p["type"] == "ADM1" and p["name"] == "Provincia de Santiago de Cuba"), None)
    if not lugar:
        raise ValueError("El registro del PNUD carece de la ubicación provincial buscada.")
    return {
        "id_proyecto": ficha["project_id"], "titulo": ficha["project_title"], "inicio": ficha["start"],
        "fin": ficha["end"], "ubicacion": lugar["name"], "nivel_territorial": lugar["type"],
        "gasto_usd": ficha["expenditure"],
    }


# Fuentes fijas del informe. Las pruebas de licencia enlazan la declaración del editor.
def fuente_banco(clave, ciudad, proyecto):
    return dict(
        id=clave, ciudad=ciudad, url=API_BM.format(proyecto), metodo="API de proyectos · JSON",
        licencia="CC BY 4.0 + World Bank Dataset Terms", url_licencia=TERMINOS_BM, prueba_licencia=CATALOGO_BM,
        atribucion=f"The World Bank: World Bank Projects & Operations: {proyecto}",
        archivo=f"wb_{proyecto.lower()}_v3_proj.json", extraer=lambda b: indicadores_banco(b, proyecto),
    )


FUENTES = (
    dict(id="ba-noticia", ciudad="Buenos Aires", url=NOTICIA, metodo="Scraping de HTML",
         licencia="CC BY 2.5 Argentina", url_licencia=CC_AR, prueba_licencia=NOTICIA,
         atribucion="Gobierno de la Ciudad Autónoma de Buenos Aires. Conexión final de los túneles del Arroyo Vega.",
         archivo="v_gcba_conexion.html", extraer=noticia_gcba),
    dict(id="ba-obras", ciudad="Buenos Aires", url=CSV_OBRAS, metodo="Descarga y filtrado de CSV",
         licencia="CC BY 2.5 Argentina", url_licencia=CC_AR, prueba_licencia="https://data.buenosaires.gob.ar/dataset/ba-obras",
         atribucion="Gobierno de la Ciudad Autónoma de Buenos Aires. BA Obras, archivo histórico.",
         archivo="ba_obras_hist.csv", extraer=obras_gcba),
    fuente_banco("ba-banco", "Buenos Aires", "P145686"),
    fuente_banco("gye-banco", "Guayaquil", "P151439"),
    dict(id="scu-pnud", ciudad="Santiago de Cuba", url="https://api.open.undp.org/api/projects/00103066.json",
         metodo="API de Open UNDP · JSON", licencia="CC BY 3.0 IGO",
         url_licencia="https://creativecommons.org/licenses/by/3.0/igo/", prueba_licencia="https://undp.github.io/open.undp.org/",
         atribucion="Programa de las Naciones Unidas para el Desarrollo. Open UNDP, proyecto 00103066.",
         archivo="openundp_00103066.json", extraer=proyecto_pnud),
)


def descargar(url):
    solicitud = Request(url, headers={"User-Agent": AGENTE, "Accept-Encoding": "identity"})
    with urlopen(solicitud, timeout=35) as respuesta:
        contenido = respuesta.read()
        if respuesta.headers.get("Content-Encoding", "").lower() == "gzip":
            contenido = gzip.decompress(contenido)
        return contenido, {"http": respuesta.status, "url_final": respuesta.geturl(),
                           "fecha_utc": datetime.now(timezone.utc).isoformat(timespec="seconds")}


def comprobar_robots_noticia():
    reglas = RobotFileParser("https://buenosaires.gob.ar/robots.txt")
    try:
        contenido, _ = descargar(reglas.url)
        reglas.parse(contenido.decode("utf-8-sig").splitlines())
    except HTTPError as error:
        if error.code in (404, 410):
            return
        raise
    if not reglas.can_fetch(AGENTE, NOTICIA):
        raise ValueError("Las reglas de acceso del portal desautorizan el scraping de esta noticia.")


def recopilar(capturas):
    manifiesto = None
    if capturas is None:
        comprobar_robots_noticia()
    elif (capturas / "descargas.json").is_file():
        recibos = json.loads((capturas / "descargas.json").read_bytes())
        manifiesto = {r["nombre"]: r for r in recibos}
    recursos = []
    for fuente in FUENTES:
        if capturas:
            ruta = capturas / fuente["archivo"]
            contenido = ruta.read_bytes()
            if manifiesto is not None:
                recibo = manifiesto[ruta.name]
                if (recibo["url"] != fuente["url"] or recibo["http"] != 200
                        or recibo["sha256"] != hashlib.sha256(contenido).hexdigest()
                        or recibo["bytes"] != len(contenido)):
                    raise ValueError(f"El manifiesto de descarga no coincide con {ruta.name}.")
                origen = "Descarga oficial con manifiesto HTTP y huella verificada"
            else:
                fecha_archivo = datetime.fromtimestamp(ruta.stat().st_mtime, timezone.utc)
                recibo = {"http": None, "url_final": None, "fecha_utc": fecha_archivo.isoformat(timespec="seconds")}
                origen = "Captura archivada · fecha de escritura de la copia"
        else:
            contenido, recibo = descargar(fuente["url"])
            origen = "Consulta directa a la URL oficial"
        recurso = {k: v for k, v in fuente.items() if k != "extraer"}
        recurso.update(origen=origen, fecha_captura_utc=recibo["fecha_utc"], http=recibo["http"], url_final=recibo["url_final"],
                       sha256=hashlib.sha256(contenido).hexdigest(), bytes=len(contenido),
                       datos=fuente["extraer"](contenido))
        recursos.append(recurso)
    return {"version": 1, "transformacion": "Selección de campos y normalización de fechas y valores de la noticia.",
            "recursos": recursos}


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--capturas", type=Path, help="Carpeta con los originales archivados para procesamiento local.")
    parser.add_argument("--salida", type=Path, default=Path(__file__).with_name("evidencia_abierta.json"))
    args = parser.parse_args()
    temporal = None
    try:
        evidencia = recopilar(args.capturas)
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", newline="\n", dir=args.salida.parent,
                                         delete=False) as salida:
            temporal = Path(salida.name)
            json.dump(evidencia, salida, ensure_ascii=False, indent=2)
            salida.write("\n")
        os.replace(temporal, args.salida)
        print(f"{len(evidencia['recursos'])} recursos guardados en {args.salida}")
    except (OSError, ValueError, KeyError) as error:
        sys.exit(f"Extracción incompleta: {error}")
    finally:
        if temporal is not None:
            temporal.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
