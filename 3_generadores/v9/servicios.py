# -*- coding: utf-8 -*-
"""Servicios e historias de usuario. Es la única fuente: de aquí salen la Propuesta, el Plan del MVP y la Matriz.
  servicio = algo que quien usa el sistema puede hacer de principio a fin; se nombra con un verbo.
  historia = la forma en que se construye un servicio: rol, acción, lo que se considera y para qué. Hay una por servicio.
Lo que un servicio hace por dentro (folio, plazos, calculadora, bitácora…) va en sus funciones, no es otro servicio."""
import sys
import os as _os; S = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))).replace(chr(92), '/') + '/'
sys.path.insert(0, S + 'shared')
from base import origen

EJE, AREA = 'instancia ejecutora', 'área responsable del programa'
OFI, SOL, PUB = 'oficina receptora de la Delegación', 'persona solicitante', 'persona interesada'

def s(mod, nombre, obtiene, funciones, nec, rol, quiero, considerando, fin, pri, pts, it, pa, pant, ev):
    return dict(mod=mod, nombre=nombre, obtiene=obtiene, funciones=funciones, nec=nec, rol=rol, quiero=quiero, considerando=considerando,
                fin=fin, pri=pri, pts=pts, it=it, ent=it, pa=pa, pant=pant, ev=ev)

LISTA = [
 # ---------------------------------------------------------------- M1
 s('M1', 'Crear la convocatoria', 'La convocatoria de un programa completa y lista para publicarse.',
   ['Elegir el programa, uno por convocatoria', 'Elegir los conceptos que se abren', 'Registrar las fechas de inicio y de cierre, sin permitir fechas pasadas', 'Adjuntar por separado la convocatoria, las reglas de operación y los formatos', 'Copiar los conceptos y requisitos de la convocatoria anterior del mismo programa'],
   ['NEC-01', 'NEC-03'], EJE, 'dar de alta la convocatoria de un programa',
   ['El programa al que pertenece y los conceptos que se abren.', 'Su título y qué apoya.', 'La fecha de inicio y la fecha de cierre de la recepción.', 'La convocatoria, las reglas de operación y los formatos, cada uno con su archivo.'],
   'que las personas conozcan el programa y puedan participar', 'Alta', 5, 1,
   ['La convocatoria queda guardada como borrador, con su programa, conceptos, fechas y tres documentos.', 'No se puede guardar con una fecha de inicio anterior a hoy.', 'Crear la convocatoria de un programa no cambia la de otro.'],
   ['m01_crear_convocatoria'], ['CONV-001', 'CONV-091', 'CONV-034', 'CONV-052', 'PSAH-002', 'PEGR-102']),
 s('M1', 'Publicar la convocatoria', 'La convocatoria a la vista de cualquier persona, con la recepción abierta en sus fechas.',
   ['Revisar que tenga sus tres documentos', 'Corregir lo publicado con una fe de erratas', 'Cerrar la recepción antes de la fecha, con su motivo', 'Mostrar las oficinas de cada Delegación y los municipios que atienden'],
   ['NEC-02'], EJE, 'publicar la convocatoria de un programa',
   ['La convocatoria ya dada de alta, con su programa y sus fechas.', 'Las reglas de operación y los formatos que la acompañan.', 'Las oficinas de las Delegaciones que reciben solicitudes.'],
   'que las personas interesadas sepan qué se abre, cuándo y a dónde acudir', 'Alta', 2, 1,
   ['Al publicarla, la convocatoria aparece en la parte pública de su programa, con sus fechas, documentos y oficinas.', 'Una convocatoria publicada no se edita: la fe de erratas muestra qué decía y qué debe decir.'],
   ['m02_publicar_convocatoria'], ['CONV-001', 'CONV-075', 'PSAH-174', 'CC-162']),
 s('M1', 'Consultar la convocatoria', 'La información para decidir si participa, en qué programa y en qué oficina.',
   ['Separar la portada por programa', 'Mostrar los conceptos, montos y superficies del programa', 'Descargar la convocatoria, las reglas y los formatos', 'Armar la lista de documentos según el programa y el tipo de persona', 'Ubicar la Delegación en el mapa con el municipio del predio'],
   ['NEC-02'], PUB, 'consultar la convocatoria de un programa',
   ['El programa que me interesa y sus conceptos, con montos y superficies.', 'Las fechas de recepción.', 'Los documentos que me pedirían según el programa y mi tipo de persona.', 'La oficina de la Delegación que atiende el municipio de mi predio.'],
   'que pueda decidir en qué programa participar y llegar con mis documentos completos', 'Media', 3, 1,
   ['Al elegir el programa y el tipo de persona se muestra la lista de documentos que le corresponde.', 'Al elegir el municipio se muestra la Delegación con su domicilio y su teléfono.'],
   ['m00_programas', 'm03_convocatoria'], ['CONV-029', 'CONV-075', 'PSAH-097']),
 # ---------------------------------------------------------------- M2
 s('M2', 'Capturar la solicitud', 'La Solicitud Única llena, con una clave para entregarla en la Delegación.',
   ['Llenar la solicitud con los datos de un folio anterior, en los refrendos', 'Pedir solo los datos del programa elegido', 'Adjuntar cada documento en su propio campo', 'Estimar el apoyo y sus pagos', 'Indicar la Delegación que corresponde', 'Llenar el formato oficial para imprimirlo y firmarlo'],
   ['NEC-04', 'NEC-05', 'NEC-06', 'NEC-07', 'NEC-08'], SOL, 'capturar mi Solicitud Única',
   ['Los datos de la persona solicitante o del núcleo agrario.', 'Los datos del predio.', 'Los conceptos del programa que solicito, con su superficie.', 'El folio anterior, si ya participé en otro ejercicio.', 'Los archivos de los documentos que pide el programa.'],
   'que pueda participar en el programa y acudir una sola vez a la Delegación', 'Alta', 8, 1,
   ['La solicitud queda guardada con una clave y se puede imprimir en el formato oficial ya lleno.', 'Con el folio de un ejercicio anterior, la solicitud se llena con los datos que ya están registrados.'],
   ['m04_solicitud_en_linea', 'm05_preregistro', 'm06_formato_oficial'], ['CONV-076', 'CONV-079', 'FORM-002', 'FORM-009', 'FORM-001', 'FORM-012']),
 s('M2', 'Revisar la solicitud', 'El expediente completo, con folio y en manos del área que lo dictamina.',
   ['Traer con su clave la solicitud capturada en línea, o capturarla en ventanilla', 'Marcar cada documento como válido o inválido, con su motivo', 'Asignar el folio y entregar el comprobante', 'Calcular la fecha límite de los documentos faltantes', 'Avisar a la persona lo que tiene que corregir', 'Modificar la solicitud antes de turnarla', 'Turnar el expediente al área responsable'],
   ['NEC-09', 'NEC-10', 'NEC-11', 'NEC-12'], OFI, 'revisar la solicitud que entrega la persona',
   ['La solicitud capturada, con los datos de la persona, el predio y los conceptos.', 'Los documentos que pide el programa, con su archivo o su original.', 'Los documentos que faltan por entregar.', 'El área responsable que va a dictaminar.'],
   'que el expediente quede completo y pase a dictamen', 'Alta', 5, 1,
   ['La solicitud recibida tiene folio, lista de documentos entregados y comprobante de recepción.', 'Los datos de la solicitud se pueden corregir y el folio se conserva.', 'Un documento inválido muestra su motivo a la persona y detiene el turno hasta que se corrige.', 'El expediente completo aparece en los pendientes del área responsable.'],
   ['m08_recibir_solicitud', 'm09_revisar_solicitud', 'm10_bandeja'], ['CONV-077', 'CONV-083', 'CONV-084', 'CONV-085', 'PSAH-144', 'LST-021', 'FORM-013']),
 s('M2', 'Consultar la solicitud', 'La etapa en la que va la solicitud y lo que sigue.',
   ['Consultar con el folio o con la clave', 'Mostrar los documentos por corregir, su motivo y su fecha límite', 'Recibir en línea el documento corregido', 'Mostrar las etapas con su fecha, el resultado y los pagos', 'Comprobar un acuse con su código'],
   ['NEC-12'], SOL, 'consultar mi solicitud con su folio',
   ['El folio o la clave de mi solicitud.', 'Los documentos que tengo pendientes.', 'La etapa en la que va y su resultado.', 'El código del acuse, si quiero comprobarlo.'],
   'que pueda saber cómo va mi trámite sin ir a la Delegación', 'Alta', 2, 1,
   ['Con el folio se muestran la etapa de la solicitud, los documentos pendientes y, si ya hay, el resultado.', 'Con el código de un acuse se muestra si es auténtico.'],
   ['m12_consulta', 'm27_verificar_acuse'], ['FORM-013', 'PSAH-097']),
 # ---------------------------------------------------------------- M3
 s('M3', 'Registrar la visita en campo', 'Las medidas reales del predio, ligadas a su expediente.',
   ['Registrar fecha y personal técnico', 'Calcular la superficie con los vértices del polígono', 'Registrar cobertura o número de árboles', 'Dibujar el croquis del polígono'],
   ['NEC-13'], 'personal técnico de la Delegación', 'registrar la visita en campo al predio',
   ['La fecha de la visita y quién la hizo.', 'Las coordenadas del polígono y su superficie.', 'La cobertura arbolada o el número de árboles.', 'Las observaciones del terreno.'],
   'que el dictamen técnico use lo que se midió en el predio', 'Alta', 5, 2,
   ['La visita queda en el expediente con su fecha, su polígono y su superficie.'],
   ['m11_visita'], ['PSAH-143', 'PSAH-100', 'CC-146', 'CC-088', 'PLAN-076']),
 s('M3', 'Emitir el dictamen técnico', 'El dictamen técnico, con la superficie factible, el monto y los puntos.',
   ['Revisar punto por punto si cumple, con sus observaciones', 'Calcular la masa forestal y el apoyo que corresponde', 'Calificar con la tabla de puntos del programa', 'Comparar lo solicitado con lo medido en campo'],
   ['NEC-14'], AREA, 'emitir el dictamen técnico de la solicitud',
   ['Los documentos del expediente.', 'Los datos que se midieron en la visita en campo.', 'El resultado de la calculadora de masa forestal.', 'Los criterios y puntos del programa.', 'La superficie factible y el monto que le corresponde.'],
   'que se sepa si el predio puede recibir el apoyo', 'Alta', 5, 2,
   ['Un predio de 10 hectáreas con 7,000 árboles en Capturando Carbono da 70% de densidad y un apoyo de $20,000.', 'Si todos los puntos se cumplen el dictamen es factible; si alguno no se cumple, es no factible y dice cuál.'],
   ['m13_dictamen_tecnico'], ['PSAH-009', 'PSAH-028', 'CC-008', 'PLAN-004', 'PSAH-032']),
 s('M3', 'Emitir el dictamen jurídico', 'El dictamen jurídico, con el resultado de cada punto legal.',
   ['Revisar punto por punto si cumple, con sus observaciones', 'Emitir el dictamen con su motivo', 'Avisar si la persona aparece en el listado de incumplidos'],
   ['NEC-15'], 'Unidad Jurídica', 'emitir el dictamen jurídico de la solicitud',
   ['La propiedad o posesión del predio.', 'La representación de la persona o del núcleo agrario.', 'La situación legal del predio.', 'El listado de personas beneficiarias incumplidas.'],
   'que se sepa si la solicitud procede legalmente', 'Alta', 3, 2,
   ['El dictamen queda en el expediente con el resultado de cada punto revisado.'],
   ['m14_dictamen_juridico'], ['PSAH-169', 'PSAH-170', 'CC-142', 'PLAN-118', 'PEGR-088']),
 s('M3', 'Emitir el listado preliminar', 'La lista de solicitudes factibles y no factibles que revisa el comité.',
   ['Reunir los dos dictámenes de cada solicitud', 'Ordenar las factibles por puntos o por recepción', 'Mostrar el motivo de las no factibles'],
   ['NEC-16'], EJE, 'emitir el listado preliminar de un programa',
   ['El dictamen técnico de cada solicitud.', 'El dictamen jurídico de cada solicitud.', 'El motivo de las que no son factibles.'],
   'que el comité sesione con la información completa', 'Alta', 3, 2,
   ['El listado separa las solicitudes factibles y las no factibles, con su puntaje o su motivo.'],
   ['m15_listado_preliminar'], ['PSAH-146', 'PSAH-149', 'CC-149', 'PEGR-109']),
 # ---------------------------------------------------------------- M4
 s('M4', 'Sesionar con el comité', 'La sesión celebrada, con sus acuerdos y su acta.',
   ['Convocar a sesión ordinaria o extraordinaria', 'Registrar asistencia con voto y sin voto', 'Calcular el quórum y el máximo de votos', 'Registrar votos a favor, en contra y abstenciones, y el acuerdo', 'Generar el acta y guardar la firmada'],
   ['NEC-17'], 'secretaría técnica del comité', 'llevar la sesión del comité del programa',
   ['La convocatoria a la sesión, con fecha, lugar y orden del día.', 'Las personas integrantes que asisten.', 'El listado preliminar del programa.', 'Los votos y el acuerdo.'],
   'que las decisiones del comité queden asentadas y ligadas a sus solicitudes', 'Alta', 5, 2,
   ['Los votos suman exactamente los integrantes presentes con derecho a voto.', 'Los resultados no se publican sin el acta firmada.'],
   ['m16_sesion_comite'], ['PLAN-109', 'PLAN-110', 'PEGR-096', 'PEGR-097', 'PSAH-135', 'CC-134']),
 s('M4', 'Generar las listas según el presupuesto', 'Las listas de personas beneficiarias, en espera y rechazadas.',
   ['Repartir el presupuesto en orden de puntos o de recepción', 'Armar la lista de espera', 'Reasignar lo que se libera'],
   ['NEC-18'], 'comité del programa', 'generar las listas de resultados del programa',
   ['El presupuesto disponible.', 'Las solicitudes factibles, en su orden.', 'El monto que corresponde a cada una.', 'Las solicitudes no factibles, con su motivo.'],
   'que los apoyos se asignen hasta donde alcanza el presupuesto', 'Alta', 8, 2,
   ['Con un presupuesto dado, el sistema arma las tres listas y la suma de lo asignado cabe en el presupuesto.', 'El presupuesto que se libera se asigna a la siguiente solicitud de la lista de espera.'],
   ['m17_listas'], ['PSAH-031', 'PSAH-036', 'CC-039', 'CC-081', 'PLAN-063', 'CONV-126']),
 s('M4', 'Publicar los resultados y el padrón', 'Los resultados a la vista de todos y el padrón del ejercicio al día.',
   ['Publicar las listas por folio, sin nombres', 'Calcular totales por programa', 'Consultar el padrón de personas beneficiarias'],
   ['NEC-19', 'NEC-20'], EJE, 'publicar los resultados del programa',
   ['La lista de personas beneficiarias.', 'La lista de espera.', 'Las solicitudes no factibles.', 'El padrón de personas beneficiarias del ejercicio.'],
   'que cada persona conozca su resultado', 'Alta', 3, 2,
   ['Las listas publicadas muestran folio, concepto, superficie y monto, con sus totales.', 'El padrón muestra a las personas beneficiarias del ejercicio con la situación de su apoyo.'],
   ['m18_resultados', 'm19_padron'], ['CONV-124', 'CC-151', 'PLAN-113', 'PEGR-111', 'PSAH-096', 'PEGR-045']),
 # ---------------------------------------------------------------- M5
 s('M5', 'Formalizar el contrato', 'El Contrato de Adhesión firmado y registrado.',
   ['Generar el número de contrato', 'Registrar la notificación y su fecha', 'Calcular la fecha límite de firma', 'Registrar la firma y calcular las ministraciones'],
   ['NEC-21', 'NEC-22'], OFI, 'formalizar el contrato de la persona beneficiaria',
   ['El apoyo aprobado, con su concepto, superficie y monto.', 'El contrato que prepara el área responsable.', 'El aviso a la persona para que acuda a firmar.', 'Los documentos que entrega al firmar.'],
   'que el apoyo quede comprometido y se pueda pagar', 'Alta', 5, 3,
   ['El contrato queda con su número, la fecha de aviso y la fecha de firma.', 'Al firmar, el apoyo muestra sus ministraciones con el monto de cada una.'],
   ['m21_contrato'], ['CONV-097', 'CC-105', 'PSAH-152', 'CC-152', 'CC-066', 'PEGR-112']),
 s('M5', 'Solicitar la ministración', 'La solicitud de pago en la Dirección de Administración y Finanzas, con su soporte.',
   ['Revisar que esté el soporte de la ministración', 'Pasar la solicitud a Administración y Finanzas'],
   ['NEC-23'], AREA, 'solicitar la ministración de un apoyo',
   ['El contrato firmado.', 'El número de ministración y su monto.', 'El informe y la verificación, cuando es el segundo pago.'],
   'que Administración y Finanzas haga el pago', 'Alta', 2, 3,
   ['La ministración solicitada aparece en los pendientes de Administración y Finanzas con su monto.'],
   ['m21_contrato'], ['CC-154', 'PLAN-121', 'PEGR-113', 'CC-156']),
 s('M5', 'Dispersar el pago', 'El pago hecho y confirmado por la persona beneficiaria.',
   ['Registrar fecha y medio de pago', 'Mostrar el pago en la consulta por folio', 'Confirmar que la persona lo recibió'],
   ['NEC-24', 'NEC-25'], 'Dirección de Administración y Finanzas', 'dispersar las ministraciones solicitadas',
   ['La ministración que pidió el área responsable.', 'El monto por pagar.', 'La fecha y el medio de pago.', 'La confirmación de la persona beneficiaria.'],
   'que la persona beneficiaria reciba su apoyo', 'Alta', 3, 3,
   ['El pago queda con su fecha, monto y medio, y la persona lo ve en la consulta por folio.', 'La Delegación registra la confirmación de que la persona recibió el pago.'],
   ['m22_dispersion'], ['CONV-099', 'CC-155', 'PLAN-122', 'PEGR-114', 'PEGR-115', 'PSAH-110']),
 # ---------------------------------------------------------------- M6
 s('M6', 'Comprobar y verificar las actividades', 'La constancia de que las actividades se hicieron y en qué porcentaje.',
   ['Recibir el informe final', 'Registrar la visita de verificación y su minuta', 'Calcular el pago que sigue según lo verificado', 'Cerrar el apoyo'],
   ['NEC-26', 'NEC-27', 'NEC-29', 'NEC-30', 'NEC-31', 'NEC-32', 'NEC-33'], OFI, 'comprobar y verificar las actividades del apoyo',
   ['El informe final de la persona beneficiaria.', 'La superficie en la que se hicieron las actividades.', 'La minuta firmada de la visita de verificación.', 'El pago que sigue.'],
   'que se libere el siguiente pago o se cierre el apoyo', 'Alta', 8, 3,
   ['La verificación queda con su fecha, el porcentaje de superficie y la minuta.', 'Con 100% de la superficie verificada, el apoyo muestra completo el segundo pago.'],
   ['m23_comprobar_verificar'], ['CONV-101', 'PSAH-111', 'CC-036', 'PSAH-092', 'CC-037', 'PLAN-123', 'PEGR-011', 'PEGR-113']),
 s('M6', 'Entregar la planta (Plantaciones Sustentables)', 'La planta en manos de la persona beneficiaria, con su vale de salida.',
   ['Emitir el vale de salida con su número', 'Calcular la fecha límite de recolección', 'Registrar la entrega'],
   ['NEC-28'], AREA, 'entregar la planta a la persona beneficiaria',
   ['La especie y el número de piezas.', 'El vivero del que sale.', 'El vale de salida y la fecha para recogerla.'],
   'que la persona establezca su plantación', 'Media', 3, 3,
   ['El vale se imprime con especie, piezas, vivero y fecha, y la entrega queda registrada en el apoyo.'],
   ['m20_vale_planta'], ['PLAN-007', 'PLAN-077', 'PLAN-078', 'PLAN-079']),
 # ---------------------------------------------------------------- M7
 s('M7', 'Resolver las bajas y los reintegros', 'El apoyo dado de baja, con lo pagado de regreso y el presupuesto liberado.',
   ['Registrar la causa y el acuerdo del comité', 'Calcular el monto por reintegrar', 'Registrar el depósito', 'Mantener el listado de personas incumplidas'],
   ['NEC-34'], EJE, 'resolver la baja de un apoyo',
   ['La causa de la baja.', 'El acuerdo del comité.', 'Lo que ya se pagó y se debe reintegrar.', 'El depósito de la persona beneficiaria.'],
   'que el caso se cierre y el recurso liberado llegue a otra persona', 'Alta', 5, 3,
   ['La baja queda con su causa y su acuerdo, y muestra el monto por reintegrar.', 'Al registrar el depósito, el caso se cierra.'],
   ['m24_bajas'], ['PSAH-116', 'PSAH-117', 'PSAH-124', 'PLAN-087', 'PLAN-090', 'PEGR-075']),
 s('M7', 'Emitir el informe anual', 'El informe del ejercicio y sus estadísticas, listos para el comité y los órganos de control.',
   ['Reunir solicitudes, apoyos, pagos y cierres por programa', 'Mostrar el tablero de avance', 'Guardar cada informe emitido'],
   ['NEC-35', 'NEC-36'], EJE, 'emitir el informe anual de los programas',
   ['Las solicitudes recibidas y su resultado.', 'Los apoyos asignados y lo que se pagó.', 'Las superficies apoyadas y verificadas.', 'Las bajas y los reintegros.'],
   'que el comité y los órganos de control conozcan los resultados del ejercicio', 'Media', 5, 3,
   ['El informe muestra los totales de cada programa y se puede imprimir.'],
   ['m25_informe', 'm26_tablero'], ['PSAH-167', 'PSAH-180', 'CC-157', 'PLAN-127', 'PEGR-127', 'PSAH-181']),
]
_n = {}
for _i, _s in enumerate(LISTA, 1):
    _n[_s['mod']] = _n.get(_s['mod'], 0) + 1
    _s['id'] = f"{_s['mod']}-S{_n[_s['mod']]}"; _s['hu'] = f'HU-{_i:02d}'; _s['t'] = _s['nombre']
PENDIENTES = ('NEC-08', 'NEC-09', 'NEC-31', 'NEC-33')   # el servicio existe, pero esta parte no está en el MVP (Plan, sección 1.5)
COMUNES = {   # necesidades que no son un servicio: son funciones que usan todos los módulos
 'NEC-37': 'Quejas y denuncias. No se programó: las quejas se siguen presentando por los canales que señala la convocatoria.',
 'NEC-38': 'Usuarios con perfil y Delegación, permisos por pantalla y bitácora de cambios.',
}
# Cómo se aplica cada servicio en Guardabosques. (servicio, qué cambia, evidencias)
GUARDABOSQUES = [
 ('M1-S1', 'Tiene su propia convocatoria, publicada el 23 de marzo de 2026, y recibe solicitudes durante todo el ejercicio.', ['PEGC-026', 'PEGR-102']),
 ('M2-S1', 'Solicita el núcleo agrario y no una persona: propone a quien designó su asamblea. Usa su propio formato de Solicitud Única, con los datos de esa persona, sus documentos y la superficie forestal a vigilar. Para continuar otro año presenta un escrito de ratificación.', ['PEGR-014', 'PEGR-006', 'FORM-021', 'FORM-022', 'FORM-023', 'PEGR-041']),
 ('M2-S2', 'La Delegación coteja los catorce documentos que se entregan con la solicitud. El formato enlista quince: el contrato se firma después de la aprobación.', ['FORM-024', 'PEGR-112']),
 ('M3-S1', 'No se registra visita antes del dictamen, porque el apoyo es por persona y no por hectárea. Sus reglas no la describen en esta etapa; es lectura nuestra.', ['PEGR-040']),
 ('M3-S2', 'El área responsable revisa los requisitos de la persona propuesta y califica los criterios de priorización que publican las reglas.', ['PEGR-030']),
 ('M4-S1', 'Sesiona su propio comité, el Comité de Admisión y Seguimiento (CASPEG).', ['PEGR-096', 'PEGR-097']),
 ('M5-S1', 'El contrato lo firma la persona designada como guardabosque.', ['PEGR-112']),
 ('M5-S3', 'El apoyo es de $25,550 al año, hasta en cuatro pagos por transferencia; el sistema lo reparte en cuatro.', ['PEGR-009', 'PEGR-010']),
 ('M6-S1', 'En lugar del informe final y la verificación, cada pago se libera con los reportes mensuales de actividades. El apoyo se cierra cuando el guardabosque presenta la evidencia de que informó a su núcleo agrario.', ['PEGR-011', 'PEGR-113', 'PEGR-059']),
 ('M7-S1', 'La persona que causa baja se sustituye con alguien de la lista de espera, con acuerdo del CASPEG.', ['PEGR-119']),
]

def servicios(D):
    """Los servicios, comprobando que cubran las necesidades del análisis y que cada evidencia elegida venga de alguna de ellas."""
    ev = {n[0]: set(n[7]) for n in D['NEC']}
    assert {n for x in LISTA for n in x['nec']} | set(COMUNES) == set(ev), 'quedan necesidades sin servicio'
    for x in LISTA:
        fuera = [e for e in x['ev'] if e not in set().union(*(ev[n] for n in x['nec']))]
        assert not fuera, (x['id'], fuera)
    return LISTA
def partes(h):
    """La descripción de la historia por renglones: como y quiero, la lista de lo que se considera y a fin de qué."""
    return [f"Como {h['rol']}, quiero {h['quiero']}, considerando:"] + [f'{i}. {c}' for i, c in enumerate(h['considerando'], 1)] + [f"a fin de {h['fin']}."]
def como(h): return '\n'.join(partes(h))
def origen_historia(h):
    """Origen de una historia: su servicio, sus necesidades y los documentos oficiales que la justifican."""
    n = h['nec']; return f"Servicio {h['id']}, {'necesidad' if len(n) == 1 else 'necesidades'} {', '.join(n)}. " + '; '.join(origen(h['ev']).split('\n')) + '.'
