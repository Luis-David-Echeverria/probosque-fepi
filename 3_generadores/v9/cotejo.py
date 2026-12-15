# -*- coding: utf-8 -*-
"""Coteja cada evidencia citada en los documentos contra su fuente oficial y deja el resultado en cotejo.json.
Tres resultados posibles:
  Textual      la cita aparece tal cual en el texto de la fuente.
  Por lectura  la cita no sale idéntica al extraer el texto (tablas, fracciones intercaladas) y se revisó leyendo la fuente;
               la nota de cotejo_lectura.json dice qué se revisó.
  Pendiente    no se ha podido comprobar. Si hay alguna, el script termina con error.
También comprueba que la página de PDF anotada sea la página donde está la cita."""
import json, sys, subprocess
import os as _os; S = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))).replace(chr(92), '/') + '/'
sys.path.insert(0, S + 'shared')
from base import EV, LSTD, SRC, A, check_cite, ids_in, idkey, corto, norm

LECT = json.load(open(S + 'v9/cotejo_lectura.json', encoding='utf-8'))
usadas = set()
for f in ('datos.json', 'servicios.json', 'model_an.json', 'model_prop.json', 'model_mvp.json'):
    usadas |= set(ids_in(open(S + 'v9/' + f, encoding='utf-8').read()))

_pag = {}
def paginas(src):
    """Texto normalizado de cada página del PDF de la fuente."""
    if src not in _pag:
        f = A + SRC[src][1]
        if not f.endswith('.pdf'): _pag[src] = []
        else:
            raw = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-layout', f, '-'], capture_output=True, text=True, encoding='utf-8', errors='replace').stdout
            _pag[src] = [norm(p) for p in raw.split('\f')]
    return _pag[src]
def pagina_de(e):
    c = norm(e['cita'])
    hits = [i for i, p in enumerate(paginas(e['src']), 1) if c in p]
    return hits

filas = []; pendientes = []; pag_mal = []
for i in sorted(usadas, key=idkey):
    if i not in EV: pendientes.append(i); continue
    e = EV[i]
    fila = dict(clave=i, documento=corto(e), archivo=SRC[e['src']][1] if e['src'] in SRC else '', numeral=e['numeral'],
                gaceta=e['gaceta'] or '', pdf=e['pdf'] or '', afirmamos=e['hecho'], texto=e['cita'], nota='')
    if i in LSTD or not e['cita']:
        fila.update(documento='Listados de resultados 2026', archivo=LSTD[i]['archivo'] if i in LSTD else '', numeral=LSTD[i]['ubic'] if i in LSTD else '',
                    resultado='Dato contado', nota='Dato que contamos o calculamos sobre los listados publicados. Se comprueba repitiendo la cuenta en el archivo indicado.')
    elif check_cite(i):
        fila['resultado'] = 'Textual'
        hits = pagina_de(e)
        if hits and e['pdf'] and int(e['pdf']) not in hits: pag_mal.append((i, e['pdf'], hits))
    elif i in LECT['claves']:
        fila.update(resultado='Por lectura', nota=LECT[LECT['claves'][i]])
    else:
        fila['resultado'] = 'Pendiente'; pendientes.append(i)
    filas.append(fila)
json.dump(filas, open(S + 'v9/cotejo.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
res = {}
for f in filas: res[f['resultado']] = res.get(f['resultado'], 0) + 1
print('evidencias citadas', len(filas), '|', res)
print('página de PDF que no coincide:', pag_mal)
print('pendientes:', pendientes)
sys.exit(1 if pendientes or pag_mal else 0)
