# -*- coding: utf-8 -*-
"""Datos base: evidencia verificada (de la matriz entregada), fuentes y utilidades de origen y cotejo."""
import re, subprocess, unicodedata, glob, os
from openpyxl import load_workbook

A = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), '4_fuentes_oficiales').replace(chr(92), '/') + '/'
XLSX = A + '6cd83c60-PROBOSQUE_matriz_trazabilidad.xlsx'
# clave: (nombre corto, archivo, título completo)
SRC = {
 'CONV26': ('Convocatoria 2026', 'e0994fb5-Convocatoria2026.pdf'),
 'PSAH26': ('Reglas PSAHEM 2026', 'c5ee3387-ROServiciosAmbHidrologicos2026.pdf'),
 'REST26': ('Reglas Restauración 2026', '619af199-RORestHidrolgico-Ftal2026.pdf'),
 'CC26': ('Reglas Capturando Carbono 2026', '2b7c0b4f-ROCapturandoCarbono2026.pdf'),
 'PLAN26': ('Reglas Plantaciones 2026', '593dbe8e-ROPlantacionesSustentables2026.pdf'),
 'MFS26': ('Reglas MFS 2026', '1d0d552d-ROManejoFtalSustentable2026.pdf'),
 'PEG26R': ('Reglas Guardabosques 2026', '2b8458e7-ReglasOperacionGuardabosques202603.pdf'),
 'PEG26C': ('Convocatoria Guardabosques 2026', 'f3593109-ConvocaProgramaEstatalGuardabosques202603.pdf'),
 'MGO25': ('Manual General de Organización', '6f2c3883-dic161d.pdf'),
 'PTRFI26': ('Guía del Proyecto Técnico (PTRFI)', 'e656128c-ProyTecRestFtalIntegral2026.pdf'),
 'F501A': ('Formato FO-PB-501A', '10d44491-FO-PB-501ASolicitudUnica2026-3.docx'),
 'F501B': ('Formato FO-PB-501B', 'ab098fa4-FO-PB-501BSolicitudUnica2026-3.docx'),
 'FPEG': ('Formato de Guardabosques', 'Formato_Solicitud_Unica_PEG_2026.pdf'),
 'GUAR26': ('Convocatoria Guardianes 2026', '10c5e250-convocaGuardianesBosquesMexiqPbq202601.pdf'),
 'GUAR25': ('Convocatoria Guardianes 2025', 'eb99e3fa-convocaGuardianesBosquesMexiqPbq-Cep-CRMUAJ202502-B.pdf'),
}
ORDER = list(SRC)

def sheet(name):
    wb = load_workbook(XLSX, data_only=True)
    return [r for r in wb[name].iter_rows(values_only=True)]

def load_evidence():
    ev = {}
    for r in sheet('Evidencia')[1:]:
        if not r[0]: continue
        ev[r[0]] = dict(id=r[0], src=r[1], cat=r[2], actor=r[3], hecho=r[4], cita=r[5] or '', numeral=str(r[6] or ''), gaceta=r[7], pdf=r[8], usada=r[9] or '')
    lst = {}
    for r in sheet('Datos contados')[1:]:
        if r[0]: lst[r[0]] = dict(listado=r[1], area=r[2], dato=r[3], ubic=r[4], archivo=r[5])
    return ev, lst

EV, LSTD = load_evidence()
# Formato de Solicitud Única de Guardabosques. La matriz de evidencia original no lo tenía.
for _i, _num, _pdf, _cat, _act, _hecho, _cita in [
    ('FORM-021', 'Encabezado', 1, 'formato', 'Núcleo agrario', 'El Programa Estatal de Guardabosques tiene su propio formato de Solicitud Única (versión 1, revisión de noviembre de 2025).', 'SOLICITUD ÚNICA (PROGRAMA ESTATAL DE GUARDABOSQUES)'),
    ('FORM-022', 'Programa a solicitar', 2, 'formato', 'Núcleo agrario', 'El formato pide la superficie forestal que se va a vigilar, en hectáreas.', 'Superficie Forestal a Vigilar'),
    ('FORM-023', 'Datos de la persona propuesta', 1, 'formato', 'Persona propuesta como Guardabosque', 'El formato pide los datos de la persona que designaron las autoridades del núcleo agrario.', 'Datos generales de la persona propuesta como Guardabosque designada por las autoridades de núcleos agrarios'),
    ('FORM-024', 'Documentación presentada, número 8', 1, 'requisito', 'Persona propuesta como Guardabosque', 'La lista de quince documentos del formato incluye el Contrato de Adhesión de la función de Guardabosque.', 'Contrato de Adhesión para realizar la función de Guardabosque')]:
    EV[_i] = dict(id=_i, src='FPEG', cat=_cat, actor=_act, hecho=_hecho, cita=_cita, numeral=_num, gaceta=None, pdf=_pdf, usada='')

def corto(e):
    if e['src'] in SRC: return SRC[e['src']][0]
    if e['id'] in LSTD: return LSTD[e['id']]['listado'].split(',')[0].replace(' (FO-PB-516)', '')
    return e['src']

def numeral_corto(e):
    n = e['numeral']
    if e['src'] == 'MGO25':
        n = n.replace('VII. Objetivo y funciones: ', '')
        n = re.sub(r' \(Toluca,.*?bloque común\)', '', n)
        return re.sub(r', (función|funciones|objetivo).*$', '', n)
    m = re.match(r'^(Base [A-ZÁÉÍÓÚ]+)', n)
    if m: return m.group(1)
    m = re.match(r'^(\d+(?:\.\d+)*)', n)
    if m: return 'num. ' + m.group(1)
    for k in ('Glosario', 'Considerando', 'Transitorio'):
        if n.startswith(k): return k + ('s' if k == 'Considerando' else '')
    return n if len(n) <= 44 else n[:42].rstrip() + '…'

def ubic(e):
    """Ubicación completa de una evidencia (para el anexo)."""
    if e['id'] in LSTD: return f"{LSTD[e['id']]['ubic']} ({LSTD[e['id']]['archivo']})"
    n = e['numeral'].replace('VII. Objetivo y funciones: ', '')
    n = re.sub(r' \(Toluca,.*?bloque común\)', '', n)
    if e['gaceta']: return f"{n}, p. {e['gaceta']}"
    if e['pdf'] and not e['src'].startswith('F5'): return f"{n}, PDF p. {e['pdf']}"
    return n

def origen(ids):
    """Origen compacto por documento: nombre, numerales y claves."""
    groups = {}
    for i in ids:
        e = EV[i]
        if i in LSTD or i.startswith('LST-'):
            groups.setdefault('Listados de resultados 2026', dict(nums=[], ids=[]))['ids'].append(i); continue
        g = groups.setdefault(corto(e), dict(nums=[], ids=[]))
        n = numeral_corto(e)
        if n not in g['nums']: g['nums'].append(n)
        g['ids'].append(i)
    out = []
    for doc, g in groups.items():
        nums = g['nums']
        if nums and all(n.startswith('num. ') for n in nums):
            numtxt = 'num. ' + ', '.join(n[5:] for n in nums)
        else:
            numtxt = ', '.join(nums)
        out.append(f"{doc}{', ' + numtxt if numtxt else ''} ({', '.join(g['ids'])})")
    return '\n'.join(out)

def norm(s):
    s = unicodedata.normalize('NFC', s).lower()
    for a, c in (('“', '"'), ('”', '"'), ('’', "'"), ('‘', "'"), ('–', '-'), ('—', '-')): s = s.replace(a, c)
    s = re.sub(r'-\s*\n\s*', '', s)
    return re.sub(r'[\s|+]+', '', s)
_txt = {}
def source_text(key):
    if key not in _txt:
        f = A + SRC[key][1]
        if f.endswith('.pdf'):
            raw = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-layout', f, '-'], capture_output=True, text=True, encoding='utf-8', errors='replace').stdout
            raw = '\n'.join(l for l in raw.splitlines() if not re.match(r'^\s*(Lunes|Martes|Miércoles|Jueves|Viernes) \d+ de \w+ de 20\d\d\s+Sección', l) and not re.match(r'^\s*\d{1,3}\s*$', l) and 'Tomo: CC' not in l)
        else:
            raw = subprocess.run(['pandoc', f, '-t', 'plain', '--wrap=none'], capture_output=True, text=True, encoding='utf-8', errors='replace').stdout
        _txt[key] = norm(raw)
    return _txt[key]

def check_cite(i):
    """True si la cita de la evidencia aparece tal cual en su fuente."""
    e = EV[i]
    if i in LSTD or not e['cita']: return True
    if e['src'] not in SRC: return False
    return norm(e['cita']) in source_text(e['src'])

ID_RE = re.compile(r'\b(?:CONV|PSAH|REST|CC|PLAN|MFS|PEGR|PEGC|MGO|PTRFI|FORM|LST|MEC|OBS|GUAR)-\d{3}\b')
def ids_in(text): return ID_RE.findall(text)
def idkey(x): return (x.split('-')[0], int(x.split('-')[1]))
