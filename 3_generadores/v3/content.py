# -*- coding: utf-8 -*-
"""Propuesta acotada: ventanilla digital para la Solicitud Única.
Genera model.json. Toda clave de evidencia citada se busca en la matriz y su cita se coteja contra el PDF."""
import json, re, sys, os, glob, subprocess, unicodedata
from openpyxl import load_workbook

A = '/mnt/user-data/attachments/aa0af9f1-a4cc-5d58-a059-ef1d15977a9e/'
XLSX = A + '6cd83c60-PROBOSQUE_matriz_trazabilidad.xlsx'
SRC = {
 'CONV26': ('Convocatoria 2026', 'e0994fb5-Convocatoria2026.pdf'),
 'PSAH26': ('Reglas PSAHEM 2026', 'c5ee3387-ROServiciosAmbHidrologicos2026.pdf'),
 'PLAN26': ('Reglas Plantaciones 2026', '593dbe8e-ROPlantacionesSustentables2026.pdf'),
 'MFS26': ('Reglas MFS 2026', '1d0d552d-ROManejoFtalSustentable2026.pdf'),
 'CC26': ('Reglas Capturando Carbono 2026', '2b7c0b4f-ROCapturandoCarbono2026.pdf'),
 'PEG26R': ('Reglas Guardabosques 2026', '2b8458e7-ReglasOperacionGuardabosques202603.pdf'),
 'MGO25': ('Manual General de Organización', '6f2c3883-dic161d.pdf'),
 'F501A': ('Formato FO-PB-501A', '10d44491-FO-PB-501ASolicitudUnica2026-3.docx'),
 'F501B': ('Formato FO-PB-501B', 'ab098fa4-FO-PB-501BSolicitudUnica2026-3.docx'),
}

# ---------- Datos contados en los listados (recontados contra los PDF el 10/11/2026)
LST = {
 'LST-001': ('PSAHEM 2026: 269 personas beneficiarias, 52,539.23 ha y $148,901,391.00 asignados.', 'Listado de Personas Beneficiarias PSAHEM 2026, renglón TOTAL GENERAL (ListPersBeneficiariasPasahem202606.pdf)'),
 'LST-002': ('PSAHEM 2026: 321 solicitudes factibles se quedaron sin recurso (32,319.00 ha; $74,715,600.00).', 'Listado de Solicitudes Factibles sin Recursos PSAHEM 2026, renglón TOTAL GENERAL (ListSoliciFactSinRecPasahem202606.pdf)'),
 'LST-003': ('PSAHEM 2026: 143 solicitudes no factibles. En 79 el motivo empieza con «por incumplimiento» de requisitos del numeral 8.1.1.2 (la fracción VII se cita 53 veces y la VI más de 20). Las otras 64 son 42 por criterios de selección y 22 por inelegibilidad.', 'Listado de Solicitudes No Factibles PSAHEM 2026, columna de motivo (ListSolNoFactPasahem202606.pdf)'),
 'LST-005': ('En el listado de no factibles de Restauración Forestal Integral modalidad uno, el subtotal de Toluca dice 10 registros y la lista tiene 11; el total dice 38 y hay 39 folios.', 'ListSolNoFact-RestFtalIntegral-ModaUno202607.pdf, p. 1 y renglón TOTAL'),
 'LST-016': ('Guardabosques 2026: 35 núcleos agrarios beneficiarios, $25,550.00 cada uno, $894,250.00 en total.', 'Listado de Personas Beneficiarias Guardabosques 2026, renglón TOTAL (ListPersBenefGuardabosques202609.pdf)'),
 'LST-017': ('En el listado de Guardabosques el subtotal de Naucalpan dice $25,500.00 y su único registro es de $25,550.00.', 'ListPersBenefGuardabosques202609.pdf, p. 1, subtotal Naucalpan'),
 'LST-020': ('Los 14 listados de personas beneficiarias 2026 suman 964 folios distintos; 134 aparecen en más de un programa.', 'Cruce de folios hecho por el equipo sobre los listados FO-PB-516 de 2026'),
 'LST-021': ('Los folios siguen el patrón PB + dos dígitos del año + dos dígitos de la delegación + consecutivo. En el listado de PSAHEM las 269 claves de delegación coinciden.', 'Cruce de folios hecho por el equipo sobre los listados FO-PB-516 de 2026'),
}

# ---------- Evidencia
wb = load_workbook(XLSX, read_only=True)
EV = {}
for r in list(wb['Evidencia'].iter_rows(values_only=True))[1:]:
    EV[r[0]] = dict(id=r[0], src=r[1], actor=r[3], hecho=r[4], cita=r[5] or '', numeral=r[6] or '', gaceta=r[7], pdf=r[8])


def origen(ids):
    """Origen específico: documento, numeral y página de Gaceta, con la clave de evidencia."""
    out = []; seen = {}
    for i in ids:
        if i.startswith('LST-'):
            key = LST[i][1].split(',')[0].split(' (')[0]
        else:
            e = EV[i]; num = e['numeral'].replace('VII. Objetivo y funciones: ', '')
            num = re.sub(r' \(Toluca,.*?bloque común\)', '', num)
            key = f"{SRC[e['src']][0]}, {num}" + (f", Gaceta p. {e['gaceta']}" if e['gaceta'] else '')
        seen.setdefault(key, []).append(i)
    return '\n'.join(f"{k} ({', '.join(v)})" for k, v in seen.items())

def P(t): return dict(type='p', t=t)
def H1(t, brk=False): return dict(type='h1', t=t, brk=brk)
def H2(t): return dict(type='h2', t=t)
def B(items): return dict(type='bullets', items=items)
def T(widths, header, rows, **o): return dict(type='table', widths=widths, header=header, rows=rows, opts=o)
def b(t): return dict(t=t, bold=True)
PRI = {'Alta': '9B2C2C', 'Media': '8A6D1F'}
def pri(x): return dict(t=x, bold=True, color=PRI[x])
LVL = {'Alto': 'F4C7C3', 'Medio': 'FFF2B3', 'Bajo': 'D9EAD3'}

blocks = []
add = blocks.append

# ============ 1
add(H1('1. De qué trata', brk=False))
add(P('PROBOSQUE recibe cada año las solicitudes de sus programas de apoyo forestal en sus nueve Delegaciones Regionales Forestales (MGO-186). Quien quiere participar tiene que ir a la Delegación que le toca según el municipio donde está su predio y entregar ahí la Solicitud Única con sus documentos. Si le falta alguno, tiene cinco días hábiles para llevarlo. Si no lo lleva, la solicitud se desecha (CONV-076, CONV-085, CONV-087).'))
add(P('Revisamos los listados de resultados de 2026 y encontramos que en PSAHEM, 79 de las 143 solicitudes que quedaron como no factibles se rechazaron por no cumplir requisitos. Casi siempre fueron documentos del predio o de quién representa al ejido (LST-003).'))
add(P('Proponemos una aplicación web para la ventanilla de las Delegaciones. Sirve para registrar la solicitud, saber qué documentos le tocan a cada caso y cuáles faltan, llevar la cuenta de los cinco días y entregar un comprobante con folio. Con ese folio, la persona solicitante puede consultar cómo va su trámite.'))
add(P('El proyecto se queda en la ventanilla. El dictamen, el comité y los pagos también los analizamos, pero los dejamos fuera para que sea algo que sí se pueda terminar.'))

# ============ 2
add(H1('2. De dónde sale la información'))
add(P('Lo que decimos sobre cómo trabaja PROBOSQUE viene de documentos oficiales: la Convocatoria 2026 y las Reglas de Operación publicadas en la Gaceta del Gobierno, el Manual General de Organización, los formatos de Solicitud Única y los listados de resultados que PROBOSQUE publica en su portal. No usamos notas de prensa ni entrevistas: el análisis es documental y trabaja solo con lo que está publicado. Cuando un documento no dice algo, lo señalamos y no lo suponemos.'))
add(P('Cada dato lleva una clave entre paréntesis, por ejemplo CONV-085. En el anexo está la frase tal como aparece en el documento y la página. Las claves que empiezan con LST son conteos que hicimos nosotros sobre los listados publicados.'))
add(T([1300, 4760, 3300], ['Clave', 'Documento', 'Publicación'], [
 [b('CONV'), 'Convocatoria 2026 para PSAHEM, Restauración Hidrológico-Forestal, Capturando Carbono, Plantaciones Sustentables y Manejo Forestal Sustentable', 'Gaceta del Gobierno, 27 de enero de 2026, pp. 11-22'],
 [b('PSAH'), 'Reglas de Operación 2026 del Programa Pago por Servicios Ambientales Hidrológicos del Estado de México (PSAHEM)', 'Misma Gaceta, pp. 23-43'],
 [b('CC, PLAN, MFS'), 'Reglas de Operación 2026 de Capturando Carbono, Plantaciones Sustentables y Manejo Forestal Sustentable', 'Misma Gaceta, pp. 63-129'],
 [b('PEGR'), 'Reglas de Operación del Programa Estatal de Guardabosques', 'Gaceta del Gobierno, 23 de marzo de 2026, pp. 3-16'],
 [b('MGO'), 'Manual General de Organización de PROBOSQUE', 'Gaceta del Gobierno, 16 de diciembre de 2025, pp. 18-55'],
 [b('FORM'), 'Formatos de Solicitud Única FO-PB-501A y FO-PB-501B', 'PROBOSQUE, revisión del 29 de enero de 2026'],
 [b('LST'), 'Listados de resultados de la Convocatoria 2026 (beneficiarios, factibles sin recurso y no factibles)', 'Portal de convocatorias de PROBOSQUE'],
]))

# ============ 3
add(H1('3. Cómo se recibe hoy una solicitud'))
add(P('Estos son los pasos de la recepción según la Base CUARTA de la convocatoria y el formato de Solicitud Única. Son iguales para los cinco programas de la convocatoria.'))
add(T([450, 4710, 2200, 2000], ['#', 'Qué pasa', 'Quién', 'Evidencia'], [
 ['1', 'Consigue el formato de solicitud en la Delegación o en la página de PROBOSQUE y junta los documentos que piden las reglas del programa.', b('Persona interesada'), 'CONV-075, CONV-029'],
 ['2', 'Entrega la solicitud en la oficina receptora de la Delegación que corresponde al municipio del predio, de lunes a viernes de 9:00 a 17:00. No se recibe en oficinas centrales ni en otra Delegación. En 2026 la recepción cerró el 27 de marzo.', b('Persona solicitante'), 'CONV-076, CONV-078, CONV-079, CONV-091'],
 ['3', 'Revisa los documentos contra la lista que viene en el formato, marcando con una X los que se entregan, y anota observaciones. El formato general tiene 11 documentos; los primeros 8 aplican a todos los programas. Manejo Forestal Sustentable usa su propio formato.', b('Oficina receptora de la Delegación'), 'FORM-009, FORM-015, FORM-016'],
 ['4', 'Si la solicitud cumple con todo, entrega un comprobante de recepción con el nombre y la firma de quien recibe. El comprobante lleva el folio y la fecha y lugar de la visita técnica de campo.', b('Oficina receptora de la Delegación'), 'CONV-083, FORM-008'],
 ['5', 'Si falta documentación, la Delegación lo informa y la persona tiene cinco días hábiles desde la recepción para completarla, sin pasarse de la fecha de cierre. Si no la completa, la solicitud se tiene por desechada.', b('Delegación y persona solicitante'), 'CONV-084, CONV-085, CONV-086, CONV-087'],
 ['6', 'La Delegación responde por que el expediente esté bien integrado y lo turna al área ejecutora. En PSAHEM, esa área lo revisa, registra y digitaliza.', b('Delegación; Dirección de Restauración y Fomento Forestal'), 'CONV-077, PSAH-051, PSAH-144'],
], center=[0], small=[3]))
add(P('Después vienen la evaluación en campo, el dictamen técnico y jurídico y la aprobación del comité. En PSAHEM y Capturando Carbono la evaluación puede durar hasta el último día hábil de junio y la aprobación hasta el último día hábil de julio, con fallo inapelable (CONV-092, CONV-094). Una solicitud entregada en marzo puede tardar hasta cuatro meses en tener respuesta.'))

# ============ 4
add(H1('4. El problema'))
add(P('El trámite depende de que la persona llegue a la ventanilla con todos los documentos correctos, y los documentos no son los mismos para todos. Cambian según el programa, según si quien solicita es una persona física, una sociedad o un núcleo agrario, y según si es la primera vez o un refrendo (FORM-009, PSAH-058, PSAH-059, PSAH-063, FORM-012).'))
add(P('Lo que sí podemos medir es cuántas solicitudes terminan rechazadas por requisitos. Usamos PSAHEM porque su listado de no factibles trae el motivo de cada rechazo con el numeral de las reglas, y eso permite contarlos. En 2026 hubo 733 solicitudes entre los tres listados publicados: 269 beneficiarias, 321 factibles que se quedaron sin recurso y 143 no factibles. De las 143 no factibles, 79 se rechazaron por incumplir requisitos del numeral 8.1.1.2 de las reglas. La fracción más citada es la VII, que son las actas de asamblea y los documentos de representación de los núcleos agrarios; aparece 53 veces. Le sigue la VI, que es acreditar la propiedad o posesión del predio (LST-001, LST-002, LST-003).'))
add(P('Esas 79 solicitudes tienen folio, o sea que se recibieron en ventanilla y el problema con sus documentos salió después, en la revisión. Esa revisión se hace al cierre de la convocatoria (CONV-092), cuando ya no hay forma de completar nada.'))
add(P('Hay dos cosas que los documentos no dicen. Una es cuántas solicitudes se desecharon en la propia ventanilla por no completar a tiempo, porque eso no se publica. La otra es si a esas 79 personas se les avisó del faltante dentro de los cinco días.'))
add(H2('4.1 Árbol de problemas'))
add(P('Lo armamos solo con cosas que están en las fuentes. Las causas son condiciones documentadas del trámite. Que expliquen los rechazos es la lectura que hacemos nosotros.'))
add(T([1700, 7660], ['Nivel', 'Qué encontramos'], [
 [b('Efectos'), 'La solicitud incompleta se desecha (CONV-087).\nEn PSAHEM 2026, 79 de 143 solicitudes no factibles fueron por requisitos (LST-003).\nEl resultado se publica meses después y el fallo es inapelable (CONV-094, CONV-124).\nPROBOSQUE no reembolsa lo que la persona gastó en participar si no se aprueba (CONV-090).'],
 [dict(t='Problema', bold=True, fill='CFE3D6'), dict(t='Hay solicitudes que se reciben en ventanilla con documentos incompletos o que no cumplen, y terminan desechadas o como no factibles.', bold=True, fill='CFE3D6')],
 [b('Causas'), 'Los documentos que se piden cambian según el programa, el tipo de persona y si es refrendo (FORM-009, PSAH-058, PSAH-059, PSAH-063, FORM-012).\nLa revisión en ventanilla se hace marcando con X la lista que trae el formato (FORM-009, FORM-015).\nEl plazo para completar es de cinco días hábiles y no puede pasar del cierre (CONV-085, CONV-086).\nLa solicitud solo se entrega en persona, en la Delegación del municipio y en horario de oficina (CONV-076, CONV-079).\nAlgunos documentos dependen de un tercero: las actas de asamblea deben estar inscritas o en trámite ante el Registro Agrario Nacional (PSAH-063, PSAH-064).'],
], zebra=False))

# ============ 5
add(H1('5. Alternativas que consideramos'))
add(P('Del análisis general salieron cuatro ideas de proyecto. Las comparamos por tres cosas: qué tan bien documentado está el problema, a cuánta gente le sirve y qué tan grande es el desarrollo.'))
add(T([2000, 2760, 2700, 1900], ['Alternativa', 'Qué resolvería', 'Qué tan documentado está', 'Tamaño'], [
 [b('A. Ventanilla para la Solicitud Única'), 'Solicitudes incompletas y control del plazo de cinco días.', 'Bien. La convocatoria describe el paso completo y hay un dato medido de rechazos (CONV-085, LST-003).', 'Chico. Una etapa del trámite y un tipo de usuario principal.'],
 [b('B. Seguimiento de pagos'), 'Saber qué se ha pagado y qué falta de cada apoyo.', 'A medias. Las reglas dicen cómo se paga (CONV-099, PSAH-110, PSAH-160), pero no tenemos los procedimientos internos de Administración.', 'Grande. Cada programa paga distinto e intervienen varias áreas y una fiduciaria.'],
 [b('C. Bitácora del guardabosque'), 'Registrar recorridos y armar el reporte mensual.', 'Bien en las reglas (PEGR-055, PEGR-060), pero en 2026 fueron 35 núcleos beneficiarios (LST-016).', 'Mediano. Sería una aplicación para teléfono, que es otro tipo de desarrollo.'],
 [b('D. Listados con totales calculados'), 'Errores de suma y conteo en los listados publicados.', 'Bien. Encontramos errores concretos (LST-005, LST-017).', 'Chico, pero necesita que alguien capture antes los datos.'],
], small=[]))
add(P('Nos quedamos con la A. Es la que tiene el problema mejor documentado y además medido, le sirve a los cinco programas de la convocatoria porque todos se reciben igual, y es el primer paso del trámite. Lo que se capture ahí es lo que después necesitarían las otras tres.'))

# ============ 6
add(H1('6. Matriz de necesidades'))
add(P('La tabla lleva los campos que pidió el profesor: rol, identificador, necesidad, prioridad y origen. Cada necesidad dice qué le hace falta a ese rol para cumplir con la regla, y el origen es el documento, el numeral y la página de donde sale. Los requerimientos de la sección 8 son los que cumplen estas necesidades.'))
VENT = 'Oficina receptora de la Delegación Regional Forestal'
SOL = 'Persona solicitante'
NEC = [
 (VENT, 'N-01', 'Saber qué documentos le tocan a cada solicitud y cuáles faltan.', 'Alta', ['CONV-077', 'FORM-009', 'PSAH-058', 'PSAH-059', 'PSAH-063', 'LST-003']),
 (VENT, 'N-02', 'Llevar la cuenta del plazo que tiene cada solicitud para completar documentos.', 'Alta', ['CONV-085', 'CONV-086', 'CONV-087', 'PLAN-051', 'MFS-047', 'CC-071']),
 (VENT, 'N-03', 'Un registro de solicitudes con folio que sirva para varios programas y de un año al siguiente.', 'Media', ['FORM-001', 'FORM-002', 'FORM-012', 'LST-020', 'LST-021']),
 (SOL, 'N-04', 'Saber qué documentos le faltan y hasta qué día puede entregarlos.', 'Alta', ['CONV-084', 'CONV-085', 'CONV-087']),
 (SOL, 'N-05', 'Saber cómo va su trámite sin tener que ir a la Delegación.', 'Media', ['PSAH-097', 'CONV-076', 'FORM-013']),
]
add(T([1600, 1400, 2400, 1100, 2860], ['Rol', 'Identificador', 'Necesidad', 'Prioridad', 'Origen'],
      [[b(n[0]), b(n[1]), n[2], pri(n[3]), origen(n[4])] for n in NEC], small=[4]))
add(P('Pusimos prioridad alta a las necesidades de las que depende que una solicitud se acepte o se deseche. Las otras dos mejoran la atención, pero no deciden el resultado del trámite.'))

# ============ 7
add(H1('7. Lo que proponemos'))
add(P('La aplicación la usa sobre todo quien atiende la ventanilla en cada Delegación. Cuando llega alguien a entregar su solicitud, captura los datos de la persona y del predio en el mismo orden en que vienen en el formato FO-PB-501A y marca los programas que pide. Con eso la aplicación arma la lista de documentos que le corresponden a ese caso, y quien atiende va marcando los que sí trae.'))
add(P('Si están todos, la aplicación genera el folio y el comprobante de recepción, que se imprime para firma y sello como se hace hoy. Si falta alguno, el comprobante dice cuáles faltan y hasta qué día se pueden entregar, y la solicitud queda como pendiente. La Delegación ve una lista de las pendientes ordenada por fecha de vencimiento.'))
add(P('La persona solicitante puede entrar a una página de consulta, escribir su folio y ver si su solicitud está completa, pendiente o desechada. No ve datos de nadie más.'))
add(P('Dejamos fuera varias cosas a propósito. La aplicación no sustituye la entrega en persona ni la firma y el sello, porque la convocatoria y el formato los piden (CONV-076, CONV-083, FORM-020). En esta primera versión tampoco guarda los documentos escaneados; solo registra si se entregaron. No dictamina, no calcula montos y no se conecta con otros sistemas de PROBOSQUE.'))
add(P('Hay un punto de la regla que no nos quedó claro. La convocatoria menciona que se genera el folio en el mismo párrafo donde habla de los cinco días, y no se entiende si el folio se da al recibir la solicitud o hasta que se completa (CONV-086). Lo planteamos al recibirla, porque sin folio no hay cómo darle seguimiento al faltante, y lo dejamos anotado como supuesto.'))

# ============ 8
add(H1('8. Requerimientos'))
add(P('Cada requerimiento cumple una o más necesidades de la matriz de la sección 6 y cita la regla o el formato de donde sale. La última columna dice cómo vamos a saber que se cumple.'))
add(H2('8.1 Funcionales'))
RF = [
 ('RF-01', 'Registrar a la persona solicitante y su predio con los datos de la Solicitud Única: tipo de persona, nombre o denominación, representantes, segunda persona beneficiaria, nombre y municipio del predio.', ['N-03'], 'FORM-003, FORM-005, PSAH-052', 'Alta', 'Se captura una solicitud con los mismos datos de las secciones I y II del FO-PB-501A.'),
 ('RF-02', 'Registrar en una misma solicitud uno o varios programas, con la superficie que se pide en cada uno.', ['N-03'], 'FORM-002', 'Alta', 'Una solicitud puede llevar PSAHEM y Restauración al mismo tiempo.'),
 ('RF-03', 'Mostrar la lista de documentos que aplica según el programa y el tipo de persona, y marcar cada uno como entregado o faltante.', ['N-01'], 'FORM-009, PSAH-058, PSAH-059, PSAH-063', 'Alta', 'A un núcleo agrario que pide PSAHEM con representante le aparece el acta de asamblea de elección; a una persona física no.'),
 ('RF-04', 'Calcular la fecha límite para completar documentos: cinco días hábiles desde la recepción, sin pasar de la fecha de cierre de la convocatoria.', ['N-02'], 'CONV-085, CONV-086, CONV-091', 'Alta', 'Una solicitud recibida el martes 3 de marzo de 2026 vence el martes 10. Una recibida el miércoles 25 de marzo vence el viernes 27, que fue el cierre.'),
 ('RF-05', 'Clasificar cada solicitud como completa, pendiente o vencida, y mostrarle a la Delegación las pendientes ordenadas por fecha de vencimiento.', ['N-01', 'N-02'], 'CONV-083, CONV-084, CONV-087', 'Alta', 'Una solicitud pendiente cuyo plazo ya pasó aparece como vencida para que la Delegación la dé por desechada.'),
 ('RF-06', 'Generar el folio y el comprobante de recepción con predio, municipio, quién recibe y fecha. Si faltan documentos, el comprobante dice cuáles y hasta cuándo se pueden entregar.', ['N-03', 'N-04'], 'CONV-083, CONV-084, CONV-086, FORM-008, LST-021', 'Alta', 'El folio sigue el patrón que se ve en los listados (PB, año, delegación y consecutivo) y no se repite.'),
 ('RF-07', 'Dar una consulta por folio donde la persona vea el estado de su solicitud y, si está pendiente, qué le falta y la fecha límite.', ['N-05'], 'PSAH-097, CONV-084', 'Media', 'Con el folio se ve el estado. No aparecen nombres, CURP ni datos del predio.'),
]
add(T([900, 2600, 1150, 1600, 1100, 2010], ['ID', 'Requerimiento', 'Necesidad', 'Regla o formato', 'Prioridad', 'Cómo sabemos que se cumple'],
      [[b(r[0]), r[1], ', '.join(r[2]), r[3], pri(r[4]), r[5]] for r in RF], small=[3]))
add(H2('8.2 No funcionales'))
RNF = [
 ('RNF-01', 'Proteger los datos personales: cada Delegación entra con usuario y contraseña y solo ve sus solicitudes, y la consulta pública no muestra datos personales.', ['N-03', 'N-05'], 'PSAH-055, PSAH-098', 'Alta', 'Un usuario de la Delegación Toluca no puede abrir una solicitud de Texcoco.'),
 ('RNF-02', 'Poder cambiar la lista de documentos, la fecha de cierre y los días inhábiles sin tocar el código, porque las reglas se modifican cada año.', ['N-01', 'N-02'], 'PSAH-002, CONV-146', 'Alta', 'Se agrega un documento nuevo a un programa desde una pantalla de configuración.'),
 ('RNF-03', 'Pedir los datos en el mismo orden que el formato FO-PB-501A, para que capturar no implique aprender algo distinto.', ['N-03'], 'FORM-002, FORM-009', 'Media', 'Las pantallas siguen las secciones I, II, III y IV del formato.'),
]
add(T([900, 2600, 1150, 1600, 1100, 2010], ['ID', 'Requerimiento', 'Necesidad', 'Regla o formato', 'Prioridad', 'Cómo sabemos que se cumple'],
      [[b(r[0]), r[1], ', '.join(r[2]), r[3], pri(r[4]), r[5]] for r in RNF], small=[3]))

# ============ 9
add(H1('9. Riesgos'))
add(P('Son riesgos del proyecto: que el sistema no se termine, que no se use o que cause un problema. Calificamos probabilidad e impacto del 1 al 3 y los multiplicamos: de 6 a 9 es alto, 3 o 4 es medio y 1 o 2 es bajo. La calificación es nuestra; lo que citamos es de dónde sale cada riesgo.'))
RISK = [
 ('R-01', 'El análisis es documental. Las reglas dicen cómo debe ser el trámite, y en la operación diaria puede haber detalles que no están escritos y que el sistema no contemple.', 2, 3, 'Apegar las pantallas al formato oficial (RNF-03), dejar configurable lo que puede variar (RNF-02) y anotar como supuesto cada punto donde la regla es ambigua.', 'Método del proyecto; CONV-086'),
 ('R-02', 'Las reglas y los requisitos cambian cada año. Si la lista de documentos no se actualiza, el sistema pediría cosas equivocadas.', 3, 2, 'Lista de documentos y fechas configurables (RNF-02) y revisión de la convocatoria cada enero.', 'PSAH-002, CONV-146'),
 ('R-03', 'El comprobante lleva firma y sello, y la solicitud se llena en un formato de Word. Si el personal tiene que capturar lo mismo dos veces, deja de usar el sistema.', 2, 3, 'El comprobante sale impreso del sistema listo para firma y sello (RF-06) y la captura sigue el orden del formato (RNF-03).', 'FORM-008, FORM-020'),
 ('R-04', 'Contar mal los cinco días, por un día inhábil o porque PROBOSQUE los cuente de otra forma, y marcar como vencida una solicitud que seguía en plazo.', 2, 3, 'Calendario de días inhábiles configurable. El sistema solo avisa; quien da por desechada la solicitud es la Delegación (RF-05).', 'CONV-085, CONV-087'),
 ('R-05', 'Que el proyecto crezca hacia dictamen o pagos y no se termine nada.', 2, 3, 'El alcance es el de este documento. Lo demás queda anotado para después.', 'Decisión del equipo'),
 ('R-06', 'En PROBOSQUE los sistemas los desarrolla o gestiona su Unidad de Comunicación Social y Tecnologías de la Información ante la Agencia Digital del Estado. La propuesta podría no adoptarse tal cual.', 2, 2, 'Documentar la instalación y presentarle la propuesta a esa Unidad.', 'MGO-074, MGO-076'),
 ('R-07', 'La consulta por folio no le sirve a quien no tiene internet. El formato pregunta si la persona pertenece a un grupo en situación de vulnerabilidad, así que es parte de la población que se atiende.', 2, 2, 'La consulta es un extra. La ventanilla y el comprobante impreso se mantienen.', 'FORM-004, CONV-076'),
 ('R-08', 'Que se expongan datos personales como CURP o ubicación de predios.', 1, 3, 'Acceso por Delegación y consulta pública sin datos personales (RNF-01).', 'PSAH-055, PSAH-176'),
]
def lvl(v): return 'Alto' if v >= 6 else 'Medio' if v >= 3 else 'Bajo'
add(T([650, 3300, 420, 420, 900, 2470, 1200], ['ID', 'Riesgo', 'P', 'I', 'Nivel', 'Qué vamos a hacer', 'De dónde sale'],
      [[b(r[0]), r[1], dict(t=str(r[2]), align='center'), dict(t=str(r[3]), align='center'), dict(t=f'{r[2]*r[3]} {lvl(r[2]*r[3])}', bold=True, fill=LVL[lvl(r[2]*r[3])]), r[4], r[5]] for r in RISK], small=[6], zebra=False))

# ============ 10
add(H1('10. MVP y sprints'))
add(P('El MVP es la ventanilla completa: los siete requerimientos funcionales y los tres no funcionales. Lo repartimos en dos sprints de dos semanas. Al terminar el primero, una Delegación ya puede recibir una solicitud, revisar sus documentos y entregar el comprobante con folio. El segundo agrega el control del plazo, la consulta por folio, la configuración y los usuarios.'))
HU = [
 ('HU-01', 'Como persona que atiende la ventanilla, quiero registrar a quien solicita y su predio una sola vez, para no volver a capturarlos si pide otro programa.', 'Se capturan los datos de las secciones I y II del formato. Si la persona ya estaba registrada, se usa ese registro.', ['RF-01'], 3, 'Sprint 1'),
 ('HU-02', 'Como persona que atiende la ventanilla, quiero marcar en una misma solicitud los programas que se piden y su superficie.', 'Se pueden elegir varios programas, cada uno con su superficie.', ['RF-02'], 2, 'Sprint 1'),
 ('HU-03', 'Como persona que atiende la ventanilla, quiero ver la lista de documentos que le tocan a esta solicitud y marcar los que sí se entregaron, para saber qué falta antes de dar el comprobante.', 'La lista cambia según programa y tipo de persona. Cada documento queda como entregado o faltante.', ['RF-03'], 5, 'Sprint 1'),
 ('HU-04', 'Como persona solicitante, quiero recibir un comprobante con mi folio y con lo que me falta, para tener constancia de mi trámite.', 'El comprobante se imprime con folio, predio, municipio, quién recibió y fecha. Si faltan documentos, los enlista.', ['RF-06'], 3, 'Sprint 1'),
 ('HU-05', 'Como persona que atiende la ventanilla, quiero que el sistema calcule la fecha límite y me enseñe qué solicitudes están por vencer, para avisar a tiempo.', 'Cuenta cinco días hábiles con tope en el cierre. La lista de pendientes sale ordenada por vencimiento.', ['RF-04', 'RF-05'], 5, 'Sprint 2'),
 ('HU-06', 'Como persona solicitante, quiero consultar con mi folio cómo va mi solicitud, para no ir a la Delegación solo a preguntar.', 'Muestra estado, documentos faltantes y fecha límite. No muestra datos personales.', ['RF-07'], 3, 'Sprint 2'),
 ('HU-07', 'Como responsable del programa, quiero actualizar la lista de documentos y las fechas de la convocatoria cada año.', 'Se agregan, quitan o cambian documentos por programa y tipo de persona. Se registran fecha de cierre y días inhábiles.', ['RNF-02'], 3, 'Sprint 2'),
 ('HU-08', 'Como responsable de una Delegación, quiero que solo mi personal pueda ver las solicitudes de mi Delegación.', 'Acceso con usuario y contraseña. Cada usuario pertenece a una Delegación.', ['RNF-01'], 3, 'Sprint 2'),
]
for sp in ('Sprint 1', 'Sprint 2'):
    pts = sum(h[4] for h in HU if h[5] == sp)
    add(H2(f'10.{sp[-1]} {sp} ({pts} puntos)'))
    add(T([800, 3500, 2560, 1600, 900], ['ID', 'Historia', 'Criterios de aceptación', 'Requerimiento', 'Puntos'],
          [[b(h[0]), h[1], h[2], ', '.join(h[3]), dict(t=str(h[4]), align='center')] for h in HU if h[5] == sp]))
add(P('El requerimiento RNF-03, que las pantallas sigan el orden del formato, no tiene historia propia porque se cumple al hacer las historias 1 a 3.'))
add(H2('10.3 Cuándo damos por terminada una historia'))
add(B(['Cumple sus criterios de aceptación y lo revisó alguien del equipo que no la programó.',
       'Las reglas que usa, como el plazo o la lista de documentos, tienen anotada la clave de evidencia de donde salen.',
       'Los cálculos de fechas y folios tienen pruebas automáticas y pasan.']))
add(H2('10.4 Trazabilidad'))
add(P('Esta tabla junta todo lo anterior. Para cada necesidad dice qué requerimientos la cumplen, qué historias los construyen y qué riesgos la tocan.'))
RISK_N = {'N-01': ['R-01', 'R-02'], 'N-02': ['R-04'], 'N-03': ['R-03', 'R-08'], 'N-04': ['R-03', 'R-04'], 'N-05': ['R-07', 'R-08']}
allr = RF + RNF
rows = []
for n in NEC:
    rs = [r[0] for r in allr if n[1] in r[2]]
    hs = [h[0] for h in HU if any(x in rs for x in h[3])]
    rows.append([b(n[1]), n[2], ', '.join(rs), ', '.join(hs), ', '.join(RISK_N[n[1]])])
add(T([1250, 3110, 2000, 1700, 1300], ['Necesidad', 'Qué dice', 'Requerimientos que la cumplen', 'Historias', 'Riesgos'], rows))

# ============ 11
add(H1('11. Lo que falta'))
add(B(['Confirmar con el profesor a qué se refiere con «mecanismos». Lo que las reglas llaman así son los mecanismos de enrolamiento (numeral 8) y los de participación social (numeral 12).',
       'Hacer el prototipo de las pantallas a partir del formato FO-PB-501A y probarlo.',
       'Armar el presupuesto y la evaluación financiera. Los costos no salen de documentos de PROBOSQUE, así que irán como supuestos del equipo con su fuente.']))

text = json.dumps(blocks, ensure_ascii=False)
ids = sorted(set(re.findall(r'\b(?:CONV|PSAH|FORM|MGO|LST|PLAN|MFS|CC|PEGR)-\d{3}\b', text)), key=lambda x: (x.split('-')[0], int(x.split('-')[1])))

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
            raw = subprocess.run(['pdftotext', '-layout', f, '-'], capture_output=True, text=True).stdout
            raw = '\n'.join(l for l in raw.splitlines() if not re.match(r'^\s*(Lunes|Martes|Miércoles|Jueves|Viernes) \d+ de \w+ de 20\d\d\s+Sección', l) and not re.match(r'^\s*\d{1,3}\s*$', l))
        else:
            raw = subprocess.run(['pandoc', f, '-t', 'plain', '--wrap=none'], capture_output=True, text=True).stdout
        _txt[key] = norm(raw)
    return _txt[key]

errors = []; anexo = []
for i in ids:
    if i.startswith('LST-'):
        if i not in LST: errors.append(f'{i} sin dato'); continue
        anexo.append(dict(id=i, grupo='Listados de resultados 2026 (conteos del equipo)', texto=LST[i][0], cita=False, ubic=LST[i][1])); continue
    if i not in EV: errors.append(f'{i} no existe en la matriz'); continue
    e = EV[i]
    if norm(e['cita']) not in source_text(e['src']): errors.append(f'{i}: cita no encontrada en {e["src"]}')
    corto = SRC[e['src']][0]
    pag = f', p. {e["gaceta"]}' if e['gaceta'] else ''
    num = e['numeral'].replace('VII. Objetivo y funciones: ', '')
    num = re.sub(r' \(Toluca,.*?bloque común\)', '', num)
    anexo.append(dict(id=i, grupo=corto, texto=e['cita'], cita=True, ubic=f'{num}{pag}'))

ORDER = ['Convocatoria 2026', 'Reglas PSAHEM 2026', 'Reglas Capturando Carbono 2026', 'Reglas Plantaciones 2026', 'Reglas MFS 2026', 'Reglas Guardabosques 2026', 'Manual General de Organización', 'Formato FO-PB-501A', 'Formato FO-PB-501B', 'Listados de resultados 2026 (conteos del equipo)']
anexo.sort(key=lambda e: ORDER.index(e['grupo']))
model = dict(titulo='Ventanilla digital para la Solicitud Única de PROBOSQUE',
             subtitulo='Propuesta de proyecto. Formulación y Evaluación de Proyectos Informáticos.',
             fecha='Noviembre de 2026', blocks=blocks, anexo=anexo,
             nec=[dict(rol=n[0], id=n[1], necesidad=n[2], prioridad=n[3], origen=origen(n[4]), evid=n[4]) for n in NEC],
             rf=[dict(id=r[0], texto=r[1], n=r[2], regla=r[3], prioridad=r[4], acepta=r[5]) for r in allr],
             riesgos=[dict(id=r[0], riesgo=r[1], P=r[2], I=r[3], accion=r[4], origen=r[5]) for r in RISK],
             hu=[dict(id=h[0], historia=h[1], criterios=h[2], rf=h[3], pts=h[4], sprint=h[5]) for h in HU])
json.dump(model, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(ids), 'evidencias citadas;', len(errors), 'errores'); [print('  ', e) for e in errors]
# coherencia interna
rf_ids = {r[0] for r in allr}
for h in HU:
    for x in h[3]:
        if x not in rf_ids: print('HU con req inexistente', h[0], x)
print('RF sin historia:', [r[0] for r in allr if not any(r[0] in h[3] for h in HU)])
