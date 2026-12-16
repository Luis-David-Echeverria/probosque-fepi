# -*- coding: utf-8 -*-
import json, sys
import os as _os; S = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))).replace(chr(92), '/') + '/'
sys.path.insert(0,S+'shared')
from base import EV, check_cite, ids_in
from PIL import Image
NEC={n[0]:{'necesidad':n[3]} for n in json.load(open(S+'v9/datos.json',encoding='utf-8'))['NEC']}
def P(t,**k): return dict(type='p',t=t,**k)
def H1(t,brk=False): return dict(type='h1',t=t,brk=brk)
def H2(t): return dict(type='h2',t=t)
def T(w,h,r,**o): return dict(type='table',widths=w,header=h,rows=r,opts=o)
def b(t): return dict(t=t,bold=True)
def IMG(f,w,cap):
    iw,ih=Image.open(S+'v8/'+f).size; return dict(type='image',path=S+'v8/'+f,w=w,h=round(w*ih/iw),caption=cap)
# funciones: módulo → (propósito, [(función, entrada, salida, necesidad)])
D=json.load(open(S+'v9/datos.json',encoding='utf-8'))
MAPN=D['MAPN']; NN=len(D['NEC'])
MOD={k:(v[0],v[1],[tuple(f) for f in v[2]]) for k,v in D['MOD'].items()}
sys.path.insert(0,S+'v9')
from servicios import servicios, GUARDABOSQUES, COMUNES
from base import origen
SERV=servicios(D); SID={s['id']:s for s in SERV}
MODS={k:v for k,v in MOD.items() if k!='BC'}   # la base común no ofrece servicios: son funciones de todos
DESC={e[0]:e[2] for e in D['ETAPAS']}; MODN={n[0]:n[1] for n in D['NEC']}

B=[]; add=B.append
add(dict(type='toc')); add(dict(type='pagebreak'))
add(H1('1. Propósito y alcance'))
add(P('Este documento presenta la propuesta de solución que sale del Análisis de necesidades de PROBOSQUE. Dice qué sistema proponemos, cómo se divide, qué hace cada parte, con qué calidad debe funcionar y en qué orden lo construiríamos.'))
add(P('La propuesta es un sistema web de gestión de apoyos forestales para los seis programas que analizamos: PSAHEM, Restauración Hidrológico-Forestal, Capturando Carbono, Plantaciones Sustentables, Manejo Forestal Sustentable y Guardabosques. Cubre el trámite completo, de la convocatoria al cierre del ejercicio.'))
add(P('Es una propuesta a nivel de concepto. Cada servicio de la sección 5 se construye con una historia de usuario, que está en el Plan del MVP, el documento que sigue a este.'))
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
 [b('Necesidad'),f'Mecanismo que se requiere para resolver un problema del trámite. Son las {NN} del análisis (NEC-01 a NEC-{NN:02d}).'],
 [b('Módulo'),'Parte del sistema que atiende una etapa del trámite (M1 a M7).'],
 [b('Servicio'),'Algo que una persona hace por su cuenta en el sistema, de principio a fin, y que le deja un resultado, por ejemplo revisar una solicitud o dispersar un pago. Se nombra con un verbo y se identifica con el módulo y un número, por ejemplo M2-S2.'],
 [b('Función'),'Cada parte de un servicio que ayuda a llegar al resultado, por ejemplo asignar un folio, contar un plazo o emitir el acuse. Ocurre dentro del servicio y no se ofrece aparte.'],
 [b('Historia de usuario'),'La forma en que se pide y se construye un servicio: quién lo necesita, qué quiere hacer, qué se considera y para qué. Hay una por servicio y están en el Plan del MVP.'],
 [b('Parámetro'),'Dato de las reglas de un programa que cambia cada año y que se configura, no se programa.'],
 [b('Instancia ejecutora'),'El área de PROBOSQUE que opera el programa según sus reglas de operación.']],zebra=False))

add(H2('1.3 Qué cambia respecto al trámite actual'))
add(P('La propuesta no copia el trámite en una pantalla. Mantiene lo que las reglas y la convocatoria obligan, como la entrega en persona y la firma del contrato, y cambia los pasos donde encontramos los problemas del análisis. La tabla compara cada paso como lo describen los documentos con lo que propone el sistema.'))
add(T([2000,3400,3960],['Paso','Hoy, según los documentos','Con el sistema'],[
 [b('Llenar la solicitud'),'La persona llena el formato en papel y lo entrega en la oficina receptora, donde se revisa (CONV-076, FORM-002).','La persona la llena en línea antes de ir y recibe una clave. En la Delegación solo se validan sus documentos; nadie la captura de nuevo.'],
 [b('Saber qué documentos llevar'),'La lista del formato es la misma para todos y cada quien deduce cuáles le aplican (FORM-009). Lo que falta se descubre en la ventanilla y hay cinco días hábiles para completarlo (CONV-085).','Al llenar la solicitud, el sistema arma la lista que le toca a esa persona y a ese programa, y le dice cuáles le faltan antes de salir de casa.'],
 [b('Saber a qué oficina ir'),'La convocatoria trae una tabla de oficinas y municipios (CONV-080).','Con el municipio del predio, el sistema indica la Delegación, su domicilio y su teléfono, y los muestra en un mapa.'],
 [b('Revisar superficies y fechas'),'Los límites de cada concepto y las fechas están en el texto de la convocatoria (CONV-033, CONV-091).','El sistema no deja pre-registrar ni recibir una solicitud fuera de fechas o con una superficie fuera de los límites del concepto.'],
 [b('Capturar persona y predio'),'En cada refrendo la persona vuelve a presentar la solicitud y cita a mano el folio del expediente anterior (FORM-012).','Se registran una vez y se reutilizan en los refrendos y en otros programas.'],
 [b('Contar el plazo de faltantes'),'Se cuenta a mano desde la recepción, sin pasar del cierre (CONV-085, CONV-086).','El sistema calcula la fecha límite y marca la solicitud como desechada cuando vence. Si un documento no es válido, la persona ve el motivo con su folio y lo corrige en línea.'],
 [b('Conocer el estado del trámite'),'La persona depende de los avisos de la Delegación (CONV-084).','La persona consulta su folio en línea y cada aviso queda registrado con su fecha.'],
 [b('Dar validez a un acuse'),'El comprobante lleva nombre, firma y sello de quien recibe (FORM-008, CONV-083). No se puede comprobar a distancia.','Cada paso deja un acuse con sello digital. Cualquier persona lo comprueba con su código, y si alguien lo altera, la comprobación lo delata.'],
 [b('Reunir la evidencia'),'Los programas se auditan por fuera y por dentro (PSAH-181, PSAH-182, CC-169). Los documentos no dicen cómo se reúne la evidencia de cada expediente.','El expediente es la línea de acuses de la solicitud, de la recepción al cierre. La evidencia queda al terminar cada proceso.'],
 [b('Seguir el apoyo aprobado'),'La firma, los pagos y la verificación pasan por varias áreas, con plazos que se cuentan a mano (CC-105, PLAN-089).','El sistema dice en qué etapa va cada apoyo y a quién le toca el siguiente paso, calcula el plazo de firma y las ministraciones, y no deja saltar pasos.']],zebra=False))
add(P('El cambio más visible es para la persona solicitante: hoy puede hacer más de un viaje a la Delegación porque se entera en la ventanilla de lo que le falta. Con la solicitud en línea llega una sola vez y con todo completo. En PSAHEM 2026, 79 de las 143 solicitudes no factibles se rechazaron por incumplir requisitos (LST-003).'))

add(H1('2. Partes interesadas',True))
add(P('Son los actores que identificamos en las reglas de operación y en el Manual General de Organización. La columna de módulos dice dónde participa cada uno.'))
add(T([2700,4460,2200],['Parte interesada','Qué le interesa','Módulos'],[
 [b('Persona solicitante o beneficiaria'),'Saber qué le piden, que su solicitud no se pierda por un faltante, y enterarse a tiempo del resultado y de sus pagos.','M1, M2, M5, M6'],
 [b('Delegación Regional Forestal'),'Recibir y revisar sin errores, controlar plazos, registrar visitas y avisar con constancia.','M2, M3, M5, M6'],
 [b('Área responsable e instancia ejecutora'),'Tener el expediente completo, dictaminar, formalizar, pedir pagos y reportar.','M1 a M7'],
 [b('Unidad Jurídica'),'Emitir el dictamen jurídico, validar contratos y llevar incumplimientos.','M3, M5, M7'],
 [b('Dirección de Administración'),'Emitir cada pago con su soporte y saber qué falta pagar.','M5, M7'],
 [b('Comités de los programas'),'Aprobar con la información completa y que sus acuerdos queden ligados a las solicitudes.','M1, M4, M7'],
 [b('Guardabosque'),'Entregar sus reportes y que de ellos salga su pago.','M5, M6'],
 [b('Núcleo agrario (Guardabosques)'),'Proponer a su guardabosque por acuerdo de asamblea y ratificarlo cada año.','M2'],
 [b('Dirección de Protección Forestal'),'Evaluar los reportes de los guardabosques.','M6'],
 [b('Órganos de control'),'Recibir quejas y contar con la evidencia de cada apoyo.','M7'],
 [b('Unidad de Tecnologías de la Información'),'Poder implantar y mantener el sistema. El Manual General de Organización le da esa función (MGO-076).','Todos']]))

add(H1('3. Contexto del sistema',True))
add(P('El sistema está en medio de las áreas de PROBOSQUE y de las personas que piden o reciben un apoyo. Con otras instituciones no hay conexión automática: solo se registra lo que resuelven, porque los documentos no describen ningún intercambio electrónico con ellas.'))
add(IMG('../v9/ctx.png',520,'Figura 1. Contexto del sistema.'))

add(H1('4. Descomposición en módulos',True))
add(P('El sistema se divide por etapas del trámite y no por programa. Los seis programas siguen las mismas etapas, y lo que cambia entre ellos se configura en M1 y lo aplican los demás módulos. Lo que usan todos por igual (usuarios, permisos, bitácora y acuses) son funciones comunes y no forman otro módulo.'))
add(IMG('../v8/mod.png',620,'Figura 2. Módulos y lo que pasa de uno a otro.'))
add(T([700,2300,4160,2200],['Clave','Módulo','Propósito','Necesidades'],[[b(k),b(v[0]),v[1],', '.join(f[3] for f in v[2])] for k,v in MODS.items()]))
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
 ['M7','M4','El presupuesto que liberan las bajas, para la lista de espera.'],
 ['M7','M3','El listado de incumplidos que revisa el dictamen jurídico.']]))

add(H1('5. Módulos y servicios',True))
add(P(f'El sistema ofrece {len(SERV)} servicios. Cada uno empieza con lo que alguien necesita hacer y termina con un resultado que le sirve a esa persona o a la que sigue en el trámite. Lo que pasa por dentro para llegar a ese resultado está en sus funciones.'))
add(T([1500,2600,3260,2000],['Módulo','Qué hace','Servicios','Meta'],
      [[dict(lines=[dict(t=k,bold=True),dict(t=name,size=15)]),DESC[k],'\n'.join(f"{s['id']} {s['nombre']}" for s in SERV if s['mod']==k),prop] for k,(name,prop,fs) in MODS.items()],small=[1,3],split=True))
for k,(name,prop,fs) in MODS.items():
    add(H2(f'5.{list(MODS).index(k)+1} {k}. {name}'))
    add(T([2100,2560,3100,1600],['Servicio','Qué se obtiene','Funciones que incluye','Necesidades e historia'],
          [[dict(lines=[dict(t=s['id'],bold=True),dict(t=s['nombre'],size=17,bold=True)]),s['obtiene'],dict(lines=[dict(t='• '+x) for x in s['funciones']]),dict(lines=[dict(t=', '.join(s['nec'])),dict(t=s['hu'],bold=True)])] for s in SERV if s['mod']==k],small=[2],split=True))
add(H2('5.8 Funciones comunes'))
add(P('Estas funciones las usan todos los módulos. No son servicios, porque nadie entra al sistema solo para usarlas: acompañan a lo que cada quien viene a hacer.'))
add(T([2500,6860],['Función','Qué hace'],[
 [b('Usuarios y permisos'),'Cada persona entra con su perfil y su Delegación, y ve solo lo que le toca (NEC-38).'],
 [b('Bitácora'),'Guarda quién hizo cada cambio y cuándo.'],
 [b('Acuses con sello digital'),'El sistema emite el acuse solo, al terminar cada paso, y lo guarda en el expediente. Se comprueba con su código.'],
 [b('Quejas y denuncias'),COMUNES['NEC-37'].split('. ',1)[1]+' La necesidad NEC-37 queda fuera de esta propuesta.']],zebra=False))
add(H2('5.9 El Programa Estatal de Guardabosques'))
add(P('Guardabosques usa los mismos servicios, pero apoya a una persona que vigila el bosque de su núcleo agrario y no a un predio por hectárea. Por eso lo describimos aparte. La tabla dice qué cambia; en los servicios que no aparecen, el trámite es el mismo.'))
add(T([2500,4560,2300],['Servicio','Cómo funciona en Guardabosques','De dónde sale'],[[dict(lines=[dict(t=k,bold=True),dict(t=SID[k]['nombre'],size=15)]),t,origen(e)] for k,t,e in GUARDABOSQUES],small=[2],split=True))

add(H1('6. Atributos de calidad',True))
add(P('Los planteamos con las características de la norma ISO/IEC 25010. Cada uno dice qué significa en este sistema y de dónde sale.'))
add(T([2000,4560,2800],['Característica','Qué debe cumplir el sistema','De dónde sale'],[
 [b('Adecuación funcional'),'Los plazos, montos, porcentajes y puntajes se calculan con los parámetros del ejercicio y dan lo mismo que la regla escrita.','Problemas P-02, P-04 y P-08 del análisis.'],
 [b('Seguridad'),'Cada persona usuaria ve solo lo de su área y su Delegación. Las consultas públicas no muestran datos personales. Queda bitácora de quién cambió qué.','Las reglas someten los datos a la ley estatal de protección de datos personales (PSAH-055).'],
 [b('Capacidad de interacción'),'Las pantallas de captura siguen el orden de los formatos oficiales, para que el personal no tenga que reaprender el trámite.','Formatos de Solicitud Única de PROBOSQUE.'],
 [b('Fiabilidad'),'El sistema está disponible en el horario de atención de las Delegaciones y tiene respaldo diario.','La recepción es de lunes a viernes de 9:00 a 17:00 (CONV-079).'],
 [b('Eficiencia de desempeño'),'Soporta el volumen de una convocatoria sin degradarse. Como referencia, PSAHEM 2026 tuvo 733 solicitudes en sus tres listados.','Listados de resultados 2026 (LST-001, LST-002, LST-003).'],
 [b('Mantenibilidad'),'Cambiar las reglas de un programa para un nuevo ejercicio no requiere modificar el código.','Las reglas cambian cada ejercicio (problema P-20).'],
 [b('Compatibilidad'),'Recibe y entrega archivos en los formatos que ya se usan: PDF para documentos y listados, y shapefile para polígonos.','Proyecto técnico con shapefile (PTRFI-013).'],
 [b('Flexibilidad'),'Funciona en navegador, sin instalar nada en las Delegaciones, y con software libre para que lo pueda mantener PROBOSQUE.','Función de la Unidad de Tecnologías de la Información (MGO-076).']],small=[2]))
add(H2('6.1 Vista lógica'))
add(P('Proponemos una aplicación web en tres capas. La de presentación son las pantallas en el navegador para el personal de PROBOSQUE, y una parte pública para convocatorias, resultados y consulta por folio. La de lógica tiene un componente por módulo y un componente de reglas que lee los parámetros del ejercicio. La de datos es una sola base relacional para los seis programas, más el almacén de documentos digitalizados.'))
add(P('Que la base sea una sola es lo que permite el folio único y que el padrón, los listados y las estadísticas salgan de los mismos datos.'))

add(H1('7. Supuestos, restricciones y exclusiones',True))
add(T([2000,7360],['Tipo','Descripción'],[
 [b('Supuesto'),'Las Delegaciones tienen computadora con navegador y acceso a internet. Los documentos no lo dicen.'],
 [b('Supuesto'),'PROBOSQUE puede alojar el sistema o contratar un servidor. Los documentos no describen su infraestructura.'],
 [b('Restricción'),'La entrega en persona se mantiene, porque la convocatoria la pide (CONV-076). La solicitud en línea adelanta la captura y la revisión de requisitos, pero la solicitud se recibe hasta que la persona se presenta en la Delegación. También se mantiene la firma de la persona beneficiaria en el Contrato de Adhesión (PSAH-158, CC-155, PLAN-122).'],
 [b('Supuesto'),'El sello digital de los acuses sustituye al sello de goma y a la firma de quien recibe, que hoy piden los formatos (FORM-008, CONV-083). Ningún documento oficial describe un sello o una firma electrónica para estos programas: es propuesta nuestra y PROBOSQUE tendría que validarla y ajustar sus formatos. No es una firma electrónica avanzada.'],
 [b('Restricción'),'Los datos personales se tratan conforme a la ley estatal de protección de datos (PSAH-055).'],
 [b('Restricción'),'El desarrollo e implantación de sistemas corresponde a la Unidad de Comunicación Social y Tecnologías de la Información (MGO-076).'],
 [b('Exclusión'),'El sistema no decide: no sustituye al comité ni a quien dictamina. Registra sus decisiones y calcula lo que la regla define.'],
 [b('Exclusión'),'No hay conexión automática con la Fiduciaria, CONAFOR, el Registro Agrario Nacional ni SEMARNAT.'],
 [b('Exclusión'),'No incluye contabilidad ni banca. Del pago se registra su solicitud, su emisión y su recepción.']],zebra=False))

add(H1('8. Construcción por incrementos'))
add(P('Construimos el sistema en tres incrementos, en el orden del trámite. Cada uno deja algo que ya se puede usar. El primero es la entrada del trámite, porque lo que se captura ahí lo usan todos los demás y porque ahí está el problema que pudimos medir: en PSAHEM 2026, 79 de las 143 solicitudes no factibles se rechazaron por incumplir requisitos (LST-003).'))
add(T([1300,1500,3960,2600],['Incremento','Módulos','Qué deja funcionando','Cómo se acepta'],[
 [b('1'),'M1 y M2','Se crea y se publica la convocatoria, la persona captura su solicitud en línea y la Delegación la revisa y la turna.','Los plazos y la lista de documentos coinciden con la convocatoria de cada programa.'],
 [b('2'),'M3 y M4','Se visita el predio, se dictamina, sesiona el comité y se publican los resultados.','Lo asignado cabe en el presupuesto y los totales publicados coinciden con las listas.'],
 [b('3'),'M5, M6 y M7','Se firma el contrato, se paga, se verifica, se resuelven las bajas y se emite el informe anual.','Los porcentajes de pago coinciden con las reglas, y el informe sale de los registros.']],zebra=False))
add(P(f'Los tres incrementos forman el MVP, que ya está programado con los {len(SERV)} servicios para cuatro programas: PSAHEM, Capturando Carbono, Plantaciones Sustentables y Guardabosques. Restauración Hidrológico-Forestal y Manejo Forestal Sustentable siguen después, porque piden además el proyecto técnico, otro formato y el registro de prestadores. El detalle de lo que falta está en el Plan del MVP, sección 1.5.'))

add(H1('9. Trazabilidad de necesidades a servicios',True))
add(P('Cada necesidad del análisis llega a un servicio. Un servicio puede cubrir varias, porque para dar un resultado completo hace falta resolver más de una. Las dos últimas no son un servicio: el control de acceso es una función común y las quejas quedan fuera de esta propuesta.'))
add(T([1100,3700,3460,1100],['Necesidad','Mecanismo','Servicios que la cubren','Módulo'],[[b(n),NEC[n]['necesidad'],'\n'.join(f"{s['id']} ({s['hu']}) {s['nombre']}" for s in SERV if n in s['nec']) or 'Función común: '+COMUNES[n] if n!='NEC-37' else 'Fuera de la propuesta.',MODN[n] if MODN[n]!='BC' else 'Común'] for n in NEC],small=[1,2],split=True))
add(H1('10. Referencias'))
for t in ['ISO/IEC/IEEE 29148:2018. Systems and software engineering. Life cycle processes. Requirements engineering.','ISO/IEC/IEEE 42010:2022. Software, systems and enterprise. Architecture description.','ISO/IEC 25010:2023. Systems and software engineering. Systems and software Quality Requirements and Evaluation (SQuaRE). Product quality model.','ISO/IEC/IEEE 12207:2017. Systems and software engineering. Software life cycle processes.','Project Management Institute (2017). Guía de los fundamentos para la dirección de proyectos (Guía del PMBOK), sexta edición.','Análisis de necesidades de PROBOSQUE. Documento del equipo, con las fuentes oficiales de 2026 y el anexo de evidencia donde está la cita textual de cada clave usada aquí.']:
    add(dict(type='ref',key='',t=t))
txt=json.dumps(B,ensure_ascii=False); ids=sorted(set(ids_in(txt)))
LECT = __import__('json').load(open(S + 'v9/cotejo_lectura.json', encoding='utf-8'))['claves']   # evidencias cotejadas por lectura
print('claves',ids,'malas',[i for i in ids if i not in EV or not (check_cite(i) or i in LECT)])
print('servicios',len(SERV))
json.dump(dict(titulo='Propuesta de solución: sistema de gestión de apoyos forestales de PROBOSQUE',landscape=False,toc=True,pie='Propuesta de solución · PROBOSQUE',
 portada=['Formulación y Evaluación de Proyectos Informáticos. Diciembre de 2026.','Documento de concepto del sistema. Es el segundo de tres documentos: sale del Análisis de necesidades de PROBOSQUE, usa sus mismas claves y lo sigue el Plan del MVP.'],blocks=B),open(S+'v9/model_prop.json','w',encoding='utf-8'),ensure_ascii=False)
