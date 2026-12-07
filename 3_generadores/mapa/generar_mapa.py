# -*- coding: utf-8 -*-
"""Convierte los límites municipales del Estado de México a trazos SVG ligeros para el mapa de Delegaciones del MVP.

Fuente de los límites: repositorio público PhantomInsights/mexico-geojson (licencia MIT), archivo 2023/states/México.json,
hecho a partir de los shapefiles de CONABIO/INEGI. Se descarga una vez y se pasa como argumento:

    python generar_mapa.py ruta/al/México.json

Salida: 2_codigo_mvp/client/src/datos/mapaMunicipios.json, con el nombre de cada municipio tal como está en el
catálogo de la convocatoria (server/src/semilla.js) y su trazo. La Delegación de cada municipio no va aquí: la da el servidor."""
import json, math, os, re, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(os.path.dirname(AQUI))
SALIDA = os.path.join(RAIZ, '2_codigo_mvp', 'client', 'src', 'datos', 'mapaMunicipios.json')
ANCHO = 640          # ancho del dibujo en unidades SVG
TOLERANCIA = 0.45    # simplificación, en unidades SVG
# nombres del marco geoestadístico que la convocatoria escribe más corto
ALIAS = {'Acambay de Ruíz Castañeda': 'Acambay', 'Valle de Chalco Solidaridad': 'Valle de Chalco'}

def catalogo():
    """Municipios del catálogo oficial, leídos de semilla.js."""
    js = open(os.path.join(RAIZ, '2_codigo_mvp', 'server', 'src', 'semilla.js'), encoding='utf-8').read()
    bloque = js[js.index('const POR_DELEGACION'):js.index('export const MUNICIPIOS')]
    return {m for lista in re.findall(r"'\d\d': '([^']+)'", bloque) for m in lista.split(', ')}

def simplificar(p, tol):
    """Douglas-Peucker sobre una lista de puntos."""
    if len(p) < 3: return p
    conservar = [False] * len(p); conservar[0] = conservar[-1] = True
    pila = [(0, len(p) - 1)]
    while pila:
        a, b = pila.pop()
        (x1, y1), (x2, y2) = p[a], p[b]; dx, dy = x2 - x1, y2 - y1; largo = math.hypot(dx, dy) or 1e-9
        peor, idx = 0, None
        for i in range(a + 1, b):
            d = abs(dy * (p[i][0] - x1) - dx * (p[i][1] - y1)) / largo
            if d > peor: peor, idx = d, i
        if idx is not None and peor > tol:
            conservar[idx] = True; pila += [(a, idx), (idx, b)]
    return [q for q, k in zip(p, conservar) if k]

def anillo_simple(p, tol):
    """Un anillo empieza y termina en el mismo punto, así que se parte en dos en su punto más lejano y se simplifica cada mitad."""
    k = max(range(len(p)), key=lambda i: math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]))
    return simplificar(p[:k + 1], tol)[:-1] + simplificar(p[k:], tol)

def main():
    geo = json.load(open(sys.argv[1], encoding='utf-8'))['features']
    for f in geo:                                        # todo como MultiPolygon
        if f['geometry']['type'] == 'Polygon': f['geometry'] = dict(type='MultiPolygon', coordinates=[f['geometry']['coordinates']])
    lons, lats = [], []
    for f in geo:
        for poli in f['geometry']['coordinates']:
            for anillo in poli:
                lons += [c[0] for c in anillo]; lats += [c[1] for c in anillo]
    x0, x1, y0, y1 = min(lons), max(lons), min(lats), max(lats)
    k = math.cos(math.radians((y0 + y1) / 2))            # un grado de longitud mide menos que uno de latitud
    escala = ANCHO / ((x1 - x0) * k); alto = round((y1 - y0) * escala)
    def xy(c): return ((c[0] - x0) * k * escala, (y1 - c[1]) * escala)

    oficiales = catalogo(); municipios = []
    for f in geo:
        nombre = ALIAS.get(f['properties']['NOMGEO'], f['properties']['NOMGEO'])
        partes = []; cx = cy = n = 0
        for poli in f['geometry']['coordinates']:
            puntos = [xy(c) for c in poli[0]]                           # solo el contorno exterior
            anillo = anillo_simple(puntos, TOLERANCIA)
            if len(anillo) < 6: anillo = anillo_simple(puntos, TOLERANCIA / 5)   # municipios muy chicos
            if len(anillo) < 4: continue
            partes.append('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in anillo[:-1]) + 'Z')
            cx += sum(x for x, _ in anillo); cy += sum(y for _, y in anillo); n += len(anillo)
        municipios.append(dict(nombre=nombre, d=''.join(partes), x=round(cx / n, 1), y=round(cy / n, 1)))
    nombres = {m['nombre'] for m in municipios}
    assert nombres == oficiales, (sorted(nombres - oficiales), sorted(oficiales - nombres))
    municipios.sort(key=lambda m: m['nombre'])
    os.makedirs(os.path.dirname(SALIDA), exist_ok=True)
    json.dump(dict(ancho=ANCHO, alto=alto, fuente='Límites municipales: CONABIO/INEGI, vía PhantomInsights/mexico-geojson (MIT)', municipios=municipios),
              open(SALIDA, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('municipios', len(municipios), '| tamaño', ANCHO, 'x', alto, '| archivo', round(os.path.getsize(SALIDA) / 1024), 'kB')

if __name__ == '__main__':
    main()
