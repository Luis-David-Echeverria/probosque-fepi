# -*- coding: utf-8 -*-
"""Análisis de necesidades de PROBOSQUE, versión que termina en necesidades.
Orden: fuentes, roles, procesos actuales, matriz de problemas, matriz de necesidades (mecanismos por programa y actor)."""
import json, sys, re
S = '/tmp/claude-0/-home-claude/aa0af9f1-a4cc-5d58-a059-ef1d15977a9e/scratchpad/'
sys.path.insert(0, S + 'shared')
from base import EV, LSTD, ubic, check_cite, ids_in, idkey, corto, origen, SRC, ORDER

M4 = json.load(open(S + 'v4/model.json', encoding='utf-8'))
B4 = M4['blocks']; NG = {n['id']: n for n in M4['nec']}
PASO = {(p['prog'], p['n']): p for p in M4['procesos']}

def P(t, **k): return dict(type='p', t=t, **k)
def H1(t, brk=True): return dict(type='h1', t=t, brk=brk)
def H2(t): return dict(type='h2', t=t)
def T(widths, header, rows, **o): return dict(type='table', widths=widths, header=header, rows=rows, opts=o)
def b(t, **k): return dict(t=t, bold=True, **k)
def evs(s): return [x.strip() for x in s.split(',') if x.strip()]

# ------------------------------------------------------------------ matriz de problemas
# (id, NG de donde sale, problema, actores afectados, solución)
PROB = [
 ('P-01', 'NG-01', 'La misma persona y el mismo predio se vuelven a capturar en cada programa y en cada año. La Solicitud Única sirve para varios programas y pide a mano los folios de refrendo de 2023 a 2025. En 2026, 134 de 964 folios beneficiarios aparecen en más de un programa.',
  'Persona solicitante; Delegación Regional Forestal; área responsable del programa', 'Un registro único de personas, predios y solicitudes, con un folio que siga a la persona entre programas y años.'),
 ('P-02', 'NG-02', 'Los requisitos se revisan a mano contra la lista del formato y solo hay cinco días hábiles para completar lo que falte; si no, la solicitud se desecha. En PSAHEM 2026, 79 de las 143 solicitudes no factibles se rechazaron por incumplir requisitos.',
  'Persona solicitante; Delegación Regional Forestal; área responsable; Unidad Jurídica', 'Un expediente por solicitud con la lista de requisitos que le toca según el programa y el control del plazo para completar documentos.'),
 ('P-03', 'NG-03', 'El dictamen técnico depende de la ubicación exacta del predio, y esa información llega de formas distintas: croquis con una coordenada en PSAHEM, shapefile en Manejo Forestal y en Restauración Forestal Integral, y levantamiento en campo en todos.',
  'Delegación Regional Forestal; área responsable del programa; persona solicitante', 'Información geográfica de cada predio en un solo lugar (polígono, coordenadas y capas de referencia), disponible para dictaminar y verificar.'),
 ('P-04', 'NG-04', 'Cada programa califica con su propia tabla de puntos y sus criterios de desempate, y el puntaje decide quién recibe el apoyo cuando no alcanza el presupuesto. Además hay que revisar contra el listado de incumplidos y contra otros apoyos que hacen inelegible a la persona.',
  'Área responsable del programa; Unidad Jurídica; persona solicitante', 'Un medio para dictaminar técnica y jurídicamente con criterios y puntajes uniformes, y para revisar inelegibilidades.'),
 ('P-05', 'NG-05', 'Cada programa tiene un comité que aprueba las listas de beneficiarios, de espera y de no procedentes. Las reglas piden convocatoria con anticipación, quórum y acta firmada, y cada acuerdo afecta a solicitudes concretas.',
  'Comité del programa; área responsable del programa', 'Un medio para convocar y documentar las sesiones (quórum, votos, acuerdos y actas) y ligar cada acuerdo con sus solicitudes.'),
 ('P-06', 'NG-06', 'Hay más solicitudes factibles que presupuesto. En PSAHEM 2026 quedaron 321 solicitudes factibles sin recurso. Lo que se libera por desistimientos o cancelaciones se reasigna desde la lista de espera con acuerdo del comité.',
  'Comité del programa; área responsable del programa; persona solicitante', 'Un control del presupuesto por programa que asigne hasta donde alcance, administre la lista de espera y registre las reasignaciones.'),
 ('P-07', 'NG-07', 'El contrato de adhesión pasa por tres áreas: lo elabora el área responsable, lo valida la Unidad Jurídica y la Delegación recaba la firma. No firmar en diez días hábiles es causa de baja.',
  'Persona beneficiaria; Delegación Regional Forestal; área responsable; Unidad Jurídica', 'Un medio para generar los contratos con los datos ya aprobados y controlar que se firmen dentro del plazo.'),
 ('P-08', 'NG-08', 'Cada programa paga distinto: 70 y 30 por ciento, 50 y 50, pago único hasta 5 hectáreas o varias ministraciones. PSAHEM paga con cheque a través de una fiduciaria y el cheque vencido cancela el apoyo. La solicitud de pago pasa por la Delegación, el área responsable y la Dirección de Administración.',
  'Persona beneficiaria; Delegación Regional Forestal; área responsable; Dirección de Administración; Fiduciaria', 'Un control de pagos que programe las ministraciones de cada apoyo, registre su trámite y su entrega, y diga qué falta pagar y por qué.'),
 ('P-09', 'NG-09', 'Lo que cada persona beneficiaria se compromete a hacer se registra en formatos distintos según el programa, y el pago final depende de un entregable distinto en cada uno: informe final, bitácora o solicitud de auditoría. Las fechas límite también cambian.',
  'Persona beneficiaria; Delegación Regional Forestal; área responsable del programa', 'Un seguimiento de los compromisos de cada persona beneficiaria y de los entregables que presenta.'),
 ('P-10', 'NG-10', 'Las Delegaciones deben visitar todos los predios beneficiados y la segunda ministración depende de la minuta o del documento de verificación firmado, con plazos de entrega distintos por programa.',
  'Delegación Regional Forestal; persona beneficiaria; área responsable del programa', 'Una forma de registrar en campo cada visita de verificación con su evidencia (minuta firmada, superficie, sobrevivencia, fotos y ubicación).'),
 ('P-11', 'NG-11', 'Las reglas prevén suspensión, cancelación, baja y reintegro, y la inclusión en un listado de incumplidos que hace inelegible a la persona. Ese listado tiene 310 registros de 2014 a 2025 con varios formatos de folio.',
  'Comité del programa; Unidad Jurídica; Dirección de Administración; persona beneficiaria', 'Un control de incumplimientos que lleve cada caso hasta su cierre y mantenga un solo listado de incumplidos.'),
 ('P-12', 'NG-12', 'El padrón de beneficiarios y los listados de resultados se arman por separado. En los listados publicados de 2026 encontramos un subtotal mal sumado, un conteo erróneo y folios fuera del patrón.',
  'Área responsable del programa; comité del programa; persona solicitante', 'Un padrón y unos listados de resultados que salgan de los mismos datos, con totales calculados y versión pública.'),
 ('P-13', 'NG-13', 'La solicitud solo se recibe en persona en la Delegación, y los avisos se hacen por teléfono, medios electrónicos, visita domiciliaria o «por cualquier medio». Varios plazos corren desde la notificación, así que importa poder probar cuándo se avisó.',
  'Persona solicitante; persona beneficiaria; Delegación Regional Forestal', 'Un canal para avisar el estado del trámite (faltantes, visita, resultado, cita a firma y pagos) y dejar constancia del aviso.'),
 ('P-14', 'NG-14', 'Las quejas y denuncias pueden entrar por cinco canales distintos, y el comité debe recibirlas, analizarlas y turnarlas al Órgano Interno de Control.',
  'Persona solicitante; comité del programa; Órgano Interno de Control', 'Un registro de quejas y denuncias que reciba por cualquier canal, las turne y permita darles seguimiento.'),
 ('P-15', 'NG-15', 'En el trámite se manejan CURP, identificaciones, cuentas bancarias y la ubicación de los predios. Las reglas someten esos datos a la ley estatal de protección de datos personales y clasifican la información de personas vulnerables ante ilícitos.',
  'Persona solicitante; Delegación Regional Forestal; área responsable; Dirección de Administración', 'Protección de los datos personales, con acceso según el área y la Delegación de cada persona usuaria.'),
 ('P-16', 'NG-16', 'La instancia ejecutora presenta un informe anual al comité y varias instancias auditan los programas. Ninguna de las seis reglas tiene una sección de indicadores.',
  'Instancia ejecutora; comité del programa; Órgano Interno de Control; UIPPE', 'Informes de resultados por programa y la evidencia que piden las auditorías, sacados de los mismos registros.'),
 ('P-17', 'NG-17', 'La planta se entrega con un vale que vence (30 días en Plantaciones, 15 días hábiles en Restauración). Si la planta no se establece, la persona debe reintegrar su valor.',
  'Persona beneficiaria; viveros de PROBOSQUE; Delegación Regional Forestal', 'Un control de la planta entregada como apoyo: vale, vivero, especie, cantidad, plazo de recolección y planta establecida.'),
 ('P-18', 'NG-18', 'El pago del guardabosque depende de un reporte mensual que entrega en la Delegación, con fotos georreferenciadas en zonas estratégicas. No presentar tres reportes en el ejercicio es causa de cancelación o baja.',
  'Guardabosque; Delegación Regional Forestal; Dirección de Protección Forestal', 'Una bitácora de campo para registrar recorridos e incidentes y armar con ella los reportes.'),
 ('P-19', 'NG-19', 'En varios apoyos participa un prestador de servicios técnicos que la persona beneficiaria elige y que es corresponsable. En la certificación FSC participan además una certificadora y un administrador de recursos.',
  'Persona beneficiaria; prestador de servicios técnicos; área responsable del programa', 'Un registro de los prestadores y certificadoras que participan en cada apoyo, con su acreditación vigente.'),
 ('P-20', 'NG-20', 'Algunos pasos dependen de otras instituciones: CONAFOR en los fondos concurrentes de PSAHEM, la Fiduciaria en sus pagos, el Registro Agrario Nacional en las actas y coordenadas, SEMARNAT en las autorizaciones de manejo y la Secretaría de Finanzas en el valor de la planta.',
  'Área responsable del programa; persona beneficiaria; instituciones externas', 'Un registro de los convenios y validaciones externas que afectan a cada apoyo.'),
 ('P-21', 'NG-21', 'Las reglas se modifican cada ejercicio: cambian conceptos, modalidades, montos, superficies, porcentajes, plazos, requisitos y puntajes. La Convocatoria 2026 tiene 28 combinaciones de concepto, modalidad o zona con monto o condición propia.',
  'Comité del programa; área responsable del programa; Unidad de Tecnologías de la Información', 'Poder ajustar cada año las reglas de cada programa sin rehacer lo demás.'),
]
PEV = {p[0]: NG[p[1]]['evid'] for p in PROB}

# ------------------------------------------------------------------ matriz de necesidades
SOL, BEN, DEL = 'Persona solicitante', 'Persona beneficiaria', 'Delegación Regional Forestal'
EJE, JUR, COM, ADM = 'Instancia ejecutora (área responsable del programa)', 'Unidad Jurídica, de Igualdad de Género y Erradicación de la Violencia', 'Comité del programa', 'Dirección de Administración, Finanzas y de Gestión Documental'
# nombres de mecanismo y problema que atiende
MEC = {
 'info': ('Mecanismo de información y acceso al programa', 'P-13, P-21'),
 'pres': ('Mecanismo de presentación e integración de la solicitud', 'P-01, P-02'),
 'resu': ('Mecanismo de conocimiento del resultado', 'P-12, P-13'),
 'firm': ('Mecanismo de formalización del apoyo (contrato y datos bancarios)', 'P-07'),
 'cobr': ('Mecanismo de recepción del pago', 'P-08'),
 'ejec': ('Mecanismo de ejecución de actividades y aviso de término', 'P-09'),
 'plan': ('Mecanismo de entrega y recolección de planta', 'P-17'),
 'rece': ('Mecanismo de recepción, revisión y control de documentación faltante', 'P-02'),
 'turn': ('Mecanismo de integración y turno del expediente', 'P-02'),
 'visi': ('Mecanismo de visita técnica y levantamiento del polígono', 'P-03, P-10'),
 'noti': ('Mecanismo de notificación y cita a firma', 'P-07, P-13'),
 'veri': ('Mecanismo de verificación en campo', 'P-10'),
 'regi': ('Mecanismo de registro, validación y digitalización de expedientes', 'P-01, P-02'),
 'dict': ('Mecanismo de dictaminación técnica y jurídica', 'P-03, P-04'),
 'publ': ('Mecanismo de publicación de resultados', 'P-12'),
 'cont': ('Mecanismo de elaboración y validación del contrato', 'P-07'),
 'tram': ('Mecanismo de trámite de las ministraciones', 'P-08'),
 'fina': ('Mecanismo de resultados finales e informe anual', 'P-12, P-16'),
 'apro': ('Mecanismo de aprobación y asignación de apoyos', 'P-05, P-06'),
 'pago': ('Mecanismo de emisión y entrega del pago', 'P-08'),
 'incu': ('Mecanismo de atención de incumplimientos y reintegro', 'P-11'),
}
# programa: (prefijo, nombre, clave de pasos, [(código, actor, mecanismo o (nombre, problemas), pasos)])
C2 = ('CONV', 2)
PROG = [
 ('PSA', 'Pago por Servicios Ambientales Hidrológicos (PSAHEM)', 'PSAH', [
  ('S', SOL, 'info', [1, C2]), ('S', SOL, 'pres', [2]), ('S', SOL, 'resu', [10]),
  ('S', BEN, ('Mecanismo de definición de actividades y firma del contrato', 'P-07, P-09'), [13, 14]), ('S', BEN, 'cobr', [19]),
  ('S', BEN, ('Mecanismo de ejecución, comprobación e informe final', 'P-09'), [20, 22]),
  ('D', DEL, 'rece', [3]), ('D', DEL, 'turn', [4]), ('D', DEL, 'visi', [5]),
  ('D', DEL, ('Mecanismo de notificación y entrega del pago', 'P-08, P-13'), [18]), ('D', DEL, ('Mecanismo de acompañamiento técnico y verificación en campo', 'P-10'), [21, 23]),
  ('E', EJE, 'regi', [6]), ('E', EJE, 'dict', [7, 8]), ('E', EJE, 'cont', [11, 12]), ('E', EJE, 'tram', [15, 24]), ('E', EJE, 'fina', [26, 28]),
  ('C', 'Comité Técnico del FIPASAHEM', 'apro', [9]), ('A', 'Secretaría Técnica del Comité, Dirección de Administración y Fiduciaria', ('Mecanismo de pago a través de la Fiduciaria', 'P-08, P-20'), [16, 17, 25]),
  ('C', 'Comité Técnico del FIPASAHEM y Unidad Jurídica', 'incu', [27])]),
 ('RHF', 'Restauración Hidrológico-Forestal', 'REST', [
  ('S', SOL, 'info', [1, C2]), ('S', SOL, 'pres', [2]),
  ('T', 'Promovente o técnico contratado', ('Mecanismo de elaboración del Proyecto Técnico de Restauración Forestal Integral', 'P-03, P-19'), [('PTRFI', 1), ('PTRFI', 2), ('PTRFI', 3), ('PTRFI', 4), ('PTRFI', 5)]),
  ('S', SOL, ('Mecanismo de entrega del proyecto técnico', 'P-02, P-03'), [('PTRFI', 6)]),
  ('S', SOL, 'resu', [10]), ('S', BEN, ('Mecanismo de ajuste del proyecto técnico a la superficie asignada', 'P-03, P-09'), [11]),
  ('S', BEN, 'plan', [12]), ('S', BEN, 'firm', [14]), ('S', BEN, 'ejec', [17, 18]),
  ('D', DEL, 'rece', [3]), ('D', DEL, 'turn', [4]), ('D', DEL, 'visi', [5]), ('D', DEL, 'veri', [19]),
  ('E', EJE, 'regi', [6]), ('E', EJE, 'dict', [8]), ('J', JUR, ('Mecanismo de dictaminación legal y revisión de incumplidos', 'P-04, P-11'), [7]),
  ('E', EJE, 'cont', [13]), ('E', EJE, 'tram', [15, 20]), ('E', EJE, ('Mecanismo de resultados finales, padrón e informe anual', 'P-12, P-16'), [22, 24]),
  ('C', 'Comité de Admisión y Seguimiento', 'apro', [9]), ('A', ADM, 'pago', [16, 21]), ('C', 'Comité, Unidad Jurídica y persona beneficiaria', 'incu', [23])]),
 ('CC', 'Capturando Carbono', 'CC', [
  ('S', SOL, 'info', [1, C2]), ('S', SOL, 'pres', [2]), ('S', SOL, 'resu', [11]), ('S', BEN, 'firm', [14]), ('S', BEN, 'ejec', [17]),
  ('D', DEL, 'rece', [3]), ('D', DEL, 'turn', [4]), ('D', DEL, 'visi', [5]), ('D', DEL, ('Mecanismo de verificación en campo e informe final de actividades', 'P-09, P-10'), [18]),
  ('E', EJE, 'regi', [6]), ('J', JUR, ('Mecanismo de dictaminación legal y revisión de incumplidos', 'P-04, P-11'), [7]), ('E', EJE, ('Mecanismo de dictaminación técnica', 'P-03, P-04'), [8]),
  ('E', EJE, 'cont', [12, 13]), ('E', EJE, 'tram', [15, 19]), ('E', EJE, 'fina', [21, 23]),
  ('C', 'Comité de Admisión y Seguimiento del Programa', 'apro', [9, 10]), ('A', ADM, 'pago', [16, 20]), ('C', 'Comité, Unidad Jurídica y persona beneficiaria', 'incu', [22])]),
 ('PS', 'Plantaciones Sustentables', 'PLAN', [
  ('S', SOL, 'info', [1, C2]), ('S', SOL, 'pres', [2]), ('S', SOL, 'resu', [9, 10]), ('S', BEN, 'firm', [13]), ('S', BEN, 'plan', [14, 17]), ('S', BEN, 'ejec', [18, 19]),
  ('D', DEL, 'rece', [3]), ('D', DEL, 'turn', [4]), ('D', DEL, 'visi', [5]), ('D', DEL, 'noti', [11]), ('D', DEL, 'veri', [20]),
  ('E', EJE, 'regi', [6]), ('E', EJE, 'dict', [7]), ('E', EJE, 'cont', [12]), ('E', EJE, 'tram', [15, 21]), ('E', EJE, 'fina', [23, 25]),
  ('C', 'Comité de Admisión y Seguimiento', 'apro', [8]), ('A', ADM, 'pago', [16, 22]), ('C', 'Persona beneficiaria, Unidad Jurídica y Comité', 'incu', [24])]),
 ('MFS', 'Manejo Forestal Sustentable', 'MFS', [
  ('S', SOL, 'info', [1, C2]), ('S', SOL, 'pres', [2, 3]), ('S', SOL, 'resu', [12]), ('S', BEN, 'firm', [14]),
  ('S', BEN, ('Mecanismo de contratación del prestador de servicios técnicos y de la certificadora', 'P-19'), [15]),
  ('T', 'Prestador de servicios técnicos o asesor técnico', ('Mecanismo de elaboración del estudio y trámite de autorización o auditoría', 'P-19, P-20'), [18]),
  ('S', BEN, ('Mecanismo de presentación del entregable y graduación', 'P-09'), [19, 22]),
  ('D', DEL, 'rece', [4]), ('D', DEL, 'turn', [5]), ('D', DEL, 'visi', [6]), ('D', DEL, ('Mecanismo de seguimiento y supervisión', 'P-10'), [21]),
  ('E', EJE, 'regi', [7]), ('E', EJE, 'dict', [8, 10]), ('J', JUR, ('Mecanismo de dictaminación jurídica y revisión de incumplidos', 'P-04, P-11'), [9]),
  ('E', EJE, 'cont', [13]), ('E', EJE, 'tram', [16, 20]), ('E', EJE, ('Mecanismo de informe anual', 'P-16'), [24]),
  ('C', 'Comité del programa', ('Mecanismo de aprobación, asignación y publicación de resultados', 'P-05, P-06, P-12'), [11]), ('A', ADM, 'pago', [17]), ('C', 'Comité, Unidad Jurídica y Dirección de Administración', 'incu', [23])]),
 ('PEG', 'Programa Estatal de Guardabosques', 'PEG', [
  ('N', 'Asamblea y órgano de representación del núcleo agrario', ('Mecanismo de designación del guardabosque e integración de la solicitud', 'P-01, P-02'), [2, 3]),
  ('N', 'Núcleo agrario y persona propuesta', ('Mecanismo de registro presencial de la solicitud', 'P-02, P-13'), [1, 4]),
  ('N', 'Órgano de representación del núcleo agrario', ('Mecanismo de ratificación anual del guardabosque', 'P-01'), [34]),
  ('G', 'Guardabosque', 'firm', [14, 15]), ('G', 'Guardabosque', ('Mecanismo de capacitación y acreditación', 'P-09'), [16]),
  ('G', 'Guardabosque', ('Mecanismo de vigilancia en campo', 'P-18'), [17]), ('G', 'Guardabosque', ('Mecanismo de reporte mensual de actividades', 'P-09, P-18'), [18]),
  ('G', 'Guardabosque', ('Mecanismo de rendición de cuentas a su núcleo agrario', 'P-09'), [30]), ('G', 'Guardabosque', ('Mecanismo de reintegro', 'P-11'), [28]),
  ('D', DEL, ('Mecanismo de recepción e integración de la documentación', 'P-02'), [5]), ('D', DEL, ('Mecanismo de acuse de recibo del depósito', 'P-08'), [22]),
  ('E', 'Instancia ejecutora', ('Mecanismo de registro de expedientes y notificación de faltantes', 'P-02, P-13'), [6, 7]),
  ('J', JUR, ('Mecanismo de dictaminación de la documentación legal', 'P-04'), [8]),
  ('E', 'Instancia ejecutora', ('Mecanismo de listado preliminar, padrón y publicación de resultados', 'P-04, P-12'), [9, 12, 13]),
  ('C', 'Comité de Admisión y Seguimiento (CASPEG)', 'apro', [10, 11]),
  ('E', 'Dirección de Protección Forestal e Instancia ejecutora', ('Mecanismo de evaluación de reportes y solicitud del pago', 'P-08, P-18'), [19, 20]),
  ('A', ADM, 'pago', [21]),
  ('E', 'Instancia ejecutora y CASPEG', ('Mecanismo de suspensión, cancelación y sustitución del guardabosque', 'P-11'), [23, 24, 25, 26]),
  ('J', 'Instancia ejecutora y Unidad Jurídica', ('Mecanismo de requerimiento de reintegro', 'P-11'), [27]),
  ('E', 'Instancia ejecutora y CASPEG', ('Mecanismo de seguimiento, cierre e informe anual', 'P-16'), [29, 31, 32, 33])]),
]
# necesidades transversales: salen de lo que las reglas dicen para todos los programas
TRANS = [
 ('Comité del programa', 'Mecanismo de sesiones y acuerdos del comité', 'P-05', 'NG-05'),
 ('Persona solicitante y comité del programa', 'Mecanismo de quejas y denuncias', 'P-14', 'NG-14'),
 ('Todas las áreas que manejan expedientes', 'Mecanismo de protección de datos personales', 'P-15', 'NG-15'),
 ('Instancia ejecutora y órganos de control', 'Mecanismo de informes y auditoría', 'P-16', 'NG-16'),
 ('Área responsable del programa', 'Mecanismo de registro de prestadores de servicios técnicos y certificadoras', 'P-19', 'NG-19'),
 ('Área responsable del programa', 'Mecanismo de coordinación con instituciones externas', 'P-20', 'NG-20'),
 ('Comité y área responsable del programa', 'Mecanismo de actualización anual de las reglas', 'P-21', 'NG-21'),
]

def origen_pasos(pasos):
    ids, extra = [], []
    for p in pasos:
        e = evs(p['evid'])
        if e: ids += [i for i in e if i not in ids]
        else: extra.append(p['fuente'])
    out = origen(ids) if ids else ''
    return '\n'.join([x for x in [out] + extra if x])

NEC = []   # dict(id, prog, actor, nombre, desc, prob, origen, ids)
for pref, pname, key, items in PROG:
    cnt = {}
    for code, actor, mec, steps in items:
        cnt[code] = cnt.get(code, 0) + 1
        nombre, prob = MEC[mec] if isinstance(mec, str) else mec
        pasos = [PASO[s] if isinstance(s, tuple) else PASO[(key, s)] for s in steps]
        desc = ' '.join(('' if p['resp'].startswith('No se especifica') else p['resp'].rstrip('.') + ': ') + p['act'].rstrip('.') + '.' for p in pasos)
        ids = [i for p in pasos for i in evs(p['evid'])]
        NEC.append(dict(id=f'{pref}-{code}{cnt[code]}', prog=pname, actor=actor, nombre=nombre, desc=desc, prob=prob, origen=origen_pasos(pasos), ids=ids))
for k, (actor, nombre, prob, ng) in enumerate(TRANS, 1):
    NEC.append(dict(id=f'TR-{k}', prog='Necesidades comunes a todos los programas', actor=actor, nombre=nombre, desc=NG[ng]['porque'], prob=prob, origen=origen(NG[ng]['evid']), ids=NG[ng]['evid']))

# ------------------------------------------------------------------ documento
blocks = []; add = blocks.append
add(H2('Lo que encontramos'))
add(dict(B4[1]))
add(dict(type='pagebreak')); add(dict(type='toc'))

add(H1('1. Cómo trabajamos'))
add(P('Leímos completos los documentos oficiales y sacamos cada regla que dice quién hace qué, con la frase textual, el numeral y la página de la Gaceta. Después comprobamos con un programa que cada frase aparece tal cual en el PDF.'))
add(P('Con esa base seguimos cuatro pasos. Primero identificamos los roles que nombran los documentos. Después reconstruimos cómo se hace hoy cada trámite, paso por paso. De ahí sacamos los problemas: lo que hoy se resuelve a mano, se repite o depende de avisos y plazos que nadie controla. Al final escribimos las necesidades, que son los mecanismos que cada actor ocupa en cada programa para que esos problemas se atiendan.'))
add(T([2736] * 5, ['Fuente', 'Evidencia', 'Proceso actual', 'Problema', 'Necesidad'], [[
 'Reglas de Operación, convocatorias, Manual General de Organización, formatos y listados oficiales', 'Frase textual con numeral y página, por ejemplo PSAH-110',
 'Quién hace cada paso hoy, según las reglas (sección 4)', 'Qué se complica, a quién afecta y cómo se resolvería (P-01 a P-21)', 'El mecanismo que ocupa cada actor en cada programa (por ejemplo CC-S1)']], zebra=False))
add(P('Para seguir el rastro de cualquier cosa: cada necesidad dice qué problema atiende y de qué numerales sale, cada problema dice en qué evidencias se basa, y cada clave de evidencia tiene en el Anexo A su frase textual y su página.'))
add(H2('1.1 Claves que usamos'))
t9 = json.loads(json.dumps(B4[9])); t9['rows'] = [r for r in t9['rows'] if not (r[0]['t'].startswith('ROL, NG') or r[0]['t'].startswith('MEC'))]
t9['rows'].append([b('OBS'), 'Observaciones nuestras con cita', 'OBS-001: la tabla de puntaje de PSAHEM pasa del criterio 9 al 12'])
t9['rows'].append([b('ROL, P'), 'Rol y problema', 'P-08: cada programa paga distinto'])
t9['rows'].append([b('PSA, RHF, CC, PS, MFS, PEG, TR'), 'Necesidad. El prefijo es el programa y la letra es el actor: S solicitante o beneficiaria, D Delegación, E instancia ejecutora, J Unidad Jurídica, C comité, A Administración, T técnico, N núcleo agrario y G guardabosque. TR son las comunes a todos los programas.', 'CC-S1: mecanismo de información y acceso a Capturando Carbono'])
add(t9)

def limpia(bk):
    s = json.dumps(bk, ensure_ascii=False)
    s = re.sub(r' Queda como riesgo R-\d+\.', '', s); s = re.sub(r' \(riesgo R-\d+\)', '', s)
    return json.loads(s)
def renum(bk, a, bnew):
    bk = limpia(bk)
    if bk.get('type') in ('h1', 'h2'): bk['t'] = re.sub(r'^' + str(a) + r'(\.| )', lambda m_: str(bnew) + m_.group(1), bk['t'], count=1) if bk['type'] == 'h1' else re.sub(r'^' + str(a) + r'\.', str(bnew) + '.', bk['t'], count=1)
    return bk
for i in range(10, 20): add(renum(B4[i], 2, 2))
for i in range(23, 26): add(renum(B4[i], 4, 3))
for i in range(26, 47): add(renum(B4[i], 5, 4))
for x in blocks:
    if x.get('type') == 'h1' and x['t'].startswith('4. Procesos'): x['t'] = '4. Cómo se hace hoy: procesos por programa'

# 5 problemas
add(H1('5. Matriz de problemas'))
add(P('De los procesos de la sección anterior sacamos los problemas. Cada uno dice qué se complica hoy según los documentos, a qué actores afecta y cómo se resolvería. El origen son las evidencias en las que nos basamos.'))
add(P('Son problemas del trámite tal como lo describen las reglas y los listados publicados. Cuando decimos que algo se hace a mano o por separado es porque el documento lo describe así, con formatos en papel, oficios y listados sueltos. Los documentos no describen los sistemas internos que PROBOSQUE pudiera tener.'))
add(T([700, 3900, 2200, 2900, 3980], ['ID', 'Problema', 'Actor al que afecta', 'Solución', 'Origen'],
      [[b(p[0]), p[2], p[3].replace('; ', '\n'), p[4], origen(PEV[p[0]])] for p in PROB], small=[4], split=True))

# 6 necesidades
add(H1('6. Matriz de necesidades'))
add(P('Cada necesidad es un mecanismo que un actor ocupa en un programa. La descripción dice cómo funciona hoy ese mecanismo según las reglas, con sus plazos, montos y documentos. La columna de problema dice cuál de los problemas de la sección 5 atiende, y el origen da el documento y los numerales que lo justifican.'))
add(P('El identificador se lee así: el prefijo es el programa y la letra es el actor. CC-S1 es la primera necesidad de la persona solicitante en Capturando Carbono, y PSA-D3 es la tercera de la Delegación en PSAHEM.'))
add(P('Las necesidades se repiten de un programa a otro porque el trámite es parecido, pero las condiciones no son las mismas: cambian los plazos, los porcentajes de pago, los formatos y quién interviene. Por eso las escribimos por programa.'))
W = [900, 1700, 2200, 4700, 900, 3280]; HD = ['ID', 'Actor', 'Necesidad', 'Descripción procedimental', 'Problema que atiende', 'Origen / documento que lo justifica']
k = 0
for pname in [p[1] for p in PROG] + ['Necesidades comunes a todos los programas']:
    k += 1; rows = [n for n in NEC if n['prog'] == pname]
    add(H2(f'6.{k} {pname}'))
    if pname.startswith('Necesidades comunes'): add(P('Estas no pertenecen a un paso de un programa. Salen de lo que las seis reglas piden por igual.'))
    add(T(W, HD, [[b(n['id']), b(n['actor']), n['nombre'], n['desc'], n['prob'].replace(', ', '\n'), n['origen']] for n in rows], small=[5], split=True))
add(H2(f'6.{k + 1} Qué necesidades atienden cada problema'))
add(P('Esta tabla es la de la sección 5 vista al revés. Sirve para comprobar que ningún problema se quedó sin necesidad.'))
def por_prob(pid): return [n['id'] for n in NEC if pid in [x.strip() for x in n['prob'].split(',')]]
add(T([900, 5000, 7780], ['Problema', 'Solución', 'Necesidades que lo atienden'], [[b(p[0]), p[4], ', '.join(por_prob(p[0]))] for p in PROB]))

# referencias y anexo
add(H1(f'7. Referencias'))
for i in range(98, 132): add(dict(B4[i]))
text = json.dumps(blocks, ensure_ascii=False)
ids = sorted(set(ids_in(text)), key=idkey)
miss = [i for i in ids if i not in EV]; bad = [i for i in ids if i in EV and not check_cite(i)]
add(H1('Anexo A. Evidencia citada'))
add(P('Aquí está cada clave citada en el documento, con la frase tal como aparece en la fuente y dónde encontrarla. Las páginas son las de la Gaceta. Solo corregimos espacios que se descomponen al copiar del PDF.'))
grupos = {}
for i in ids:
    if i not in EV: continue
    g = 'Listados de resultados y cálculos nuestros' if (i in LSTD or i.startswith(('LST', 'OBS'))) else corto(EV[i])
    grupos.setdefault(g, []).append(i)
orden = [SRC[k_][0] for k_ in ORDER] + ['Listados de resultados y cálculos nuestros']
for g in sorted(grupos, key=lambda x: orden.index(x) if x in orden else 99):
    add(H2(g))
    add(T([1100, 8600, 3980], ['Clave', 'Texto de la fuente', 'Dónde está'],
          [[b(i), (EV[i]['hecho'] if (i in LSTD or not EV[i]['cita']) else '«' + EV[i]['cita'] + '»'), ubic(EV[i])] for i in grupos[g]], small=[2], split=True))

model = dict(titulo='Análisis de necesidades de PROBOSQUE', landscape=True, toc=True, pie='Análisis de necesidades · PROBOSQUE',
 portada=['Formulación y Evaluación de Proyectos Informáticos. Programas de apoyo forestal del Estado de México, con fuentes oficiales de 2026.',
  'Este documento analiza quién hace cada cosa en los seis programas de apoyo de la Protectora de Bosques del Estado de México (PROBOSQUE), qué problemas tiene hoy cada trámite y qué necesita cada actor para cumplir con lo que le piden las reglas.',
  M4['portada'][2],
  'El análisis es documental. Todo sale de las Reglas de Operación y convocatorias de 2026, el Manual General de Organización, los formatos de Solicitud Única y los listados de resultados que publica PROBOSQUE. Cuando un documento no dice algo lo señalamos en vez de suponerlo.'],
 blocks=blocks, nec=NEC, prob=[dict(id=p[0], problema=p[2], actor=p[3], solucion=p[4], origen=origen(PEV[p[0]])) for p in PROB])
json.dump(model, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False)
usados = {(p['prog'], p['n']) for p in M4['procesos']} - {(s if isinstance(s, tuple) else (key, s)) for _, _, key, items in PROG for it in items for s in it[3]}
print('necesidades', len(NEC), '| problemas', len(PROB), '| evidencias citadas', len(ids), '| inexistentes', miss, '| cita no encontrada', bad)
print('problemas sin necesidad:', [p[0] for p in PROB if not por_prob(p[0])])
print('pasos de proceso sin necesidad:', sorted(usados))
sob = re.findall(r'NG-\d+|RF-\d+|RNF-\d+|HU-\d+|R-\d\d|MVP|sprint|requerimiento[s]? (?:funcional|no funcional)|versión anterior|corregimos de', text)
print('restos de lo que se quitó:', sorted(set(sob)))
