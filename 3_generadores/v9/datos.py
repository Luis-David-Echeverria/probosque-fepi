# -*- coding: utf-8 -*-
"""Datos únicos de la entrega: problemas, necesidades, particularidades, módulos y funciones.
Parte de la versión revisada por el profesor (v7 y v8) y aplica los cambios acordados el 25/11/2026:
1 crear la convocatoria como necesidad; 2 refrendo aparte; 3 necesidades del núcleo agrario;
4 dispersión en el pago; 5 capacitación y rendición de cuentas del guardabosque, reintegro como particularidad;
6 quitar la necesidad de convenios externos y el problema P-20. Renumera todo sin huecos."""
import json, sys, re
import os as _os; S = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))).replace(chr(92), '/') + '/'
sys.path.insert(0, S + 'shared')
from base import EV, origen

M4 = json.load(open(S + 'v4/model.json', encoding='utf-8'))
NG = {n['id']: n for n in M4['nec']}
def E(s): return s.split()

# ---------- datos de partida
src6 = open(S + 'v6/analisis.py', encoding='utf-8').read()
ns = {}; exec(src6[src6.index('PROB = ['):src6.index('\nPEV')], ns)
PROB = [list(p) for p in ns['PROB']]
src7 = open(S + 'v7/analisis.py', encoding='utf-8').read()
ns = dict(NG=NG, E=E); exec(src7[src7.index("TODOS = 'Todos'"):src7.index('# ------------------------------------------------------------------ documento')], ns)
NEC = [list(n) for n in ns['NEC']]; PART = {k: [list(r) for r in v] for k, v in ns['PART'].items()}
ETAPAS = [list(e) for e in ns['ETAPAS']]; USA = dict(ns['USA'])
EJE, AREA = ns['EJE'], ns['AREA']
src8 = open(S + 'v8/prop2.py', encoding='utf-8').read()
ns8 = {}; exec(src8[src8.index('MOD={'):src8.index('\nB=[]')], ns8)
MOD = {k: [v[0], v[1], [list(f) for f in v[2]]] for k, v in ns8['MOD'].items()}

def nec(k): return next(n for n in NEC if n[0] == k)
def insert_after(k, row): NEC.insert(NEC.index(nec(k)) + 1, row)
def insert_before(k, row): NEC.insert(NEC.index(nec(k)), row)
def fn_after(mod, neck, row):
    fs = MOD[mod][2]; i = next(j for j, f in enumerate(fs) if f[3] == neck); fs.insert(i + 1, row)

# ---------- 1. crear y publicar la convocatoria
insert_before('NEC-01', ['X-CREAR', 'M1', f'{EJE} y área responsable del programa',
 'Mecanismo para elaborar la convocatoria de cada ejercicio: los programas y conceptos que se abren, las fechas de recepción y de cierre, y las Delegaciones que reciben las solicitudes.',
 'PROBOSQUE emite cada año la convocatoria de los programas, por medio de la Secretaría del Campo. En ella fija las fechas de recepción: en 2026, para PSAHEM y Capturando Carbono, desde el día hábil siguiente a la publicación hasta el 27 de marzo. Las solicitudes se reciben en la Delegación que corresponde al municipio del predio. Si al final de la aprobación quedan recursos, se puede emitir una segunda convocatoria.',
 'Todos', 'P-21', E('CONV-001 PSAH-174 CC-162 MFS-129 CONV-091 CONV-076 CONV-130')])
n = nec('NEC-01')
n[3] = 'Mecanismo para publicar la convocatoria de cada programa y para que las personas interesadas consulten sus requisitos, plazos, montos y formatos.'
n[4] = 'La convocatoria se publica con las reglas de operación en la Gaceta del Gobierno y en la página web de PROBOSQUE. Las personas interesadas consiguen el formato de solicitud en la Delegación o en la página y reúnen los requisitos del programa que les interesa. Tienen derecho a recibir información oportuna sobre la convocatoria y las reglas.'
n[7] = [k for k in n[7] if k != 'CONV-130']
MOD['M1'][2][0] = ['Publicar la convocatoria y mostrarla para consulta, con sus requisitos, plazos, montos y formatos.', 'Convocatoria del ejercicio', 'Convocatoria publicada y consultable', 'NEC-01']
MOD['M1'][2].insert(0, ['Elaborar la convocatoria de cada ejercicio con los programas y conceptos que se abren, las fechas de recepción y cierre, y las Delegaciones que reciben.', 'Reglas de operación del ejercicio', 'Convocatoria lista para publicar', 'X-CREAR'])

# ---------- 2. refrendo fuera de la necesidad genérica
nec('NEC-03')[3] = 'Mecanismo para la presentación e integración de la solicitud única con los documentos que pide cada programa según el tipo de persona solicitante.'
insert_after('NEC-03', ['X-REFR', 'M2', 'Persona solicitante',
 'Mecanismo para el refrendo de una solicitud de ejercicios anteriores, citando el folio anterior y reutilizando la documentación legal que ya está en los archivos de PROBOSQUE.',
 'La Solicitud Única registra los folios de refrendo o mantenimiento de 2023, 2024 y 2025. En los refrendos, si la documentación legal ya está en los archivos de PROBOSQUE y no tiene más de tres años, solo se presenta la solicitud, la CURP y la documentación actualizada, citando el folio del expediente donde está. El formato lo permite solo en PSAHEM, Capturando Carbono, Restauración (Restauración Forestal Integral modalidad dos y Preservación) y Plantaciones (mantenimiento). En Guardabosques lo que existe es la ratificación anual del guardabosque.',
 'PSAHEM, Restauración, Capturando Carbono, Plantaciones', 'P-01, P-02', E('FORM-001 FORM-012')])

# ---------- 3. núcleo agrario en Guardabosques
insert_after('X-REFR', ['X-DESIG', 'M2', 'Asamblea y órgano de representación del núcleo agrario',
 'Mecanismo para registrar la designación del guardabosque por acuerdo de asamblea y presentar su solicitud a nombre del núcleo agrario.',
 'En Guardabosques quien solicita no es la persona que recibirá el apoyo, sino el núcleo agrario que la propone. La Asamblea General designa a la persona, y los representantes del núcleo presentan la Solicitud Única con el acta de asamblea inscrita ante el Registro Agrario Nacional o con el acuse de su trámite. Solo se selecciona una persona por núcleo agrario.',
 'Guardabosques', 'P-01, P-02', E('PEGR-004 PEGR-014 PEGR-006 PEGR-017 PEGR-040')])
insert_after('X-DESIG', ['X-RATIF', 'M2', 'Órgano de representación del núcleo agrario',
 'Mecanismo para la ratificación anual del guardabosque por el órgano de representación del núcleo agrario, mientras este siga vigente.',
 'Para que el guardabosque continúe el año siguiente basta un escrito de ratificación firmado por el órgano de representación. El guardabosque dura lo que dura el órgano que lo propuso, y el comité del programa (CASPEG) aprueba las ratificaciones.',
 'Guardabosques', 'P-01', E('PEGR-041 PEGR-083 PEGR-100')])
fn_after('M2', 'NEC-03', ['Registrar el refrendo de una solicitud citando el folio anterior y reutilizando la documentación legal vigente en archivo.', 'Folio anterior y documentación actualizada', 'Solicitud de refrendo con su expediente anterior ligado', 'X-REFR'])
fn_after('M2', 'X-REFR', ['Registrar la solicitud del núcleo agrario con la designación del guardabosque por acta de asamblea.', 'Solicitud Única y acta de asamblea', 'Solicitud del núcleo agrario registrada', 'X-DESIG'])
fn_after('M2', 'X-DESIG', ['Registrar el escrito de ratificación anual del guardabosque y su aprobación por el comité.', 'Escrito de ratificación', 'Guardabosque ratificado para el ejercicio', 'X-RATIF'])

# ---------- 4. dispersión
n = nec('NEC-20')
n[3] = 'Mecanismo para la dispersión de las ministraciones a las personas beneficiarias, así como su notificación.'
n[4] = n[4].replace('La Dirección de Administración emite y entrega el pago por transferencia electrónica, y por cheque solo por excepción.',
                    'La Dirección de Administración dispersa cada ministración por transferencia electrónica a la cuenta de la persona beneficiaria, y por cheque solo por excepción.')
assert 'dispersa' in n[4]
f = next(f for f in MOD['M5'][2] if f[3] == 'NEC-20')
f[:3] = ['Registrar la dispersión de cada ministración y notificarla a la persona beneficiaria.', 'Solicitud de pago', 'Ministración dispersada y notificada']

# ---------- 5. Guardabosques: capacitación, rendición de cuentas y reintegro
insert_after('NEC-26', ['X-CAPAC', 'M6', EJE,
 'Mecanismo para registrar la capacitación de cada guardabosque y la entrega de su credencial.',
 'Las reglas dan al guardabosque derecho a recibir capacitación y una credencial gratuitas, y lo obligan a asistir a la capacitación en el lugar que designe PROBOSQUE, sobre su actividad y sobre sus derechos y obligaciones.',
 'Guardabosques', 'P-09', E('PEGR-047 PEGR-048 PEGR-051')])
insert_after('X-CAPAC', ['X-RENDIC', 'M6', 'Guardabosque',
 'Mecanismo para registrar la evidencia de que el guardabosque informó a su núcleo agrario de las actividades que realizó.',
 'Al final del ejercicio o de sus funciones, el guardabosque debe presentar evidencia documental de que informó a su núcleo agrario de las actividades que realizó.',
 'Guardabosques', 'P-09', E('PEGR-059')])
fn_after('M6', 'NEC-26', ['Registrar la capacitación de cada guardabosque y la entrega de su credencial.', 'Capacitación impartida', 'Guardabosque capacitado y con credencial', 'X-CAPAC'])
fn_after('M6', 'X-CAPAC', ['Recibir la evidencia de que el guardabosque informó a su núcleo agrario de sus actividades.', 'Evidencia documental', 'Rendición de cuentas registrada', 'X-RENDIC'])

# ---------- 6. quitar convenios externos (NEC-28) y el problema P-20
NEC.remove(nec('NEC-28'))
MOD['M6'][2] = [f for f in MOD['M6'][2] if f[3] != 'NEC-28']
PROB = [p for p in PROB if p[0] != 'P-20']

# ---------- particularidades reubicadas
PS, RHF, CCN, PLN, PEG = list(PART)[0], list(PART)[1], list(PART)[2], list(PART)[3], list(PART)[5]
def move(prog, old, new, key):
    r = next(r for r in PART[prog] if r[0] == old and key in r[2]); r[0] = new
move(PS, 'NEC-03', 'X-REFR', 'PSAH-068'); move(PS, 'NEC-07', 'X-REFR', 'PSAH-145')
move(RHF, 'NEC-03', 'X-REFR', 'REST-045'); move(CCN, 'NEC-07', 'X-REFR', 'CC-147'); move(PLN, 'NEC-03', 'X-REFR', 'PLAN-050')
move(PEG, 'NEC-01', 'X-CREAR', 'PEGR-105')
PART[PEG] = [r for r in PART[PEG] if not (r[0] == 'NEC-03' and 'PEGR-004' in r[2])]
PART[PEG].append(['NEC-29', 'Si un guardabosque recibe dinero que no le corresponde, la instancia ejecutora avisa a la Unidad Jurídica, que con acuerdo del CASPEG le notifica el requerimiento de pago. El guardabosque deposita de inmediato en la cuenta que indique la Dirección de Administración, y el CASPEG puede reasignar ese monto a otro guardabosque factible.',
                  E('PEGR-106 PEGR-076 PEGR-075 PEGR-080 PEGR-081')])

# ---------- textos de módulos
ET = {e[0]: e for e in ETAPAS}
ET['M1'][2] = 'Elabora y publica la convocatoria de cada ejercicio y guarda los parámetros de cada programa: conceptos, montos, requisitos, plazos y tabla de puntos.'
ET['M2'][2] = 'Recibe la solicitud con sus documentos, incluidos los refrendos y, en Guardabosques, la designación y ratificación que hace el núcleo agrario. Controla faltantes y plazos, asigna el folio, guarda el expediente digital y avisa a la persona cómo va.'
ET['M6'][2] = 'Recibe la comprobación de actividades y los reportes del guardabosque, y registra las visitas de verificación, la entrega de planta, la capacitación de los guardabosques y los prestadores que participan.'
USA['M2'] += '\nNúcleo agrario (Guardabosques)'
USA['M6'] += '\nInstancia ejecutora'

# ---------- renumeración
orden_mod = [e[0] for e in ETAPAS]
NEC.sort(key=lambda n: orden_mod.index(n[1]))      # estable: respeta el orden dentro de cada módulo
MAPN = {n[0]: f'NEC-{i:02d}' for i, n in enumerate(NEC, 1)}
MAPP = {p[0]: f'P-{i:02d}' for i, p in enumerate(PROB, 1)}
def rp(s): return re.sub(r'\bP-\d\d\b', lambda m_: MAPP[m_.group(0)], s)
for n in NEC: n[0] = MAPN[n[0]]; n[6] = rp(n[6])
PEV = {MAPP[p[0]]: NG[p[1]]['evid'] for p in PROB}
for p in PROB: p[0] = MAPP[p[0]]
for prog in PART:
    for r in PART[prog]: r[0] = MAPN[r[0]]
    PART[prog].sort(key=lambda r: r[0])
for k in MOD:
    for f in MOD[k][2]: f[3] = MAPN[f[3]]
    MOD[k][2].sort(key=lambda f: f[3])

# ---------- comprobaciones
ids = {k for n in NEC for k in n[7]} | {k for v in PART.values() for r in v for k in r[2]}
assert not [k for k in ids if k not in EV], [k for k in ids if k not in EV]
probs = {p[0] for p in PROB}
assert all(x.strip() in probs for n in NEC for x in n[6].split(',')), 'problema inexistente'
assert {p for p in probs} == {x.strip() for n in NEC for x in n[6].split(',')}, 'problema sin necesidad'
fnec = [f[3] for v in MOD.values() for f in v[2]]
assert sorted(fnec) == sorted(n[0] for n in NEC) and len(set(fnec)) == len(fnec), 'funciones y necesidades no cuadran'
OLD = {v: k for k, v in MAPN.items()}
next(n for n in NEC if 'PEGR-006' in n[7])[7].extend(['FORM-021', 'FORM-022', 'FORM-023'])   # la designación usa el formato propio de Guardabosques
json.dump(dict(PROB=PROB, PEV=PEV, NEC=NEC, PART=PART, ETAPAS=ETAPAS, USA=USA, MOD=MOD, MAPN=MAPN, MAPP=MAPP),
          open(S + 'v9/datos.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('problemas', len(PROB), '| necesidades', len(NEC), '| particularidades', sum(len(v) for v in PART.values()), '| funciones', len(fnec))
for n in NEC: print(n[0], n[1], '|', OLD[n[0]], '|', n[3][:95])
