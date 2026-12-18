# -*- coding: utf-8 -*-
"""Descarga la superficie de bosque del Estado de México por municipio y por año, para el módulo de masa forestal del MVP.

Fuente de las superficies: MapBiomas México, Colección 1.1 (licencia CC-BY), por su API pública, sin cuenta:
cobertura y uso del suelo por año (1985 a 2025, 30 m) y transiciones de un año al siguiente.
Fuente de los límites: PhantomInsights/mexico-geojson (MIT), archivo 2023/states/México.json, hecho con los
shapefiles de CONABIO/INEGI. Se descarga una vez y se pasa como argumento:

    python descargar.py ruta/al/México.json

Salidas:
  2_codigo_mvp/server/masa/masaForestal.json      superficies por clase y año, pérdida y ganancia anual de bosque
  2_codigo_mvp/client/src/datos/municipiosGeo.json  límites municipales simplificados, en latitud y longitud
"""
import json, os, sys, time
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from urllib.parse import urlencode
from urllib.request import Request, urlopen

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'mapa'))
from generar_mapa import ALIAS, RAIZ, anillo_simple, catalogo   # mismos nombres y misma simplificación que el mapa de Delegaciones

API = 'https://prd.plataforma.mapbiomas.org/api/v1/mexico'
ESTADO = '37-2-15'                      # Estado de México en MapBiomas
BOSQUE = (88, 89, 3, 5)                 # bosque templado, tropical seco, tropical húmedo y manglar
NIEVE = 34                              # hielo y nieve permanente
TOLERANCIA = 0.0012                     # simplificación de los límites, en grados (unos 130 m)
SALIDA = os.path.join(RAIZ, '2_codigo_mvp', 'server', 'masa', 'masaForestal.json')
SALIDA_GEO = os.path.join(RAIZ, '2_codigo_mvp', 'client', 'src', 'datos', 'municipiosGeo.json')

CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.cache.json')   # respuestas ya recibidas, para reanudar una descarga interrumpida
guardado = json.load(open(CACHE, encoding='utf-8')) if os.path.exists(CACHE) else {}

def pedir(ruta, parametros):
    url = f'{API}{ruta}?' + urlencode([('tenantId', 'mapbiomas')] + parametros)
    for intento in range(4):
        try:
            with urlopen(Request(url, headers={'Accept': 'application/json', 'User-Agent': 'descarga-masa-forestal/1.0'}), timeout=30) as r:
                return json.loads(r.read().decode('utf-8'))
        except Exception:
            if intento == 3: raise
            time.sleep(2 * (intento + 1))

def nombres_vigentes():
    """MapBiomas cambia a veces las claves de sus temas: se leen las vigentes en vez de fijarlas."""
    subtemas = [s for t in pedir('/themes', [])['themes'] for s in t.get('subthemes') or []]
    cobertura = next(s for s in subtemas if s['dataType'] == 'annual' and (s['name'].get('es-ES') == 'Cobertura'))
    transiciones = next(s for s in subtemas if s['key'].startswith(cobertura['key']) and s['name'].get('es-ES') == 'Transiciones')
    leyenda = pedir('/legends', [('subthemeKey', cobertura['key'])])['legends'][0]['key']
    return cobertura, transiciones['key'], leyenda

def hojas(items):
    for i in items:
        if i.get('children'): yield from hojas(i['children'])
        else: yield i

def main():
    limites = json.load(open(sys.argv[1], encoding='utf-8'))['features']
    cobertura, k_trans, k_leyenda = nombres_vigentes()
    anios = sorted(cobertura['baseLayerYears'])
    leyenda = pedir(f'/legends/by/key/{k_leyenda}', [('subthemeKey', cobertura['key'])])
    grupos = (leyenda.get('legend') or leyenda)['items']
    clases = {}
    for g in grupos:
        for h in hojas([g]):
            clases[h['pixelValue']] = dict(nombre=h['name']['es-ES'], grupo=g['name']['es-ES'], color=h['color'], bosque=h['pixelValue'] in BOSQUE)
    assert all(c in clases for c in BOSQUE), 'La leyenda ya no trae las clases de bosque esperadas'
    px = sorted(clases)
    municipios = pedir('/territories', [('parentId', ESTADO), ('categoryId', '3'), ('pageSize', '200')])['territories']
    assert len(municipios) == 125, len(municipios)
    territorios = [dict(clave='15', id=ESTADO)] + [dict(clave=m['geocode'], id=m['id']) for m in municipios]

    def superficies(t):
        d = pedir('/statistics/area', [('territoryId', t['id']), ('subthemeKey', cobertura['key']), ('legendKey', k_leyenda)] + [('year', a) for a in anios] + [('pixelValue', p) for p in px])
        por_anio = {s['year'][0]: {i['pixelValue']: i['value'] for i in s['items']} for s in d['statistic']}
        assert sorted(por_anio) == anios, t
        return d['territoryAreaHa'], {p: [por_anio[a].get(p, 0) for a in anios] for p in px}

    hechas = [0]
    def transicion(args):
        t, a = args; llave = f"{t['clave']}-{a}"
        if llave in guardado: return guardado[llave]
        d = pedir('/statistics/transitions/area', [('territoryId', t['id']), ('subthemeKey', k_trans), ('legendKey', k_leyenda), ('year', a - 1), ('year', a)]
                  + [('fromPixelValue', p) for p in px] + [('toPixelValue', p) for p in px])
        items = d['statistic'][0]['items'] if d['statistic'] else []
        perdida = sum(i['value'] for i in items if i['fromPixelValue'] in BOSQUE and i['toPixelValue'] not in BOSQUE)
        ganancia = sum(i['value'] for i in items if i['fromPixelValue'] not in BOSQUE and i['toPixelValue'] in BOSQUE)
        guardado[llave] = (perdida, ganancia); hechas[0] += 1
        if hechas[0] % 200 == 0:
            print('transiciones descargadas:', len(guardado), flush=True)
            json.dump(dict(guardado), open(CACHE, 'w', encoding='utf-8'))
        return perdida, ganancia

    with ThreadPoolExecutor(6) as hilos:
        areas = list(hilos.map(superficies, territorios))
        pares = [(t, a) for t in territorios for a in anios[1:]]
        print('superficies listas; faltan', len(pares), 'transiciones', flush=True)
        cambios = list(hilos.map(transicion, pares))
    json.dump(guardado, open(CACHE, 'w', encoding='utf-8'))
    r1 = lambda x: round(x, 1)
    datos, peor = {}, (0,)
    for n, (t, (area, ha)) in enumerate(zip(territorios, areas)):
        mios = cambios[n * (len(anios) - 1):(n + 1) * (len(anios) - 1)]
        bosque = [sum(ha[p][i] for p in BOSQUE) for i in range(len(anios))]
        # La pérdida y la ganancia deben explicar el cambio de superficie. Las transiciones de MapBiomas no traen los cambios
        # con «Hielo y nieve» (clase 34), así que en la alta montaña se admite una diferencia de ese tamaño.
        nieve = ha.get(NIEVE) or [0] * len(anios)
        for i, (p, g) in enumerate(mios, start=1):
            sobra = abs((bosque[i] - bosque[i - 1]) - (g - p)) - abs(nieve[i] - nieve[i - 1])
            peor = max(peor, (sobra / area * 100, t['clave'], anios[i]))
        datos[t['clave']] = dict(areaHa=r1(area), ha={str(p): [r1(v) for v in ha[p]] for p in px if any(ha[p])},
                                 perdida=[None] + [r1(p) for p, _ in mios], ganancia=[None] + [r1(g) for _, g in mios])
    print('mayor diferencia sin explicar entre transiciones y superficies (% del territorio, clave, año):', peor)
    assert peor[0] < 1, 'Las transiciones no cuadran con las superficies'   # en diciembre de 2026 lo peor fue 0.88 % (Ecatepec, 1986)

    # Límites: nombre del catálogo de la convocatoria y clave geoestadística, que es la que usa MapBiomas.
    oficiales, features = catalogo(), []
    for f in limites:
        g = f['geometry']; polis = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
        nombre = ALIAS.get(f['properties']['NOMGEO'], f['properties']['NOMGEO']); clave = f['properties']['CVEGEO']
        partes = []
        for poli in polis:
            anillo = anillo_simple([tuple(c[:2]) for c in poli[0]], TOLERANCIA)
            if len(anillo) < 6: anillo = anillo_simple([tuple(c[:2]) for c in poli[0]], TOLERANCIA / 5)
            if len(anillo) >= 4: partes.append([[[round(x, 4), round(y, 4)] for x, y in anillo]])
        assert nombre in oficiales and clave in datos, (nombre, clave)
        datos[clave]['nombre'] = nombre
        features.append(dict(type='Feature', properties=dict(clave=clave, nombre=nombre), geometry=dict(type='MultiPolygon', coordinates=partes)))
    datos['15']['nombre'] = 'Estado de México'
    assert len(features) == 125 and all('nombre' in d for d in datos.values())
    features.sort(key=lambda f: f['properties']['nombre'])

    fuente = dict(nombre='MapBiomas México, ' + ('Colección 1.1' if 'Col. 1.1' in json.dumps(pedir('/themes', [])['themes'][0].get('badges')) else 'Colección 1'),
                  licencia='CC-BY', sitio='https://mexico.mapbiomas.org/', resolucion_m=30, consulta=date.today().isoformat(),
                  limites='Límites municipales: CONABIO/INEGI, vía PhantomInsights/mexico-geojson (MIT)')
    for ruta, contenido in ((SALIDA, dict(fuente=fuente, anios=anios, clases={str(p): clases[p] for p in px}, territorios=datos)),
                            (SALIDA_GEO, dict(type='FeatureCollection', features=features))):
        os.makedirs(os.path.dirname(ruta), exist_ok=True)
        json.dump(contenido, open(ruta, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        print(os.path.relpath(ruta, RAIZ), round(os.path.getsize(ruta) / 1024), 'kB')

if __name__ == '__main__':
    main()
