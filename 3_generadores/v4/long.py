# -*- coding: utf-8 -*-
"""Documento largo: análisis de necesidades y requerimientos de PROBOSQUE (todos los programas)."""
import json, sys, re
sys.path.insert(0, '/tmp/claude-0/-home-claude/aa0af9f1-a4cc-5d58-a059-ef1d15977a9e/scratchpad/shared')
from base import *

def P(t, **k): return dict(type='p', t=t, **k)
def H1(t, brk=True): return dict(type='h1', t=t, brk=brk)
def H2(t): return dict(type='h2', t=t)
def B(items): return dict(type='bullets', items=items)
def T(widths, header, rows, **o): return dict(type='table', widths=widths, header=header, rows=rows, opts=o)
def b(t): return dict(t=t, bold=True)
PCOL = {'Alta': '9B2C2C', 'Media': '8A6D1F', 'Baja': '4A5568'}
def pri(x): return dict(t=x, bold=True, color=PCOL[x])
LVL = {'Crítico': 'F4C7C3', 'Alto': 'F9DDB8', 'Medio': 'FFF2B3', 'Bajo': 'D9EAD3'}
MOS = {'Must': 'Alta', 'Should': 'Media', 'Could': 'Baja'}
W = 13680
old = json.load(open('long_blocks.json', encoding='utf-8'))
def old_table(first_header):
    return next(o[1] for o in old if o[0] == 'T' and o[1][0][:len(first_header)] == first_header)

used = {}
def use(ids, where):
    for i in ids:
        assert i in EV, (where, i)
        used.setdefault(i, set()).add(where)
def cited(text, where):
    use(ids_in(text), where); return text

blocks = []; add = blocks.append

# ================= Datos
NEC = []
for r in sheet('Necesidades')[1:22]:
    roles = [x.strip() for x in str(r[2]).split('\n') if x.strip()]
    evid = [x.strip() for x in str(r[4]).split(',')]
    NEC.append(dict(id=r[0], necesidad=r[1], roles=roles, porque=r[3], evid=evid, programas=r[5], nprog=r[6], impacto=r[9]))
FIX_PORQUE = {
 'NG-02': ('La Solicitud Única tiene una lista de 11 documentos (13 en MFS).', 'La Solicitud Única trae una lista de 11 documentos que se van marcando.'),
 'NG-16': ('Ninguna de las seis reglas de operación tiene una sección de indicadores (la UIPPE reporta los del SIED a la Secretaría de Finanzas), y las evaluaciones externas dependen del presupuesto.', 'Ninguna de las seis reglas de operación tiene una sección de indicadores; los que existen los reporta la UIPPE a la Secretaría de Finanzas. Las evaluaciones externas dependen del presupuesto.'),
}
for n in NEC:
    if n['id'] in FIX_PORQUE:
        a, c = FIX_PORQUE[n['id']]; assert a in n['porque'], n['id']; n['porque'] = n['porque'].replace(a, c)
    k = n['nprog']; n['cob'] = 3 if k >= 5 else 2 if k >= 3 else 1
    n['suma'] = n['cob'] + n['impacto']
    n['prioridad'] = 'Alta' if n['suma'] >= 6 else 'Media' if n['suma'] == 5 else 'Baja'
    use(n['evid'], n['id'])
# la Unidad de TI es quien implantaría y mantendría el sistema (MGO-076)
ng21 = next(n for n in NEC if n['id'] == 'NG-21')
ng21['roles'].append('ROL-19 Unidad de Comunicación Social y Tecnologías de la Información'); ng21['evid'].append('MGO-076'); use(['MGO-076'], 'NG-21')
ng21['porque'] += ' Los sistemas de PROBOSQUE los desarrolla e implanta su Unidad de Comunicación Social y Tecnologías de la Información.'

HU = []
for r in sheet('Backlog')[1:]:
    if not r[0] or not str(r[0]).startswith('HU-'): continue
    n = int(r[0].split('-')[1])
    etapa = 'MVP, Sprint 1' if n <= 6 else 'MVP, Sprint 2' if n <= 10 else 'Etapa 2' if n <= 17 else 'Etapa 3' if n <= 24 else 'Posterior'
    HU.append(dict(id=r[0], historia=r[1], criterios=r[2], rf=[x.strip() for x in r[3].split(',')], pts=r[4], prioridad=MOS[r[5]], etapa=etapa))
RNF_ETAPA = {'RNF-04': 'Posterior', 'RNF-07': 'Posterior', 'RNF-11': 'Etapa 2'}
ORD = ['MVP', 'Etapa 2', 'Etapa 3', 'Posterior']
REQ = []
for r in sheet('Requerimientos')[1:]:
    if not r[0]: continue
    norma = [x.strip() for x in str(r[5]).split(',')]
    use(norma, r[0])
    if r[1] == 'RF':
        ets = [h['etapa'].split(',')[0] for h in HU if r[0] in h['rf']]
        etapa = min(ets, key=ORD.index)
    else:
        etapa = RNF_ETAPA.get(r[0], 'MVP')
    texto = r[2]
    if r[0] == 'RNF-08':
        a = '(9:00 a 18:00, lunes a viernes)'; assert a in texto
        texto = texto.replace(a, '(de 9:00 a 17:00 de lunes a viernes; hasta las 18:00 en Guardabosques)')
    REQ.append(dict(id=r[0], tipo=r[1], texto=texto, ng=[x.strip() for x in r[3].split(',')], norma=norma, prioridad=MOS[r[6]], etapa=etapa, acepta=r[7]))
for n in NEC: assert any(n['id'] in r['ng'] for r in REQ), n['id']

RISK_TXT = {
 'R-01': ('Las reglas y la convocatoria cambian cada año: montos, modalidades, plazos y requisitos. Si el sistema no se actualiza, calcula con reglas viejas.', 'Reglas configurables por ejercicio (RF-50, RNF-05, RNF-10) y revisión de la convocatoria cada enero.'),
 'R-02': ('Las reglas se contradicen en algunos puntos, como la numeración de las modalidades de ETF, el quórum que exige a un integrante que no forma parte del comité, o cheque contra depósito en PSAHEM. Se puede programar la regla equivocada.', 'Anotar cada contradicción con la lectura que tomamos y dejar esa regla configurable.'),
 'R-03': ('En los predios puede no haber señal de datos durante la verificación. La minuta y las fotos no se registrarían a tiempo y se retrasaría el pago.', 'Captura sin conexión y sincronización posterior (RNF-04).'),
 'R-04': ('La recepción es solo en ventanilla y los documentos principales llevan firma y sello. Si el personal tiene que capturar lo mismo dos veces, no adopta el sistema.', 'Formularios iguales a los formatos actuales (RNF-06), comprobante impreso desde el sistema (RF-07) y arranque en una sola Delegación.'),
 'R-05': ('Parte de la población que se atiende son núcleos agrarios y grupos en situación de vulnerabilidad. Si el trámite se volviera solo en línea, se les podría dejar fuera.', 'La ventanilla se mantiene. La captura la hace la Delegación y la consulta por folio es opcional (RNF-06, RF-39).'),
 'R-06': ('Fuga o mal uso de datos personales: CURP, identificaciones, cuentas bancarias y ubicación de predios. Habría daño a las personas y responsabilidad legal.', 'Acceso por rol y por Delegación, cifrado, bitácora de cambios y versión pública de los listados (RF-42, RNF-01, RNF-02, RF-38).'),
 'R-07': ('Los datos históricos traen varios formatos de folio y errores de captura. Al migrarlos se pueden arrastrar errores o perder historial.', 'Migrar solo lo que necesita el MVP, validar los folios contra el patrón y conservar el folio original como referencia.'),
 'R-08': ('Un error al calcular montos, porcentajes o ajustes provocaría pagos de más o de menos, con reintegros e inelegibilidad para la persona.', 'Los cálculos los hace solo el sistema, se prueban con las 28 combinaciones de concepto y modalidad de la convocatoria y hay doble revisión antes de solicitar el pago.'),
 'R-09': ('El sistema depende de áreas y organismos con los que no tiene conexión: la Fiduciaria, Administración, el SIG de PROBOSQUE, CONAFOR y el RAN. Habría doble captura y datos desfasados.', 'En las primeras etapas solo se intercambian archivos. Las integraciones quedan para después.'),
 'R-10': ('Contratos, minutas y acuses llevan firma autógrafa y sello. Un documento solo digital podría no tener validez.', 'El sistema genera el documento para firmarlo a mano y guarda el escaneo. La firma electrónica se revisaría después con la Unidad Jurídica.'),
 'R-11': ('No tenemos los Manuales de Procedimientos ni formatos como el FO-PB-502 y el FO-PB-520 A, y el formato de verificación de Plantaciones no tiene clave. Algunos requerimientos pueden quedar incompletos.', 'Trabajar con lo que describen las reglas y ajustar el requerimiento si el documento aparece.'),
 'R-12': ('El análisis es documental. Las reglas dicen cómo debe ser el trámite, y en la operación diaria puede haber detalles que no están escritos.', 'Basar cada requerimiento en una regla publicada, apegar las pantallas a los formatos oficiales y dejar configurable lo que puede variar.'),
 'R-13': ('El alcance completo es demasiado grande para el semestre: seis programas, nueve delegaciones y 964 folios beneficiarios en 2026. Se corre el riesgo de no terminar nada que se pueda usar.', 'MVP acotado a la ventanilla. Lo demás queda en etapas posteriores.'),
 'R-14': ('Si no se detecta que un predio ya recibe otro apoyo con el mismo propósito, habría doble pago, que además es causa de baja.', 'Validación automática contra apoyos vigentes y traslape de polígonos (RF-16, RF-10).'),
 'R-15': ('Si la recepción se concentra en los últimos días de la convocatoria, el sistema podría ponerse lento o caerse en las Delegaciones.', 'Pruebas de carga con el volumen de 2026 y más capacidad del servidor en temporada (RNF-08).'),
 'R-16': ('Alguien podría alterar puntajes o el orden de la lista de espera. Como el fallo es inapelable, la persona afectada no tendría cómo reclamar.', 'El puntaje lo calcula el sistema, hay separación de funciones y bitácora de cambios (RF-13, RF-14, RNF-02).'),
 'R-17': ('Si se pierden expedientes o documentos digitalizados, no se podría acreditar el otorgamiento ante una auditoría.', 'Respaldos diarios y prueba de restauración (RNF-09).'),
 'R-18': ('Los representantes de los núcleos agrarios cambian: se vence el órgano, entra un suplente o alguien fallece. Se podrían firmar contratos o hacer pagos con representantes que ya no están vigentes.', 'Guardar la vigencia de la representación y avisar antes de contratar o pagar.'),
 'R-19': ('En PROBOSQUE, los sistemas los implanta su Unidad de Comunicación Social y Tecnologías de la Información y se gestionan ante la Agencia Digital del Estado de México. La propuesta podría no adoptarse si no cumple sus lineamientos.', 'Usar tecnologías y documentación que esa Unidad pueda mantener y preparar lo que pide el dictamen técnico (RNF-12).'),
}
RISK = []
for r in sheet('Riesgos')[1:]:
    if not r[0] or not str(r[0]).startswith('R-'): continue
    evid = [x.strip() for x in str(r[11]).split(',')]
    if r[0] == 'R-12': evid = ['CONV-086']
    use(evid, r[0])
    v = r[3] * r[4]
    RISK.append(dict(id=r[0], riesgo=RISK_TXT[r[0]][0], categoria=r[2], P=r[3], I=r[4], nivel='Crítico' if v >= 15 else 'Alto' if v >= 10 else 'Medio' if v >= 5 else 'Bajo',
                     accion=RISK_TXT[r[0]][1], ng=[x.strip() for x in str(r[9]).split(',')], rf=[x.strip() for x in str(r[10]).split(',')], evid=evid, dueno=r[12]))
req_ids = {r['id'] for r in REQ}
for r in RISK:
    for x in r['rf'] + ids_in(''): assert x in req_ids, (r['id'], x)
    for x in re.findall(r'\bR?N?F-\d+\b', r['accion']): assert x in req_ids, (r['id'], x)

FUENTES = [dict(key=r[0], doc=r[1], pub=r[2], pags=r[3], archivo=r[4], ref=r[5], url=r[6]) for r in sheet('Fuentes')[1:] if r[0]]

# ================= Portada
portada = [
 'Formulación y Evaluación de Proyectos Informáticos. Programas de apoyo forestal del Estado de México, con fuentes oficiales de 2026.',
 'Este documento analiza quién hace cada cosa en los seis programas de apoyo de la Protectora de Bosques del Estado de México (PROBOSQUE) y qué necesita cada rol para cumplir con lo que le piden las reglas. De ahí salen los requerimientos, los riesgos y la propuesta de un primer sistema.',
 'Los programas son Pago por Servicios Ambientales Hidrológicos (PSAHEM), Restauración Hidrológico-Forestal, Capturando Carbono, Plantaciones Sustentables, Manejo Forestal Sustentable (MFS) y el Programa Estatal de Guardabosques.',
 'El análisis es documental. Todo sale de las Reglas de Operación y convocatorias de 2026, el Manual General de Organización, los formatos de Solicitud Única y los listados de resultados que publica PROBOSQUE. No usamos notas de prensa ni entrevistas, y cuando un documento no dice algo lo señalamos en vez de suponerlo.',
]
add(H2('Lo que encontramos'))
add(B([cited(t, 'Hallazgos') for t in [
 'La solicitud solo se recibe en la ventanilla de la Delegación Regional Forestal que corresponde al municipio del predio, y hay cinco días hábiles para completar documentos (CONV-076, CONV-085). En PSAHEM 2026, 79 de las 143 solicitudes no factibles se rechazaron por incumplir requisitos, casi todos documentales (LST-003).',
 'Hay más solicitudes factibles que presupuesto. En PSAHEM 2026 hubo 269 beneficiarios con $148.9 millones asignados, y otras 321 solicitudes factibles se quedaron sin recurso; sumaban $74.7 millones (LST-001, LST-002).',
 'Cada programa paga de forma distinta: 70 y 30 por ciento, 50 y 50, pago único hasta 5 hectáreas o hasta cuatro ministraciones. PSAHEM paga con cheque a través de una fiduciaria y los demás por transferencia (CONV-099, CONV-121, CC-018, PEGR-010, PSAH-110).',
 'Una misma persona participa en varios programas con el mismo folio. De 964 folios beneficiarios de 2026, 134 aparecen en más de un programa (LST-020).',
 'Los listados publicados traen errores de captura en subtotales, conteos y numeración, y el listado de incumplidos acumula 310 registros de 2014 a 2025 con varios formatos de folio (LST-005, LST-017, LST-022, LST-023, LST-018, LST-019).',
]]))
add(dict(type='pagebreak')); add(dict(type='toc'))

# ================= 1
add(H1('1. Cómo trabajamos'))
add(P('Leímos completos los documentos oficiales y sacamos cada regla que dice quién hace qué, con la frase textual, el numeral y la página de la Gaceta. Después comprobamos con un programa que cada frase aparece tal cual en el PDF. Con esa base reconstruimos el proceso de cada programa, juntamos las tareas parecidas en necesidades generales y de cada necesidad sacamos requerimientos, riesgos e historias de usuario.'))
add(P('Para seguir el rastro de cualquier cosa: cada requerimiento dice qué necesidad cumple y qué regla lo fija, cada necesidad dice de qué documentos sale, y cada clave de evidencia tiene en el Anexo A su frase textual y su página. La hoja de cálculo que acompaña este documento trae las mismas tablas con filtros.'))
add(T([2280] * 6, ['Fuente', 'Evidencia', 'Necesidad', 'Requerimiento', 'Riesgo', 'Historia y MVP'], [[
 'Reglas de Operación, convocatorias, Manual General de Organización, formatos y listados oficiales', 'Frase textual con numeral y página, por ejemplo PSAH-110',
 'Lo que el rol necesita para cumplir (NG-01 a NG-21)', 'Lo que debe hacer el sistema (RF y RNF)', 'Lo que puede salir mal y qué haríamos (R-01 a R-19)', 'Lo que se construye primero (HU-01 a HU-35)']], zebra=False))
add(H2('1.1 Claves que usamos'))
add(T([3300, 5200, 5180], ['Clave', 'Qué identifica', 'Ejemplo'], [
 [b('PSAH, REST, CC, PLAN, MFS, PEGR, PEGC'), 'Evidencia de las reglas de operación de cada programa y de la convocatoria de Guardabosques', 'PSAH-110: PSAHEM paga con cheque (num. 8.1.7 fr. XVI, p. 38)'],
 [b('CONV'), 'Evidencia de la Convocatoria 2026, común a cinco programas', 'CONV-085: cinco días hábiles para completar documentos'],
 [b('MGO'), 'Evidencia del Manual General de Organización', 'MGO-181: la Coordinación de Delegaciones registra y comprueba los apoyos'],
 [b('FORM, PTRFI'), 'Evidencia de los formatos de Solicitud Única y de la guía del proyecto técnico', 'FORM-002: una solicitud sirve para varios programas'],
 [b('LST'), 'Dato contado en un listado oficial o cálculo nuestro sobre los listados', 'LST-002: 321 solicitudes factibles sin recurso en PSAHEM'],
 [b('MEC, OBS'), 'Secciones de «mecanismos» de las reglas y observaciones nuestras con cita', 'OBS-001: la tabla de puntaje de PSAHEM pasa del criterio 9 al 12'],
 [b('ROL, NG, RF, RNF, R, HU'), 'Rol, necesidad, requerimiento funcional y no funcional, riesgo e historia de usuario', 'RF-25 cumple la necesidad NG-08'],
], zebra=True))

# ================= 2
add(H1('2. Fuentes'))
add(P('Las Reglas de Operación y la Convocatoria 2026 se publicaron juntas en la Gaceta del Gobierno del 27 de enero de 2026 (páginas 11 a 129). Las de Guardabosques salieron en la del 23 de marzo de 2026.'))
ofi = [f for f in FUENTES if f['key'] in SRC]
add(T([1300, 6000, 4580, 1800], ['Clave', 'Documento', 'Publicación', 'Páginas'], [[b(f['key']), f['doc'], f['pub'], f['pags'] or '—'] for f in ofi]))
add(H2('2.1 Listados de resultados de la Convocatoria 2026'))
add(P('De los listados no citamos frases sino datos contados en el propio archivo: número de folios, totales y subtotales. Cada dato tiene su clave LST y su ubicación en el Anexo A.'))
add(T([1500, 7380, 4800], ['Clave', 'Listado', 'Archivo'], [[b(f['key']), f['doc'], f['archivo']] for f in FUENTES if f['key'].startswith('L-') and f['key'] != 'L-CRUCE'], small=[2]))
add(H2('2.2 Cálculos nuestros'))
add(T([1500, 7380, 4800], ['Clave', 'Cálculo', 'Sobre qué archivos'], [[b(f['key']), f['doc'], f['archivo']] for f in FUENTES if f['key'] in ('L-CRUCE', 'C-CONV', 'C-BUSQ')], small=[2]))
add(H2('2.3 Documentos que no tenemos'))
add(T([4300, 4700, 4680], ['Documento', 'Para qué serviría', 'Cómo lo cubrimos'], [
 [b('Manuales de Procedimientos de las direcciones'), 'Darían los pasos internos, tiempos y formatos que las reglas no describen.', 'Armamos los procesos con la mecánica operativa (numeral 10) de cada regla de operación y con las funciones del Manual General de Organización.'],
 [b('Formato FO-PB-502, Registro de Información de la persona solicitante'), 'Diría qué datos personales se capturan hoy.', 'Tomamos los campos de los formatos FO-PB-501A y FO-PB-501B. Queda como riesgo R-11.'],
 [b('Formato FO-PB-520 A, minuta de verificación y formato de verificación de Plantaciones'), 'Dirían qué se captura en el seguimiento y en campo.', cited('Usamos lo que describen las reglas (PSAH-024, PSAH-104, PLAN-124).', 'Faltantes')],
]))

# ================= 3
add(H1('3. Lo que corregimos de la versión anterior'))
add(P('Al leer los documentos de 2026 encontramos datos de nuestra versión anterior que ya no aplican o que venían de fuentes no oficiales. La tabla dice qué cambió y con qué evidencia.'))
rows = []
for r in old_table(['#', 'Decía'])[1:]:
    ids = ids_in(r[3]); use(ids, 'Corrección')
    rows.append([dict(t=r[0], align='center'), r[1], r[2], origen(ids)])
add(T([450, 3900, 5330, 4000], ['#', 'Decía', 'Dice ahora, con fuente de 2026', 'Evidencia'], rows, small=[3]))

# ================= 4
add(H1('4. Roles que intervienen'))
add(P('Estos son los roles que aparecen en las fuentes, con lo que hace cada uno. Los nombres de las áreas son los del Manual General de Organización de 2025.'))
ROLES = []
for r in old_table(['ID', 'Rol'])[1:]:
    ids = ids_in(r[4]); use(ids, r[0])
    ROLES.append(dict(id=r[0], nombre=r[1], hace=r[2], programas=r[3], evid=ids))
add(T([900, 3100, 5600, 1900, 2180], ['ID', 'Rol', 'Qué hace en los programas', 'Programas', 'Evidencia'],
      [[b(r['id']), b(r['nombre']), r['hace'], r['programas'], ', '.join(r['evid'])] for r in ROLES], small=[4]))

# ================= 5
add(H1('5. Procesos por programa: quién hace cada paso'))
add(P('Cada tabla sigue la mecánica operativa de las reglas o de la convocatoria, paso por paso, con el responsable que nombra el propio documento. Cuando el documento no dice quién hace algo, ponemos «No se especifica».'))
PROC = [('CONV', 'Flujo común de la Convocatoria 2026', 'Aplica a PSAHEM, Restauración, Capturando Carbono, Plantaciones y MFS. Los procesos de cada programa lo detallan.'),
        ('PSAH', 'Pago por Servicios Ambientales Hidrológicos (PSAHEM)', None), ('REST', 'Restauración Hidrológico-Forestal', None),
        ('PTRFI', 'Elaboración del Proyecto Técnico de Restauración Forestal Integral', 'Es un subproceso de la modalidad uno de Restauración, según la guía de contenido de enero de 2026.'),
        ('CC', 'Capturando Carbono', None), ('PLAN', 'Plantaciones Sustentables', None), ('MFS', 'Manejo Forestal Sustentable', None),
        ('PEG', 'Programa Estatal de Guardabosques', 'La convocatoria de Guardabosques agrega que la recepción está abierta todo el ejercicio y que la dictaminación no debe pasar de 45 días hábiles (PEGC-026, PEGC-027).')]
def fuente_fix(s):
    for a, c in (('Conv. 2026', 'Convocatoria 2026'), ('Conv. Guardabosques', 'Convocatoria Guardabosques'), ('ROP C. Carbono', 'Reglas Capturando Carbono'), ('ROP ', 'Reglas '), ('Manual Gral. de Org.', 'Manual General de Organización')):
        s = s.replace(a, c)
    return s
prows = sheet('Procesos')[1:]
PROCESOS = []
for k, (code, name, nota) in enumerate(PROC, 1):
    add(H2(f'5.{k} {name}'))
    if nota: add(P(cited(nota, 'Proceso ' + code), italics=True, color='555555'))
    pasos = [dict(prog=code, n=r[1], act=r[2], resp=r[3], salida=r[4], fuente=fuente_fix(r[5]), evid=r[6] or '') for r in prows if r[0] == code]
    assert pasos, code
    PROCESOS += pasos
    add(T([500, 4700, 2900, 2480, 3100], ['#', 'Actividad', 'Responsable', 'Documento o salida', 'Fuente'],
          [[dict(t=str(s['n']), align='center'), s['act'], b(s['resp']), s['salida'], s['fuente']] for s in pasos], small=[4]))

# ================= 6
add(H1('6. Matriz de necesidades'))
add(P('La tabla lleva los campos que pidió el profesor: rol, identificador, necesidad, prioridad y origen. Cada necesidad dice qué le hace falta al rol para cumplir con lo que le piden las reglas; lo que hace cada rol está en las secciones 4 y 5. Por ejemplo, la Delegación, el área responsable y Administración tramitan pagos de 70 y 30 por ciento, cheques y transferencias. Lo que necesitan es un sistema para llevar los pagos (NG-08).'))
add(P('En origen va el documento, el numeral y las claves de evidencia. La frase textual y la página de cada clave están en el Anexo A. Los requerimientos de la sección 7 son los que cumplen estas necesidades.'))
def rolcell(n): return dict(lines=[dict(t=re.sub(r'^ROL-\d+ ', '', x), bold=(i == 0)) for i, x in enumerate(n['roles'])])
add(T([2900, 1300, 3650, 1000, 4830], ['Rol', 'Identificador', 'Necesidad', 'Prioridad', 'Origen'],
      [[rolcell(n), b(n['id']), n['necesidad'], pri(n['prioridad']), origen(n['evid'])] for n in NEC], small=[4]))
add(P('Cuando una necesidad la comparten varios roles, el primero de la lista es el que más depende de ella.'))
add(H2('6.1 Cómo pusimos la prioridad'))
add(P('Sumamos dos cosas. La cobertura vale 3 si la necesidad aparece en cinco o seis programas, 2 si aparece en tres o cuatro y 1 si aparece en uno o dos. El impacto vale 3 si de la necesidad depende que se otorgue o se pague el apoyo, o si tiene un plazo legal; 2 si es una obligación de las reglas sin plazo, y 1 si solo ayuda a la operación. Con suma de 6 la prioridad es alta, con 5 es media y con 4 o menos es baja.'))
add(H2('6.2 En qué se basa cada necesidad'))
add(T([900, 8180, 2700, 600, 600, 700], ['ID', 'En qué se basa', 'Programas donde aparece', 'Cob.', 'Imp.', 'Suma'],
      [[b(n['id']), n['porque'], n['programas'], dict(t=str(n['cob']), align='center'), dict(t=str(n['impacto']), align='center'), dict(t=str(n['suma']), align='center', bold=True)] for n in NEC], small=[2]))
add(H2('6.3 Necesidades de cada rol'))
rows = []
for r in ROLES:
    ns = [n['id'] for n in NEC if any(x.startswith(r['id'] + ' ') for x in n['roles'])]
    if ns: rows.append([b(r['id']), r['nombre'], ', '.join(ns)])
add(T([1000, 5400, 7280], ['ID', 'Rol', 'Necesidades que tiene'], rows))
add(P('La asamblea y el órgano de representación del núcleo agrario (ROL-02) no aparecen en la tabla porque participan como parte de la persona solicitante.'))

# ================= 7
add(H1('7. Requerimientos'))
add(P('Cada requerimiento cumple una o más necesidades de la matriz y cita la regla que lo fija: plazos, porcentajes, montos o campos. La prioridad es alta, media o baja según qué tanto pesa en el sistema completo. La etapa dice cuándo se construiría. El MVP es la ventanilla y lo demás va en etapas posteriores, como se explica en la sección 9.'))
def reqrows(tipo):
    return [[b(r['id']), r['texto'], ', '.join(r['ng']), origen(r['norma']), pri(r['prioridad']), r['etapa'], r['acepta']] for r in REQ if r['tipo'] == tipo]
RW = [800, 3650, 1000, 2900, 950, 950, 3430]
add(H2('7.1 Requerimientos funcionales'))
add(T(RW, ['ID', 'Requerimiento', 'Necesidad', 'Regla que lo fija', 'Prioridad', 'Etapa', 'Cómo sabemos que se cumple'], reqrows('RF'), small=[3]))
add(H2('7.2 Requerimientos no funcionales'))
add(T(RW, ['ID', 'Requerimiento', 'Necesidad', 'Regla o dato que lo fija', 'Prioridad', 'Etapa', 'Cómo sabemos que se cumple'], reqrows('RNF'), small=[3]))
add(H2('7.3 Qué requerimientos cumplen cada necesidad'))
add(P('Cada X indica que el requerimiento de la fila cumple la necesidad de la columna. Ninguna necesidad se queda sin requerimiento.'))
ngs = [n['id'] for n in NEC]
first = 1500; rest = (W - first) // len(ngs)
add(T([first] + [rest] * len(ngs), ['Req. / NG'] + [g[3:] for g in ngs],
      [[b(r['id'])] + [dict(t='X', align='center', bold=True, fill='CFE3D6') if g in r['ng'] else '' for g in ngs] for r in REQ]))

# ================= 8
add(H1('8. Matriz de riesgos'))
add(P('Son riesgos del proyecto de software que proponemos. De dónde sale cada riesgo está en las evidencias citadas. La probabilidad y el impacto los calificamos nosotros con la escala de abajo. El nivel es probabilidad por impacto: de 15 a 25 es crítico, de 10 a 14 alto, de 5 a 9 medio y de 1 a 4 bajo. En la hoja de cálculo el nivel se recalcula si se cambian los valores.'))
add(T([1680, 6000, 6000], ['Valor', 'Probabilidad', 'Impacto'], [
 [b('1'), 'Muy poco probable en el semestre', 'Molestia menor, no afecta el apoyo'],
 [b('2'), 'Poco probable', 'Días de retrabajo'],
 [b('3'), 'Puede pasar', 'Retrasa una entrega o un trámite'],
 [b('4'), 'Probable', 'Afecta pagos, plazos legales o que el sistema se use'],
 [b('5'), 'Casi seguro', 'Daño a personas, responsabilidad legal o el proyecto no sirve']]))
add(T([700, 3900, 1350, 450, 450, 1000, 3330, 1300, 1200], ['ID', 'Riesgo', 'Categoría', 'P', 'I', 'Nivel', 'Qué haríamos', 'Se relaciona con', 'De dónde sale'],
      [[b(r['id']), r['riesgo'], r['categoria'], dict(t=str(r['P']), align='center'), dict(t=str(r['I']), align='center'), dict(t=f"{r['P'] * r['I']} {r['nivel']}", bold=True, fill=LVL[r['nivel']]),
        r['accion'], ', '.join(r['ng']) + '\n' + ', '.join(r['rf']), ', '.join(r['evid'])] for r in RISK], small=[7, 8], zebra=False))
add(H2('8.1 Mapa de calor'))
hrows = []
for p in (5, 4, 3, 2, 1):
    row = [b(f'P = {p}')]
    for i in (1, 2, 3, 4, 5):
        v = p * i; lv = 'Crítico' if v >= 15 else 'Alto' if v >= 10 else 'Medio' if v >= 5 else 'Bajo'
        row.append(dict(t=', '.join(r['id'] for r in RISK if r['P'] == p and r['I'] == i) or ' ', fill=LVL[lv], align='center'))
    hrows.append(row)
add(T([1800] + [2376] * 5, ['Probabilidad / Impacto', 'I = 1', 'I = 2', 'I = 3', 'I = 4', 'I = 5'], hrows, zebra=False))

# ================= 9
add(H1('9. MVP y sprints'))
add(P('El sistema completo va de la solicitud al pago y es demasiado para una primera entrega (riesgo R-13). Proponemos empezar por la ventanilla: registrar la Solicitud Única, revisar los documentos, llevar la cuenta de los cinco días para completar y entregar el comprobante con folio.'))
add(H2('9.1 Por qué la ventanilla'))
add(P(cited('Del análisis salieron cuatro ideas para un primer sistema. Las comparamos por tres cosas: qué tan bien documentado está el problema, a cuánta gente le sirve y qué tan grande es el desarrollo.', 'MVP')))
add(T([2700, 3300, 4600, 3080], ['Alternativa', 'Qué resolvería', 'Qué tan documentado está', 'Tamaño'], [[c if isinstance(c, dict) else cited(c, 'MVP') for c in row] for row in [
 [b('A. Ventanilla para la Solicitud Única (NG-01, NG-02, NG-13)'), 'Solicitudes incompletas y control del plazo de cinco días.', 'Bien. La convocatoria describe el paso completo y hay un dato medido de rechazos (CONV-085, LST-003).', 'Chico. Una etapa del trámite y un tipo de usuario principal.'],
 [b('B. Seguimiento de pagos (NG-08)'), 'Saber qué se ha pagado y qué falta de cada apoyo.', 'A medias. Las reglas dicen cómo se paga (CONV-099, PSAH-110, PSAH-160), pero no tenemos los procedimientos internos de Administración.', 'Grande. Cada programa paga distinto e intervienen varias áreas y una fiduciaria.'],
 [b('C. Bitácora del guardabosque (NG-18)'), 'Registrar recorridos y armar el reporte mensual.', 'Bien en las reglas (PEGR-055, PEGR-060), pero en 2026 fueron 35 núcleos beneficiarios (LST-016).', 'Mediano. Sería una aplicación para teléfono, que es otro tipo de desarrollo.'],
 [b('D. Listados con totales calculados (NG-12)'), 'Errores de suma y conteo en los listados publicados.', 'Bien. Encontramos errores concretos (LST-005, LST-017).', 'Chico, pero necesita que alguien capture antes los datos.'],
]]))
add(P(cited('Nos quedamos con la A. Es la que tiene el problema mejor documentado y además medido: en PSAHEM 2026, 79 de las 143 solicitudes no factibles se rechazaron por requisitos (LST-003). Le sirve a los cinco programas de la convocatoria porque todos se reciben igual, y es el primer paso del trámite. Lo que se capture ahí es lo que después necesitarían las otras tres.', 'MVP')))
add(H2('9.2 Qué hace y qué no hace el MVP'))
mvp_rf = [r['id'] for r in REQ if r['tipo'] == 'RF' and r['etapa'] == 'MVP']
mvp_rnf = [r['id'] for r in REQ if r['tipo'] == 'RNF' and r['etapa'] == 'MVP']
mvp_ng = sorted({g for r in REQ if r['id'] in mvp_rf for g in r['ng']})
add(T([3000, 10680], ['Aspecto', 'Definición'], [
 [b('Quién lo usa'), 'La persona que atiende la ventanilla en cada Delegación Regional Forestal. La persona solicitante solo consulta su trámite con el folio.'],
 [b('Qué hace'), 'Registra a la persona, el predio y la Solicitud Única con uno o varios programas. Muestra los documentos que le tocan a cada caso y cuáles faltan. Calcula la fecha límite de los cinco días hábiles. Genera el folio y el comprobante de recepción. Permite reutilizar en refrendos los documentos que ya están en archivo y consultar el trámite por folio.'],
 [b('Qué no hace'), cited('No sustituye la entrega en persona ni la firma y el sello, porque la convocatoria y el formato los piden (CONV-076, CONV-083, FORM-020). No dictamina, no calcula montos, no lleva pagos y no se conecta con otros sistemas de PROBOSQUE.', 'MVP')],
 [b('Requerimientos que incluye'), f"Funcionales: {', '.join(mvp_rf)}. No funcionales: {', '.join(mvp_rnf)}."],
 [b('Necesidades que atiende'), ', '.join(mvp_ng) + '. De NG-03, NG-15 y NG-21 cubre solo una parte: los datos básicos del predio, el acceso por Delegación y la configuración de requisitos y fechas. Las demás necesidades se atienden en las etapas 2 y 3 y en las posteriores.'],
 [b('Cómo sabremos que sirve'), 'Una solicitud se registra completa en la ventanilla y sale con comprobante y folio. Toda solicitud incompleta tiene su fecha límite calculada. Los requisitos y fechas de la convocatoria se cambian sin programar.'],
]))
add(P(cited('Hay un punto de la regla que no nos quedó claro. La convocatoria menciona que se genera el folio en el mismo párrafo donde habla de los cinco días, y no se entiende si el folio se da al recibir la solicitud o hasta que se completa (CONV-086). Lo planteamos al recibirla, porque sin folio no hay cómo darle seguimiento al faltante, y lo dejamos anotado como supuesto.', 'MVP')))
def hurows(et):
    return [[b(h['id']), h['historia'], h['criterios'], ', '.join(h['rf']), dict(t=str(h['pts']), align='center'), pri(h['prioridad'])] for h in HU if h['etapa'] == et]
HW = [800, 5200, 4280, 1700, 750, 950]
for k, sp in enumerate(('MVP, Sprint 1', 'MVP, Sprint 2'), 3):
    pts = sum(h['pts'] for h in HU if h['etapa'] == sp)
    add(H2(f"9.{k} {sp.split(', ')[1]} ({pts} puntos)"))
    if k == 3: add(P('Cada sprint dura dos semanas. Al terminar el primero, una Delegación ya puede recibir una solicitud, revisar sus documentos, calcular el plazo y entregar el comprobante con folio.'))
    else: add(P('El segundo sprint agrega los documentos escaneados y su reutilización en refrendos, los usuarios por Delegación, la configuración de requisitos y fechas, y la consulta por folio.'))
    add(T(HW, ['ID', 'Historia de usuario', 'Criterios de aceptación', 'Requerimientos', 'Puntos', 'Prioridad'], hurows(sp)))
add(H2('9.5 Cuándo damos por terminada una historia'))
add(B(['Cumple sus criterios de aceptación y la revisó alguien del equipo que no la programó.',
       'Cada regla que usa, como el plazo, los requisitos o el folio, tiene anotada la clave de evidencia de donde sale.',
       'Los cálculos de días hábiles y de folios tienen pruebas automáticas y pasan.',
       'Los datos personales solo los ve el rol y la Delegación que corresponde.']))
add(H2('9.6 Etapas siguientes'))
add(P('Lo que no entra en el MVP queda ordenado en etapas. La etapa 2 es el dictamen y el comité, la etapa 3 es el contrato y los pagos, y lo posterior es lo que depende de trabajo en campo o de otras áreas.'))
add(T([800, 1300, 5100, 3880, 1700, 900], ['ID', 'Etapa', 'Historia de usuario', 'Criterios de aceptación', 'Requerimientos', 'Puntos'],
      [[b(h['id']), h['etapa'], h['historia'], h['criterios'], ', '.join(h['rf']), dict(t=str(h['pts']), align='center')] for h in HU if not h['etapa'].startswith('MVP')]))

# ================= 10
add(H1('10. Mecanismos'))
add(P('Queda pendiente confirmar con el profesor a qué se refiere con «mecanismos». Por lo pronto documentamos lo que las reglas llaman así. Todas tienen un numeral 8, «Mecanismos de enrolamiento», que dice cómo se inscribe una persona, y un numeral 12, «Mecanismos de participación social». Los demás controles que podrían entrar en esa palabra, como el seguimiento, la evaluación, la auditoría y las quejas, ya están en las necesidades NG-09 a NG-16.'))
rows = []
for r in old_table(['Mecanismo en las reglas'])[1:]:
    ids = ids_in(r[2]); use(ids, 'Mecanismos')
    rows.append([b(r[0]), r[1], origen(ids)])
add(T([3600, 6080, 4000], ['Mecanismo en las reglas', 'Qué establece', 'Evidencia'], rows, small=[2]))

# ================= 11
add(H1('11. Referencias'))
for f in FUENTES:
    add(dict(type='ref', key=f['key'], t=f['ref'], url=f['url']))

# ================= Anexo
add(H1('Anexo A. Evidencia citada'))
add(P('Aquí está cada clave citada en el documento, con la frase tal como aparece en la fuente y dónde encontrarla. Las páginas son las de la Gaceta. Solo corregimos espacios que se descomponen al copiar del PDF. Las evidencias que solo se usan en las tablas de procesos no se repiten aquí, porque esas tablas ya traen el numeral y la página; están completas en la hoja de cálculo.'))
anexo_ids = sorted([i for i, w in used.items() if not all(x.startswith('Proceso') for x in w)], key=idkey)
bad = [i for i in anexo_ids if not check_cite(i)]
groups = {}
for i in anexo_ids:
    e = EV[i]
    g = 'Listados de resultados y cálculos nuestros' if (i in LSTD) else SRC[e['src']][0]
    groups.setdefault(g, []).append(e)
gorder = [SRC[k][0] for k in ORDER] + ['Listados de resultados y cálculos nuestros']
for g in gorder:
    if g not in groups: continue
    add(H2(g))
    rows = []
    for e in groups[g]:
        if e['id'] in LSTD: rows.append([b(e['id']), dict(t=LSTD[e['id']]['dato'], size=16), dict(t=ubic(e), size=15, color='333333')])
        elif re.search(r'tabla|TERCERA', e['numeral'], re.I): rows.append([b(e['id']), dict(lines=[dict(t='Dato de tabla: ' + e['hecho'], size=16), dict(t='«' + e['cita'] + '»', italics=True, size=14, color='555555')]), dict(t=ubic(e), size=15, color='333333')])
        else: rows.append([b(e['id']), dict(t='«' + e['cita'] + '»', italics=True, size=16), dict(t=ubic(e), size=15, color='333333')])
    add(T([1100, 9080, 3500], ['Clave', 'Dato' if g.startswith('Listados') else 'Texto del documento', 'Dónde está'], rows))

model = dict(titulo='Análisis de necesidades y requerimientos de PROBOSQUE', portada=portada, landscape=True, toc=True, pie='Análisis de necesidades y requerimientos · PROBOSQUE', blocks=blocks,
             nec=[dict(n, origen=origen(n['evid'])) for n in NEC], req=[dict(r, regla=origen(r['norma'])) for r in REQ], risk=RISK, hu=HU, roles=ROLES, procesos=PROCESOS, fuentes=FUENTES,
             usadas={k: ', '.join(sorted(v)) for k, v in used.items()})
json.dump(model, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('necesidades', len(NEC), '| req', len(REQ), '| riesgos', len(RISK), '| historias', len(HU), '| pasos', len(PROCESOS), '| evidencia en anexo', len(anexo_ids), '| citas no encontradas', len(bad), bad[:5])
print('MVP RF:', mvp_rf, '| RNF:', mvp_rnf, '| NG:', mvp_ng)
txt = json.dumps(blocks, ensure_ascii=False)
for w in ('entrevista', 'validar con usuarios', 'Product Owner', ' → '):
    print(w, txt.count(w))
