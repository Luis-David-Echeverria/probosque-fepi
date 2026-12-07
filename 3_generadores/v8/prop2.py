# -*- coding: utf-8 -*-
import json, sys
S='/tmp/claude-0/-home-claude/aa0af9f1-a4cc-5d58-a059-ef1d15977a9e/scratchpad/'
sys.path.insert(0,S+'shared')
from base import EV, check_cite, ids_in
from PIL import Image
d=json.load(open(S+'v7/model_data.json',encoding='utf-8'))
NEC={n['id']:n for n in d['nec']}
def P(t,**k): return dict(type='p',t=t,**k)
def H1(t,brk=False): return dict(type='h1',t=t,brk=brk)
def H2(t): return dict(type='h2',t=t)
def T(w,h,r,**o): return dict(type='table',widths=w,header=h,rows=r,opts=o)
def b(t): return dict(t=t,bold=True)
def IMG(f,w,cap):
    iw,ih=Image.open(S+'v8/'+f).size; return dict(type='image',path=S+'v8/'+f,w=w,h=round(w*ih/iw),caption=cap)
# funciones: módulo → (propósito, [(función, entrada, salida, necesidad)])
MOD={
'M1':('Convocatorias','Dejar publicada la convocatoria de cada programa y guardar las reglas del ejercicio que usan los demás módulos.',[
 ('Publicar la convocatoria de cada programa con requisitos, plazos, montos y formatos, y mostrarla para consulta.','Convocatoria y reglas de operación aprobadas','Convocatoria publicada y consultable','NEC-01'),
 ('Configurar por ejercicio los parámetros de cada programa: conceptos, modalidades, montos, superficies, porcentajes de pago, plazos, requisitos y tabla de puntos.','Reglas de operación del ejercicio','Catálogo de parámetros vigente por programa','NEC-02')]),
'M2':('Solicitudes y expedientes','Recibir cada solicitud con sus documentos, controlar lo que falta y dejar un expediente digital con folio.',[
 ('Registrar la solicitud única con los datos de la persona, el predio y los programas que pide, y armar la lista de documentos que le corresponde.','Solicitud Única y documentos; parámetros de M1','Solicitud registrada con su lista de requisitos','NEC-03'),
 ('Adjuntar el proyecto técnico y su shapefile al expediente abierto.','Proyecto técnico (PTRFI) y shapefile','Expediente con proyecto técnico','NEC-04'),
 ('Sustituir el proyecto técnico de una solicitud aprobada cuando se asigna otra superficie, con control de los diez días hábiles.','Proyecto técnico modificado','Proyecto vigente y fecha de entrega','NEC-05'),
 ('Marcar los documentos recibidos, calcular el plazo para completar, emitir el acuse y turnar el expediente a las áreas centrales.','Documentos entregados en ventanilla','Acuse con faltantes y fecha límite; expediente turnado','NEC-06'),
 ('Asignar un folio que identifique a la persona y al predio entre programas y años, validar y digitalizar el expediente.','Expediente turnado','Expediente digital con folio','NEC-07'),
 ('Avisar a la persona cuando falta documentación y mostrarle con su folio el estado de la solicitud.','Estado del expediente','Aviso con constancia de fecha; consulta por folio','NEC-08')]),
'M3':('Dictaminación','Registrar lo que se levanta en campo y emitir, por separado, el dictamen técnico y el jurídico.',[
 ('Registrar el levantamiento del polígono y los datos técnicos de la visita en campo.','Visita técnica de la Delegación','Polígono, superficie y diagnóstico técnico','NEC-09'),
 ('Emitir el dictamen técnico con el análisis cartográfico y la calificación de la tabla de puntos del programa.','Diagnóstico técnico; tabla de puntos de M1','Dictamen técnico con puntaje','NEC-10'),
 ('Emitir el dictamen jurídico: identidad, propiedad o posesión, representación y revisión del listado de incumplidos.','Documentación legal; listado de incumplidos de M7','Dictamen jurídico','NEC-11'),
 ('Integrar ambos dictámenes en el listado preliminar de solicitudes factibles y no factibles, con el motivo de cada rechazo.','Dictamen técnico y dictamen jurídico','Listado preliminar con motivos','NEC-12')]),
'M4':('Aprobación y resultados','Documentar lo que decide el comité, asignar los apoyos según el presupuesto y publicar los resultados.',[
 ('Registrar las sesiones del comité: convocatoria, quórum, votos, acuerdos y acta, ligando cada acuerdo con sus solicitudes.','Listado preliminar; orden del día','Acta y acuerdos por solicitud','NEC-13'),
 ('Asignar los apoyos hasta donde alcance el presupuesto, por orden de recepción y puntaje, y administrar la lista de espera y las reasignaciones.','Acuerdos del comité; presupuesto del programa','Lista de beneficiarias, lista de espera y no factibles','NEC-14'),
 ('Publicar los resultados con totales calculados de los mismos datos y dejarlos para consulta pública.','Listas aprobadas','Listados publicados','NEC-15'),
 ('Mantener actualizado el padrón de personas beneficiarias de cada programa.','Listas aprobadas; bajas y sustituciones','Padrón vigente','NEC-16')]),
'M5':('Formalización y pagos','Llevar cada apoyo aprobado desde la cita a firma hasta la constancia de que el pago se recibió.',[
 ('Notificar la aprobación, citar a firma y dejar constancia de la fecha del aviso.','Lista de beneficiarias','Notificación con fecha; plazo de firma corriendo','NEC-17'),
 ('Generar el contrato de adhesión desde el modelo validado, con el programa de actividades y los datos bancarios adjuntos, y controlar la firma dentro del plazo.','Apoyo aprobado; modelo de contrato; documento bancario','Contrato firmado con sus adjuntos','NEC-18'),
 ('Preparar la solicitud de cada ministración con el soporte que la libera.','Contrato firmado; verificación o entregable de M6','Solicitud de pago','NEC-19'),
 ('Registrar la emisión del pago de cada ministración y notificarla a la persona beneficiaria.','Solicitud de pago','Pago emitido y notificado','NEC-20'),
 ('Registrar la confirmación de que la persona recibió el pago.','Acuse de la persona beneficiaria','Constancia de recepción','NEC-21')]),
'M6':('Seguimiento','Reunir la evidencia de que cada persona beneficiaria cumplió lo que firmó.',[
 ('Recibir la comprobación de actividades (evidencias, informe final o entregable) y el aviso de término.','Informe, evidencias o entregable','Comprobación registrada','NEC-22'),
 ('Registrar las visitas de supervisión y verificación en campo con su evidencia.','Visita de la Delegación','Minuta o documento de verificación','NEC-23'),
 ('Registrar la entrega de planta y la planta que quedó establecida.','Vale de salida; verificación','Control de planta por apoyo','NEC-24'),
 ('Registrar los recorridos e incidentes del guardabosque y recibir su reporte mensual.','Recorridos de vigilancia','Reporte mensual','NEC-25'),
 ('Evaluar los reportes mensuales del guardabosque antes de solicitar su pago.','Reporte mensual','Evaluación que libera el pago','NEC-26'),
 ('Registrar a los prestadores de servicios técnicos y certificadoras de cada apoyo, con su acreditación vigente.','Datos y acreditación del prestador','Registro de prestadores','NEC-27'),
 ('Registrar los convenios y validaciones con otras instituciones que afectan a cada apoyo.','Convenio o resolución externa','Registro de convenios y validaciones','NEC-28')]),
'M7':('Cierre y estadísticas','Cerrar cada apoyo y cada ejercicio, y sacar de los mismos datos los informes y las estadísticas.',[
 ('Llevar cada suspensión, cancelación, baja y reintegro hasta su cierre y mantener un solo listado de incumplidos.','Incumplimientos detectados en M5 y M6','Caso cerrado; listado de incumplidos','NEC-29'),
 ('Emitir los listados de resultados finales y el informe anual de cada programa.','Datos de todos los módulos','Resultados finales e informe anual','NEC-30'),
 ('Emitir estadísticas por programa y reunir la evidencia que piden las auditorías.','Datos de todos los módulos','Estadísticas y expediente de auditoría','NEC-31')]),
'BC':('Base común','Dar a todos los módulos el control de acceso y el registro de lo que no pertenece a una sola etapa.',[
 ('Registrar las quejas y denuncias de cualquier canal, turnarlas al Órgano Interno de Control y seguirlas.','Queja o denuncia','Folio de queja y su seguimiento','NEC-32'),
 ('Controlar el acceso a los datos personales según el área y la Delegación de cada persona usuaria, y guardar bitácora de cambios.','Usuarios y permisos','Acceso por perfil y bitácora','NEC-33')]),
}
B=[]; add=B.append
add(dict(type='toc')); add(dict(type='pagebreak'))
add(H1('1. Propósito y alcance'))
add(P('Este documento presenta la propuesta de solución que sale del Análisis de necesidades de PROBOSQUE. Dice qué sistema proponemos, cómo se divide, qué hace cada parte, con qué calidad debe funcionar y en qué orden lo construiríamos.'))
add(P('La propuesta es un sistema web de gestión de apoyos forestales para los seis programas que analizamos: PSAHEM, Restauración Hidrológico-Forestal, Capturando Carbono, Plantaciones Sustentables, Manejo Forestal Sustentable y Guardabosques. Cubre el trámite completo, de la convocatoria al cierre del ejercicio.'))
add(P('Es una propuesta a nivel de concepto. Todavía no es la especificación de requerimientos: cada función de la sección 5 se detallará después en requerimientos con criterios de aceptación.'))
add(H2('1.1 Normas que usamos como guía'))
add(P('Ordenamos la propuesta con la estructura que piden estas normas. Las usamos como guía de qué debe decir cada parte; no declaramos conformidad con ellas.'))
add(T([3000,6360],['Norma','Para qué la usamos'],[
 [b('ISO/IEC/IEEE 29148:2018'),'Ingeniería de requisitos. De aquí sale el orden: partes interesadas y sus necesidades primero, y de ellas las funciones del sistema, con trazabilidad entre unas y otras.'],
 [b('ISO/IEC/IEEE 42010:2022'),'Descripción de arquitectura. La usamos para presentar el sistema por vistas: contexto, descomposición en módulos e interacción entre ellos.'],
 [b('ISO/IEC 25010:2023'),'Modelo de calidad del producto. De aquí tomamos las características con las que planteamos los atributos de calidad.'],
 [b('ISO/IEC/IEEE 12207:2017'),'Procesos del ciclo de vida del software. La usamos para plantear la construcción por incrementos, cada uno con sus entregables.'],
 [b('Guía del PMBOK (PMI, 2017)'),'Alcance, supuestos, restricciones y exclusiones del proyecto. Es parte de la bibliografía del curso.']],zebra=False))
add(H2('1.2 Términos'))
add(T([2300,7060],['Término','Qué significa aquí'],[
 [b('Necesidad'),'Mecanismo que se requiere para resolver un problema del trámite. Son las 33 del análisis (NEC-01 a NEC-33).'],
 [b('Módulo'),'Parte del sistema que atiende una etapa del trámite (M1 a M7) o lo que es común a todas (BC).'],
 [b('Función'),'Lo que hace un módulo para cubrir una necesidad. Se identifica con el módulo y un número, por ejemplo M2-F4.'],
 [b('Parámetro'),'Dato de las reglas de un programa que cambia cada año y que se configura, no se programa.'],
 [b('Instancia ejecutora'),'El área de PROBOSQUE que opera el programa según sus reglas de operación.']],zebra=False))

add(H1('2. Partes interesadas',True))
add(P('Son los actores que identificamos en las reglas de operación y en el Manual General de Organización. La columna de módulos dice dónde participa cada uno.'))
add(T([2700,4460,2200],['Parte interesada','Qué le interesa','Módulos'],[
 [b('Persona solicitante o beneficiaria'),'Saber qué le piden, que su solicitud no se pierda por un faltante, y enterarse a tiempo del resultado y de sus pagos.','M1, M2, M5, M6'],
 [b('Delegación Regional Forestal'),'Recibir y revisar sin errores, controlar plazos, registrar visitas y avisar con constancia.','M2, M3, M5, M6'],
 [b('Área responsable e instancia ejecutora'),'Tener el expediente completo, dictaminar, formalizar, pedir pagos y reportar.','M1 a M7'],
 [b('Unidad Jurídica'),'Emitir el dictamen jurídico, validar contratos y llevar incumplimientos.','M3, M5, M7'],
 [b('Dirección de Administración'),'Emitir cada pago con su soporte y saber qué falta pagar.','M5, M7'],
 [b('Comités de los programas'),'Aprobar con la información completa y que sus acuerdos queden ligados a las solicitudes.','M1, M4, M7'],
 [b('Guardabosque'),'Entregar sus reportes y que de ellos salga su pago.','M6'],
 [b('Dirección de Protección Forestal'),'Evaluar los reportes de los guardabosques.','M6'],
 [b('Órganos de control'),'Recibir quejas y contar con la evidencia de cada apoyo.','M7, BC'],
 [b('Unidad de Tecnologías de la Información'),'Poder implantar y mantener el sistema. El Manual General de Organización le da esa función (MGO-076).','Todos']]))

add(H1('3. Contexto del sistema',True))
add(P('El sistema está en medio de las áreas de PROBOSQUE y de las personas que piden o reciben un apoyo. Con otras instituciones no hay conexión automática: solo se registra lo que resuelven, porque los documentos no describen ningún intercambio electrónico con ellas.'))
add(IMG('ctx.png',520,'Figura 1. Contexto del sistema.'))

add(H1('4. Descomposición en módulos',True))
add(P('El sistema se divide por etapas del trámite y no por programa. Los seis programas siguen las mismas etapas, y lo que cambia entre ellos se configura en M1 y lo aplican los demás módulos.'))
add(IMG('mod.png',620,'Figura 2. Módulos y lo que pasa de uno a otro. La base común da servicio a todos.'))
add(T([700,2300,4160,2200],['Clave','Módulo','Propósito','Necesidades'],[[b(k),b(v[0]),v[1],', '.join(f[3] for f in v[2])] for k,v in MOD.items()]))
add(H2('4.1 Interfaces entre módulos'))
add(T([1500,1500,6360],['De','A','Qué entrega'],[
 ['M1','M2 a M7','Los parámetros del ejercicio de cada programa: requisitos, plazos, montos, porcentajes y tabla de puntos.'],
 ['M2','M3','El expediente completo y digitalizado, con folio.'],
 ['M3','M4','El listado preliminar de solicitudes factibles y no factibles, con los dos dictámenes.'],
 ['M4','M5','Los apoyos aprobados, con monto y superficie.'],
 ['M4','M2','La superficie asignada cuando es distinta de la solicitada, para sustituir el proyecto técnico.'],
 ['M5','M6','Los contratos firmados y las actividades comprometidas.'],
 ['M6','M5','La verificación o el entregable que libera la siguiente ministración.'],
 ['M5 y M6','M7','Los incumplimientos, las bajas y lo pagado.'],
 ['M7','M3','El listado de incumplidos que revisa el dictamen jurídico.'],
 ['BC','Todos','Usuarios, permisos y bitácora.']]))

add(H1('5. Funciones por módulo',True))
add(P('Cada función cubre una necesidad del análisis. La entrada es lo que el módulo recibe y la salida es lo que deja listo para la persona o para el siguiente módulo.'))
TR=[]
for k,(name,prop,fs) in MOD.items():
    add(H2(f'5.{list(MOD).index(k)+1} {k}. {name}'))
    rows=[]
    for i,(fn,ent,sal,nec) in enumerate(fs,1):
        fid=f'{k}-F{i}'; rows.append([b(fid),fn,ent,sal,nec]); TR.append((nec,fid,k,name))
    add(T([850,3660,1800,1900,1150],['ID','Función','Entrada','Salida','Necesidad'],rows,split=True))

add(H1('6. Atributos de calidad',True))
add(P('Los planteamos con las características de la norma ISO/IEC 25010. Cada uno dice qué significa en este sistema y de dónde sale.'))
add(T([2000,4560,2800],['Característica','Qué debe cumplir el sistema','De dónde sale'],[
 [b('Adecuación funcional'),'Los plazos, montos, porcentajes y puntajes se calculan con los parámetros del ejercicio y dan lo mismo que la regla escrita.','Problemas P-02, P-04 y P-08 del análisis.'],
 [b('Seguridad'),'Cada persona usuaria ve solo lo de su área y su Delegación. Las consultas públicas no muestran datos personales. Queda bitácora de quién cambió qué.','Las reglas someten los datos a la ley estatal de protección de datos personales (PSAH-055).'],
 [b('Capacidad de interacción'),'Las pantallas de captura siguen el orden de los formatos oficiales, para que el personal no tenga que reaprender el trámite.','Formatos FO-PB-501A y FO-PB-501B.'],
 [b('Fiabilidad'),'El sistema está disponible en el horario de atención de las Delegaciones y tiene respaldo diario.','La recepción es de lunes a viernes de 9:00 a 17:00 (CONV-079).'],
 [b('Eficiencia de desempeño'),'Soporta el volumen de una convocatoria sin degradarse. Como referencia, PSAHEM 2026 tuvo 733 solicitudes en sus tres listados.','Listados de resultados 2026 (LST-001, LST-002, LST-003).'],
 [b('Mantenibilidad'),'Cambiar las reglas de un programa para un nuevo ejercicio no requiere modificar el código.','Las reglas cambian cada ejercicio (problema P-21).'],
 [b('Compatibilidad'),'Recibe y entrega archivos en los formatos que ya se usan: PDF para documentos y listados, y shapefile para polígonos.','Proyecto técnico con shapefile (PTRFI-013).'],
 [b('Flexibilidad'),'Funciona en navegador, sin instalar nada en las Delegaciones, y con software libre para que lo pueda mantener PROBOSQUE.','Función de la Unidad de Tecnologías de la Información (MGO-076).']],small=[2]))
add(H2('6.1 Vista lógica'))
add(P('Proponemos una aplicación web en tres capas. La de presentación son las pantallas en el navegador para el personal de PROBOSQUE, y una parte pública para convocatorias, resultados y consulta por folio. La de lógica tiene un componente por módulo y un componente de reglas que lee los parámetros del ejercicio. La de datos es una sola base relacional para los seis programas, más el almacén de documentos digitalizados.'))
add(P('Que la base sea una sola es lo que permite el folio único y que el padrón, los listados y las estadísticas salgan de los mismos datos.'))

add(H1('7. Supuestos, restricciones y exclusiones',True))
add(T([2000,7360],['Tipo','Descripción'],[
 [b('Supuesto'),'Las Delegaciones tienen computadora con navegador y acceso a internet. Los documentos no lo dicen.'],
 [b('Supuesto'),'PROBOSQUE puede alojar el sistema o contratar un servidor. Los documentos no describen su infraestructura.'],
 [b('Restricción'),'La entrega en persona, la firma y el sello se mantienen, porque la convocatoria y los formatos los piden (CONV-076, CONV-083).'],
 [b('Restricción'),'Los datos personales se tratan conforme a la ley estatal de protección de datos (PSAH-055).'],
 [b('Restricción'),'El desarrollo e implantación de sistemas corresponde a la Unidad de Comunicación Social y Tecnologías de la Información (MGO-076).'],
 [b('Exclusión'),'El sistema no decide: no sustituye al comité ni a quien dictamina. Registra sus decisiones y calcula lo que la regla define.'],
 [b('Exclusión'),'No hay conexión automática con la Fiduciaria, CONAFOR, el Registro Agrario Nacional ni SEMARNAT.'],
 [b('Exclusión'),'No incluye contabilidad ni banca. Del pago se registra su solicitud, su emisión y su recepción.']],zebra=False))

add(H1('8. Construcción por incrementos'))
add(P('Proponemos construir el sistema en cuatro incrementos, en el orden del trámite. Cada uno deja algo que ya se puede usar. El primero incluye los módulos de convocatorias y solicitudes porque lo que se captura ahí lo usan todos los demás, y porque ahí está el problema que pudimos medir: en PSAHEM 2026, 79 de las 143 solicitudes no factibles se rechazaron por incumplir requisitos (LST-003).'))
add(T([1300,2500,3260,2300],['Incremento','Módulos','Qué deja funcionando','Cómo se acepta'],[
 [b('1'),'M1, M2 y base común','Una Delegación recibe una solicitud de cualquier programa, controla faltantes y entrega acuse con folio.','Los plazos y la lista de documentos coinciden con la convocatoria en casos de prueba por programa.'],
 [b('2'),'M3 y M4','Se dictamina, se aprueba en comité y se publican resultados.','Los listados salen con totales correctos y cada rechazo tiene su motivo.'],
 [b('3'),'M5','Se firma el contrato y se lleva cada ministración.','Los porcentajes de pago coinciden con las reglas de cada programa.'],
 [b('4'),'M6 y M7','Se da seguimiento, se cierra y se sacan informes y estadísticas.','El informe anual sale de los datos sin captura adicional.']],zebra=False))
add(P('Del incremento 1 ya existe un prototipo de la ventanilla de recepción, que corresponde a las funciones M2-F1, M2-F4, M2-F7 y M2-F8... '))
B.pop()
add(P('Del incremento 1 ya existe un prototipo de la ventanilla de recepción, que cubre las funciones M2-F1, M2-F4 y M2-F6.'))

add(H1('9. Trazabilidad de necesidades a funciones',True))
add(P('Cada necesidad del análisis tiene una función y un módulo. No hay necesidades sin función ni funciones sin necesidad.'))
TR.sort()
add(T([1100,5260,1100,1900],['Necesidad','Mecanismo','Función','Módulo'],[[b(n),NEC[n]['necesidad'],f,f'{k} {nm}'] for n,f,k,nm in TR],small=[1],split=True))
add(H1('10. Referencias'))
for t in ['ISO/IEC/IEEE 29148:2018. Systems and software engineering. Life cycle processes. Requirements engineering.','ISO/IEC/IEEE 42010:2022. Software, systems and enterprise. Architecture description.','ISO/IEC 25010:2023. Systems and software engineering. Systems and software Quality Requirements and Evaluation (SQuaRE). Product quality model.','ISO/IEC/IEEE 12207:2017. Systems and software engineering. Software life cycle processes.','Project Management Institute (2017). Guía de los fundamentos para la dirección de proyectos (Guía del PMBOK), sexta edición.','Análisis de necesidades de PROBOSQUE. Documento del equipo, con las fuentes oficiales de 2026 y el anexo de evidencia donde está la cita textual de cada clave usada aquí.']:
    add(dict(type='ref',key='',t=t))
txt=json.dumps(B,ensure_ascii=False); ids=sorted(set(ids_in(txt)))
print('claves',ids,'malas',[i for i in ids if i not in EV or not check_cite(i)])
print('necesidades cubiertas',len({t[0] for t in TR}),'funciones',len(TR))
json.dump(dict(titulo='Propuesta de solución: sistema de gestión de apoyos forestales de PROBOSQUE',landscape=False,toc=True,pie='Propuesta de solución · PROBOSQUE',
 portada=['Formulación y Evaluación de Proyectos Informáticos. Noviembre de 2026.','Documento de concepto del sistema. Sale del Análisis de necesidades de PROBOSQUE y usa sus mismas claves.'],blocks=B),open('model2.json','w',encoding='utf-8'),ensure_ascii=False)
