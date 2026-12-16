# -*- coding: utf-8 -*-
"""Plan del MVP con Programación Extrema (XP): metodología, arquitectura, historias de usuario,
plan de entregas e iteraciones. Usa las necesidades de datos.json y los servicios e historias de servicios.py."""
import json, sys
import os as _os; S = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))).replace(chr(92), '/') + '/'
sys.path.insert(0, S + 'shared')
from base import EV, LSTD, check_cite, ids_in, idkey, corto, ubic, origen
from PIL import Image

D = json.load(open(S + 'v9/datos.json', encoding='utf-8'))
NEC = {n[0]: n for n in D['NEC']}; MOD = D['MOD']; ETN = {e[0]: e[1] for e in D['ETAPAS']}
sys.path.insert(0, S + 'v9')
from servicios import servicios, como, origen_historia, GUARDABOSQUES, COMUNES, PENDIENTES
PRUEBAS = 71   # las que corre npm test en 2_codigo_mvp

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
SERV = HU = servicios(D); SID = {s['id']: s for s in SERV}   # un servicio, una historia: son el mismo registro de servicios.py
ITS = sorted({h['it'] for h in HU}); PTS = {i: sum(h['pts'] for h in HU if h['it'] == i) for i in ITS}; TOTAL = sum(PTS.values())
assert all(v <= VEL for v in PTS.values()), PTS
def hs(*ids): return ', '.join(SID[i]['hu'] for i in ids)
def del_mod(*ms): return ', '.join(h['hu'] for h in HU if h['mod'] in ms)
ENT = {1: ('Convocatoria y solicitudes', 'M1 y M2', 'Se crea y se publica la convocatoria; la persona la consulta y captura su solicitud en línea; la Delegación la revisa, completa el expediente y lo turna; la persona consulta su folio.'),
       2: ('Dictamen y aprobación', 'M3 y M4', 'Se registra la visita en campo, se emiten los dos dictámenes y el listado preliminar, sesiona el comité, se generan las listas según el presupuesto y se publican los resultados.'),
       3: ('Apoyo, seguimiento y cierre', 'M5, M6 y M7', 'Se firma el contrato, se paga, se entrega la planta, se verifican las actividades, se resuelven las bajas y se emite el informe anual.')}
OBJ = {1: 'recibir solicitudes completas, desde que se crea la convocatoria hasta que el expediente llega al área responsable.',
       2: 'dictaminar lo recibido y llevarlo al comité hasta publicar los resultados.',
       3: 'llevar cada apoyo aprobado desde el contrato hasta su cierre y el informe del ejercicio.'}

blocks = []; add = blocks.append
add(dict(type='toc')); add(dict(type='pagebreak'))

# 1
add(H1('1. Propósito y alcance', False))
add(P('Este documento es el plan del producto mínimo viable (MVP) del sistema de gestión de apoyos forestales de PROBOSQUE. Es el tercero de la serie: el Análisis de necesidades dice qué hace falta, la Propuesta de solución dice qué servicios ofrece el sistema, y este documento dice cómo se construye cada uno.'))
add(P(f'El MVP cubre el trámite completo, de la convocatoria al informe anual, en cuatro de los seis programas. Elegimos el trámite completo y no una parte porque un apoyo solo se puede evaluar si se sigue de principio a fin: una solicitud bien recibida no sirve de mucho si después no se sabe en qué dictamen, sesión o pago se quedó.'))
add(T([2800, 10880], ['', 'MVP'], [
 [b('Servicios'), f'{len(SERV)} servicios en siete módulos, uno por cada etapa del trámite. Cada servicio tiene su historia de usuario.'],
 [b('Historias de usuario'), f'{len(HU)} historias, {TOTAL} puntos, en {len(ITS)} iteraciones de dos semanas.'],
 [b('Programas'), 'PSAHEM, Capturando Carbono, Plantaciones Sustentables y el Programa Estatal de Guardabosques.'],
 [b('Programas que siguen'), 'Restauración Hidrológico-Forestal y Manejo Forestal Sustentable. Usan el mismo trámite, pero piden además un proyecto técnico con su shapefile, el formato FO-PB-501B y el registro de prestadores de servicios (REST-041, PTRFI-026, FORM-017).'],
 [b('Pruebas automáticas'), f'{PRUEBAS} pruebas, todas en verde: reglas de negocio, flujo completo de los cuatro programas, permisos, acuses y contraste de la interfaz. Además, un recorrido automático usa las pantallas como una persona y lleva cada programa de la convocatoria al cierre del apoyo.'],
 [b('Catálogo de municipios'), 'Los 125 municipios que atienden las nueve Delegaciones, con el domicilio y el teléfono de cada oficina (CONV-080, CONV-081, CONV-082).']], zebra=False))

add(H2('1.1 El trámite completo'))
add(P('La tabla sigue una solicitud por todo el sistema. Cada paso es un servicio y lo da un solo perfil; el sistema muestra a cada quien lo que tiene pendiente.'))
QUIEN = {'M1': 'Instancia ejecutora', 'M2': 'Persona solicitante y oficina receptora', 'M3': 'Oficina receptora, área responsable y Unidad Jurídica', 'M4': 'Comité e instancia ejecutora',
         'M5': 'Área responsable, oficina receptora, y Administración y Finanzas', 'M6': 'Oficina receptora y área responsable', 'M7': 'Instancia ejecutora'}
add(T([2500, 7380, 3800], ['Etapa', 'Servicios', 'Quién participa'], [[b(f'{m}. {MOD[m][0]}'), '\n'.join(f"{s['id']} {s['nombre']}" for s in SERV if s['mod'] == m), QUIEN[m]] for m in QUIEN], zebra=False))

add(H2('1.2 Calculadora de masa forestal'))
add(P(f"La calculadora es una función del dictamen técnico ({SID['M3-S2']['id']}, {SID['M3-S2']['hu']}). Con lo que se midió en la visita dice si el predio cumple lo que pide el concepto, qué superficie se puede apoyar y cuánto le corresponde. La solicitud en línea usa la misma función para estimar el apoyo, así que la persona y quien dictamina parten de las mismas cuentas. Todo lo que calcula sale de la convocatoria y de las reglas de operación."))
add(T([2500, 2700, 5080, 3400], ['Función', 'Qué recibe', 'Qué calcula', 'Fuente'], [
 [b('Densidad arbolada'), 'Número de árboles y superficie del predio (Capturando Carbono).', 'Árboles entre hectáreas, comparado con 1,000 árboles por hectárea, que es el 100%. El resultado no pasa de 100%. Ejemplo: 7,000 árboles en 10 ha dan 70%.', 'CC-028'],
 [b('Cobertura arbolada'), 'Porcentaje de cobertura que declara la persona (PSAHEM).', 'No se calcula: se toma el dato declarado y se compara con el mínimo. La visita técnica lo confirma.', 'CONV-033, CONV-036'],
 [b('Mínimo por tipo de vegetación'), 'Tipo de vegetación del predio.', 'PSAHEM: 50% en bosque templado y 40% en bosque tropical caducifolio y zonas semiáridas. Capturando Carbono: 60% en zonas templadas y 50% en las otras dos. Por debajo del mínimo, el predio se marca como no elegible y se dice cuánto le falta.', 'CONV-033, CONV-036, CONV-048'],
 [b('Límites de superficie'), 'Superficie y concepto.', 'Con menos del mínimo del concepto, no es elegible. Con más del máximo, el apoyo se estima sobre el máximo y se avisa. En PSAHEM cuenca alta el máximo sube de 400 a 450 ha con certificación FSC.', 'CONV-033, CONV-034, CONV-035, CONV-036, CONV-050, CONV-053'],
 [b('Apoyo estimado'), 'Superficie que se puede pagar y cuota del concepto.', 'Superficie por cuota por hectárea: $3,500 en PSAHEM cuenca alta ($3,600 con FSC), $1,500 en cuenca media y baja ($1,700 con FSC), $2,000 en Capturando Carbono y $10,000 en plantación comercial.', 'CONV-034, CONV-035, CONV-036, CONV-037, CONV-049, CONV-052'],
 [b('Pagos'), 'Programa, superficie y apoyo estimado.', 'Reparte el apoyo en sus ministraciones con la regla RN-10: 70% y 30%, o un solo pago en Capturando Carbono hasta 5 ha.', 'PSAH-022, PSAH-023, CC-018, CC-020, PLAN-011, PLAN-012']]))
add(P('El resultado es una estimación hasta que el área responsable emite el dictamen: la superficie factible nunca pasa de la que se midió en campo.'))
add(H2('1.3 Guardabosques'))
add(P('El Programa Estatal de Guardabosques pasa por los mismos servicios, pero el apoyo es para una persona que vigila el bosque de su núcleo agrario y no por hectárea. Por eso lo tratamos aparte. La tabla dice qué cambia en cada servicio; en los que no aparecen, el trámite es el mismo.'))
add(T([3400, 7280, 3000], ['Servicio', 'Cómo funciona en Guardabosques', 'Fuente'], [[dict(lines=[dict(t=f"{k} · {SID[k]['hu']}", bold=True), dict(t=SID[k]['nombre'], size=15)]), t, origen(ev)] for k, t, ev in GUARDABOSQUES], small=[2]))
add(H2('1.4 Acuses con sello digital'))
add(P('Los formatos actuales dan validez a un documento con el nombre, la firma y el sello de quien recibe (FORM-008, CONV-083). Un sello de goma no se puede comprobar a distancia y nada impide que el papel se altere después. En su lugar proponemos que cada paso emita un acuse digital que se guarda en el expediente y que cualquiera puede comprobar.'))
add(P('El acuse sale solo al terminar cada paso. Nadie lo tiene que pedir, así que no es un servicio sino el final de cada proceso. El sistema guarda un acuse con el tipo de paso, el folio, la fecha, quién lo emitió y sus datos, y calcula con una llave que solo tiene el servidor un código corto, por ejemplo AC-7K4M-2QXD. Cada acuse incluye además la huella del acuse anterior del mismo expediente, de modo que forman una cadena. Cualquier persona escribe el código en la página «Verificar acuse» y el sistema vuelve a calcular el sello: si coincide, el acuse es auténtico; si alguien cambió algo en la base de datos, lo marca como alterado.'))
add(T([3000, 10680], ['', 'Sello digital'], [
 [b('Qué sustituye'), 'El sello de goma y la firma de quien recibe en el acuse y en el comprobante de recepción, y las constancias sueltas de cada paso posterior.'],
 [b('Qué no sustituye'), 'La firma de la persona beneficiaria en el Contrato de Adhesión ni la minuta de verificación firmada en campo, que las reglas piden (PSAH-158, CC-155, PLAN-122, PSAH-024). El sistema registra que existen y deja el acuse del paso.'],
 [b('Acuses que se emiten'), 'Recepción, modificación, turno, visita en campo, dictamen técnico, dictamen jurídico, resultado, notificación, firma del contrato, pago, confirmación de recibido, vale y entrega de planta, comprobación, verificación, baja, reintegro y cierre.'],
 [b('Datos personales'), 'El acuse y su verificación muestran folio, fecha, emisor y los datos del paso. No llevan nombre, CURP ni datos del predio (PSAH-055).'],
 [b('Límites'), 'Ningún documento oficial describe una firma o un sello electrónico para estos programas, así que es propuesta nuestra y PROBOSQUE tendría que validarla y ajustar sus formatos. No es una firma electrónica avanzada: prueba que el acuse lo emitió el sistema y que no cambió, no la identidad de quien firma. Para eso haría falta la firma electrónica del Gobierno del Estado, que queda fuera del MVP.']], zebra=False))
add(P('Con esto, la evidencia de cada proceso queda al terminar el proceso y no hay que reunirla después: el expediente de una solicitud es la línea de sus acuses, de la recepción al cierre.'))

add(H2('1.5 Qué queda fuera del MVP'))
add(T([3600, 10080], ['Tema', 'Qué falta'], [
 [b('Dos programas'), 'Restauración Hidrológico-Forestal y Manejo Forestal Sustentable, con el proyecto técnico, su sustitución y los prestadores de servicios (NEC-08, NEC-09, NEC-33).'],
 [b('Expediente en un archivo'), 'Cada documento se abre por separado. El expediente no se descarga en un solo archivo.'],
 [b('Contrato como documento'), 'Se registra con su número, fechas y montos. No se imprime porque las fuentes no incluyen el modelo validado por la Unidad Jurídica.'],
 [b('Avisos por correo'), 'Los avisos se registran con su fecha y medio, y la persona los ve al consultar su folio; el sistema no manda correos ni mensajes.'],
 [b('Detalle de la verificación'), 'Se registra el porcentaje de superficie y la minuta. No se guardan fotos, ubicación ni sobrevivencia de la planta.'],
 [b('Suspensión y cancelación'), 'Se resuelven como baja, con su causa y su acuerdo. No hay un proceso aparte para suspender un apoyo por un tiempo.'],
 [b('Guardabosques'), 'Faltan el registro de la capacitación y de la credencial (NEC-31). De los reportes mensuales se registra cuántos se entregaron, no su contenido ni su evaluación (NEC-30).'],
 [b('Quejas y denuncias'), COMUNES['NEC-37'].split('. ', 1)[1]]], zebra=False))

# 2 metodología
add(H1('2. Metodología: Programación Extrema (XP)'))
add(P('Trabajamos con Programación Extrema (XP). La elegimos por tres razones: el equipo es chico, el tiempo es corto y lo que más cambia en este sistema son las reglas de cada ejercicio, que es justo lo que XP maneja bien con entregas pequeñas y pruebas automáticas.'))
add(P('En XP los requerimientos se escriben como historias de usuario, y cada historia lleva sus pruebas de aceptación. Por eso no hay una especificación de requerimientos aparte: la historia con sus pruebas es el requerimiento, y cada una construye un servicio de la propuesta.'))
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
 [b('Integración continua'), 'Antes de integrar un cambio se corren todas las pruebas con un solo comando.'],
 [b('Diseño simple'), 'Se construye solo lo que pide la historia actual, sin anticipar las entregas siguientes.'],
 [b('Refactorización'), 'Se mejora el código existente cuando una historia nueva lo pide, con las pruebas como red.'],
 [b('Propiedad colectiva y estándar de código'), 'Cualquiera puede cambiar cualquier parte; todos siguen el mismo estilo de código y revisan antes de integrar.'],
 [b('Reunión diaria de pie'), 'Quince minutos al día: qué hice, qué haré y qué me bloquea.'],
 [b('Ritmo sostenible'), 'La velocidad se planea con lo que el equipo puede hacer sin horas extra, y se ajusta con la velocidad real.']]))

# 3 arquitectura
add(H1('3. Arquitectura del MVP'))
add(P('La arquitectura sigue la vista lógica de la Propuesta de solución: una aplicación web en tres capas con una sola base de datos para todos los programas. Aquí la detallamos como está construida.'))
add(H2('3.1 Estilo y componentes'))
add(P('Es un monolito modular: un solo proyecto y un solo despliegue, dividido en componentes que siguen a los módulos de la propuesta. Las reglas que vienen de la convocatoria están en un componente aparte, porque son las que cambian cada ejercicio y las que más se prueban.'))
add(IMG('v9/comp.png', 700, 'Figura 1. Componentes del MVP.'))
add(T([2400, 1700, 6580, 3000], ['Componente', 'Módulo', 'Responsabilidad', 'Historias'], [
 [b('convocatorias'), 'M1', 'Crear, publicar, corregir con fe de erratas y cerrar la convocatoria de cada programa, con sus conceptos y documentos.', del_mod('M1')],
 [b('solicitudes'), 'M2', 'Solicitud en línea, recepción, validación de documentos, avisos, modificación, turno y consulta por folio.', del_mod('M2')],
 [b('dictaminación'), 'M3', 'Visita en campo, dictamen técnico y dictamen jurídico.', hs('M3-S1', 'M3-S2', 'M3-S3')],
 [b('comité'), 'M3 y M4', 'Listado preliminar, sesiones, acuerdos, listas según el presupuesto y publicación de resultados.', hs('M3-S4', 'M4-S1', 'M4-S2', 'M4-S3')],
 [b('seguimiento'), 'M5, M6 y M7', 'Contrato, pagos, planta, comprobación, verificación, bajas y reintegros. Sabe en qué etapa va cada apoyo y a quién le toca el paso que sigue.', hs('M5-S1', 'M5-S2', 'M5-S3', 'M6-S1', 'M6-S2', 'M7-S1')],
 [b('informes'), 'M4 y M7', 'Padrón, informe anual y tablero, calculados de los mismos registros.', hs('M4-S3', 'M7-S2')],
 [b('reglas'), 'Todos', 'Plazos, folio, lista de documentos, calculadora, puntaje, orden de asignación, ministraciones, quórum, votación, resultado de los dictámenes y área del polígono. No guarda datos: recibe los parámetros del ejercicio.', 'Función común'],
 [b('archivos'), 'Todos', 'Guarda los documentos adjuntos y solo los muestra a quien atiende el expediente.', 'Función común'],
 [b('acuses'), 'Todos', 'Emite el acuse de cada paso con su sello digital y lo comprueba con su código.', 'Función común'],
 [b('cuentas'), 'Todos', 'Usuarios, perfiles, Delegación de adscripción y bitácora de cambios.', 'Función común']]))
add(H2('3.2 Modelo de datos'))
add(P('Estas son las entidades del MVP. La solicitud se liga a la convocatoria del ejercicio por sus conceptos, y cada documento se liga al requisito del catálogo que cumple. Así, cuando cambia el catálogo de un ejercicio, las solicitudes anteriores conservan sus requisitos.'))
add(IMG('v9/er.png', 880, 'Figura 2. Modelo de datos del MVP.'))
add(T([2600, 11080], ['Entidad', 'Qué guarda'], [
 [b('PROGRAMA'), 'Los seis programas y el formato de solicitud que usa cada uno.'],
 [b('CONVOCATORIA'), 'La convocatoria de un solo programa: ejercicio, fechas de recepción, qué apoya, sus tres documentos y si está en borrador, publicada o cerrada.'],
 [b('CONCEPTO'), 'Conceptos y modalidades abiertos en la convocatoria, con su monto y unidad.'],
 [b('REQUISITO'), 'Catálogo de documentos del ejercicio, con su número en el formato y la regla de a quién aplica.'],
 [b('FE_DE_ERRATAS'), 'Cada corrección de una convocatoria publicada: qué decía, qué debe decir, motivo, oficio y fecha.'],
 [b('CRITERIO'), 'Los criterios de prioridad de cada programa, con sus puntos.'],
 [b('ARCHIVO'), 'Los documentos adjuntos, con su nombre, tipo y fecha.'],
 [b('DELEGACION y MUNICIPIO'), 'Las nueve Delegaciones y los municipios que atiende cada una.'],
 [b('PERSONA y PREDIO'), 'Persona solicitante con su nombre, apellidos, tipo y CURP, y predio con su municipio. Se reutilizan entre solicitudes.'],
 [b('SOLICITUD'), 'Folio, fecha de recepción, fecha límite, turno, dictamen jurídico punto por punto y, si es refrendo, el folio anterior. En Guardabosques guarda también los datos de la persona propuesta.'],
 [b('SOLICITUD_CONCEPTO'), 'Cada concepto que pide la solicitud, con su superficie, su dictamen técnico punto por punto, su puntaje y la lista en la que quedó.'],
 [b('DOCUMENTO'), 'Cada requisito que aplica a la solicitud, su archivo, si es válido o inválido y el motivo.'],
 [b('AVISO'), 'Cada aviso a la persona, con fecha, medio y usuario.'],
 [b('PREREGISTRO'), 'La solicitud que la persona capturó en línea, con su clave, hasta que la Delegación la recibe.'],
 [b('VISITA'), 'Fecha, personal técnico, vértices del polígono, superficie calculada y medidas de cada concepto.'],
 [b('LISTADO y SESION_COMITE'), 'El listado preliminar que se emitió y la sesión que lo revisó: asistentes, votos, presupuesto, acuerdo y acta firmada.'],
 [b('APOYO y PAGO'), 'Cada apoyo aprobado con su contrato, verificación, baja o cierre, y cada una de sus ministraciones.'],
 [b('PLANTA'), 'Vale de salida, especie, piezas, vivero y fecha de entrega.'],
 [b('CONSTANCIA'), 'Cada acuse con su código, su fecha, quién lo emitió y la huella del anterior.'],
 [b('INFORME'), 'Cada informe anual emitido, tal como quedó ese día.'],
 [b('USUARIO y BITACORA'), 'Usuarios con perfil y Delegación, y el registro de cada cambio.']]))
add(H2('3.3 Reglas de negocio'))
add(P('Son las reglas que el sistema calcula. Cada una sale de un documento oficial y se programa primero como prueba.'))
add(T([700, 3300, 6280, 3400], ['ID', 'Regla', 'Cómo se aplica', 'Fuente'], [
 [b('RN-1'), 'Plazo para completar documentos', 'Cinco días hábiles contados desde el día hábil siguiente a la recepción, sin contar sábados, domingos ni los días de descanso obligatorio. Que se cuente desde el día siguiente es nuestra lectura: la convocatoria dice «a partir de la recepción». Si la Delegación revisa después del plazo y encuentra un documento inválido, la persona tiene cinco días hábiles desde el aviso; también es lectura nuestra.', 'CONV-085'],
 [b('RN-2'), 'Tope del plazo', 'La fecha límite nunca pasa de la fecha de cierre de la convocatoria.', 'CONV-086, CONV-091'],
 [b('RN-3'), 'Desechamiento', 'Si al vencer el plazo faltan documentos, la solicitud queda desechada.', 'CONV-087'],
 [b('RN-4'), 'Delegación receptora', 'Solo la Delegación que atiende el municipio del predio puede registrar la solicitud.', 'CONV-076, CONV-078'],
 [b('RN-5'), 'Folio', 'PB + dos dígitos del año + dos de la Delegación + consecutivo. El número de dígitos del consecutivo no está publicado; usamos tres.', 'LST-021'],
 [b('RN-6'), 'Refrendo simplificado', 'Solo en PSAHEM, Capturando Carbono, Restauración (modalidad dos y Preservación) y Plantaciones (mantenimiento). Si la documentación legal tiene tres años o menos en archivo, se piden solicitud, CURP y lo actualizado.', 'FORM-012'],
 [b('RN-7'), 'Un guardabosque por núcleo', 'Un núcleo agrario tiene una sola persona designada por ejercicio.', 'PEGR-040'],
 [b('RN-8'), 'Puntaje del dictamen técnico', 'Se suman los puntos de la opción elegida en cada criterio de la tabla del programa; el máximo en PSAHEM es 100. Las reglas de Capturando Carbono y Plantaciones Sustentables dan los criterios de prioridad pero no cuánto vale cada uno: damos un punto por cada criterio que se cumple y es lectura nuestra. La tabla no dice cuántos puntos tiene un predio fuera de un Área Natural Protegida: usamos 0 y es lectura nuestra.', 'PSAH-032, PSAH-033, PSAH-034, PSAH-035, CC-081, PLAN-063'],
 [b('RN-9'), 'Asignación según presupuesto', 'Las solicitudes factibles se ordenan del puntaje más alto al más bajo y, en empate, por fecha de registro. Cuando una solicitud ya no cabe en el presupuesto, esa y las que siguen pasan a la lista de espera; no saltar a una más chica es lectura nuestra.', 'PSAH-036, PSAH-037, CC-081, PLAN-063, PSAH-021, CC-039, PLAN-064'],
 [b('RN-10'), 'Ministraciones', 'El apoyo se paga en dos partes: 70% después de firmar el contrato y 30% con el informe final y la verificación. En Capturando Carbono, hasta 5 hectáreas se paga en una sola exhibición.', 'PSAH-022, PSAH-023, PSAH-024, CC-018, CC-020, CC-021, PLAN-011, PLAN-012, PLAN-020'],
 [b('RN-11'), 'Plazo para firmar el contrato', 'Diez días hábiles desde la notificación. Al vencer sin firma es causa de baja. Las reglas de PSAHEM remiten a los plazos de la convocatoria y no dan el número: usar diez también ahí es lectura nuestra.', 'CC-105, PLAN-089, PSAH-153, PSAH-120'],
 [b('RN-12'), 'Segunda ministración según lo verificado', 'Con 100% de la superficie verificada se paga completa. Entre 70% y 100% se paga la parte proporcional: apoyo por porcentaje realizado menos lo ya pagado; esa fórmula es lectura nuestra de «la parte proporcional». Con menos de 70% no hay segundo pago y procede el reintegro.', 'CC-022, PLAN-012, CC-116, PLAN-091, PSAH-126'],
 [b('RN-13'), 'Recepción abierta', 'Solo se reciben solicitudes de una convocatoria publicada, dentro de sus fechas y antes de que sesione el comité del programa. Guardabosques recibe durante todo el ejercicio. El comité de PSAHEM y el de Capturando Carbono sesionan hasta que cierra la recepción.', 'CONV-091, CONV-092, PEGC-026'],
 [b('RN-14'), 'Superficie del polígono', 'Se calcula con los vértices en coordenadas UTM, con la fórmula del área de Gauss. La superficie factible no puede ser mayor que la medida.', 'PSAH-143, PSAH-028'],
 [b('RN-15'), 'Anticipación de la sesión', 'La sesión ordinaria se convoca con tres días hábiles de anticipación, y con cinco en Guardabosques; la extraordinaria, con un día. Los días se cuentan desde la fecha de la invitación.', 'CC-133, PLAN-109, PEGR-096'],
 [b('RN-16'), 'Quórum', 'La mitad más uno de los integrantes, con la presencia de quienes exige cada regla. Las reglas de PSAHEM remiten a un reglamento interno que no está publicado con ellas; ahí usamos los plazos y el quórum de los otros comités y es lectura nuestra.', 'CC-135, PLAN-111, PEGR-097, PSAH-135'],
 [b('RN-17'), 'Vale de planta', 'La planta se recoge en el vivero dentro de los 30 días siguientes al vale.', 'PLAN-079'],
 [b('RN-18'), 'Pagos de Guardabosques', 'Son cuatro ministraciones que suman $25,550. Cada una se paga según los reportes mensuales entregados en su periodo, y tres reportes sin entregar son causa de baja. Pagar la parte proporcional es lectura nuestra.', 'PEGR-009, PEGR-011, PEGR-065, PEGR-068, PEGR-073'],
 [b('RN-19'), 'Votación', 'Cada integrante presente con derecho a voto emite un voto: a favor, en contra o abstención. El sistema cuenta a los presentes y ese es el máximo de votos. Decide la mayoría y, en empate, la Presidencia.', 'CC-131, PLAN-107, PEGR-094'],
 [b('RN-20'), 'Resultado del dictamen', 'El dictamen es favorable solo si todos los puntos revisados se cumplen. Si alguno no se cumple, el motivo se arma con el punto y la observación.', 'PSAH-146, PSAH-169']], small=[3]))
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
add(P('El formato dice que los números 1 a 8 aplican a todos los programas (FORM-009); los números 5 a 8 dependen además del tipo de persona. Guardabosques usa su propia lista, la de su formato de Solicitud Única (FORM-024).'))
add(H2('3.4 Despliegue'))
add(IMG('v9/dep.png', 820, 'Figura 3. Despliegue.'))
add(P('Un solo servidor atiende a las nueve Delegaciones, a las áreas centrales y a la parte pública. No hay nada que instalar en las Delegaciones. La base de datos se respalda cada día en otro almacenamiento. La figura es el despliegue que proponemos para PROBOSQUE. La versión de demostración corre en un servicio de alojamiento en la nube, con datos ficticios que se reinician.'))
add(H2('3.5 Tecnología'))
add(T([2800, 4200, 6680], ['Capa', 'Tecnología', 'Por qué'], [
 [b('Aplicación'), 'Node.js con Express', 'Un solo lenguaje, JavaScript, en el servidor y en las pantallas. Es software libre.'],
 [b('Pantallas'), 'React, compilado con Vite', 'Las pantallas se arman en el navegador y piden los datos al servidor. La aplicación compilada pesa cerca de 135 kB comprimida y el navegador la guarda.'],
 [b('Base de datos'), 'PostgreSQL', 'Relacional y libre. En el MVP corre embebido con PGlite, sin instalar un servidor de base de datos. Los polígonos se guardan como coordenadas; si después se necesitan capas cartográficas se puede agregar PostGIS.'],
 [b('Servidor web'), 'Nginx con certificado de Let\'s Encrypt', 'Cifra la comunicación sin costo de licencia.'],
 [b('Pruebas'), 'El corredor de pruebas de Node.js (node:test)', 'Pruebas unitarias de las reglas y pruebas de aceptación de las historias. Son ' + str(PRUEBAS) + '.'],
 [b('Control de versiones'), 'Git y GitHub', 'Guarda la historia de cada cambio y publica la versión de demostración.'],
 [b('Sistema operativo'), 'Linux', 'Libre, y es donde corren las demás piezas.']]))
add(H2('3.6 Decisiones de arquitectura'))
add(T([700, 3200, 3200, 6580], ['ID', 'Decisión', 'Alternativa descartada', 'Por qué'], [
 [b('DA-1'), 'Monolito modular', 'Microservicios', 'Un equipo chico y un solo despliegue. Los módulos tienen interfaces claras, así que se podrían separar después si hiciera falta.'],
 [b('DA-2'), 'Un solo sistema, con una convocatoria independiente por programa', 'Un sistema o módulo por programa', 'Los programas comparten etapas y una plantilla común. Lo que cambia en cada uno se guarda como parámetros (NEC-03), no como código.'],
 [b('DA-3'), 'Reglas de negocio en un componente aparte', 'Reglas dentro de cada pantalla', 'Son las que cambian por ejercicio y se verifican contra la convocatoria; separadas se prueban solas.'],
 [b('DA-4'), 'Guardar los documentos adjuntos en la base de datos', 'Un almacenamiento de archivos aparte', 'El MVP corre sin instalar nada más y el respaldo es uno solo. En producción convendría un almacenamiento de archivos, para que la base no crezca con ellos.'],
 [b('DA-5'), 'Consulta pública separada y sin datos personales', 'Que la persona entre con usuario y contraseña', 'Cumple con la protección de datos (PSAH-055) y no obliga a crear cuentas.'],
 [b('DA-6'), 'Sin conexión automática con otras instituciones', 'Integrar con la Fiduciaria, CONAFOR o el RAN', 'Los documentos no describen ningún intercambio electrónico con ellas.'],
 [b('DA-7'), 'Node.js con Express y React', 'Python con Django, que era la propuesta inicial', 'Un solo lenguaje en el servidor y en las pantallas, y el MVP corre con un solo comando, sin instalar base de datos.']]))
add(H2('3.7 Seguridad y perfiles'))
add(T([3400, 7280, 3000], ['Perfil', 'Qué puede hacer', 'Historias'], [
 [b('Público'), 'Consultar la convocatoria de cada programa, capturar su solicitud, corregir documentos, consultar un folio, ver los resultados y comprobar un acuse. No necesita cuenta.', hs('M1-S3', 'M2-S1', 'M2-S3')],
 [b('Oficina receptora'), 'Revisar y turnar las solicitudes de su Delegación, registrar la visita, notificar y registrar la firma del contrato, confirmar pagos, entregar planta y verificar actividades. Hay una cuenta por cada una de las nueve Delegaciones y ninguna ve lo de otra.', hs('M2-S2', 'M3-S1', 'M5-S1', 'M5-S3', 'M6-S1', 'M6-S2')],
 [b('Instancia ejecutora'), 'Crear y publicar las convocatorias, emitir el listado preliminar, registrar la sesión y las listas que aprueba el comité, publicar resultados, resolver bajas y emitir el informe anual.', hs('M1-S1', 'M1-S2', 'M3-S4', 'M4-S1', 'M4-S2', 'M4-S3', 'M7-S1', 'M7-S2')],
 [b('Área responsable del programa'), 'Emitir el dictamen técnico, preparar el contrato, solicitar las ministraciones y emitir el vale de planta.', hs('M3-S2', 'M5-S1', 'M5-S2', 'M6-S2')],
 [b('Unidad Jurídica'), 'Emitir el dictamen jurídico y consultar el padrón.', hs('M3-S3')],
 [b('Administración y Finanzas'), 'Dispersar las ministraciones solicitadas. No ve expedientes ni dictámenes.', hs('M5-S3')],
 [b('Responsable de sistemas'), 'Dar de alta usuarios y consultar la bitácora.', 'Función común']]))
add(H2('3.8 Mock-ups'))
add(P('Como el MVP ya está programado, usamos sus pantallas reales, con datos de ejemplo. Van en el orden del trámite y la tabla dice qué historia se ve en cada una.'))
MOCK = [('m00_programas', 'Portada por programa', 'Los cuatro programas, cada uno con su color y sus convocatorias.', hs('M1-S3')),
        ('m01_crear_convocatoria', 'Crear la convocatoria', 'Primero se elige el programa; después, los conceptos, las fechas y los tres documentos.', hs('M1-S1')),
        ('m02_publicar_convocatoria', 'Publicar la convocatoria', 'La convocatoria ya publicada, con la fe de erratas y el cierre de la recepción.', hs('M1-S2')),
        ('m03_convocatoria', 'Consultar la convocatoria', 'Fechas, conceptos, documentos para descargar, lo que se pide en cada caso y la oficina que corresponde.', hs('M1-S3')),
        ('m04_solicitud_en_linea', 'Solicitud en línea', 'La persona llena la Solicitud Única del programa y adjunta cada documento en su campo.', hs('M2-S1')),
        ('m05_preregistro', 'Solicitud guardada', 'Clave de la solicitud, oficina a la que se entrega y documentos que faltan por reunir.', hs('M2-S1')),
        ('m06_formato_oficial', 'Formato FO-PB-501A', 'La Solicitud Única con todas sus secciones, llena y lista para imprimir y firmar.', hs('M2-S1')),
        ('m07_formato_guardabosques', 'Formato de Guardabosques', 'La Solicitud Única del Programa Estatal de Guardabosques, con los datos de la persona propuesta y del núcleo agrario.', hs('M2-S1')),
        ('m08_recibir_solicitud', 'Recibir la solicitud', 'Con la clave, la ventanilla trae lo que la persona capturó y los documentos que adjuntó.', hs('M2-S2')),
        ('m09_revisar_solicitud', 'Revisar la solicitud', 'Cada documento con su estado, válido o inválido, y su motivo; además, la fecha límite, los avisos y el turno.', hs('M2-S2')),
        ('m10_bandeja', 'Bandeja de solicitudes', 'Las solicitudes de la Delegación, con las más próximas a vencer primero.', hs('M2-S2')),
        ('m11_visita', 'Visita en campo', 'Fecha, personal técnico, medidas y polígono del predio con su superficie calculada.', hs('M3-S1')),
        ('m12_consulta', 'Consultar la solicitud', 'Las etapas con su fecha y los acuses de la solicitud, sin datos personales.', hs('M2-S3')),
        ('m13_dictamen_tecnico', 'Dictamen técnico', 'Cada punto con cumple o no cumple, la calculadora, los criterios de prioridad y el dictamen.', hs('M3-S2')),
        ('m28_calculadora', 'Calculadora de masa forestal', 'Densidad o cobertura del predio, límites del concepto, apoyo y pagos.', hs('M3-S2')),
        ('m14_dictamen_juridico', 'Dictamen jurídico', 'Cada punto legal con cumple o no cumple y sus observaciones.', hs('M3-S3')),
        ('m15_listado_preliminar', 'Listado preliminar', 'Solicitudes factibles en su orden y no factibles con su motivo.', hs('M3-S4')),
        ('m16_sesion_comite', 'Sesión del comité', 'Asistentes con voto y sin voto, quórum, presupuesto, votos y acuerdo.', hs('M4-S1')),
        ('m17_listas', 'Listas según el presupuesto', 'Personas beneficiarias, en espera y rechazadas, con lo asignado y lo disponible.', hs('M4-S2')),
        ('m18_resultados', 'Resultados públicos', 'Las listas por folio, sin nombres, con sus totales.', hs('M4-S3')),
        ('m19_padron', 'Padrón', 'Personas beneficiarias del ejercicio y listado de personas incumplidas.', hs('M4-S3', 'M7-S1')),
        ('m20_vale_planta', 'Vale de salida de planta', 'Especie, piezas y vivero de la planta que se entrega.', hs('M6-S2')),
        ('m21_contrato', 'Contrato', 'Notificación, firma y documentos que entrega la persona beneficiaria.', hs('M5-S1', 'M5-S2')),
        ('m22_dispersion', 'Dispersar el pago', 'Las ministraciones solicitadas, con su monto, fecha y medio de pago.', hs('M5-S3')),
        ('m23_comprobar_verificar', 'Comprobar y verificar', 'Informe final, porcentaje de superficie verificada y minuta.', hs('M6-S1')),
        ('m24_bajas', 'Bajas y reintegros', 'Causa, acuerdo y monto por reintegrar.', hs('M7-S1')),
        ('m25_informe', 'Informe anual', 'Los totales del ejercicio por programa, listos para imprimir.', hs('M7-S2')),
        ('m26_tablero', 'Tablero', 'Solicitudes por Delegación, estado y programa, y avance de los apoyos.', hs('M7-S2')),
        ('m27_verificar_acuse', 'Verificar un acuse', 'Con el código, cualquier persona comprueba que el acuse es auténtico.', hs('M2-S3'))]
add(T([3400, 6880, 3400], ['Pantalla', 'Qué hace', 'Historias'], [[b(n), q, h] for _, n, q, h in MOCK]))
def MOCKIMG(f, cap):
    ruta = S + 'mockups/' + f + '.png'; im = Image.open(ruta).convert('RGB'); iw, ih = im.size
    if ih > 1.25 * iw:   # pantalla muy alta: se parte en columnas para que se lea en la hoja
        n = 2 if ih < 2.6 * iw else 3; alto = -(-ih // n); hoja = Image.new('RGB', (iw * n + 40 * (n - 1), alto), 'white')
        for k in range(n): hoja.paste(im.crop((0, k * alto, iw, min(ih, (k + 1) * alto))), (k * (iw + 40), 0))
        _os.makedirs(S + 'v9/hojas', exist_ok=True); ruta = S + f'v9/hojas/{f}.png'; hoja.save(ruta); iw, ih = hoja.size
    w = round(min(860, 560 * iw / ih))
    return dict(type='image', path=ruta, w=w, h=round(w * ih / iw), caption=cap)
for i, (f, n, q, h) in enumerate(MOCK, 4):
    add(MOCKIMG(f, f'Figura {i}. Mock-up: {n[0].lower() + n[1:]}' + (f' ({h}).' if h.startswith('HU') else '.')))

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
add(P('Para la accesibilidad tomamos como guía las Pautas de Accesibilidad para el Contenido Web (WCAG) 2.2, nivel AA. La tabla dice qué criterio revisamos, cómo lo cumple la interfaz y cómo lo comprobamos. No hicimos una auditoría completa ni pruebas con lector de pantalla o con personas usuarias.'))
add(T([3000, 6480, 4200], ['Criterio de WCAG 2.2', 'Cómo lo cumple la interfaz', 'Cómo se comprobó'], [
 [b('1.4.3 Contraste del texto'), 'Todo el texto tiene un contraste de 4.5 a 1 o más contra su fondo.', 'Prueba automática que lee la paleta y falla si un par baja del mínimo.'],
 [b('1.4.11 Contraste de elementos'), 'Los bordes de los campos y el indicador de foco tienen 3 a 1 o más.', 'La misma prueba automática.'],
 [b('1.4.1 Uso del color'), 'Ningún dato depende solo del color: los estados llevan su nombre y el mapa tiene una lista con el nombre de cada Delegación.', 'Revisión de cada pantalla.'],
 [b('1.4.10 Reajuste'), 'En un teléfono de 390 píxeles de ancho no hay desplazamiento horizontal.', 'Medición automática en 18 pantallas.'],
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
add(P(f"Son {len(HU)} historias, una por servicio. Cada una dice quién la necesita, qué quiere hacer, qué se tiene que considerar y para qué. La prioridad la pone el cliente y la estimación los programadores, en puntos (1, 2, 3, 5 u 8) que miden tamaño relativo, no horas. Las pruebas de aceptación son lo que el cliente revisa para darla por terminada. El origen dice qué necesidades cubre y qué documentos oficiales la justifican."))
for e in ENT:
    add(H2(f'4.{e} Entrega {e}: {ENT[e][0]}'))
    add(T([1700, 4100, 3100, 3030, 900, 850], ['Título', 'Descripción', 'Pruebas de aceptación', 'Origen', 'Prioridad', 'Puntos'],
          [[h['hu'], como(h), '\n'.join(h['pa']), origen_historia(h), h['pri'], h['pts']] for h in HU if h['ent'] == e]))

# 5 plan de entregas
add(H1('5. Plan de entregas (backlog)'))
add(P(f'El plan ordena las historias por entrega. Cada entrega ocupa una iteración de dos semanas y sigue el orden del trámite, así que al terminar cada una hay algo que se puede usar y mostrar. Suponemos una velocidad de {VEL} puntos por iteración, que se corrige con la velocidad real de la primera, como pide XP.'))
add(T([1200, 2900, 2200, 4580, 1300, 1500], ['Entrega', 'Nombre', 'Módulos', 'Qué deja funcionando', 'Iteraciones', 'Puntos'],
      [[c(e), b(ENT[e][0]), ENT[e][1], ENT[e][2], c(e), c(PTS[e])] for e in ENT] + [[b('Total'), '', '', '', c(len(ITS)), b(str(TOTAL), align='center')]], zebra=False))
add(H2('5.1 Historias en orden'))
add(T([1000, 4900, 1100, 2880, 1300, 1000, 1500], ['ID', 'Historia', 'Servicio', 'Necesidades', 'Prioridad', 'Puntos', 'Entrega'],
      [[b(h['hu']), h['nombre'], h['id'], ', '.join(h['nec']), c(h['pri']), c(h['pts']), c(h['ent'])] for h in HU], split=True))

# 6 iteraciones
add(H1('6. Iteraciones'))
TAREAS = {1: ['Preparar el repositorio, el servidor de pruebas y el modelo de datos.', 'Cargar el catálogo de Delegaciones, municipios y documentos.', 'Escribir primero las pruebas de plazos, folio, lista de documentos y Delegación receptora.',
              'Programar las pantallas para crear, publicar, corregir y consultar la convocatoria de cada programa.', 'Programar la solicitud en línea, el refrendo con el folio anterior y los formatos oficiales.', 'Programar la recepción en ventanilla, la validación de documentos, el comprobante, los avisos, la modificación y el turno.', 'Programar la consulta por folio, sin datos personales.', 'Configurar los usuarios, los permisos por Delegación y la bitácora.'],
          2: ['Programar el registro de la visita y el cálculo de la superficie del polígono.', 'Programar la calculadora de masa forestal y la tabla de puntos.', 'Programar el dictamen técnico y el jurídico, cada uno con su perfil.', 'Programar el listado preliminar.', 'Programar la sesión del comité, con asistencia, votación, acuerdo y acta.',
              'Programar las listas según el presupuesto y la lista de espera.', 'Programar los resultados públicos y el padrón.'],
          3: ['Programar el contrato, la notificación, la firma y el cálculo de ministraciones.', 'Programar la solicitud, la dispersión y la confirmación de cada pago.', 'Programar el vale de salida y la entrega de planta.', 'Programar el informe final, la verificación y los reportes mensuales de Guardabosques.', 'Programar las bajas, los reintegros y la reasignación del presupuesto.',
              'Programar el informe anual y el tablero.', 'Agregar los acuses con sello digital a cada paso y su comprobación.', 'Recorrer el trámite completo con los cuatro programas y revisarlo con el cliente.']}
for i in ITS:
    add(H2(f'6.{i} Iteración {i}'))
    add(P(f'Objetivo: {OBJ[i]} Son {PTS[i]} puntos de {VEL} posibles.'))
    add(T([1300, 6600, 1300, 1300, 1000], ['ID', 'Historia', 'Servicio', 'Prioridad', 'Puntos'],
          [[b(h['hu']), h['nombre'], h['id'], c(h['pri']), c(h['pts'])] for h in HU if h['it'] == i] + [[b('Total'), '', '', '', b(str(PTS[i]), align='center')]]))
    add(P('Tareas:', keep=True)); add(dict(type='bullets', items=TAREAS[i]))
add(H2('6.4 Definición de terminado'))
add(dict(type='bullets', items=['Pasan todas las pruebas de aceptación de la historia, revisadas por el cliente.', 'Las reglas de negocio que usa tienen pruebas unitarias que pasan.',
 'Otro integrante revisó el código antes de integrarlo.', 'Las reglas que vienen de un documento oficial tienen anotada su clave de evidencia en el código.', 'Está instalada en el servidor de pruebas y se puede mostrar.']))
add(H2('6.5 Seguimiento'))
add(P('El encargado de seguimiento registra al final de cada iteración los puntos terminados y lleva una gráfica de puntos pendientes por iteración. Si la velocidad real es menor que la planeada, el cliente decide qué historias de menor prioridad pasan a la siguiente iteración; las fechas no se mueven.'))
add(H2('6.6 Riesgos'))
add(T([700, 4600, 600, 600, 1200, 5980], ['ID', 'Riesgo', 'P', 'I', 'Nivel', 'Qué hacemos'], [
 [b('RM-1'), 'Las reglas de la convocatoria cambian antes de terminar', c(4), c(4), dict(t='16 Crítico', bold=True, fill='F4C7C3'), 'Las reglas son parámetros del ejercicio (DA-2), no código.'],
 [b('RM-2'), 'La velocidad real es menor que la estimada', c(3), c(4), dict(t='12 Alto', bold=True, fill='FBE0C3'), 'Se mide desde la iteración 1 y el cliente recorta por prioridad.'],
 [b('RM-3'), 'Una regla se programa con una lectura distinta a la de PROBOSQUE', c(3), c(4), dict(t='12 Alto', bold=True, fill='FBE0C3'), 'Cada regla cita su fuente, y las lecturas nuestras están marcadas en la sección 3.3 para confirmarlas.'],
 [b('RM-4'), 'Doble captura: las Delegaciones siguen en papel', c(3), c(3), dict(t='9 Medio', bold=True, fill='FFF2B3'), 'Captura en el orden del formato y comprobante impreso con su sello digital.'],
 [b('RM-5'), 'Fallas de conexión en las Delegaciones', c(2), c(3), dict(t='6 Medio', bold=True, fill='FFF2B3'), 'La aplicación web pesa poco y el navegador la guarda (sección 3.5).']], zebra=False))
add(P('P es probabilidad e I es impacto, del 1 al 5. El nivel es su producto: de 15 a 25 crítico, de 10 a 14 alto y de 5 a 9 medio.'))

# 7 trazabilidad
add(H1('7. Trazabilidad de necesidades a historias'))
add(P('Cada necesidad del análisis llega a un servicio y a su historia. Dos no son un servicio, porque no las pide una persona para avanzar en el trámite: el control de acceso, que usan todas las pantallas, y las quejas, que quedan fuera del MVP.'))
add(T([1100, 7380, 5200], ['Necesidad', 'Mecanismo', 'Servicio e historia'],
      [[b(k), NEC[k][3], '\n'.join(f"{s['id']} ({s['hu']}) {s['nombre']}" for s in SERV if k in s['nec']) + ('\nQueda para después, ver sección 1.5' if k in PENDIENTES else '') or ('Fuera del MVP. ' + COMUNES[k].split('. ', 1)[1] if k == 'NEC-37' else 'Función común. ' + COMUNES[k])] for k in sorted(NEC)], small=[1], split=True))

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
json.dump(SERV, open(S + 'v9/servicios.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('historias', len(HU), '| puntos', PTS, TOTAL, '| claves', len(ids), '| malas', bad)
