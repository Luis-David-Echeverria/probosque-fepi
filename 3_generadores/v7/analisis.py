# -*- coding: utf-8 -*-
"""Análisis de necesidades de PROBOSQUE, versión con la retroalimentación del 20/11/2026.
Necesidades genéricas redactadas como «Mecanismo para…», desde el lado de PROBOSQUE, con particularidades por programa
y una propuesta de solución por módulos."""
import json, sys, re
S = '/tmp/claude-0/-home-claude/aa0af9f1-a4cc-5d58-a059-ef1d15977a9e/scratchpad/'
sys.path.insert(0, S + 'shared')
from base import EV, LSTD, ubic, check_cite, ids_in, idkey, corto, origen, SRC, ORDER

M4 = json.load(open(S + 'v4/model.json', encoding='utf-8'))
B4 = M4['blocks']; NG = {n['id']: n for n in M4['nec']}
src6 = open(S + 'v6/analisis.py', encoding='utf-8').read()
ns = {}; exec(src6[src6.index('PROB = ['):src6.index('\nPEV')], ns); PROB = ns['PROB']
PEV = {p[0]: NG[p[1]]['evid'] for p in PROB}

def P(t, **k): return dict(type='p', t=t, **k)
def H1(t, brk=True): return dict(type='h1', t=t, brk=brk)
def H2(t): return dict(type='h2', t=t)
def T(widths, header, rows, **o): return dict(type='table', widths=widths, header=header, rows=rows, opts=o)
def b(t, **k): return dict(t=t, bold=True, **k)
def E(s): return s.split()

TODOS = 'Todos'
SOL, BEN, DEL = 'Persona solicitante', 'Persona beneficiaria', 'Delegación Regional Forestal'
AREA, EJE, JUR, ADM = 'Área responsable del programa', 'Instancia ejecutora', 'Unidad Jurídica, de Igualdad de Género y Erradicación de la Violencia', 'Dirección de Administración, Finanzas y de Gestión Documental'

# etapa → módulo
ETAPAS = [
 ('M1', 'Convocatorias', 'Publica la convocatoria de cada programa y guarda sus parámetros del ejercicio: conceptos, montos, requisitos, plazos y tabla de puntos.'),
 ('M2', 'Solicitudes y expedientes', 'Recibe la solicitud con sus documentos, controla los faltantes y el plazo, asigna el folio, guarda el expediente digital y avisa a la persona cómo va.'),
 ('M3', 'Dictaminación', 'Registra la visita técnica y permite emitir por separado el dictamen técnico y el jurídico, y con ellos el listado preliminar.'),
 ('M4', 'Aprobación y resultados', 'Lleva las sesiones del comité, asigna los apoyos según el presupuesto, administra la lista de espera y publica los resultados y el padrón.'),
 ('M5', 'Formalización y pagos', 'Cita a firma, genera el contrato con sus documentos adjuntos y lleva cada ministración desde su solicitud hasta la constancia de que se recibió.'),
 ('M6', 'Seguimiento', 'Recibe la comprobación de actividades, los reportes del guardabosque y el registro de las visitas de verificación, la entrega de planta, los prestadores y los convenios.'),
 ('M7', 'Cierre y estadísticas', 'Lleva los incumplimientos y reintegros, emite los resultados finales, el informe anual y las estadísticas, y reúne la evidencia para auditoría.'),
 ('BC', 'Base común', 'Usuarios, permisos por área y por Delegación, protección de datos personales y registro de quejas y denuncias. La usan todos los módulos.'),
]
# (id, módulo, actor, necesidad, descripción, programas, problemas, evidencias)
NEC = [
 ('NEC-01', 'M1', EJE, 'Mecanismo para publicar la convocatoria de cada programa con sus requisitos, plazos, montos y formatos, y para que las personas interesadas la consulten.',
  'PROBOSQUE emite la convocatoria y la publica con las reglas de operación en la Gaceta del Gobierno y en su página web. Las personas interesadas consiguen el formato de solicitud en la Delegación o en la página y reúnen los requisitos del programa que les interesa. Si al final quedan recursos se puede emitir una segunda convocatoria.',
  TODOS, 'P-13, P-21', E('CONV-001 CONV-075 CONV-029 CONV-130 PSAH-174 REST-130 CC-162 MFS-129 PSAH-097')),
 ('NEC-02', 'M1', 'Comité y área responsable del programa', 'Mecanismo para actualizar cada ejercicio los parámetros de cada programa (conceptos, modalidades, montos, superficies, porcentajes, plazos, requisitos y tabla de puntos) sin cambiar el resto del proceso.',
  NG['NG-21']['porque'], TODOS, 'P-21', NG['NG-21']['evid']),
 ('NEC-03', 'M2', SOL, 'Mecanismo para la presentación e integración de la solicitud única con los documentos que pide el programa, según el tipo de persona y si es refrendo.',
  'La persona entrega en persona la Solicitud Única, el Registro de Información y los requisitos en la oficina receptora de la Delegación que corresponde al municipio del predio, de lunes a viernes de 9:00 a 17:00. Una misma solicitud sirve para varios programas, y la lista de documentos cambia según el programa y según se trate de una persona física, una sociedad o un núcleo agrario.',
  TODOS, 'P-01, P-02', E('CONV-076 CONV-078 CONV-079 FORM-002 FORM-009 REST-037')),
 ('NEC-04', 'M2', SOL, 'Mecanismo que permita adjuntar el proyecto técnico, con su shapefile, al expediente abierto de la solicitud.',
  'En Restauración Forestal Integral, modalidad uno, la persona entrega el Proyecto Técnico de Restauración Forestal Integral (PTRFI), en físico o digital, para ejecutarse en cinco años. La superficie declarada debe coincidir con la del shapefile, que va como anexo con todos sus archivos juntos. En la modalidad dos se entrega actualizado si la superficie del año anterior no coincide.',
  'Restauración', 'P-02, P-03', E('REST-041 PTRFI-013 PTRFI-026 PTRFI-017')),
 ('NEC-05', 'M2', BEN, 'Mecanismo que permita sustituir el proyecto técnico en la solicitud ya aprobada cuando el comité asigna una superficie distinta a la solicitada.',
  'Si se asigna una superficie distinta, la persona modifica el PTRFI y lo entrega en la Delegación en diez días hábiles. No entregarlo sin causa justificada es causa de baja.',
  'Restauración', 'P-03, P-09', E('REST-049 REST-076')),
 ('NEC-06', 'M2', DEL, 'Mecanismo para la recepción, revisión y control de la documentación del expediente, así como su turnado a las áreas centrales.',
  'La oficina receptora revisa la solicitud contra la lista de documentos del formato. Si falta algo lo informa en el acuse, y la persona tiene cinco días hábiles desde la recepción, sin pasar del cierre, para completarlo; si no, la solicitud se desecha. La Delegación responde por la correcta integración del expediente y lo entrega a oficinas centrales para dictaminar.',
  TODOS, 'P-02', E('CONV-077 CONV-083 CONV-084 CONV-085 CONV-087 FORM-015 PSAH-051 MFS-067 PEGR-107')),
 ('NEC-07', 'M2', EJE, 'Mecanismo para el registro, validación y digitalización de los expedientes, con un folio que identifique a la persona y al predio entre programas y años, y para su envío a las áreas que dictaminan.',
  'Las áreas de la Dirección de Restauración y Fomento Forestal revisan, registran, integran, validan y digitalizan los expedientes y los remiten a las unidades que dictaminan. El folio de la solicitud codifica el año y la Delegación. En los listados de 2026, 134 de 964 folios beneficiarios aparecen en más de un programa.',
  TODOS, 'P-01, P-02', E('PSAH-144 REST-108 MFS-116 PEGR-108 LST-020 LST-021')),
 ('NEC-08', 'M2', f'{EJE} y {DEL}', 'Mecanismo para notificar a la persona solicitante cuando su expediente necesita documentos o información complementaria, y para que consulte con su folio el estado de su solicitud.',
  'Si después de la recepción se determina que hay que volver a presentar documentos o información complementaria, se notifica a la persona a través de la Delegación. Las personas tienen derecho a recibir información oportuna sobre la convocatoria y las reglas.',
  TODOS, 'P-13', E('FORM-013 PSAH-097')),
 ('NEC-09', 'M3', f'{DEL} (personal técnico)', 'Mecanismo para registrar el levantamiento del polígono y los datos técnicos durante la visita técnica en campo.',
  'Después de turnar los expedientes, el personal técnico de la Delegación levanta en campo la poligonal y recopila datos técnicos. La persona solicitante acude para mostrar y delimitar el polígono y cuantificar la superficie. Con eso se arma el diagnóstico técnico que usa el dictamen.',
  'PSAHEM, Restauración, Capturando Carbono, Plantaciones, MFS', 'P-03, P-10', E('PSAH-143 PSAH-100 REST-107 CC-146 CC-088 CC-007 PLAN-076 MFS-118')),
 ('NEC-10', 'M3', AREA, 'Mecanismo para emitir el dictamen técnico de cada solicitud, con el análisis cartográfico del predio y la calificación con la tabla de puntos del programa.',
  'El dictamen técnico determina la factibilidad del terreno con lo que recaban los técnicos de la Delegación y con el Sistema de Información Geográfica de PROBOSQUE. La superficie factible sale del análisis cartográfico, las visitas de campo y la documentación. Cada programa califica con su propia tabla de puntos.',
  'PSAHEM, Restauración, Capturando Carbono, Plantaciones, MFS', 'P-03, P-04', E('PSAH-009 PSAH-028 REST-005 CC-008 CC-009 PLAN-004 MFS-004 PSAH-032')),
 ('NEC-11', 'M3', JUR, 'Mecanismo para emitir el dictamen jurídico de cada solicitud: identidad de la persona, propiedad o posesión del predio, representación del núcleo agrario y revisión del listado de incumplidos.',
  'La Unidad Jurídica dictamina la procedencia legal de la documentación de cada solicitud o predio. También revisa el listado de personas beneficiarias incumplidas y los predios con procedimientos o sanciones administrativas. Es un dictamen distinto del técnico y lo emite otra área.',
  TODOS, 'P-04, P-11', E('PSAH-169 PSAH-170 REST-103 CC-142 MFS-057 PLAN-118 PEGR-088')),
 ('NEC-12', 'M3', EJE, 'Mecanismo para integrar el dictamen técnico y el jurídico en el listado preliminar de solicitudes factibles y no factibles, con el motivo de cada rechazo.',
  'La instancia ejecutora, con la Unidad Jurídica y el área responsable, emite los dictámenes y el listado preliminar. Los rechazos por dictamen deben fundarse y motivarse. En PSAHEM 2026, 79 de las 143 solicitudes no factibles se rechazaron por incumplir requisitos del numeral 8.1.1.2.',
  TODOS, 'P-04, P-12', E('PSAH-146 REST-109 CC-149 MFS-117 PEGR-109 PSAH-149 LST-003')),
 ('NEC-13', 'M4', 'Comité del programa', 'Mecanismo para convocar y documentar las sesiones del comité (quórum, votos, acuerdos y actas) y ligar cada acuerdo con las solicitudes que afecta.',
  NG['NG-05']['porque'], TODOS, 'P-05', NG['NG-05']['evid']),
 ('NEC-14', 'M4', 'Comité y área responsable del programa', 'Mecanismo para asignar los apoyos según la disponibilidad presupuestal, con el orden de recepción y el puntaje de cada programa, y para administrar la lista de espera y las reasignaciones.',
  'Las solicitudes se dictaminan conforme se reciben y el comité asigna apoyos a las factibles hasta donde alcance el presupuesto. Si no alcanza, se asigna de mayor a menor puntaje y en empate por fecha de registro. Lo que se libera por desistimientos o ajustes de superficie se reasigna desde la lista de espera con autorización del comité. En PSAHEM 2026 quedaron 321 solicitudes factibles sin recurso.',
  TODOS, 'P-06', E('PSAH-031 PSAH-036 CC-039 CC-081 PLAN-064 PLAN-063 MFS-066 CONV-126 CONV-127 LST-002')),
 ('NEC-15', 'M4', EJE, 'Mecanismo para la publicación de los resultados (beneficiarias, lista de espera y no factibles), con totales calculados de los mismos datos, y para su consulta por las personas solicitantes y el público en general.',
  'Con autorización del comité, la instancia ejecutora tramita la publicación de las listas en las Delegaciones y en la página web de PROBOSQUE, con carácter inapelable. En los listados publicados de 2026 encontramos un subtotal mal sumado y un conteo erróneo.',
  TODOS, 'P-12, P-13', E('CONV-124 CONV-125 CONV-094 REST-111 CC-151 MFS-111 PLAN-113 PEGR-111 LST-005 LST-017')),
 ('NEC-16', 'M4', EJE, 'Mecanismo para integrar y mantener actualizado el padrón de personas beneficiarias de cada programa.',
  'Cada instancia ejecutora debe mantener sus padrones integrados, actualizados y disponibles. El padrón y los listados de resultados hoy se arman por separado.',
  TODOS, 'P-12', E('PSAH-096 MFS-069 PLAN-073 REST-062 PEGR-045 PEGR-099')),
 ('NEC-17', 'M5', DEL, 'Mecanismo para notificar a las personas beneficiarias su aprobación y citarlas a firma, dejando constancia de la fecha del aviso.',
  'Publicados los resultados, la Delegación avisa a la persona beneficiaria y la cita a firmar el contrato. En varios programas los diez días hábiles para firmar corren desde la notificación, y no acudir es causa de baja.',
  TODOS, 'P-07, P-13', E('CONV-097 CC-105 MFS-085 REST-077')),
 ('NEC-18', 'M5', f'{AREA}, con la Unidad Jurídica', 'Mecanismo para la formalización del contrato de adhesión con sus documentos adjuntos: el modelo validado por la Unidad Jurídica, el programa de actividades acordado, los datos bancarios y la firma dentro del plazo.',
  'Después de la aprobación del comité, el área responsable elabora y requisita los contratos de adhesión a partir de un modelo que revisa y valida la Unidad Jurídica. La persona beneficiaria lo firma en la Delegación, y lo sella si es núcleo agrario. Para recibir la primera ministración entrega el documento bancario con número de cuenta y CLABE; los núcleos agrarios entregan además el contrato de cuenta mancomunada.',
  TODOS, 'P-07, P-09', E('PSAH-152 PSAH-154 REST-113 REST-114 CC-152 CC-153 MFS-120 MFS-121 PEGR-112 CC-066 REST-050 REST-051 PLAN-056 MFS-040 PEGR-024')),
 ('NEC-19', 'M5', f'{DEL} y {AREA.lower()}', 'Mecanismo para solicitar cada ministración con el soporte que la libera (contrato firmado, verificación en campo, informe o entregable).',
  'La Delegación envía un oficio de solicitud de pago y el área responsable genera la solicitud del recurso. Para la segunda ministración, el área responsable arma el listado preliminar de quienes concluyeron, ajusta montos y envía la solicitud a la Dirección de Administración.',
  TODOS, 'P-08', E('REST-115 CC-154 PLAN-121 MFS-122 PEGR-113 REST-118 CC-156 PLAN-125 MFS-124')),
 ('NEC-20', 'M5', ADM, 'Mecanismo para la emisión del pago de cada ministración, así como su notificación a la persona beneficiaria.',
  'La Dirección de Administración emite y entrega el pago por transferencia electrónica, y por cheque solo por excepción. Cada programa reparte el apoyo en ministraciones distintas, y la segunda depende de que se cumpla lo comprometido.',
  TODOS, 'P-08', E('CONV-099 CONV-100 CC-155 CC-014 REST-116 PLAN-122 MFS-113 PEGR-114')),
 ('NEC-21', 'M5', DEL, 'Mecanismo para registrar la confirmación de la persona beneficiaria de que recibió el pago.',
  'Las reglas de Guardabosques piden que la Delegación recabe la firma del acuse de recibo de cada depósito. En PSAHEM la persona recoge el cheque donde se le indica y debe cobrarlo en máximo tres meses. Las demás reglas no piden una constancia de recepción; la proponemos para todos porque sin ella no hay forma de probar que el pago llegó.',
  'Guardabosques, PSAHEM', 'P-08', E('PEGR-115 PSAH-110')),
 ('NEC-22', 'M6', BEN, 'Mecanismo para la comprobación de las actividades realizadas (evidencias, informe final o entregable) y el aviso de término a la Delegación.',
  'La persona ejecuta las actividades del contrato, avisa a la Delegación que terminó y presenta el soporte que libera el último pago: informe final, bitácora o solicitud de auditoría, según el programa.',
  'PSAHEM, Restauración, Capturando Carbono, Plantaciones, MFS', 'P-09', E('CONV-101 CONV-120 CONV-122 PSAH-111 CC-036 REST-123 PLAN-033 MFS-076')),
 ('NEC-23', 'M6', DEL, 'Mecanismo para el registro de las visitas de supervisión y verificación en campo con su evidencia (minuta firmada, superficie trabajada, sobrevivencia, fotos y ubicación).',
  'Durante la ejecución la Delegación da acompañamiento técnico en campo, y al final acude a todos los predios beneficiados a verificar las acciones del contrato. De la verificación sale un documento que se remite al área responsable con copia a la Dirección de Restauración y Fomento Forestal, y de él depende el último pago.',
  'PSAHEM, Restauración, Capturando Carbono, Plantaciones, MFS', 'P-10', E('PSAH-092 PSAH-164 PSAH-165 PLAN-123 PLAN-124 REST-117 CC-037 MFS-075')),
 ('NEC-24', 'M6', 'Viveros de PROBOSQUE y Delegación Regional Forestal', 'Mecanismo para el registro de la entrega de planta (vale de salida, vivero, especie, cantidad y fecha de recolección) y de la planta que quedó establecida.',
  NG['NG-17']['porque'], 'Restauración, Plantaciones', 'P-17', NG['NG-17']['evid']),
 ('NEC-25', 'M6', 'Guardabosque', 'Mecanismo para el registro de los recorridos de vigilancia y los incidentes, y para la entrega del reporte mensual de actividades.',
  'El guardabosque hace recorridos sistemáticos de vigilancia en su área de influencia y denuncia lo que detecta. Cada mes entrega en la Delegación un reporte en formato preestablecido, y en zonas estratégicas anexa fotos georreferenciadas. Su pago depende de esos reportes.',
  'Guardabosques', 'P-18, P-09', E('PEGR-055 PEGR-056 PEGR-058 PEGR-060 PEGR-061 PEGR-011')),
 ('NEC-26', 'M6', 'Dirección de Protección Forestal', 'Mecanismo para la evaluación de los reportes mensuales del guardabosque antes de solicitar su pago.',
  'La Dirección de Protección Forestal hace la evaluación interna de los reportes para constatar que se cumplieron las actividades. Después de esa evaluación, la instancia ejecutora genera la solicitud del recurso.',
  'Guardabosques', 'P-18, P-08', E('PEGR-008 PEGR-113')),
 ('NEC-27', 'M6', AREA, 'Mecanismo para el registro de los prestadores de servicios técnicos y las certificadoras que participan en cada apoyo, con su acreditación vigente.',
  NG['NG-19']['porque'], 'PSAHEM, Restauración, MFS', 'P-19', NG['NG-19']['evid']),
 ('NEC-28', 'M6', AREA, 'Mecanismo para el registro de los convenios y validaciones con otras instituciones que afectan a cada apoyo.',
  NG['NG-20']['porque'], 'PSAHEM, Plantaciones, MFS', 'P-20', NG['NG-20']['evid']),
 ('NEC-29', 'M7', f'{EJE}, comité y Unidad Jurídica', 'Mecanismo para la suspensión, cancelación o baja de un apoyo y la solicitud de reintegro, con su seguimiento hasta el cierre, y para mantener un solo listado de personas beneficiarias incumplidas.',
  NG['NG-11']['porque'], TODOS, 'P-11', NG['NG-11']['evid']),
 ('NEC-30', 'M7', EJE, 'Mecanismo para la emisión de los listados de resultados finales y del informe anual de cada programa ante su comité.',
  'La instancia ejecutora emite los listados de resultados finales y los presenta al comité para su aprobación. Al final del ejercicio presenta un informe anual sobre la ejecución del programa.',
  TODOS, 'P-12, P-16', E('PSAH-167 PSAH-180 REST-119 REST-134 CC-157 CC-167 PLAN-127 PLAN-133 MFS-132 PEGR-127')),
 ('NEC-31', 'M7', f'{EJE} y órganos de control', 'Mecanismo para la emisión de estadísticas por programa y la entrega de la evidencia que piden las auditorías.',
  NG['NG-16']['porque'], TODOS, 'P-16', NG['NG-16']['evid']),
 ('NEC-32', 'BC', 'Comité del programa y Órgano Interno de Control', 'Mecanismo para el registro de las quejas y denuncias recibidas por cualquier canal, su turno al Órgano Interno de Control y su seguimiento.',
  NG['NG-14']['porque'], 'PSAHEM, Restauración, Capturando Carbono, Plantaciones, MFS', 'P-14', NG['NG-14']['evid']),
 ('NEC-33', 'BC', 'Todas las áreas que manejan expedientes', 'Mecanismo para controlar el acceso a los datos personales según el área y la Delegación de cada persona usuaria.',
  NG['NG-15']['porque'], TODOS, 'P-15', NG['NG-15']['evid']),
]
# particularidades: programa → [(necesidad, texto, evidencias)]
PART = {
 'Pago por Servicios Ambientales Hidrológicos (PSAHEM)': [
  ('NEC-03', 'Si la documentación legal del predio está en los archivos de PROBOSQUE desde hace tres años o menos, el refrendo se simplifica.', E('PSAH-068')),
  ('NEC-07', 'Los refrendos de los tres años anteriores se validan solo con visita en campo y, en su caso, actualización de la documentación legal, y sí requieren nuevo dictamen jurídico.', E('PSAH-145')),
  ('NEC-09', 'A quienes ya son beneficiarios del fondo concurrente con CONAFOR no se les hace visita técnica ni dictamen jurídico, salvo que cambie la representación o la situación jurídica del predio.', E('PSAH-071')),
  ('NEC-10', 'El monto depende de la zona del predio en la capa ZRHCEM: $3,500 por hectárea en Cuenca Alta, con máximo de 400 hectáreas, y $1,500 en Cuencas Media y Baja.', E('PSAH-014 PSAH-015 PSAH-017')),
  ('NEC-11', 'Si gestiona el representante de un núcleo agrario, se revisan el acta de elección del órgano de representación y el acta de consentimiento, inscritas o en trámite ante el Registro Agrario Nacional.', E('PSAH-063 PSAH-064')),
  ('NEC-12', 'Antes del comité, la Comisión de Verificación Técnica analiza cada dictamen y clasifica las solicitudes como factibles o no factibles de pago.', E('PSAH-147 PSAH-148')),
  ('NEC-14', 'El presupuesto se reparte en el orden de recepción de las solicitudes aprobatorias. En empate de puntos cuentan los criterios de priorización y la fecha de registro. Los reasignados firman a más tardar el último día hábil de septiembre.', E('PSAH-021 PSAH-037 CONV-098')),
  ('NEC-15', 'La lista de factibles se publica también en la Gaceta del Gobierno, y a las personas no aprobadas se les notifica a través de la Secretaría Técnica del Comité.', E('PSAH-151 PSAH-150')),
  ('NEC-18', 'El programa de actividades va en el formato FO-PB-520 A, que se presenta al firmar el contrato. Con CONAFOR se firma un convenio de concertación en lugar del contrato.', E('PSAH-104 PSAH-084 PSAH-008 PSAH-152')),
  ('NEC-20', 'El pago es con cheque a través de la Fiduciaria del FIPASAHEM, en 70 y 30 por ciento. La Secretaría Técnica del Comité pide cada pago a la Fiduciaria en máximo cinco días hábiles, y la Delegación avisa a la persona por teléfono, medios electrónicos o visita domiciliaria.', E('PSAH-160 PSAH-159 PSAH-161')),
  ('NEC-21', 'Si el cheque pierde vigencia, el apoyo se cancela.', E('PSAH-110 PSAH-121')),
  ('NEC-22', 'Lo aplicado se comprueba con notas, facturas, listas de raya y evidencia fotográfica que valida la Delegación. El informe final con la comprobación de gastos se entrega a más tardar el último día de vigencia del contrato.', E('PSAH-085 PSAH-111')),
 ],
 'Restauración Hidrológico-Forestal': [
  ('NEC-03', 'En Preservación o en la modalidad dos sin cambios, basta la Solicitud Única, el Registro de Información y la CURP si la documentación legal está en los archivos de PROBOSQUE.', E('REST-045')),
  ('NEC-09', 'Con la visita, la Delegación emite el diagnóstico técnico del terreno, previo al dictamen técnico.', E('REST-003 REST-004')),
  ('NEC-20', 'En la modalidad uno se paga 70% después de la asignación y la firma del contrato, y 30% al concluir las actividades.', E('REST-012')),
  ('NEC-22', 'Bosques de agua, Preservación y la modalidad dos terminan a más tardar el último día hábil de septiembre; la modalidad uno, en octubre.', E('REST-121 REST-122')),
  ('NEC-23', 'La Delegación entrega el formato de verificación de conclusión en diez días hábiles después de la fecha límite. El ajuste técnico y administrativo no puede ser menor al 70% de la superficie asignada.', E('REST-124 REST-125')),
 ],
 'Capturando Carbono': [
  ('NEC-07', 'Los refrendos de los tres años anteriores se validan con visita en campo y requieren un nuevo dictamen jurídico.', E('CC-147 CC-148')),
  ('NEC-10', 'La superficie factible se determina con el análisis cartográfico y el diagnóstico técnico forestal.', E('CC-023')),
  ('NEC-18', 'Las actividades se registran en el formato FO-PB-520-B. El documento bancario no debe tener más de tres meses, y los núcleos agrarios entregan el contrato de cuenta mancomunada.', E('CC-033 CC-067 CC-068')),
  ('NEC-20', 'Si la superficie es de cinco hectáreas o menos hay un pago único del 100%; si es mayor, se paga en 70 y 30 por ciento.', E('CC-018 CC-020')),
  ('NEC-22', 'Las actividades terminan a más tardar el 13 de noviembre y el término se avisa por correo, teléfono o en persona. El informe final va en el formato FO-PB-509-A, firmado por la persona y por el personal comisionado.', E('CC-035 CC-036 CC-019')),
  ('NEC-23', 'La Delegación tiene quince días hábiles después de la conclusión para entregar el informe final o la minuta de verificación.', E('CC-037')),
  ('NEC-30', 'Se considera graduada a la persona que concluye todas las actividades del contrato.', E('CC-118')),
 ],
 'Plantaciones Sustentables': [
  ('NEC-03', 'Si solo se pide el concepto II y la documentación legal del predio está en los archivos y vigente, basta la Solicitud Única, el Registro de Información y la CURP.', E('PLAN-050')),
  ('NEC-10', 'El Sistema de Información Geográfica de PROBOSQUE identifica las áreas potenciales para plantaciones forestales comerciales.', E('PLAN-006')),
  ('NEC-17', 'Las Delegaciones tienen cinco días hábiles después de publicados los resultados para notificar y citar a firma.', E('PLAN-120')),
  ('NEC-20', 'En el concepto I la primera ministración es del 70%, después de la asignación y la firma del contrato.', E('PLAN-011')),
  ('NEC-22', 'Las actividades terminan a más tardar el último día hábil de septiembre.', E('PLAN-032')),
  ('NEC-29', 'Si la planta no se estableció, se reintegra su valor con el precio oficial de la Secretaría de Finanzas o con el costo de producción.', E('PLAN-093')),
 ],
 'Manejo Forestal Sustentable': [
  ('NEC-03', 'Usa su propio formato, el FO-PB-501B. La solicitud incluye los datos del asesor técnico y, para estudios técnicos forestales, el polígono en shapefile levantado con apoyo de un técnico externo.', E('FORM-016 MFS-035 MFS-043 MFS-074')),
  ('NEC-10', 'Revisa que los polígonos tengan superficie arbolada factible. Los estudios técnicos y la certificación tienen tablas de puntos distintas.', E('MFS-052 MFS-053 MFS-055')),
  ('NEC-14', 'Los reasignados firman a más tardar el último día de septiembre.', E('CONV-118')),
  ('NEC-18', 'Para pagar se necesita además el contrato de prestación de servicios técnicos firmado.', E('MFS-123')),
  ('NEC-20', 'Estudios técnicos forestales: 70 y 30 por ciento. Certificación FSC: 50 y 50.', E('MFS-026 MFS-027 MFS-028 MFS-029')),
  ('NEC-22', 'En estudios técnicos se entrega la bitácora para la autorización del programa de manejo o el resolutivo; en certificación, la solicitud o el plan de auditoría.', E('MFS-076 MFS-077 MFS-078')),
  ('NEC-30', 'La graduación ocurre cuando la persona recibe el recurso y cumple todas las actividades del contrato.', E('MFS-091')),
 ],
 'Programa Estatal de Guardabosques': [
  ('NEC-01', 'Solo se emite convocatoria para nuevas personas beneficiarias si hay suficiencia presupuestal y no existe lista de espera.', E('PEGR-105')),
  ('NEC-03', 'La asamblea del núcleo agrario designa al guardabosque y el órgano de representación presenta la solicitud en la Delegación. Para el año siguiente basta un escrito de ratificación firmado por el órgano de representación.', E('PEGR-004 PEGR-006 PEGR-043 PEGR-041')),
  ('NEC-08', 'Si hay que reponer documentación, se notifica a la persona solicitante dentro de diez días naturales.', E('PEGR-029')),
  ('NEC-14', 'Se seleccionan las personas con mayor puntaje en los criterios de priorización hasta alcanzar la capacidad de atención.', E('PEGR-030')),
  ('NEC-18', 'El contrato lo firma el guardabosque después de la aprobación del Comité de Admisión y Seguimiento (CASPEG).', E('PEGR-112 PEGR-052')),
  ('NEC-20', 'El apoyo es de $25,550 al año, dividido hasta en cuatro ministraciones por transferencia, y cada una depende de los reportes mensuales.', E('PEGR-009 PEGR-010 PEGR-011')),
  ('NEC-29', 'El incumplimiento sin causa justificada lleva a la suspensión o a la cancelación del apoyo, y en caso de baja el CASPEG aprueba la sustitución con alguien de la lista de espera.', E('PEGR-117 PEGR-118 PEGR-119')),
  ('NEC-30', 'El cierre y la graduación se dan cuando el CASPEG sesiona y acuerda el cierre del ejercicio.', E('PEGR-082')),
 ],
}
NECD = {n[0]: n for n in NEC}
USA = {
 'M1': 'Instancia ejecutora\nComité y área responsable del programa\nPersonas interesadas (consulta)',
 'M2': 'Persona solicitante\nDelegación Regional Forestal\nInstancia ejecutora',
 'M3': 'Delegación Regional Forestal (personal técnico)\nÁrea responsable del programa\nUnidad Jurídica\nInstancia ejecutora',
 'M4': 'Comité del programa\nÁrea responsable del programa\nInstancia ejecutora\nPúblico en general (consulta de resultados)',
 'M5': 'Delegación Regional Forestal\nÁrea responsable del programa\nUnidad Jurídica\nDirección de Administración\nPersona beneficiaria (firma y confirma el pago)',
 'M6': 'Persona beneficiaria\nGuardabosque\nDelegación Regional Forestal\nViveros de PROBOSQUE\nDirección de Protección Forestal\nÁrea responsable del programa',
 'M7': 'Instancia ejecutora\nComité del programa\nUnidad Jurídica\nÓrganos de control',
 'BC': 'Todas las áreas\nÓrgano Interno de Control',
}
MODN = {m[0]: m[1] for m in ETAPAS}

# ------------------------------------------------------------------ documento
blocks = []; add = blocks.append
add(H2('Lo que encontramos'))
add(dict(B4[1]))
add(dict(type='pagebreak')); add(dict(type='toc'))

add(H1('1. Cómo trabajamos'))
add(P('Leímos completos los documentos oficiales y sacamos cada regla que dice quién hace qué, con la frase textual, el numeral y la página de la Gaceta. Después comprobamos con un programa que cada frase aparece tal cual en el PDF.'))
add(P('Con esa base seguimos cinco pasos. Identificamos los roles que nombran los documentos. Reconstruimos cómo se hace hoy cada trámite, paso por paso. De ahí sacamos los problemas: lo que hoy se resuelve a mano, se repite o depende de avisos y plazos que nadie controla. Escribimos las necesidades como los mecanismos que PROBOSQUE y los demás actores necesitan para atender esos problemas. Al final agrupamos las necesidades en los módulos de la propuesta de solución.'))
add(T([2280] * 6, ['Fuente', 'Evidencia', 'Proceso actual', 'Problema', 'Necesidad', 'Módulo'], [[
 'Reglas de Operación, convocatorias, Manual General de Organización, formatos y listados oficiales', 'Frase textual con numeral y página, por ejemplo PSAH-110',
 'Quién hace cada paso hoy, según las reglas (sección 4)', 'Qué se complica, a quién afecta y cómo se resolvería (P-01 a P-21)', 'El mecanismo que se necesita para resolverlo (NEC-01 a NEC-33)', 'Dónde queda en la propuesta (M1 a M7 y base común)']], zebra=False))
add(P('Para seguir el rastro de cualquier cosa: cada módulo dice qué necesidades cubre, cada necesidad dice qué problema atiende y de qué numerales sale, cada problema dice en qué evidencias se basa, y cada clave de evidencia tiene en el Anexo A su frase textual y su página.'))
add(H2('1.1 Claves que usamos'))
t9 = json.loads(json.dumps(B4[9])); t9['rows'] = [r for r in t9['rows'] if not (r[0]['t'].startswith('ROL, NG') or r[0]['t'].startswith('MEC'))]
t9['rows'] += [[b('OBS'), 'Observaciones nuestras con cita', 'OBS-001: la tabla de puntaje de PSAHEM pasa del criterio 9 al 12'],
               [b('ROL, P, NEC, M'), 'Rol, problema, necesidad y módulo de la propuesta', 'NEC-11, el dictamen jurídico, queda en el módulo M3']]
add(t9)

def limpia(bk):
    s = json.dumps(bk, ensure_ascii=False)
    s = re.sub(r' Queda como riesgo R-\d+\.', '', s); s = re.sub(r' \(riesgo R-\d+\)', '', s)
    return json.loads(s)
def renum(bk, a, bnew):
    bk = limpia(bk)
    if bk.get('type') == 'h1': bk['t'] = re.sub(r'^' + str(a) + r'(\.| )', lambda m_: str(bnew) + m_.group(1), bk['t'], count=1)
    elif bk.get('type') == 'h2': bk['t'] = re.sub(r'^' + str(a) + r'\.', str(bnew) + '.', bk['t'], count=1)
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
add(P('Cada necesidad es un mecanismo para resolver algo concreto. La redactamos como «mecanismo para…» seguido de lo que debe permitir, para que al leer la propuesta se pueda comprobar si quedó cubierta o no.'))
add(P('El eje es PROBOSQUE. La mayoría de los mecanismos los ocupan sus áreas: la Delegación recibe y verifica, el área responsable dictamina y formaliza, la Unidad Jurídica dictamina lo legal, la Dirección de Administración paga. Las personas solicitantes y beneficiarias reciben lo que esas áreas emiten. Lo que ellas hacen directamente es presentar su solicitud, adjuntar sus documentos, comprobar sus actividades y confirmar lo que reciben.'))
add(P('Los seis programas siguen casi el mismo trámite, así que las necesidades son comunes y la columna de programas dice en cuáles aplica. Lo que cambia de un programa a otro (plazos, porcentajes de pago, formatos, quién interviene) está en la sección 6.2.'))
add(H2('6.1 Necesidades comunes'))
W = [850, 1650, 2600, 3850, 1250, 850, 2630]; HD = ['ID', 'Actor', 'Necesidad', 'Descripción procedimental', 'Programas', 'Problema', 'Origen / documento que lo justifica']
for mid, mname, _ in ETAPAS:
    rows = [n for n in NEC if n[1] == mid]
    add(dict(type='h3', t=f'{"Base común" if mid == "BC" else "Etapa " + mid[1] + ". " + mname}'))
    add(T(W, HD, [[b(n[0]), b(n[2]), n[3], n[4], n[5], n[6].replace(', ', '\n'), origen(n[7])] for n in rows], small=[6], split=True))
for x in blocks:
    if x.get('type') == 'h3' and x['t'].startswith('Etapa M'): pass
add(H2('6.2 Particularidades por programa'))
add(P('Estas son las diferencias que tiene cada programa sobre la necesidad común. No son necesidades nuevas. Dicen qué tiene que contemplar el mecanismo cuando se usa en ese programa.'))
for pname, rows in PART.items():
    add(dict(type='h3', t=pname))
    add(T([3600, 6400, 3680], ['Necesidad', 'Particularidad', 'Origen'],
          [[dict(lines=[dict(t=r[0], bold=True), dict(t=NECD[r[0]][3], size=15)]), r[1], origen(r[2])] for r in rows], small=[2], split=True))
add(H2('6.3 Qué necesidades atienden cada problema'))
add(P('Esta tabla es la de la sección 5 vista al revés. Sirve para comprobar que ningún problema se quedó sin necesidad.'))
def por_prob(pid): return [n[0] for n in NEC if pid in [x.strip() for x in n[6].split(',')]]
add(T([900, 5000, 7780], ['Problema', 'Solución', 'Necesidades que lo atienden'], [[b(p[0]), p[4], ', '.join(por_prob(p[0]))] for p in PROB]))

# 7 propuesta por módulos
add(H1('7. Propuesta de solución por módulos'))
add(P('Proponemos un solo sistema para los seis programas, organizado por las etapas del trámite y no por programa. Las etapas son las mismas en todos: se publica una convocatoria, se reciben solicitudes, se dictaminan, se aprueban, se formalizan y pagan, se da seguimiento y se cierra. Si hiciéramos un módulo por programa repetiríamos casi lo mismo seis veces.'))
add(P('Lo que cambia por programa no se programa aparte. Se configura en el módulo de convocatorias cada ejercicio (NEC-02), y cada módulo lo aplica cuando trabaja con una solicitud de ese programa. Las particularidades de la sección 6.2 son justo lo que esa configuración tiene que permitir.'))
add(T([700, 2100, 5200, 2600, 3080], ['Clave', 'Módulo', 'Qué hace', 'Necesidades que cubre', 'Quién lo usa'],
      [[b(m[0]), b(m[1]), m[2], ', '.join(n[0] for n in NEC if n[1] == m[0]),
        USA[m[0]]] for m in ETAPAS]))
add(P('Las 33 necesidades quedan en algún módulo y ninguna en dos. La base común no es una pantalla aparte: son las reglas de acceso y de datos personales que respetan todos los módulos, más el registro de quejas.'))

# referencias y anexo
add(H1('8. Referencias'))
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
  'Este documento analiza quién hace cada cosa en los seis programas de apoyo de la Protectora de Bosques del Estado de México (PROBOSQUE), qué problemas tiene hoy cada trámite, qué mecanismos se necesitan para resolverlos y cómo los agruparíamos en un sistema.',
  M4['portada'][2],
  'El análisis es documental. Todo sale de las Reglas de Operación y convocatorias de 2026, el Manual General de Organización, los formatos de Solicitud Única y los listados de resultados que publica PROBOSQUE. Cuando un documento no dice algo lo señalamos en vez de suponerlo.'],
 blocks=blocks)
json.dump(model, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False)
json.dump(dict(prob=[dict(id=p[0], problema=p[2], actor=p[3], solucion=p[4], origen=origen(PEV[p[0]])) for p in PROB],
               nec=[dict(id=n[0], modulo=n[1], actor=n[2], necesidad=n[3], desc=n[4], programas=n[5], prob=n[6], origen=origen(n[7]), evid=n[7]) for n in NEC],
               part=[dict(prog=k, nec=r[0], texto=r[1], origen=origen(r[2]), evid=r[2]) for k, v in PART.items() for r in v],
               mod=[dict(id=m[0], nombre=m[1], hace=m[2], nec=[n[0] for n in NEC if n[1] == m[0]]) for m in ETAPAS]),
          open(sys.argv[1].replace('.json', '_data.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print('necesidades', len(NEC), '| particularidades', sum(len(v) for v in PART.values()), '| problemas', len(PROB), '| evidencias citadas', len(ids), '| inexistentes', miss, '| cita no encontrada', bad)
print('problemas sin necesidad:', [p[0] for p in PROB if not por_prob(p[0])])
print('necesidades que no empiezan con Mecanismo:', [n[0] for n in NEC if not n[3].startswith('Mecanismo')])
print('restos:', sorted(set(re.findall(r'NG-\d+|RF-\d+|RNF-\d+|HU-\d+|\bR-\d\d\b|MVP|sprint', text))))
