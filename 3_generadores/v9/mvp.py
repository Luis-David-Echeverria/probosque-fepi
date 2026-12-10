# -*- coding: utf-8 -*-
"""Plan del MVP con Programación Extrema (XP): metodología, arquitectura, historias de usuario,
plan de entregas e iteraciones. Usa las necesidades de datos.json; de las historias salen los servicios de cada módulo (servicios.py)."""
import json, sys
import os as _os; S = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))).replace(chr(92), '/') + '/'
sys.path.insert(0, S + 'shared')
from base import EV, LSTD, check_cite, ids_in, idkey, corto, ubic, origen
from PIL import Image

D = json.load(open(S + 'v9/datos.json', encoding='utf-8'))
NEC = {n[0]: n for n in D['NEC']}; MOD = D['MOD']; ETN = {e[0]: e[1] for e in D['ETAPAS']}
sys.path.insert(0, S + 'v9')
from servicios import servicios, origen_historia

def P(t, **k): return dict(type='p', t=t, **k)
def H1(t, brk=True): return dict(type='h1', t=t, brk=brk)
def H2(t): return dict(type='h2', t=t)
def H3(t): return dict(type='h3', t=t)
def T(w, h, r, **o): return dict(type='table', widths=w, header=h, rows=r, opts=o)
def b(t, **k): return dict(t=t, bold=True, **k)
def c(t, **k): return dict(t=str(t), align='center', **k)
def IMG(f, w, cap):
    iw, ih = Image.open(S + f).size; return dict(type='image', path=S + f, w=w, h=round(w * ih / iw), caption=cap)

VEL = 34   # puntos por iteración de dos semanas (supuesto)
DEL, EJE, AREA, PUB = 'oficina receptora de la Delegación', 'instancia ejecutora', 'área responsable del programa', 'persona interesada'

# (título, rol, quiero, para, NEC, prioridad, puntos, entrega, iteración, [pruebas de aceptación])
HU = [
 # ---------------- Entrega 1 · MVP · iteración 1: recibir una solicitud
 ('Crear la convocatoria del ejercicio', 'instancia ejecutora', 'dar de alta la convocatoria del ejercicio con los programas y conceptos que abre, las fechas de recepción y cierre, y las Delegaciones que reciben',
  'que el sistema solo acepte solicitudes de lo que está abierto y dentro de sus fechas', 'NEC-01', 'Alta', 5, 1, 1,
  ['Con la convocatoria 2026 cargada, una solicitud de PSAHEM o Capturando Carbono se puede registrar del día hábil siguiente a la publicación al 27 de marzo de 2026, y no antes ni después (CONV-091).',
   'Un programa o concepto que no está abierto en la convocatoria no aparece al capturar la solicitud.']),
 ('Catálogo de documentos por programa y tipo de persona', 'instancia ejecutora', 'registrar los documentos que pide cada programa y a qué tipo de persona o concepto aplica cada uno',
  'que la ventanilla no tenga que decidir a mano qué documentos le tocan a cada solicitud', 'NEC-03', 'Alta', 5, 1, 1,
  ['El catálogo 2026 tiene los 11 documentos del formato FO-PB-501A con su regla de aplicación; los números 1 a 8 aplican a todos los programas según el tipo de persona (FORM-009).',
   'Al cambiar el catálogo del ejercicio siguiente, las solicitudes ya recibidas conservan la lista con la que se recibieron.']),
 ('Plazos y días inhábiles', 'instancia ejecutora', 'configurar el plazo para completar documentos y los días inhábiles del ejercicio',
  'que el cálculo de fechas límite siga la convocatoria vigente', 'NEC-03', 'Alta', 2, 1, 1,
  ['El plazo configurado para 2026 es de cinco días hábiles (CONV-085).', 'Un día marcado como inhábil no cuenta para ningún plazo.']),
 ('Recibir solo predios de la Delegación', 'oficina receptora de la Delegación', 'que el sistema me impida registrar una solicitud cuyo predio está en un municipio que no me corresponde',
  'cumplir con que la solicitud solo se entrega en la Delegación del municipio del predio', 'NEC-10', 'Alta', 3, 1, 1,
  ['Un predio de un municipio de otra Delegación no se puede registrar, y el sistema indica qué Delegación le corresponde (CONV-076, CONV-078).']),
 ('Capturar la solicitud única', 'oficina receptora de la Delegación', 'capturar la solicitud en el orden del formato: persona solicitante, predio, programas y conceptos con su superficie',
  'registrar lo que la persona entrega sin reaprender el trámite', 'NEC-04', 'Alta', 5, 1, 1,
  ['Las secciones de captura siguen el orden I a IV del formato FO-PB-501A.', 'Una misma solicitud puede pedir varios programas, cada uno con su superficie (FORM-002).',
   'El tipo de persona es uno de los que pide el formato: propietario, poseedor, núcleo agrario, sociedad u otro (FORM-003).']),
 ('Lista de documentos que aplica', 'oficina receptora de la Delegación', 'ver solo los documentos que le corresponden a la solicitud según su programa y tipo de persona',
  'revisar la entrega contra la lista correcta', 'NEC-04', 'Alta', 3, 1, 1,
  ['Para un núcleo agrario que pide PSAHEM aparecen los documentos 1 a 6, y el 11 si el predio está certificado.', 'Para una persona física sin representante que pide PSAHEM aparecen los documentos 1 a 4, y el 11 si el predio está certificado.',
   'Si se marca Restauración Forestal Integral se agrega el proyecto técnico (FORM-011).']),
 ('Marcar documentos y calcular la fecha límite', 'oficina receptora de la Delegación', 'marcar los documentos entregados y que el sistema calcule hasta qué día se pueden entregar los faltantes',
  'no contar los días a mano', 'NEC-10', 'Alta', 5, 1, 1,
  ['Una solicitud recibida el martes 3 de marzo de 2026 con un faltante vence el martes 10 de marzo (CONV-085).',
   'Una recibida el miércoles 25 de marzo vence el viernes 27, que es el cierre (CONV-086, CONV-091).',
   'Una recibida el martes 10 de marzo vence el miércoles 18, porque el lunes 16 es inhábil.']),
 ('Asignar el folio', 'oficina receptora de la Delegación', 'que cada solicitud reciba un folio con el año, la Delegación y un consecutivo',
  'identificarla en todo el trámite', 'NEC-11', 'Alta', 3, 1, 1,
  ['El folio sigue el patrón de los listados publicados: PB, dos dígitos del año, dos de la Delegación y un consecutivo (LST-021).', 'Dos solicitudes nunca reciben el mismo folio, aunque se registren al mismo tiempo.']),
 ('Emitir el acuse o el comprobante', 'oficina receptora de la Delegación', 'imprimir el acuse con los documentos faltantes y su fecha límite, o el comprobante de recepción si la solicitud está completa',
  'entregarle a la persona una constancia que pueda comprobar', 'NEC-10', 'Alta', 3, 1, 1,
  ['El comprobante trae nombre del predio, municipio, folio, el espacio para lugar y fecha de la visita técnica y el nombre de quien recibe (FORM-008). En lugar del sello de goma lleva el sello digital de la recepción (HU-60).',
   'Si falta documentación, el acuse dice cuáles faltan y hasta qué fecha se pueden entregar (CONV-084).']),
 # ---------------- iteración 2: controlar el expediente
 ('Usuarios por área y Delegación', 'responsable de sistemas de PROBOSQUE', 'dar de alta usuarios con su perfil, su área y su Delegación',
  'que cada persona vea solo lo que le toca', 'NEC-38', 'Alta', 5, 1, 2,
  ['Un usuario de la Delegación 01 no puede ver ni abrir solicitudes de otra Delegación.', 'El tratamiento de datos personales sigue la ley estatal de protección de datos (PSAH-055).']),
 ('Bitácora de cambios', 'instancia ejecutora', 'consultar quién creó o cambió cada solicitud y cuándo',
  'responder por la integración del expediente', 'NEC-38', 'Media', 3, 1, 2,
  ['Cada alta o cambio de una solicitud o de sus documentos queda con usuario, fecha y hora, y no se puede borrar desde la aplicación.']),
 ('Bandeja de pendientes', 'oficina receptora de la Delegación', 'ver mis solicitudes pendientes ordenadas por fecha límite',
  'atender primero las que están por vencer', 'NEC-10', 'Alta', 2, 1, 2,
  ['La bandeja muestra primero la solicitud con la fecha límite más próxima, con su folio y sus faltantes.']),
 ('Desechar al vencer el plazo', 'oficina receptora de la Delegación', 'que una solicitud que no se completó en el plazo pase a desechada',
  'aplicar la regla igual en todas las Delegaciones', 'NEC-10', 'Alta', 2, 1, 2,
  ['Al día hábil siguiente de su fecha límite, una solicitud con faltantes queda como desechada y ya no se puede completar (CONV-087).']),
 ('Avisar faltantes con constancia', 'oficina receptora de la Delegación', 'registrar cada aviso que le doy a la persona sobre documentos faltantes o complementarios, con fecha y medio',
  'poder probar cuándo se le avisó', 'NEC-12', 'Alta', 3, 1, 2,
  ['Cada aviso queda con fecha, medio y usuario, y se ve en el historial de la solicitud (FORM-013).']),
 ('Consulta pública por folio', 'persona solicitante', 'consultar con mi folio el estado de mi solicitud',
  'saber qué me falta y hasta cuándo sin ir a la Delegación', 'NEC-12', 'Alta', 3, 1, 2,
  ['Con el folio se ven el estado, los documentos faltantes y la fecha límite.', 'La consulta no muestra nombre, CURP ni datos del predio (PSAH-098).']),
 ('Digitalizar y validar el expediente', 'instancia ejecutora', 'adjuntar los documentos escaneados de cada solicitud y marcar el expediente como validado',
  'trabajar con el expediente digital', 'NEC-11', 'Alta', 5, 1, 2,
  ['Cada documento marcado como entregado puede tener su archivo escaneado.', 'Un expediente solo se puede validar si tiene todos los documentos que le aplican (PSAH-144).']),
 ('Turnar expedientes al área central', 'oficina receptora de la Delegación', 'turnar los expedientes completos al área responsable del programa',
  'que lleguen a quien los va a dictaminar', 'NEC-10', 'Alta', 2, 1, 2,
  ['Un expediente turnado aparece en la bandeja del área responsable de su programa, con la fecha de turno (PSAH-051).']),
 ('Ligar persona y predio ya registrados', 'oficina receptora de la Delegación', 'encontrar por CURP o nombre a una persona o un predio que ya está en el sistema',
  'no volver a capturarlos y seguir a la persona entre programas y años', 'NEC-11', 'Media', 3, 1, 2,
  ['Al capturar una CURP que ya existe, el sistema propone la persona registrada y sus predios.']),
 ('Publicar la convocatoria', 'instancia ejecutora', 'publicar la convocatoria cuando esté lista',
  'que aparezca en la parte pública con sus formatos', 'NEC-02', 'Alta', 3, 1, 2,
  ['Una convocatoria publicada aparece en la parte pública con sus fechas, programas y formatos descargables.', 'Una convocatoria en borrador no se ve en la parte pública.']),
 # ---------------- iteración 3: casos particulares
 ('Consultar la convocatoria y sus documentos', PUB, 'ver qué documentos me pedirían según el programa y mi tipo de persona',
  'llegar a la Delegación con todo', 'NEC-02', 'Media', 3, 1, 3,
  ['Al elegir programa y tipo de persona se muestra la misma lista que vería la ventanilla.']),
 ('Refrendo con el folio anterior', 'oficina receptora de la Delegación', 'registrar un refrendo citando el folio anterior y reutilizando la documentación legal que ya está en archivo',
  'que la persona solo entregue lo que el formato pide en refrendos', 'NEC-05', 'Alta', 5, 1, 3,
  ['Si la documentación legal tiene tres años o menos en archivo, solo se piden la solicitud, la CURP y lo actualizado (FORM-012).',
   'La opción de refrendo solo aparece en PSAHEM, Capturando Carbono, Restauración (modalidad dos y Preservación) y Plantaciones (mantenimiento).']),
 ('Solicitud del núcleo agrario en Guardabosques', 'oficina receptora de la Delegación', 'registrar la solicitud del núcleo agrario con la persona que designó su asamblea',
  'cumplir con las reglas de Guardabosques', 'NEC-06', 'Alta', 3, 1, 3,
  ['Se exige el acta de asamblea inscrita ante el RAN o el acuse de su trámite (PEGR-017).', 'Un núcleo agrario no puede tener dos guardabosques en el mismo ejercicio (PEGR-040).']),
 ('Ratificación anual del guardabosque', 'oficina receptora de la Delegación', 'registrar el escrito de ratificación del guardabosque para el año siguiente',
  'que continúe sin repetir toda la solicitud', 'NEC-07', 'Media', 3, 1, 3,
  ['La ratificación solo pide el escrito firmado por el órgano de representación vigente (PEGR-041).', 'La ratificación queda pendiente hasta que la aprueba el CASPEG.']),
 ('Adjuntar el proyecto técnico', 'persona solicitante', 'que el proyecto técnico y su shapefile se agreguen al expediente de mi solicitud',
  'cumplir con Restauración Forestal Integral', 'NEC-08', 'Alta', 3, 1, 3,
  ['El shapefile se recibe completo en un solo archivo comprimido (PTRFI-026).', 'El expediente registra la superficie declarada en el proyecto para compararla con la del shapefile (PTRFI-013).']),
 ('Conceptos, modalidades y montos', 'instancia ejecutora', 'registrar los conceptos, modalidades, montos y superficies de cada programa en el ejercicio',
  'que la solicitud solo ofrezca lo que dicen las reglas vigentes', 'NEC-03', 'Media', 5, 1, 3,
  ['Los conceptos de la convocatoria 2026 se pueden capturar con su monto y su unidad.']),
 ('Copiar parámetros al ejercicio siguiente', 'instancia ejecutora', 'copiar los parámetros de un ejercicio al siguiente',
  'solo ajustar lo que cambió en las reglas', 'NEC-03', 'Media', 3, 1, 3,
  ['La copia crea un ejercicio en borrador con los mismos conceptos, requisitos y plazos, sin tocar el anterior.']),
 ('Solicitud de Manejo Forestal Sustentable', 'oficina receptora de la Delegación', 'capturar las solicitudes de Manejo Forestal Sustentable con su formato FO-PB-501B',
  'atender ese programa en la misma ventanilla', 'NEC-04', 'Media', 5, 1, 3,
  ['La captura pide los datos del prestador de servicios forestales propuesto (FORM-017).', 'Para estudios técnicos forestales se pide el polígono en shapefile (FORM-018).']),
 # ---------------- Entrega 2: dictaminación y aprobación
 ('Tabla de puntos por programa', 'instancia ejecutora', 'registrar la tabla de puntos y los criterios de desempate de cada programa', 'que la calificación sea igual para todas las solicitudes', 'NEC-03', 'Alta', 3, 2, 4,
  ['Cada criterio de la tabla de puntos 2026 de un programa queda con su puntaje máximo.']),
 ('Levantamiento del polígono en campo', 'personal técnico de la Delegación', 'registrar el polígono y los datos técnicos que levanto en la visita', 'que el dictamen técnico use lo levantado', 'NEC-13', 'Alta', 5, 2, 4,
  ['La visita queda con fecha, polígono, superficie y observaciones ligados a la solicitud.']),
 ('Dictamen técnico con puntaje', AREA, 'emitir el dictamen técnico de una solicitud con su calificación', 'determinar si el terreno es factible', 'NEC-14', 'Alta', 5, 2, 4,
  ['El puntaje se calcula con la tabla de puntos del programa en ese ejercicio.']),
 ('Dictamen jurídico', 'Unidad Jurídica', 'emitir el dictamen jurídico de una solicitud por separado del técnico', 'dejar constancia de la procedencia legal', 'NEC-15', 'Alta', 5, 2, 4,
  ['El sistema avisa si la persona o el predio están en el listado de incumplidos antes de emitir el dictamen.']),
 ('Listado preliminar con motivos', EJE, 'generar el listado preliminar de solicitudes factibles y no factibles con el motivo de cada rechazo', 'presentarlo al comité', 'NEC-16', 'Alta', 3, 2, 4,
  ['Cada solicitud no factible tiene al menos un motivo con el numeral de las reglas que incumple.']),
 ('Sesiones y acuerdos del comité', 'secretaría del comité', 'registrar cada sesión con su quórum, votos, acuerdos y acta', 'que cada acuerdo quede ligado a sus solicitudes', 'NEC-17', 'Alta', 5, 2, 5,
  ['No se puede registrar un acuerdo en una sesión sin quórum.']),
 ('Asignación según presupuesto', 'comité del programa', 'asignar apoyos a las solicitudes factibles hasta donde alcance el presupuesto', 'aplicar el orden y el puntaje de las reglas', 'NEC-18', 'Alta', 5, 2, 5,
  ['La suma de lo asignado no puede pasar del presupuesto del programa.']),
 ('Lista de espera y reasignaciones', 'comité del programa', 'administrar la lista de espera y reasignar lo que se libera', 'aprovechar los recursos liberados', 'NEC-18', 'Media', 3, 2, 5,
  ['Una reasignación toma la siguiente solicitud de la lista de espera y queda ligada al acuerdo que la autoriza.']),
 ('Publicar resultados con totales', EJE, 'publicar las listas de resultados con totales calculados', 'evitar errores de suma y conteo', 'NEC-19', 'Alta', 3, 2, 5,
  ['Los subtotales y conteos se calculan de los registros y coinciden con el detalle de la lista (LST-005).']),
 ('Padrón de beneficiarios', EJE, 'consultar el padrón actualizado de cada programa', 'tenerlo disponible sin armarlo aparte', 'NEC-20', 'Media', 3, 2, 5,
  ['El padrón sale de las mismas solicitudes aprobadas y refleja bajas y sustituciones.']),
 ('Sustituir el proyecto técnico', 'persona beneficiaria', 'sustituir mi proyecto técnico cuando me asignan otra superficie', 'ajustarlo dentro del plazo', 'NEC-09', 'Media', 3, 2, 5,
  ['El sistema marca el plazo de diez días hábiles para entregar el proyecto modificado (REST-049).']),
 # ---------------- Entrega 3: formalización y pagos
 ('Notificar aprobación y citar a firma', 'oficina receptora de la Delegación', 'registrar el aviso de aprobación y la cita a firma', 'que el plazo para firmar corra desde una fecha comprobable', 'NEC-21', 'Alta', 3, 3, 6,
  ['La cita queda con fecha de aviso y el plazo para firmar se calcula desde ahí.']),
 ('Generar el contrato con sus adjuntos', AREA, 'generar el contrato de adhesión desde el modelo validado, con el programa de actividades y los datos bancarios', 'no volver a capturar lo aprobado', 'NEC-22', 'Alta', 5, 3, 6,
  ['El contrato toma monto, superficie y datos de la persona de la solicitud aprobada.']),
 ('Controlar la firma en plazo', AREA, 'ver qué contratos no se han firmado y cuánto les queda', 'dar de baja a tiempo los que no se firmen', 'NEC-22', 'Media', 2, 3, 6,
  ['Un contrato sin firma al vencer su plazo aparece como causa de baja.']),
 ('Solicitar una ministración', AREA, 'generar la solicitud de cada ministración con el soporte que la libera', 'enviarla completa a la Dirección de Administración', 'NEC-23', 'Alta', 3, 3, 6,
  ['No se puede solicitar la segunda ministración sin la verificación o el entregable que pide el programa.']),
 ('Dispersión y notificación del pago', 'Dirección de Administración', 'registrar la dispersión de cada ministración y notificarla', 'saber qué se pagó y qué falta', 'NEC-24', 'Alta', 5, 3, 6,
  ['Cada ministración dispersada queda con fecha, monto y medio, y genera el aviso a la persona.']),
 ('Confirmar que se recibió el pago', 'oficina receptora de la Delegación', 'registrar el acuse de la persona de que recibió el pago', 'tener constancia de la entrega', 'NEC-25', 'Media', 2, 3, 6,
  ['El acuse queda ligado a la ministración que confirma (PEGR-115).']),
 # ---------------- Entrega 4: seguimiento, cierre y estadísticas
 ('Comprobación de actividades', 'persona beneficiaria', 'entregar la comprobación de mis actividades y avisar que terminé', 'liberar el último pago', 'NEC-26', 'Alta', 5, 4, 7,
  ['La comprobación queda ligada al contrato con su fecha de entrega.']),
 ('Registro de la verificación en campo', 'personal técnico de la Delegación', 'registrar cada visita de verificación con minuta, superficie, sobrevivencia, fotos y ubicación', 'que sirva de soporte del pago', 'NEC-27', 'Alta', 5, 4, 7,
  ['Una verificación sin minuta firmada no libera el pago.']),
 ('Entrega de planta', 'vivero de PROBOSQUE', 'registrar la planta entregada con su vale', 'controlar lo que se entrega y lo que se establece', 'NEC-28', 'Media', 3, 4, 7,
  ['Un vale vencido no se puede surtir.']),
 ('Reporte mensual del guardabosque', 'guardabosque', 'entregar mi reporte mensual de actividades', 'que se me pague', 'NEC-29', 'Alta', 5, 4, 7,
  ['El sistema muestra cuántos reportes faltan en el ejercicio.']),
 ('Evaluar los reportes del guardabosque', 'Dirección de Protección Forestal', 'evaluar cada reporte antes de que se pida el pago', 'constatar que se cumplieron las actividades', 'NEC-30', 'Alta', 2, 4, 7,
  ['Un reporte sin evaluación no permite solicitar el pago (PEGR-113).']),
 ('Capacitación y credencial', EJE, 'registrar la capacitación de cada guardabosque y la entrega de su credencial', 'cumplir con sus derechos', 'NEC-31', 'Baja', 2, 4, 7,
  ['Cada guardabosque muestra si recibió capacitación y credencial.']),
 ('Rendición de cuentas al núcleo agrario', 'guardabosque', 'adjuntar la evidencia de que informé a mi núcleo agrario', 'cumplir al cierre del ejercicio', 'NEC-32', 'Baja', 2, 4, 8,
  ['La evidencia queda ligada al guardabosque y al ejercicio (PEGR-059).']),
 ('Registro de prestadores', AREA, 'registrar a los prestadores de servicios técnicos y certificadoras con su acreditación', 'saber quién participa en cada apoyo', 'NEC-33', 'Media', 3, 4, 8,
  ['Un prestador sin acreditación vigente no se puede asignar a un apoyo.']),
 ('Incumplimientos y reintegros', EJE, 'llevar cada suspensión, cancelación, baja y reintegro hasta su cierre', 'que ningún caso quede abierto', 'NEC-34', 'Alta', 5, 4, 8,
  ['Cada caso tiene estado y acuerdo del comité, y un reintegro solo se cierra con el depósito registrado.']),
 ('Listado único de incumplidos', 'Unidad Jurídica', 'mantener un solo listado de incumplidos con un formato de folio', 'consultarlo al dictaminar', 'NEC-34', 'Alta', 3, 4, 8,
  ['Los registros históricos se cargan con su folio original y su programa.']),
 ('Resultados finales e informe anual', EJE, 'emitir los resultados finales y el informe anual de cada programa', 'presentarlos al comité', 'NEC-35', 'Media', 5, 4, 8,
  ['El informe anual se genera de los registros sin captura adicional.']),
 ('Estadísticas y evidencia de auditoría', EJE, 'obtener estadísticas por programa y el expediente completo de un apoyo', 'responder a las auditorías', 'NEC-36', 'Media', 5, 4, 8,
  ['El expediente de un apoyo reúne solicitud, dictámenes, acuerdo, contrato, pagos y verificaciones.']),
 ('Quejas y denuncias', 'comité del programa', 'registrar las quejas de cualquier canal y turnarlas al Órgano Interno de Control', 'darles seguimiento', 'NEC-37', 'Media', 3, 4, 8,
  ['Cada queja tiene folio, canal, fecha de turno y estado.']),
 # ---------------- Entrega 1 · MVP: solicitud en línea. Van al final para no cambiar los números de las demás historias.
 ('Llenar la solicitud en línea antes de ir a la Delegación', 'persona solicitante', 'llenar mi Solicitud Única en línea y saber al momento qué Delegación me toca, si mi superficie entra en el concepto y qué documentos me faltan',
  'llegar a la Delegación una sola vez y con todo completo', 'NEC-04', 'Alta', 3, 1, 2,
  ['Al elegir el municipio del predio, el sistema indica la Delegación que corresponde y el domicilio de su oficina (CONV-076, CONV-080).',
   'Una superficie fuera de los límites del concepto no se puede pre-registrar; por ejemplo, 5 hectáreas en PSAHEM, que pide al menos 20 (CONV-033).',
   'Al guardar, la persona recibe una clave de pre-registro y la lista de los documentos del formato FO-PB-501A que le falta reunir (FORM-009).',
   'Con la clave se consulta el pre-registro sin mostrar nombre, CURP ni datos del predio (PSAH-055).',
   'El pre-registro no sustituye la entrega: la solicitud se recibe cuando la persona se presenta en la Delegación (CONV-076).',
   'Al elegir el programa, el formulario muestra solo sus conceptos, explica cómo se paga y pide los datos propios de cada uno: tipo de vegetación y cobertura arbolada en PSAHEM, número de árboles en Capturando Carbono (CONV-033, CONV-048, CC-028).']),
 ('Recibir una solicitud pre-registrada', 'oficina receptora de la Delegación', 'traer con la clave de pre-registro lo que la persona ya capturó en línea',
  'cotejar los originales y recibir la solicitud sin capturarla de nuevo', 'NEC-10', 'Alta', 3, 1, 3,
  ['Con la clave, la captura aparece llena y la ventanilla marca los documentos que la persona entrega (CONV-083).',
   'Un pre-registro de un predio de otra Delegación no se puede traer, y el sistema indica cuál le corresponde (CONV-076).',
   'Un pre-registro se recibe una sola vez; después, su clave lleva al folio de la solicitud.']),
 # ---------------- Historias que salieron de la revisión con el profesor. Van al final para no cambiar los números de las demás.
 ('Acuse con sello digital en cada paso', 'instancia ejecutora', 'que cada paso del trámite deje en el expediente un acuse con sello digital que cualquiera pueda comprobar con su código',
  'tener evidencia de quién hizo qué y cuándo sin depender de sellos de goma ni de firmas en papel', 'NEC-36', 'Alta', 5, 4, 7,
  ['Recibir, turnar, dictaminar, publicar el resultado, notificar, firmar el contrato, pagar, confirmar el pago, comprobar, verificar, dar de baja, reintegrar y cerrar dejan cada uno un acuse en el expediente, con fecha, emisor y código.',
   'Con el código, cualquier persona comprueba en la parte pública que el acuse es auténtico, sin ver nombre, CURP ni datos del predio (PSAH-055).',
   'Si alguien cambia un acuse ya guardado, la comprobación lo marca como alterado.']),
 ('Estimar el apoyo con la calculadora', PUB, 'calcular con los datos de mi predio si entro en el concepto y cuánto apoyo me correspondería',
  'decidir si presento la solicitud y con qué superficie', 'NEC-02', 'Media', 3, 2, 4,
  ['Capturando Carbono: 10 hectáreas con 7,000 árboles dan 70% de densidad arbolada y un apoyo estimado de $20,000 (CC-028, CONV-049).',
   'PSAHEM cuenca alta: 100 hectáreas dan $350,000; con 500 hectáreas el apoyo se estima sobre el tope de 400, o de 450 con certificación FSC (CONV-034, CONV-035).',
   'Una superficie o una cobertura fuera de los límites del concepto se marca como no elegible y dice por qué (CONV-033, CONV-048, CONV-053).',
   'El resultado se presenta como estimación: la superficie factible la fija el dictamen técnico.']),
]
HU = [dict(id=f'HU-{i:02d}', t=h[0], rol=h[1], quiero=h[2], para=h[3], nec=h[4], pri=h[5], pts=h[6], ent=h[7], it=h[8], pa=h[9]) for i, h in enumerate(HU, 1)]
assert set(h['nec'] for h in HU) == set(NEC), set(NEC) - set(h['nec'] for h in HU)
ITS = sorted({h['it'] for h in HU}); PTS = {i: sum(h['pts'] for h in HU if h['it'] == i) for i in ITS}
assert all(v <= VEL for v in PTS.values()), PTS
ENT = {1: ('MVP: convocatorias y solicitudes', 'M1, M2 y usuarios de la base común', 'La persona llena su solicitud en línea y llega a la Delegación sabiendo qué documentos llevar; la Delegación la recibe sin capturarla de nuevo, controla faltantes y plazos, entrega acuse o comprobante con folio y turna el expediente; la persona consulta su folio.'),
       2: ('Dictaminación y aprobación', 'M3 y M4', 'Se levanta el polígono, se dictamina por separado lo técnico y lo jurídico, el comité aprueba según presupuesto y se publican resultados.'),
       3: ('Formalización y pagos', 'M5', 'Se cita a firma, se genera el contrato con sus adjuntos y se lleva cada ministración hasta la constancia de recibido.'),
       4: ('Seguimiento y cierre', 'M6, M7 y quejas', 'Se recibe la comprobación, se registran verificaciones y reportes, se cierran incumplimientos y salen informes y estadísticas.')}
OBJ = {1: 'Recibir una solicitud completa: convocatoria, catálogo de documentos, captura, plazo, folio y comprobante.',
       2: 'Controlar el expediente: usuarios, bitácora, bandeja, desechamiento, avisos, consulta pública, solicitud en línea, digitalización y turno.',
       3: 'Cubrir los casos particulares: recepción de solicitudes pre-registradas, refrendos, Guardabosques, proyecto técnico, Manejo Forestal Sustentable y parámetros completos.'}
MVP = [h for h in HU if h['ent'] == 1]
# historias de la entrega 1 que no entran en esta versión (README de 2_codigo_mvp)
PEND_MVP = {'HU-16': 'adjuntar los documentos escaneados.', 'HU-22': 'corresponde a Guardabosques.', 'HU-23': 'corresponde a Guardabosques.',
            'HU-24': 'el proyecto técnico corresponde a Restauración.', 'HU-26': 'copiar los parámetros de un ejercicio al siguiente.', 'HU-27': 'corresponde a Manejo Forestal Sustentable.'}
assert all(k in {h['id'] for h in MVP} for k in PEND_MVP)
SERV = servicios(D, HU); SDE = {s['hu']: s for s in SERV}   # un servicio por historia
def como(h): return f"Como {h['rol']}, quiero {h['quiero']}, para {h['para']}."

blocks = []; add = blocks.append
add(dict(type='toc')); add(dict(type='pagebreak'))

# 1
add(H1('1. Propósito y alcance', False))
add(P('Este documento es el plan del producto mínimo viable (MVP) del sistema de gestión de apoyos forestales de PROBOSQUE. Es el tercero de la serie: el Análisis de necesidades dice qué hace falta, la Propuesta de solución dice cómo se organiza el sistema, y este documento dice cómo lo vamos a construir, empezando por el MVP.'))
add(P('El MVP es la primera entrega de la propuesta: los módulos M1 Convocatorias y M2 Solicitudes y expedientes, más la parte de usuarios y permisos de la base común. Elegimos ese corte porque es el arranque del trámite, porque todo lo que se captura ahí lo usan los demás módulos, y porque ahí está el problema que pudimos medir: en PSAHEM 2026, 79 de las 143 solicitudes no factibles se rechazaron por incumplir requisitos (LST-003).'))
mvpn = sorted({h['nec'] for h in MVP})
add(T([2800, 10880], ['', 'MVP'], [
 [b('Módulos'), 'M1 Convocatorias, M2 Solicitudes y expedientes, y usuarios, permisos y bitácora de la base común'],
 [b('Necesidades que cubre'), ', '.join(mvpn) + f' ({len(mvpn)} de {len(NEC)})'],
 [b('Historias de usuario'), f"{len(MVP)} historias, {sum(h['pts'] for h in MVP)} puntos, en tres iteraciones de dos semanas"],
 [b('Qué deja funcionando'), ENT[1][2]],
 [b('Qué no incluye'), 'El plan de entregas (sección 5) deja el dictamen y la asignación en la entrega 2, los contratos y pagos en la 3, y el seguimiento y el cierre en la 4. Para que el flujo de los tres programas se pueda recorrer completo, esta versión adelanta una parte de cada una (sección 1.3).']], zebra=False))

add(H2('1.1 Alcance de esta versión'))
HECHAS = [h for h in MVP if h['id'] not in PEND_MVP]
add(P(f"El MVP está programado y se puede correr. Las historias consideran los seis programas, y esta versión implementa tres: PSAHEM, Capturando Carbono y Plantaciones Sustentables. De las {len(MVP)} historias de la entrega, esta versión incluye {len(HECHAS)}."))
add(T([2800, 10880], ['', 'Esta versión'], [
 [b('Programas implementados'), 'PSAHEM, Capturando Carbono y Plantaciones Sustentables. Restauración Hidrológico-Forestal, Manejo Forestal Sustentable y Guardabosques están en el catálogo y en las historias, y se programan después.'],
 [b('Historias incluidas'), ', '.join(h['id'] for h in HECHAS)],
 [b('Historias fuera de esta versión'), dict(lines=[dict(t=f"{h['id']} {h['t']}: {PEND_MVP[h['id']]}") for h in MVP if h['id'] in PEND_MVP])],
 [b('Pruebas automáticas'), '47 pruebas automáticas, todas en verde: reglas de negocio, aceptación de las historias, flujo completo de un apoyo, acuses y contraste de la interfaz.'],
 [b('Catálogo de municipios'), 'Los 125 municipios que atienden las nueve Delegaciones, con el domicilio y el teléfono de cada oficina, según la tabla de oficinas de la convocatoria (CONV-080, CONV-081, CONV-082). La convocatoria pública los muestra en un mapa del estado.']], zebra=False))
add(H2('1.2 Calculadora de masa forestal'))
add(P('El profesor pidió en la revisión una calculadora de masa forestal y, después, que sus funciones quedaran documentadas. Ningún documento oficial la describe como tal. La ligamos a la necesidad NEC-02, que pide que las personas consulten requisitos y montos, y la escribimos como la historia HU-61. Todo lo que calcula sale de la convocatoria y de las reglas de operación; no agrega criterios propios.'))
add(P('La calculadora es una sola función del componente de reglas. La usan tres pantallas con los mismos parámetros: la calculadora pública, la solicitud en línea y la captura en ventanilla. Así el monto que ve la persona antes de solicitar es el mismo que usa después el dictamen. La tabla describe cada función.'))
add(T([2500, 2700, 5080, 3400], ['Función', 'Qué recibe', 'Qué calcula', 'Fuente'], [
 [b('Densidad arbolada'), 'Número de árboles y superficie del predio (Capturando Carbono).', 'Árboles entre hectáreas, comparado con 1,000 árboles por hectárea, que es el 100%. El resultado no pasa de 100%. Ejemplo: 7,000 árboles en 10 ha dan 70%.', 'CC-028'],
 [b('Cobertura arbolada'), 'Porcentaje de cobertura que declara la persona (PSAHEM).', 'No se calcula: se toma el dato declarado y se compara con el mínimo. La visita técnica lo confirma.', 'CONV-033, CONV-036'],
 [b('Mínimo por tipo de vegetación'), 'Tipo de vegetación del predio.', 'PSAHEM: 50% en bosque templado y 40% en bosque tropical caducifolio y zonas semiáridas. Capturando Carbono: 60% en zonas templadas y 50% en las otras dos. Por debajo del mínimo, el predio se marca como no elegible y se dice cuánto le falta.', 'CONV-033, CONV-036, CONV-048'],
 [b('Límites de superficie'), 'Superficie y concepto.', 'Con menos del mínimo del concepto, no es elegible. Con más del máximo, el apoyo se estima sobre el máximo y se avisa. En PSAHEM cuenca alta el máximo sube de 400 a 450 ha con certificación FSC.', 'CONV-033, CONV-034, CONV-035, CONV-036, CONV-050, CONV-053'],
 [b('Apoyo estimado'), 'Superficie que se puede pagar y cuota del concepto.', 'Superficie por cuota por hectárea: $3,500 en PSAHEM cuenca alta ($3,600 con FSC), $1,500 en cuenca media y baja ($1,700 con FSC), $2,000 en Capturando Carbono y $10,000 en plantación comercial.', 'CONV-034, CONV-035, CONV-036, CONV-037, CONV-049, CONV-052'],
 [b('Pagos'), 'Programa, superficie y apoyo estimado.', 'Reparte el apoyo en sus ministraciones con la regla RN-10: 70% y 30%, o un solo pago en Capturando Carbono hasta 5 ha.', 'PSAH-022, PSAH-023, CC-018, CC-020, PLAN-011, PLAN-012']]))
add(P('La calculadora devuelve si el predio es elegible, la densidad o cobertura, el mínimo que le aplica, la superficie que se puede pagar, la cuota, el monto y los avisos que explican cada límite. Es una estimación: la superficie factible la fija el dictamen técnico después de la visita de campo. Sus pruebas automáticas usan los ejemplos de la historia HU-61.'))
add(H2('1.3 Adelanto de las entregas 2, 3 y 4: el flujo completo'))
add(P('Recibir bien una solicitud no basta para ver si el sistema mejora el trámite. En la revisión, el profesor pidió que el flujo de los programas elegidos se pudiera recorrer completo. Por eso esta versión adelanta de las entregas 2, 3 y 4 lo necesario para llevar un apoyo de PSAHEM, Capturando Carbono o Plantaciones Sustentables desde la solicitud en línea hasta su cierre. Las historias siguen en su entrega e iteración del plan; aquí decimos qué parte ya está programada y qué le falta a cada una.'))
add(T([2300, 5400, 5980], ['Etapa', 'Qué pasa en el sistema', 'A quién le toca'], [
 [b('1. Solicitud'), 'Solicitud en línea con clave de pre-registro, recepción en ventanilla, control de faltantes y plazo, folio y turno.', 'Persona solicitante y oficina receptora'],
 [b('2. Dictamen'), 'Dictamen técnico con superficie factible y puntaje, y dictamen jurídico por separado.', 'Área responsable del programa y Unidad Jurídica'],
 [b('3. Asignación'), 'Lista de beneficiarias y lista de espera según el presupuesto y el acuerdo del comité; resultados publicados por folio.', 'Instancia ejecutora'],
 [b('4. Contrato'), 'Se genera el Contrato de Adhesión, se notifica a la persona y corre el plazo de firma (RN-11). Al firmar se calculan las ministraciones (RN-10).', 'Área responsable y oficina receptora'],
 [b('5. Pagos'), 'Cada ministración se solicita, se dispersa y se confirma de recibido. Sin contrato firmado no hay pago.', 'Área responsable, Administración y Finanzas, y oficina receptora'],
 [b('6. Comprobación'), 'Informe final y verificación en campo con minuta firmada. Con menos de 70% de la superficie procede el reintegro (RN-12).', 'Oficina receptora de la Delegación'],
 [b('7. Cierre'), 'El apoyo se cierra solo cuando se recibió el último pago. Las bajas y los reintegros se resuelven con acuerdo del comité, y lo liberado se reasigna a la lista de espera.', 'Instancia ejecutora']], zebra=False))
add(P('En la pantalla de apoyos, el sistema dice en qué etapa va cada apoyo y a quién le toca el siguiente paso; cada perfil solo puede dar el suyo y no se puede saltar ninguno. Cada paso deja su acuse en el expediente (sección 1.4).'))
ADEL = [('HU-28', 'La tabla de puntos 2026 de PSAHEM está cargada con sus doce criterios y sus puntos (PSAH-032, PSAH-033, PSAH-034, PSAH-035).', 'Editarla en pantalla. Las reglas de Capturando Carbono y de Plantaciones mencionan el puntaje pero no publican tabla.'),
        ('HU-30', 'El área responsable dictamina cada concepto: factible o no, superficie factible y puntaje calculado con la tabla.', 'Nada de su prueba de aceptación.'),
        ('HU-31', 'La Unidad Jurídica emite su dictamen por separado, con su propio perfil.', 'El aviso de que la persona o el predio están en el listado de incumplidos.'),
        ('HU-32', 'El listado de factibles y no factibles sale con el motivo de cada rechazo.', 'Que el motivo lleve el numeral de las reglas que se incumple; hoy es texto libre.'),
        ('HU-34', 'Con el presupuesto y el acuerdo del comité, el sistema arma la lista de beneficiarias sin pasar del presupuesto.', 'Nada de su prueba de aceptación.'),
        ('HU-35', 'Las solicitudes factibles que no alcanzan presupuesto quedan en lista de espera, en orden. Lo que liberan las bajas, los reintegros y los pagos proporcionales se reasigna a la siguiente de la lista, con el acuerdo que lo autoriza (PSAH-127, CC-117, PLAN-096).', 'Nada de su prueba de aceptación.'),
        ('HU-36', 'Los resultados se publican por folio, sin nombres, con totales calculados de los mismos registros. La consulta por folio muestra el resultado.', 'Nada de su prueba de aceptación.'),
        ('HU-39', 'La Delegación registra la notificación y el medio; desde esa fecha el sistema calcula el límite para firmar.', 'Nada de su prueba de aceptación.'),
        ('HU-40', 'El contrato se registra con su número y toma monto, superficie y concepto de la solicitud aprobada. Capturando Carbono y Plantaciones piden el documento bancario para firmar (CC-066, PLAN-055).', 'Generar el documento del contrato desde el modelo validado, con el programa de actividades.'),
        ('HU-41', 'Un contrato sin firma al vencer el plazo aparece como causa de baja y ya no avanza.', 'Nada de su prueba de aceptación.'),
        ('HU-42', 'El área responsable solicita cada ministración. La segunda no se puede solicitar sin el informe final y la verificación.', 'Adjuntar el soporte como archivo.'),
        ('HU-43', 'Administración y Finanzas registra la dispersión con fecha, monto y medio. La persona lo ve en su consulta por folio.', 'El aviso por correo o mensaje.'),
        ('HU-44', 'La Delegación confirma que la persona recibió el pago; el acuse queda ligado a esa ministración.', 'Nada de su prueba de aceptación.'),
        ('HU-45', 'El informe final queda registrado con su fecha y ligado al contrato.', 'Que la persona beneficiaria lo entregue en línea con sus evidencias; hoy lo registra la Delegación.'),
        ('HU-46', 'La verificación guarda el porcentaje de superficie realizado. Sin minuta firmada no se puede guardar y no libera el pago (PSAH-024, PLAN-035).', 'Sobrevivencia, fotos y ubicación de la visita.'),
        ('HU-53', 'La baja lleva causa y acuerdo del comité; lo ya pagado queda por reintegrar y el caso se cierra hasta registrar el depósito.', 'Suspensiones y cancelaciones como casos distintos de la baja.'),
        ('HU-55', 'El tablero resume por programa los apoyos, contratos firmados, monto asignado y pagado, verificaciones, bajas, reintegros y cierres, calculados de los mismos registros.', 'El informe anual como documento.'),
        ('HU-56', 'Tablero de la instancia ejecutora y expediente de cada solicitud con la línea de sus acuses: recepción, dictámenes, resultado con su acuerdo, contrato, pagos y verificación.', 'Descargar el expediente en un solo archivo.'),
        ('HU-60', 'Cada paso deja un acuse con sello digital, y cualquiera lo comprueba con su código en la parte pública.', 'Nada de su prueba de aceptación.'),
        ('HU-61', 'La calculadora pública y la estimación dentro de la solicitud (sección 1.2).', 'Nada de su prueba de aceptación.')]
assert all(k in {h['id'] for h in HU} for k, _, _ in ADEL)
add(T([1100, 3200, 5000, 4380], ['Historia', 'Título', 'Qué ya hace esta versión', 'Qué le falta'], [[b(k), next(h['t'] for h in HU if h['id'] == k), a, f] for k, a, f in ADEL]))
add(P('No adelantamos la visita de campo con polígono (HU-29), las sesiones del comité (HU-33), el padrón (HU-37), la entrega de planta (HU-47) ni el listado único de incumplidos (HU-54). La superficie factible y el número de acuerdo se capturan a mano. Las historias de Guardabosques y de prestadores de servicios no aplican a los tres programas de esta versión.'))
add(H2('1.4 Acuses con sello digital'))
add(P('Los formatos actuales dan validez a un documento con el nombre, la firma y el sello de quien recibe (FORM-008, CONV-083). Un sello de goma no se puede comprobar a distancia y nada impide que el papel se altere después. El profesor pidió sustituirlos por algo que valide en digital la legitimidad de cada documento y que cada proceso emita un acuse que se guarde en el expediente.'))
add(P('Nuestra propuesta es un sello digital. Cuando alguien da un paso del trámite, el sistema guarda un acuse con el tipo de paso, el folio, la fecha, quién lo emitió y sus datos, y calcula con una llave que solo tiene el servidor un código corto, por ejemplo AC-7K4M-2QXD. Cada acuse incluye además la huella del acuse anterior del mismo expediente, de modo que forman una cadena. Cualquier persona escribe el código en la página «Verificar acuse» y el sistema vuelve a calcular el sello: si coincide, el acuse es auténtico; si alguien cambió algo en la base de datos, lo marca como alterado.'))
add(T([3000, 10680], ['', 'Sello digital'], [
 [b('Qué sustituye'), 'El sello de goma y la firma de quien recibe en el acuse y en el comprobante de recepción, y las constancias sueltas de cada paso posterior.'],
 [b('Qué no sustituye'), 'La firma de la persona beneficiaria en el Contrato de Adhesión ni la minuta de verificación firmada en campo, que las reglas piden (PSAH-158, CC-155, PLAN-122, PSAH-024). El sistema registra que existen y deja el acuse del paso.'],
 [b('Acuses que se emiten'), 'Recepción, turno, dictamen técnico, dictamen jurídico, resultado de la asignación, notificación, firma del contrato, pago, confirmación de recibido, comprobación, verificación, baja, reintegro y cierre.'],
 [b('Datos personales'), 'El acuse y su verificación muestran folio, fecha, emisor y los datos del paso. No llevan nombre, CURP ni datos del predio (PSAH-055).'],
 [b('Límites'), 'Ningún documento oficial describe una firma o un sello electrónico para estos programas, así que es propuesta nuestra y PROBOSQUE tendría que validarla y ajustar sus formatos. No es una firma electrónica avanzada: prueba que el acuse lo emitió el sistema y que no cambió, no la identidad de quien firma. Para eso haría falta la firma electrónica del Gobierno del Estado, que queda fuera del MVP.']], zebra=False))
add(P('Con esto, la evidencia de cada proceso queda al terminar el proceso y no hay que reunirla después: el expediente de una solicitud es la línea de sus acuses, de la recepción al cierre.'))

# 2 metodología
add(H1('2. Metodología: Programación Extrema (XP)'))
add(P('Trabajamos con Programación Extrema (XP). La elegimos por tres razones: el equipo es chico, el tiempo es corto y lo que más cambia en este sistema son las reglas de cada ejercicio, que es justo lo que XP maneja bien con entregas pequeñas y pruebas automáticas.'))
add(P('En XP los requerimientos se escriben como historias de usuario, y cada historia lleva sus pruebas de aceptación. Por eso no hay una especificación de requerimientos aparte: la historia con sus pruebas es el requerimiento, y cada una implementa un servicio de la propuesta y sale de una necesidad del análisis.'))
add(H2('2.1 Equivalencias con Scrum'))
add(P('Como el curso usa los términos de Scrum, esta tabla dice dónde está cada cosa en este plan.'))
add(T([3000, 3400, 7280], ['En Scrum', 'En XP', 'Dónde está en este documento'], [
 ['Historias de usuario', 'Historias de usuario con pruebas de aceptación', 'Sección 4'],
 ['Product backlog', 'Plan de entregas (todas las historias, priorizadas y estimadas)', 'Sección 5'],
 ['Sprint', 'Iteración de dos semanas', 'Sección 6'],
 ['Sprint backlog', 'Plan de la iteración: historias y tareas', 'Sección 6'],
 ['Incremento', 'Entrega pequeña que ya se puede usar', 'Secciones 5 y 6'],
 ['Definición de terminado', 'Pruebas de aceptación que pasan, más la definición de terminado', 'Sección 6.4'],
 ['Product owner', 'Cliente', 'Sección 2.2'],
 ['Scrum master', 'Entrenador (coach)', 'Sección 2.2'],
 ['Daily scrum', 'Reunión diaria de pie', 'Sección 2.3']]))
add(H2('2.2 Roles'))
add(T([2600, 11080], ['Rol', 'Qué hace'], [
 [b('Cliente'), 'Decide el valor de cada historia, escribe o aprueba sus pruebas de aceptación y elige qué entra en cada iteración. El cliente real sería PROBOSQUE; en el proyecto lo representa un integrante del equipo, que defiende lo que dicen las reglas de operación y la convocatoria.'],
 [b('Programadores'), 'Estiman las historias, las dividen en tareas, programan en pareja y escriben las pruebas unitarias antes del código.'],
 [b('Encargado de pruebas'), 'Automatiza las pruebas de aceptación y las corre en cada integración.'],
 [b('Encargado de seguimiento'), 'Mide la velocidad real de cada iteración y avisa si el plan no se va a cumplir.'],
 [b('Entrenador'), 'Cuida que el equipo siga las prácticas y resuelve bloqueos.']], zebra=False))
add(P('Un integrante puede tener más de un rol, salvo el de cliente, que no programa para no juzgar su propio trabajo.'))
add(H2('2.3 Prácticas que vamos a usar'))
add(T([3200, 10480], ['Práctica', 'Cómo la aplicamos'], [
 [b('Juego de planificación'), 'Al inicio de cada entrega el cliente prioriza las historias y los programadores las estiman en puntos. Al inicio de cada iteración se eligen las historias que caben en la velocidad.'],
 [b('Entregas pequeñas'), 'Cada iteración termina con algo que funciona y se puede mostrar. Cada entrega se puede instalar.'],
 [b('Pruebas primero'), 'Las reglas que vienen de la convocatoria (plazos, folio, lista de documentos) se escriben primero como pruebas unitarias, con los casos de la sección 3.3.'],
 [b('Programación en pareja'), 'Las reglas de negocio y la captura de la solicitud se programan en pareja.'],
 [b('Integración continua'), 'Cada cambio que se sube al repositorio corre todas las pruebas automáticamente.'],
 [b('Diseño simple'), 'Se construye solo lo que pide la historia actual, sin anticipar las entregas siguientes.'],
 [b('Refactorización'), 'Se mejora el código existente cuando una historia nueva lo pide, con las pruebas como red.'],
 [b('Propiedad colectiva y estándar de código'), 'Cualquiera puede cambiar cualquier parte; todos siguen el mismo estilo de código y revisan antes de integrar.'],
 [b('Reunión diaria de pie'), 'Quince minutos al día: qué hice, qué haré y qué me bloquea.'],
 [b('Ritmo sostenible'), 'La velocidad se planea con lo que el equipo puede hacer sin horas extra, y se ajusta con la velocidad real.']]))

# 3 arquitectura
add(H1('3. Arquitectura del MVP'))
add(P('La arquitectura sigue la vista lógica de la Propuesta de solución: una aplicación web en tres capas con una sola base de datos para los seis programas. Aquí la detallamos para lo que necesita el MVP.'))
add(H2('3.1 Estilo y componentes'))
add(P('Es un monolito modular: un solo proyecto y un solo despliegue, dividido en componentes que corresponden a los módulos de la propuesta. Cada entrega agrega componentes sin cambiar los anteriores. Las reglas que vienen de la convocatoria están en un componente aparte, porque son las que cambian cada ejercicio y las que más se prueban.'))
add(IMG('v9/comp.png', 820, 'Figura 1. Componentes del MVP.'))
add(T([2400, 1400, 6880, 3000], ['Componente', 'Módulo', 'Responsabilidad', 'Historias'], [
 [b('convocatorias'), 'M1', 'Convocatoria del ejercicio, catálogo de documentos, conceptos, plazos y días inhábiles. Publicación.', ''],
 [b('solicitudes'), 'M2', 'Captura, documentos entregados, folio, acuse y comprobante, bandeja, avisos, digitalización y turno.', ''],
 [b('reglas'), 'M1 y M2', 'Cálculo de la fecha límite, generación del folio y lista de documentos que aplica. No guarda datos: lee los parámetros del ejercicio.', ''],
 [b('cuentas'), 'Base común', 'Usuarios, perfiles, Delegación de adscripción y bitácora de cambios.', ''],
 [b('consulta pública'), 'M1 y M2', 'Convocatoria publicada y consulta por folio, sin datos personales.', '']]))
comp_hu = {'convocatorias': ['NEC-01', 'NEC-02', 'NEC-03'], 'solicitudes': ['NEC-04', 'NEC-05', 'NEC-06', 'NEC-07', 'NEC-08', 'NEC-10', 'NEC-11', 'NEC-12'], 'cuentas': ['NEC-38']}
for r in blocks[-1]['rows']:
    k = r[0]['t']
    if k in comp_hu: r[3] = ', '.join(h['id'] for h in MVP if h['nec'] in comp_hu[k] and not (k == 'solicitudes' and h['t'] in ('Consulta pública por folio',)))
    elif k == 'reglas': r[3] = ', '.join(h['id'] for h in MVP if h['t'] in ('Lista de documentos que aplica', 'Marcar documentos y calcular la fecha límite', 'Asignar el folio', 'Desechar al vencer el plazo'))
    else: r[3] = ', '.join(h['id'] for h in MVP if h['t'] in ('Consulta pública por folio', 'Consultar la convocatoria y sus documentos', 'Publicar la convocatoria'))
add(H2('3.2 Modelo de datos'))
add(P('Estas son las entidades del MVP. La solicitud se liga a la convocatoria del ejercicio por sus conceptos, y cada documento se liga al requisito del catálogo que cumple. Así, cuando cambia el catálogo de un ejercicio, las solicitudes anteriores conservan sus requisitos.'))
add(IMG('v9/er.png', 720, 'Figura 2. Modelo de datos del MVP.'))
add(T([2600, 11080], ['Entidad', 'Qué guarda'], [
 [b('PROGRAMA'), 'Los seis programas y el formato de solicitud que usa cada uno (FO-PB-501A o FO-PB-501B).'],
 [b('CONVOCATORIA'), 'El ejercicio de un programa: fechas de inicio de recepción y de cierre, y si está en borrador o publicada.'],
 [b('CONCEPTO'), 'Conceptos y modalidades abiertos en la convocatoria, con su monto y unidad.'],
 [b('REQUISITO'), 'Catálogo de documentos del ejercicio, con su número en el formato y la regla de a quién aplica.'],
 [b('DIA_INHABIL'), 'Días que no cuentan para los plazos del ejercicio.'],
 [b('DELEGACION y MUNICIPIO'), 'Las nueve Delegaciones y los municipios que atiende cada una.'],
 [b('PERSONA y PREDIO'), 'Persona solicitante con su tipo y CURP, y predio con su municipio. Se reutilizan entre solicitudes.'],
 [b('SOLICITUD'), 'Folio, fecha de recepción, fecha límite, estado y, si es refrendo, la solicitud anterior que refrenda.'],
 [b('SOLICITUD_CONCEPTO'), 'Cada concepto que pide la solicitud, con su superficie.'],
 [b('DOCUMENTO'), 'Cada requisito que aplica a la solicitud: si se entregó, el archivo escaneado y las observaciones.'],
 [b('AVISO'), 'Cada aviso a la persona, con fecha, medio y usuario.'],
 [b('DESIGNACION'), 'En Guardabosques, la persona designada por la asamblea, el acta y su ratificación anual.'],
 [b('USUARIO y BITACORA'), 'Usuarios con perfil y Delegación, y el registro de cada cambio.']]))
add(H2('3.3 Reglas de negocio del MVP'))
add(P('Son las reglas que el sistema calcula. Cada una sale de un documento oficial y se programa primero como prueba.'))
add(T([700, 3300, 6280, 3400], ['ID', 'Regla', 'Cómo se aplica', 'Fuente'], [
 [b('RN-1'), 'Plazo para completar documentos', 'Cinco días hábiles contados desde el día hábil siguiente a la recepción, sin contar días inhábiles. Que se cuente desde el día siguiente es nuestra lectura: la convocatoria dice «a partir de la recepción».', 'CONV-085'],
 [b('RN-2'), 'Tope del plazo', 'La fecha límite nunca pasa de la fecha de cierre de la convocatoria.', 'CONV-086, CONV-091'],
 [b('RN-3'), 'Desechamiento', 'Si al vencer el plazo faltan documentos, la solicitud queda desechada.', 'CONV-087'],
 [b('RN-4'), 'Delegación receptora', 'Solo la Delegación que atiende el municipio del predio puede registrar la solicitud.', 'CONV-076, CONV-078'],
 [b('RN-5'), 'Folio', 'PB + dos dígitos del año + dos de la Delegación + consecutivo. El número de dígitos del consecutivo no está publicado; usamos tres.', 'LST-021'],
 [b('RN-6'), 'Refrendo simplificado', 'Solo en PSAHEM, Capturando Carbono, Restauración (modalidad dos y Preservación) y Plantaciones (mantenimiento). Si la documentación legal tiene tres años o menos en archivo, se piden solicitud, CURP y lo actualizado.', 'FORM-012'],
 [b('RN-7'), 'Un guardabosque por núcleo', 'Un núcleo agrario tiene una sola persona designada por ejercicio.', 'PEGR-040'],
 [b('RN-8'), 'Puntaje del dictamen técnico', 'Se suman los puntos de la opción elegida en cada criterio de la tabla del programa; el máximo en PSAHEM es 100. La tabla no dice cuántos puntos tiene un predio fuera de un Área Natural Protegida: usamos 0 y es lectura nuestra.', 'PSAH-032, PSAH-033, PSAH-034, PSAH-035'],
 [b('RN-9'), 'Asignación según presupuesto', 'Las solicitudes factibles se ordenan del puntaje más alto al más bajo y, en empate, por fecha de registro. Donde las reglas no publican tabla de puntos, cuenta el orden de recepción. Cuando una solicitud ya no cabe en el presupuesto, esa y las que siguen pasan a la lista de espera; no saltar a una más chica es lectura nuestra.', 'PSAH-036, PSAH-037, CC-081, PLAN-063, PSAH-021, CC-039, PLAN-064'],
 [b('RN-10'), 'Ministraciones', 'El apoyo se paga en dos partes: 70% después de firmar el contrato y 30% con el informe final y la verificación. En Capturando Carbono, hasta 5 hectáreas se paga en una sola exhibición.', 'PSAH-022, PSAH-023, PSAH-024, CC-018, CC-020, CC-021, PLAN-011, PLAN-012, PLAN-020'],
 [b('RN-11'), 'Plazo para firmar el contrato', 'Diez días hábiles desde la notificación, sin contar días inhábiles. Al vencer sin firma es causa de baja. Las reglas de PSAHEM remiten a los plazos de la convocatoria y no dan el número: usar diez también ahí es lectura nuestra.', 'CC-105, PLAN-089, PSAH-153, PSAH-120'],
 [b('RN-12'), 'Segunda ministración según lo verificado', 'Con 100% de la superficie verificada se paga completa. Entre 70% y 100% se paga la parte proporcional: apoyo por porcentaje realizado menos lo ya pagado; esa fórmula es lectura nuestra de «la parte proporcional». Con menos de 70% no hay segundo pago y procede el reintegro.', 'CC-022, PLAN-012, CC-116, PLAN-091, PSAH-126']], small=[3]))
add(P('La lista de documentos del formato FO-PB-501A se aplica así:', keep=True))
add(T([900, 7880, 4900], ['Número', 'Documento', 'A quién aplica'], [
 [c(1), 'Identificación oficial vigente con fotografía', 'Todas las solicitudes'],
 [c(2), 'CURP actualizada', 'Todas las solicitudes'],
 [c(3), 'FO-PB-502, Registro de información de la persona solicitante', 'Todas las solicitudes'],
 [c(4), 'Documento que acredita la propiedad o posesión del terreno', 'Todas las solicitudes'],
 [c(5), 'Acta de asamblea de incorporación a los programas, inscrita o en trámite ante el RAN', 'Ejidos y comunidades'],
 [c(6), 'Acta de asamblea de elección vigente de los órganos de representación, o credenciales del RAN', 'Ejidos y comunidades'],
 [c(7), 'Documento protocolizado de la constitución legal', 'Personas jurídicas colectivas'],
 [c(8), 'Documento vigente que acredita la representación', 'Cuando gestiona un representante legal'],
 [c(9), 'Proyecto Técnico de Restauración Forestal Integral', 'Restauración Forestal Integral'],
 [c(10), 'Registro o bitácora de la plantación, o su trámite', 'Capturando Carbono y mantenimiento de plantaciones navideñas'],
 [c(11), 'Certificado del manejo forestal', 'PSAHEM']], center=[0]))
add(P('El formato dice que los números 1 a 8 aplican a todos los programas (FORM-009); los números 5 a 8 dependen además del tipo de persona.'))
add(H2('3.4 Despliegue'))
add(IMG('v9/dep.png', 820, 'Figura 3. Despliegue.'))
add(P('Un solo servidor atiende a las nueve Delegaciones, a las áreas centrales y a la parte pública. No hay nada que instalar en las Delegaciones. La base de datos y los archivos se respaldan cada día en otro almacenamiento.'))
add(H2('3.5 Tecnología'))
add(T([2800, 4200, 6680], ['Capa', 'Tecnología', 'Por qué'], [
 [b('Aplicación'), 'Node.js con Express', 'Un solo lenguaje, JavaScript, en el servidor y en las pantallas. Es software libre.'],
 [b('Pantallas'), 'React, compilado con Vite', 'Las pantallas se arman en el navegador y piden los datos al servidor. La aplicación compilada pesa menos de 70 kB comprimida y el navegador la guarda.'],
 [b('Base de datos'), 'PostgreSQL', 'Relacional y libre. En el MVP corre embebido con PGlite, sin instalar un servidor de base de datos. Para guardar polígonos en la entrega 2 se usaría PostGIS en un servidor PostgreSQL.'],
 [b('Servidor web'), 'Nginx con certificado de Let\'s Encrypt', 'Cifra la comunicación sin costo de licencia.'],
 [b('Pruebas'), 'El corredor de pruebas de Node.js (node:test)', 'Pruebas unitarias de las reglas y pruebas de aceptación de las historias. Hoy son 25.'],
 [b('Integración continua'), 'GitHub Actions', 'Corre todas las pruebas en cada cambio.'],
 [b('Sistema operativo'), 'Linux', 'Libre, y es donde corren las demás piezas.']]))
add(H2('3.6 Decisiones de arquitectura'))
add(T([700, 3200, 3200, 6580], ['ID', 'Decisión', 'Alternativa descartada', 'Por qué'], [
 [b('DA-1'), 'Monolito modular', 'Microservicios', 'Un equipo chico y un solo despliegue. Los módulos tienen interfaces claras, así que se podrían separar después si hiciera falta.'],
 [b('DA-2'), 'Un sistema para los seis programas, configurado por ejercicio', 'Un sistema o módulo por programa', 'Los seis siguen las mismas etapas. Lo que cambia se guarda como parámetros (NEC-03), no como código.'],
 [b('DA-3'), 'Reglas de negocio en un componente aparte', 'Reglas dentro de cada pantalla', 'Son las que cambian por ejercicio y se verifican contra la convocatoria; separadas se prueban solas.'],
 [b('DA-4'), 'Archivos escaneados en almacenamiento de archivos', 'Archivos dentro de la base de datos', 'La base queda ligera y los respaldos son más simples.'],
 [b('DA-5'), 'Consulta pública separada y sin datos personales', 'Que la persona entre con usuario y contraseña', 'Cumple con la protección de datos (PSAH-055) y no obliga a crear cuentas.'],
 [b('DA-6'), 'Sin conexión automática con otras instituciones', 'Integrar con la Fiduciaria, CONAFOR o el RAN', 'Los documentos no describen ningún intercambio electrónico con ellas.'],
 [b('DA-7'), 'Node.js con Express y React', 'Python con Django, que era la propuesta inicial', 'Un solo lenguaje en el servidor y en las pantallas, y el MVP corre con un solo comando, sin instalar base de datos.']]))
add(H2('3.7 Seguridad y perfiles'))
add(T([3400, 6880, 3400], ['Perfil', 'Qué puede hacer en el MVP', 'Historias'], [
 [b('Oficina receptora'), 'Registrar, completar, avisar y turnar solicitudes de su Delegación. No ve otras Delegaciones.', ''],
 [b('Instancia ejecutora'), 'Configurar y publicar la convocatoria, ver todas las solicitudes de su programa, digitalizar y validar.', ''],
 [b('Responsable de sistemas'), 'Dar de alta usuarios y perfiles y consultar la bitácora.', ''],
 [b('Público'), 'Ver la convocatoria publicada y consultar un folio sin datos personales.', '']]))
perf = {'Oficina receptora': 'oficina receptora de la Delegación', 'Instancia ejecutora': 'instancia ejecutora', 'Responsable de sistemas': 'responsable de sistemas de PROBOSQUE', 'Público': None}
for r in blocks[-1]['rows']:
    k = r[0]['t']; rol = perf[k]
    r[2] = ', '.join(h['id'] for h in MVP if (h['rol'] == rol if rol else h['rol'] in (PUB, 'persona solicitante')))
blocks[-1]['rows'][0][1] = 'Registrar, completar, avisar y turnar solicitudes de su Delegación. De sus apoyos aprobados: notificar, registrar la firma, confirmar el pago recibido, el informe final y la verificación. No ve otras Delegaciones.'
blocks[-1]['rows'][0][2] += ', HU-39, HU-44, HU-45, HU-46'
blocks[-1]['rows'][1][1] = 'Configurar y publicar la convocatoria, ver todas las solicitudes y el tablero, asignar los apoyos con el acuerdo del comité, publicar los resultados, resolver bajas y reintegros y reasignar a la lista de espera.'
blocks[-1]['rows'][1][2] += ', HU-32, HU-34, HU-35, HU-36, HU-53, HU-55, HU-56, HU-60'
blocks[-1]['rows'][3][1] = 'Ver la convocatoria publicada, usar la calculadora, llenar la solicitud en línea, consultar un folio sin datos personales, ver los resultados publicados y verificar un acuse con su código.'
blocks[-1]['rows'][3][2] += ', HU-61'
blocks[-1]['rows'][3:3] = [[b('Área responsable del programa'), 'Emitir el dictamen técnico de los expedientes turnados, con la tabla de puntos. Generar el contrato y solicitar cada ministración. No recibe solicitudes ni asigna.', 'HU-30, HU-40, HU-41, HU-42'],
                           [b('Unidad Jurídica'), 'Emitir el dictamen jurídico, por separado del técnico.', 'HU-31'],
                           [b('Administración y Finanzas'), 'Registrar la dispersión de cada ministración solicitada. No ve expedientes ni dictámenes.', 'HU-43']]
add(H2('3.8 Mock-ups'))
add(P('Los mock-ups salen de las historias de usuario. Como el MVP ya está programado, usamos sus pantallas reales, con datos de ejemplo. La tabla dice qué historias se ven en cada pantalla.'))
def hus(*ns): return ', '.join(f'HU-{n:02d}' for n in ns)
MOCK = [('m1_convocatoria', 'Convocatoria pública', 'Convocatoria publicada, con programas, conceptos, fechas, los documentos que pide cada caso y el mapa de las Delegaciones con su oficina y sus municipios.', hus(19, 20)),
        ('m9_preregistro', 'Solicitud en línea', 'La persona llena su Solicitud Única antes de ir. El sistema le dice qué Delegación le toca y arma su lista de documentos. Al elegir el programa, el formulario pide solo lo de ese programa y estima el apoyo y sus pagos.', hus(58)),
        ('m10_comprobante', 'Comprobante de pre-registro', 'Clave de pre-registro, oficina a la que debe ir y documentos que le falta reunir.', hus(58)),
        ('m2_nueva', 'Nueva solicitud', 'Captura en el orden del formato FO-PB-501A. La lista de documentos cambia según el programa y el tipo de persona, y solo se reciben predios de la Delegación. Con la clave de pre-registro la captura llega llena.', hus(4, 5, 6, 7, 8, 9, 18, 21, 59)),
        ('m3_bandeja', 'Bandeja de solicitudes', 'Solicitudes de la Delegación, con las pendientes primero y ordenadas por fecha límite.', hus(12, 13)),
        ('m4_detalle', 'Detalle de la solicitud', 'Folio, documentos entregados, fecha límite, acuse o comprobante para imprimir con su sello digital, avisos a la persona y turno al área central.', hus(7, 9, 14, 17, 60)),
        ('m5_consulta', 'Consulta por folio', 'Estado de la solicitud sin datos personales. También acepta la clave de pre-registro.', hus(15, 58)),
        ('m11_dictamen', 'Dictaminación', 'Expedientes turnados, con el dictamen técnico y el jurídico por separado. El puntaje sale de la tabla de puntos del programa.', hus(28, 30, 31)),
        ('m12_asignacion', 'Asignación de apoyos', 'Con el presupuesto, el sistema ordena las solicitudes factibles y arma la lista de beneficiarias y la de espera. Se aprueba con el acuerdo del comité.', hus(32, 34, 35)),
        ('m13_resultados', 'Resultados públicos', 'Listas por folio, sin nombres, con totales calculados de los mismos registros.', hus(36)),
        ('m15_apoyos', 'Apoyos aprobados', 'Cada apoyo con su etapa, sus ministraciones y a quién le toca el siguiente paso: contrato, firma, pagos, informe final, verificación y cierre.', hus(39, 40, 41, 42, 43, 44, 45, 46, 53)),
        ('m16_expediente', 'Expediente con acuses', 'La línea de acuses de una solicitud, cada uno con su fecha, quién lo emitió y su sello digital.', hus(56, 60)),
        ('m17_verificar', 'Verificar un acuse', 'Con el código, cualquier persona comprueba que el acuse es auténtico, sin ver datos personales.', hus(60)),
        ('m14_tablero', 'Tablero', 'Solicitudes por Delegación, estado y programa, documentos que más faltan y avance de los apoyos aprobados.', hus(55, 56)),
        ('m6_configuracion', 'Configuración', 'Fechas de la convocatoria, plazo, días inhábiles, conceptos y montos.', hus(1, 2, 3, 25)),
        ('m7_usuarios', 'Usuarios y bitácora', 'Alta de usuarios por perfil y Delegación, y registro de cada cambio.', hus(10, 11)),
        ('m8_calculadora', 'Calculadora de masa forestal', 'Cobertura arbolada, límites del concepto y apoyo estimado. Sus funciones se describen en la sección 1.2.', hus(61))]
add(T([3400, 6880, 3400], ['Pantalla', 'Qué hace', 'Historias'], [[b(n), q, h] for _, n, q, h in MOCK]))
def MOCKIMG(f, cap):
    iw, ih = Image.open(S + 'mockups/' + f + '.png').size; w = round(min(820, 580 * iw / ih))
    return dict(type='image', path=S + 'mockups/' + f + '.png', w=w, h=round(w * ih / iw), caption=cap)
for i, (f, n, q, h) in enumerate(MOCK, 4):
    add(MOCKIMG(f, f'Figura {i}. Mock-up: {n.lower()}' + (f' ({h}).' if h.startswith('HU') else '.')))

# 4 historias
add(H2('3.9 Línea visual, accesibilidad y usabilidad'))
add(P('La interfaz usa una sola línea visual, que llamamos bosque de oyamel. Cada color sale del bosque que protegen los programas y tiene un solo uso en todo el sistema, para que la persona aprenda una vez qué significa. La portada lleva una silueta de coníferas y el identificador es un oyamel.'))
add(T([2300, 1600, 4200, 5580], ['Color', 'Código', 'De dónde sale', 'Para qué se usa'], [
 [b('Verde oyamel'), '#1F5C3F', 'El bosque de oyamel y pino de las cuencas altas', 'Lo que se puede accionar: botones, enlaces y la sección activa del menú.'],
 [b('Musgo'), '#D3E4A4', 'El musgo y el liquen de los troncos', 'Resaltar sin alarmar: números de paso, avance de la convocatoria y el botón de la portada.'],
 [b('Corteza'), '#6B4B34', 'La corteza del pino', 'Subtítulos y texto secundario.'],
 [b('Papel'), '#F5F2E9', 'El papel de los formatos del trámite', 'Fondo. Las tarjetas van en un tono más claro.'],
 [b('Agua'), '#1D5680', 'Los servicios ambientales hidrológicos', 'Información y expedientes turnados.'],
 [b('Resina'), '#7A4F00', 'La resina del pino', 'Avisos de plazo y documentos faltantes.'],
 [b('Madroño'), '#A3301F', 'La corteza roja del madroño', 'Errores y solicitudes desechadas.']], zebra=False))
add(P('Para la accesibilidad tomamos como guía las Pautas de Accesibilidad para el Contenido Web (WCAG) 2.2, nivel AA. La tabla dice qué criterio revisamos, cómo lo cumple la interfaz y cómo lo comprobamos. No hicimos una auditoría completa ni pruebas con lector de pantalla o con personas usuarias; eso queda para la siguiente entrega.'))
add(T([3000, 6480, 4200], ['Criterio de WCAG 2.2', 'Cómo lo cumple la interfaz', 'Cómo se comprobó'], [
 [b('1.4.3 Contraste del texto'), 'Todo el texto tiene un contraste de 4.5 a 1 o más contra su fondo.', 'Prueba automática que lee la paleta y falla si un par baja del mínimo.'],
 [b('1.4.11 Contraste de elementos'), 'Los bordes de los campos y el indicador de foco tienen 3 a 1 o más.', 'La misma prueba automática.'],
 [b('1.4.1 Uso del color'), 'Ningún dato depende solo del color: los estados llevan su nombre y el mapa tiene una lista con el nombre de cada Delegación.', 'Revisión de cada pantalla.'],
 [b('1.4.10 Reajuste'), 'En un teléfono de 375 píxeles de ancho no hay desplazamiento horizontal.', 'Medición en el navegador.'],
 [b('2.1.1 Teclado'), 'Los formularios, el menú y la lista de Delegaciones del mapa se usan con teclado.', 'Recorrido con la tecla Tab.'],
 [b('2.4.1 Evitar bloques'), 'El primer elemento de cada página es un enlace para saltar al contenido.', 'Recorrido con la tecla Tab.'],
 [b('2.4.2 Título de la página'), 'La pestaña dice en qué pantalla está la persona.', 'Revisión en el navegador.'],
 [b('2.4.7 Foco visible'), 'El elemento con foco se marca con un contorno verde de 3 píxeles.', 'Recorrido con la tecla Tab.'],
 [b('3.1.1 Idioma'), 'La página declara que está en español.', 'Revisión del código.'],
 [b('3.3.1 y 3.3.2 Errores y etiquetas'), 'Cada campo tiene su etiqueta, y los errores se explican con texto y dicen qué regla no se cumple.', 'Pruebas de aceptación y revisión de cada formulario.'],
 [b('2.3.3 Animaciones'), 'Si la persona pidió reducir el movimiento en su equipo, la interfaz no anima.', 'Revisión del código.']], zebra=False))
import subprocess
CONTR = [l.split('|') for l in subprocess.run(['node', S.replace('3_generadores/', '2_codigo_mvp/') + 'server/test/contraste.test.js', '--tabla'], capture_output=True, text=True, encoding='utf-8').stdout.splitlines() if l.count('|') == 3]
assert len(CONTR) >= 20, CONTR
add(P('Estos son los contrastes medidos. El mínimo es 4.5 para texto y 3 para bordes e indicador de foco.'))
add(T([5680, 2400, 2400, 3200], ['Par', 'Color', 'Fondo', 'Contraste'], [[q[0].capitalize(), c(q[1].upper()), c(q[2].upper()), c(q[3] + ' a 1')] for q in CONTR]))
add(P('Para la usabilidad usamos como lista de revisión los diez principios heurísticos de Jakob Nielsen. Estos son los que más pesan en el trámite y cómo los atiende la interfaz.'))
add(T([3600, 10080], ['Principio', 'Cómo lo atiende la interfaz'], [
 [b('Visibilidad del estado'), 'La portada muestra en qué punto de la recepción estamos. La lista de documentos tiene una barra de avance, y cada solicitud lleva su estado y su fecha límite.'],
 [b('Lenguaje del mundo real'), 'La captura sigue el orden I a IV del formato FO-PB-501A y usa las palabras de la convocatoria. Los documentos conservan el número que tienen en el formato.'],
 [b('Prevención de errores'), 'El sistema no deja recibir un predio de otra Delegación ni una superficie fuera de los límites del concepto, y avisa antes de enviar.'],
 [b('Reconocer antes que recordar'), 'La persona no tiene que saber qué documentos le tocan ni qué Delegación le corresponde: el sistema lo arma con sus respuestas. La ventanilla encuentra a las personas ya registradas.'],
 [b('Ayuda con los errores'), 'Cada mensaje de error dice qué pasó y cómo corregirlo, con la regla de la convocatoria que aplica.'],
 [b('Diseño sin distracciones'), 'Cada pantalla tiene una sola acción principal y no lleva avisos que no ayuden a terminar el trámite.']], zebra=False))

add(H1('4. Historias de usuario'))
add(P(f"Son {len(HU)} historias. Cada una tiene título, descripción y origen: el origen dice qué servicio de la propuesta implementa, de qué necesidad sale y qué documentos oficiales la justifican, con sus claves de evidencia. La prioridad la pone el cliente (Alta, Media o Baja) y la estimación los programadores, en puntos (1, 2, 3, 5 u 8) que miden tamaño relativo, no horas. Las pruebas de aceptación son las condiciones que el cliente revisa para dar la historia por terminada; donde salen de una regla, llevan la clave de evidencia."))
for e in (1, 2, 3, 4):
    add(H2(f'4.{e} Entrega {e}: {ENT[e][0]}'))
    rows = [[dict(lines=[dict(t=h['id'], bold=True), dict(t=h['t'], bold=True, size=15)]), como(h),
             origen_historia(h, SDE, D), dict(lines=[dict(t='• ' + p) for p in h['pa']]), c(h['pri']), c(h['pts'])] for h in HU if h['ent'] == e]
    add(T([1700, 3100, 3200, 3930, 900, 850], ['Título', 'Descripción', 'Origen', 'Pruebas de aceptación', 'Prioridad', 'Puntos'], rows, split=True, small=[2, 3]))

# 5 plan de entregas
add(H1('5. Plan de entregas (backlog)'))
add(P(f'El plan de entregas ordena todas las historias por entrega e iteración. Suponemos una velocidad de {VEL} puntos por iteración de dos semanas; es una estimación inicial que se corrige con la velocidad real de la primera iteración, como pide XP.'))
add(T([1200, 2900, 2200, 4580, 1300, 1500], ['Entrega', 'Nombre', 'Módulos', 'Qué deja funcionando', 'Iteraciones', 'Puntos'],
      [[c(e), b(ENT[e][0]), ENT[e][1], ENT[e][2], c(', '.join(str(i) for i in sorted({h['it'] for h in HU if h['ent'] == e}))), c(sum(h['pts'] for h in HU if h['ent'] == e))] for e in (1, 2, 3, 4)]
      + [[b('Total'), '', '', '', c(len(ITS)), b(str(sum(h['pts'] for h in HU)), align='center')]], zebra=False))
add(P(f'Son {len(ITS)} iteraciones, unas {len(ITS) * 2} semanas. El MVP ocupa las tres primeras y llena casi toda la velocidad supuesta. Las iteraciones 4 a 8 quedaron con holgura a propósito: sus historias dependen de reglas que tenemos menos detalladas (dictamen, pagos y seguimiento) y se vuelven a estimar al terminar el MVP, con la velocidad real del equipo.'))
add(H2('5.1 Historias por orden de prioridad'))
add(T([1000, 4600, 1200, 1100, 1300, 1000, 1200, 1300], ['ID', 'Título', 'Necesidad', 'Servicio', 'Prioridad', 'Puntos', 'Entrega', 'Iteración'],
      [[b(h['id']), h['t'], h['nec'], SDE[h['id']]['id'], c(h['pri']), c(h['pts']), c(h['ent']), c(h['it'])] for h in HU], split=True))

# 6 iteraciones del MVP
add(H1('6. Iteraciones del MVP'))
TAREAS = {1: ['Preparar el repositorio, la integración continua y el servidor de pruebas.', 'Modelo de datos de convocatoria, requisitos, personas, predios y solicitudes.',
              'Cargar el catálogo de Delegaciones y municipios.', 'Escribir primero las pruebas de las reglas RN-1, RN-2, RN-4 y RN-5 con los casos de la sección 3.3.',
              'Programar el componente de reglas hasta que pasen las pruebas.', 'Pantallas de convocatoria, catálogo y plazos.', 'Pantalla de captura en el orden del formato y lista de documentos.',
              'Acuse y comprobante imprimibles.', 'Pruebas de aceptación de las historias de la iteración.'],
          2: ['Perfiles y permisos por Delegación.', 'Bitácora de cambios.', 'Bandeja ordenada por fecha límite.', 'Tarea diaria que aplica la regla RN-3 de desechamiento.',
              'Registro de avisos.', 'Parte pública: convocatoria publicada y consulta por folio sin datos personales.', 'Solicitud en línea: pre-registro con clave, Delegación que corresponde y documentos faltantes.', 'Carga de archivos escaneados y validación del expediente.',
              'Turno de expedientes a la bandeja del área.', 'Búsqueda de persona y predio por CURP o nombre.', 'Pruebas de aceptación de las historias de la iteración.'],
          3: ['Recepción en ventanilla de solicitudes pre-registradas, con su clave.', 'Refrendos con la regla RN-6.', 'Solicitud del núcleo agrario y ratificación, con la regla RN-7.', 'Carga del proyecto técnico y su shapefile.',
              'Conceptos, modalidades y montos, y copia de parámetros entre ejercicios.', 'Formato FO-PB-501B de Manejo Forestal Sustentable.', 'Instalación del MVP en el servidor y prueba con el volumen de 733 solicitudes de PSAHEM 2026 (LST-001, LST-002, LST-003).',
              'Pruebas de aceptación y revisión con el cliente.']}
for i in (1, 2, 3):
    add(H2(f'6.{i} Iteración {i}'))
    add(P(f'Objetivo: {OBJ[i]} {PTS[i]} puntos de {VEL} posibles.'))
    add(T([1300, 6000, 1600, 1300, 1000], ['ID', 'Historia', 'Necesidad', 'Prioridad', 'Puntos'],
          [[b(h['id']), h['t'], h['nec'], c(h['pri']), c(h['pts'])] for h in HU if h['it'] == i] + [[b('Total'), '', '', '', b(str(PTS[i]), align='center')]]))
    add(P('Tareas:', keep=True)); add(dict(type='bullets', items=TAREAS[i]))
add(H2('6.4 Definición de terminado'))
add(dict(type='bullets', items=['Pasan todas las pruebas de aceptación de la historia, revisadas por el cliente.', 'Las reglas de negocio que usa tienen pruebas unitarias que pasan en la integración continua.',
 'Otro integrante revisó el código antes de integrarlo.', 'Las reglas que vienen de un documento oficial tienen anotada su clave de evidencia en el código.', 'Está instalada en el servidor de pruebas y se puede mostrar.']))
add(H2('6.5 Seguimiento'))
add(P('El encargado de seguimiento registra al final de cada iteración los puntos terminados y lleva una gráfica de puntos pendientes por iteración. Si la velocidad real es menor que la planeada, el cliente decide qué historias de menor prioridad pasan a la siguiente iteración; las fechas no se mueven.'))
add(H2('6.6 Riesgos del MVP'))
add(T([700, 4600, 600, 600, 1200, 5980], ['ID', 'Riesgo', 'P', 'I', 'Nivel', 'Qué hacemos'], [
 [b('RM-1'), 'Las reglas de la convocatoria cambian antes de terminar', c(4), c(4), dict(t='16 Crítico', bold=True, fill='F4C7C3'), 'Las reglas son parámetros del ejercicio (DA-2), no código.'],
 [b('RM-2'), 'La velocidad real es menor que la estimada', c(3), c(4), dict(t='12 Alto', bold=True, fill='FBE0C3'), 'Se mide desde la iteración 1 y el cliente recorta por prioridad.'],
 [b('RM-3'), 'Una regla se programa con una lectura distinta a la de PROBOSQUE', c(3), c(4), dict(t='12 Alto', bold=True, fill='FBE0C3'), 'Cada regla cita su fuente, y las lecturas nuestras están marcadas (RN-1, RN-5) para confirmarlas.'],
 [b('RM-4'), 'Doble captura: las Delegaciones siguen en papel', c(3), c(3), dict(t='9 Medio', bold=True, fill='FFF2B3'), 'Captura en el orden del formato y comprobante impreso con su sello digital.'],
 [b('RM-5'), 'Fallas de conexión en las Delegaciones', c(2), c(3), dict(t='6 Medio', bold=True, fill='FFF2B3'), 'La aplicación web pesa poco y el navegador la guarda (sección 3.5).']], zebra=False))
add(P('P es probabilidad e I es impacto, del 1 al 5. El nivel es su producto: de 15 a 25 crítico, de 10 a 14 alto y de 5 a 9 medio.'))

# 7 trazabilidad
add(H1('7. Trazabilidad de necesidades a historias'))
add(P('Cada necesidad del análisis se cubre con uno o más servicios, y cada servicio se implementa en una historia. Ninguna necesidad se queda sin historia.'))
add(T([1100, 6280, 4500, 1800], ['Necesidad', 'Mecanismo', 'Servicio e historia que lo implementa', 'Entrega'],
      [[b(k), NEC[k][3], '\n'.join(f"{s['id']} ({s['hu']}) {s['nombre']}" for s in SERV if s['nec'] == k), c(', '.join(str(e) for e in sorted({h['ent'] for h in HU if h['nec'] == k})))] for k in sorted(NEC)], small=[1], split=True))

# referencias y anexo
add(H1('8. Referencias'))
for t in ['Beck, K. y Andres, C. (2004). Extreme Programming Explained: Embrace Change, segunda edición. Addison-Wesley.', 'Pressman, R. (2010). Ingeniería del software. Un enfoque práctico. McGraw-Hill Educación.',
          'World Wide Web Consortium (2023). Web Content Accessibility Guidelines (WCAG) 2.2. Recomendación del W3C.', 'Nielsen, J. (1994). 10 Usability Heuristics for User Interface Design. Nielsen Norman Group.',
          'Análisis de necesidades de PROBOSQUE y Propuesta de solución. Documentos del equipo; en el anexo del análisis están las citas de todas las fuentes oficiales.']:
    add(dict(type='ref', key='', t=t))
txt = json.dumps(blocks, ensure_ascii=False); ids = sorted(set(ids_in(txt)), key=idkey)
LECT = json.load(open(S + 'v9/cotejo_lectura.json', encoding='utf-8'))['claves']
bad = [i for i in ids if i not in EV or not (check_cite(i) or i in LECT)]
add(H1('Anexo. Evidencia citada'))
add(P('Las claves de evidencia que aparecen en este documento, con la frase tal como está en la fuente.'))
add(T([1100, 8600, 3980], ['Clave', 'Texto de la fuente', 'Dónde está'],
      [[b(i), (EV[i]['hecho'] if (i in LSTD or not EV[i]['cita']) else '«' + EV[i]['cita'] + '»'), ((corto(EV[i]) + '. ') if i not in LSTD else '') + ubic(EV[i])] for i in ids], small=[2], split=True))

json.dump(dict(titulo='Plan del MVP: sistema de gestión de apoyos forestales de PROBOSQUE', landscape=True, toc=True, pie='Plan del MVP · PROBOSQUE',
 portada=['Formulación y Evaluación de Proyectos Informáticos. Diciembre de 2026.', 'Tercero de tres documentos. Sale del Análisis de necesidades y de la Propuesta de solución, y usa sus mismas claves. Metodología: Programación Extrema (XP).'], blocks=blocks),
 open(S + 'v9/model_mvp.json', 'w', encoding='utf-8'), ensure_ascii=False)
json.dump(HU, open(S + 'v9/hu.json', 'w', encoding='utf-8'), ensure_ascii=False)
json.dump(SERV, open(S + 'v9/servicios.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('historias', len(HU), '| MVP', len(MVP), sum(h['pts'] for h in MVP), '| puntos por iteración', PTS, '| claves', len(ids), '| malas', bad)
