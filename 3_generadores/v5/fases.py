# -*- coding: utf-8 -*-
"""Proyecto integrador por fases del temario. Genera model.json para shared/build_docx.js.
Usa los identificadores del análisis largo (NG, RF, RNF, R, HU) y coteja cada evidencia citada."""
import json, sys, re
S = '/tmp/claude-0/-home-claude/aa0af9f1-a4cc-5d58-a059-ef1d15977a9e/scratchpad/'
sys.path.insert(0, S + 'shared')
from base import EV, LSTD, ubic, check_cite, ids_in, idkey, corto
from openpyxl import load_workbook
from PIL import Image

M4 = json.load(open(S + 'v4/model.json', encoding='utf-8'))
NEC = {n['id']: n for n in M4['nec']}; REQ = {r['id']: r for r in M4['req']}; RISK = {r['id']: r for r in M4['risk']}; HU = {h['id']: h for h in M4['hu']}
PRUEBAS = json.load(open(S + 'proto/pruebas.json', encoding='utf-8'))
REFS = json.load(open(S + 'fin/referencias.json', encoding='utf-8'))
X = load_workbook(S + 'fin/Presupuestos_y_evaluacion_financiera.xlsx', data_only=True)

def P(t, **k): return dict(type='p', t=t, **k)
def H1(t, brk=True): return dict(type='h1', t=t, brk=brk)
def H2(t): return dict(type='h2', t=t)
def H3(t): return dict(type='h3', t=t)
def B(items): return dict(type='bullets', items=items)
def T(widths, header, rows, **o): return dict(type='table', widths=widths, header=header, rows=rows, opts=o)
def b(t, **k): return dict(t=t, bold=True, **k)
def c(t, **k): return dict(t=str(t), align='center', **k)
def IMG(name, w, caption):
    p = S + name; iw, ih = Image.open(p).size
    return dict(type='image', path=p, w=w, h=round(w * ih / iw), caption=caption)
PRI = {'Alta': '9B2C2C', 'Media': '8A6D1F', 'Baja': '4A5A50'}
def pri(x): return dict(t=x, bold=True, color=PRI[x])
LVL = {'Crítico': 'F4C7C3', 'Alto': 'FBE0C3', 'Medio': 'FFF2B3', 'Bajo': 'D9EAD3'}
def m(v): return f"${v:,.0f}" if v >= 0 else f"-${-v:,.0f}"
def pct(v, d=1): return f"{v * 100:.{d}f}%"

# ---------- cifras del Excel
def col(sheet, label, n=5, first=2):
    for r in X[sheet].iter_rows(min_row=5):
        if r[0].value == label: return [r[first - 1 + k].value for k in range(n)]
    raise KeyError(label)
def val(sheet, label, column=4):
    for r in X[sheet].iter_rows(min_row=5):
        if r[0].value == label and r[column - 1].value is not None: return r[column - 1].value
    raise KeyError(label)
sup = {r[0].value: r[1].value for r in X['Supuestos'].iter_rows(min_row=5) if r[1].value is not None}
inv = {k: val('Inversión', k) for k in ['Equipo de cómputo', 'Líder de proyecto', 'Desarrolladores', 'Tester', 'Servidor durante el desarrollo', 'Dominio', 'Inversión fija', 'Costo de desarrollo (sueldos)', 'Inversión diferida', 'Capital de trabajo', 'Inversión total']}
ind = {r[0].value: r[1].value for r in X['Indicadores'].iter_rows(min_row=5) if r[0].value}
fne = col('Flujos', 'Flujo neto de efectivo', 6); acu = col('Flujos', 'Flujo acumulado', 6)
ing_venta = col('Ingresos', 'Venta e implantación del sistema')[0]
TREMA = ind['TREMA (tasa mínima aceptable)']; VPN = ind['Valor presente neto (VPN)']; TIR = ind['Tasa interna de retorno (TIR)']
ROI = ind['Retorno de la inversión (ROI)']; BC = ind['Relación costo-beneficio']; VPN_SIN = ind['VPN solo con la venta del año 1']

# réplica del modelo para buscar la póliza de equilibrio (se comprueba contra el Excel)
def vpn_modelo(poliza):
    infl, isr = sup['Inflación anual'], sup['ISR de personas morales']
    eg1 = col('Egresos', 'Total de egresos')[0]; dep = col('Estado de resultados', 'Depreciación del equipo'); am = col('Estado de resultados', 'Amortización del desarrollo')
    f = [-inv['Inversión total']]
    for k in range(5):
        ingreso = (ing_venta if k == 0 else 0) + poliza * (1 + infl) ** k
        eg = eg1 * (1 + infl) ** k
        uai = ingreso - eg - dep[k] - am[k]
        un = uai - max(0, uai) * isr
        f.append(un + dep[k] + am[k] + (inv['Capital de trabajo'] if k == 4 else 0))
    return sum(x / (1 + TREMA) ** k for k, x in enumerate(f))
assert abs(vpn_modelo(sup['Póliza anual de soporte y actualización']) - VPN) < 1, (vpn_modelo(180000), VPN)
lo, hi = 0, 180000
for _ in range(60):
    mid = (lo + hi) / 2
    lo, hi = (mid, hi) if vpn_modelo(mid) < 0 else (lo, mid)
POLIZA_EQ = hi

blocks = []; add = blocks.append

# =====================================================================
add(H1('En breve', brk=False))
add(P('PROBOSQUE recibe las solicitudes de sus programas de apoyo forestal en las ventanillas de sus nueve Delegaciones Regionales Forestales (MGO-186). La persona entrega la Solicitud Única con sus documentos. Si le falta alguno tiene cinco días hábiles para llevarlo, y si no lo lleva la solicitud se desecha (CONV-085, CONV-087).'))
add(P('En los listados de resultados de PSAHEM 2026 contamos 143 solicitudes no factibles. En 79 el motivo es que no cumplieron requisitos, casi siempre documentos del predio o de quién representa al ejido (LST-003).'))
add(P('Proponemos una aplicación web para la ventanilla. Registra la solicitud, arma la lista de documentos que le tocan a cada caso, lleva la cuenta de los cinco días, entrega un comprobante con folio y deja que la persona consulte con ese folio cómo va su trámite.'))
add(P(f'Este documento sigue las fases del curso: el problema, el diseño de la solución con su prototipo, el reporte técnico, los presupuestos y la evaluación financiera. El análisis completo de los seis programas, con sus 21 necesidades, 62 requerimientos y 19 riesgos, está en el documento «Análisis de necesidades de PROBOSQUE». Aquí usamos los mismos identificadores.'))
add(P(f'Con los supuestos que explicamos en la fase 4, la inversión es de {m(inv["Inversión total"])}, el valor presente neto a cinco años es de {m(VPN)} y la tasa interna de retorno es de {pct(TIR)}, contra una tasa mínima de {pct(TREMA)}. El resultado depende de que PROBOSQUE contrate la póliza anual de soporte, y lo decimos con números en la fase 5.'))
add(H2('De dónde sale la información'))
add(P('Todo lo que decimos sobre cómo trabaja PROBOSQUE viene de documentos oficiales: la Convocatoria 2026 y las Reglas de Operación publicadas en la Gaceta del Gobierno, el Manual General de Organización, los formatos de Solicitud Única y los listados de resultados. El análisis es documental. Cuando un documento no dice algo, lo señalamos y no lo suponemos.'))
add(P('Cada dato lleva una clave entre paréntesis, por ejemplo CONV-085. En el anexo está la frase tal como aparece en el documento, con su numeral y su página. Las claves que empiezan con LST son conteos que hicimos nosotros sobre los listados publicados.'))
add(P('Los costos, los sueldos y las tasas de la parte financiera no salen de documentos de PROBOSQUE. Son datos de mercado con su fuente o supuestos del equipo, y en cada tabla decimos cuál es cuál.'))

# =====================================================================
add(H1('Fase 1. Identificación del proyecto'))
add(H2('1.1 La organización'))
add(P('PROBOSQUE es la Protectora de Bosques del Estado de México. Su objeto es la protección, conservación, reforestación, fomento y vigilancia de los recursos forestales del estado (MGO-001). Opera en el territorio a través de nueve Delegaciones Regionales Forestales, que promueven, operan y verifican los programas en su zona (MGO-186).'))
add(P('Cada año la Secretaría del Campo, a través de PROBOSQUE, publica una convocatoria para cinco programas: Pago por Servicios Ambientales Hidrológicos (PSAHEM), Restauración Hidrológico-Forestal, Capturando Carbono, Plantaciones Sustentables y Manejo Forestal Sustentable (CONV-001). El Programa Estatal de Guardabosques tiene su propia convocatoria y también se pide con la Solicitud Única en las Delegaciones (PEGC-009).'))
add(H2('1.2 Situación actual'))
add(P('Estos son los pasos de la recepción según la Base CUARTA de la convocatoria y el formato de Solicitud Única. Son iguales para los cinco programas de la convocatoria.'))
add(T([450, 4910, 2100, 1900], ['#', 'Qué pasa', 'Quién', 'Evidencia'], [
 ['1', 'Consigue el formato de solicitud en la Delegación o en la página de PROBOSQUE y junta los documentos que piden las reglas del programa.', b('Persona interesada'), 'CONV-075, CONV-029'],
 ['2', 'Entrega la solicitud en la oficina receptora de la Delegación que corresponde al municipio del predio, de lunes a viernes de 9:00 a 17:00. No se recibe en oficinas centrales ni en otra Delegación. En 2026 la recepción de PSAHEM y Capturando Carbono cerró el 27 de marzo.', b('Persona solicitante'), 'CONV-076, CONV-078, CONV-079, CONV-091'],
 ['3', 'Revisa los documentos contra la lista que viene en el formato, marcando con una X los que se entregan, y anota observaciones. El formato general tiene 11 documentos y los primeros 8 aplican a todos los programas. Manejo Forestal Sustentable usa su propio formato.', b('Oficina receptora de la Delegación'), 'FORM-009, FORM-015, FORM-016'],
 ['4', 'Si la solicitud cumple con todo, entrega un comprobante de recepción con el nombre y la firma de quien recibe. El comprobante lleva el folio y la fecha y lugar de la visita técnica de campo.', b('Oficina receptora de la Delegación'), 'CONV-083, FORM-008'],
 ['5', 'Si falta documentación, la Delegación lo informa y la persona tiene cinco días hábiles desde la recepción para completarla, sin pasarse de la fecha de cierre. Si no la completa, la solicitud se tiene por desechada.', b('Delegación y persona solicitante'), 'CONV-084, CONV-085, CONV-086, CONV-087'],
 ['6', 'La Delegación responde por que el expediente esté bien integrado y lo turna al área ejecutora. En PSAHEM, esa área lo revisa, registra y digitaliza.', b('Delegación; Dirección de Restauración y Fomento Forestal'), 'CONV-077, PSAH-051, PSAH-144'],
], center=[0], small=[3]))
add(P('Después vienen la evaluación en campo, el dictamen técnico y jurídico y la aprobación del comité. En PSAHEM y Capturando Carbono la evaluación puede durar hasta el último día hábil de junio y la aprobación hasta el último día hábil de julio, con fallo inapelable (CONV-092, CONV-094). Una solicitud entregada en marzo puede tardar hasta cuatro meses en tener respuesta.'))
add(H2('1.3 Antecedentes'))
add(P('Buscamos en los documentos qué herramientas informáticas se mencionan para este trámite. La Solicitud Única es un formato de Word que se llena y se entrega en papel (FORM-001, FORM-020). Los listados de resultados se publican como archivos PDF en la página de PROBOSQUE (CONV-124). Las reglas mencionan un Sistema de Información Geográfica que se usa para el dictamen técnico (CC-009, CC-012) y dicen que el área ejecutora digitaliza los expedientes (PSAH-144).'))
add(P('El Manual General de Organización dice que los sistemas los desarrolla e implanta la Unidad de Comunicación Social y Tecnologías de la Información a solicitud de las áreas, y que esa Unidad gestiona el desarrollo de sistemas ante la Agencia Digital del Estado de México (MGO-074, MGO-076).'))
add(P('Ningún documento de los que revisamos describe un sistema para recibir las solicitudes en ventanilla. Eso no prueba que no exista. Solo podemos decir que la convocatoria, las reglas y el formato describen la recepción como un trámite en papel.'))
add(H2('1.4 El problema'))
add(P('El trámite depende de que la persona llegue a la ventanilla con todos los documentos correctos, y los documentos no son los mismos para todos. Cambian según el programa, según si quien solicita es una persona física, una sociedad o un núcleo agrario, y según si es la primera vez o un refrendo (FORM-009, PSAH-058, PSAH-059, PSAH-063, FORM-012).'))
add(P('Lo que sí podemos medir es cuántas solicitudes terminan rechazadas por requisitos. Usamos PSAHEM porque su listado de no factibles trae el motivo de cada rechazo con el numeral de las reglas, y eso permite contarlos. En 2026 hubo 733 solicitudes entre los tres listados publicados: 269 beneficiarias, 321 factibles que se quedaron sin recurso y 143 no factibles. De las 143 no factibles, 79 se rechazaron por incumplir requisitos del numeral 8.1.1.2 de las reglas. La fracción más citada es la VII, que son las actas de asamblea y los documentos de representación de los núcleos agrarios, y aparece 53 veces. Le sigue la VI, que es acreditar la propiedad o posesión del predio (LST-001, LST-002, LST-003).'))
add(P('Esas 79 solicitudes tienen folio, o sea que se recibieron en ventanilla y el problema con sus documentos salió después, en la revisión. Esa revisión se hace al cierre de la convocatoria (CONV-092), cuando ya no hay forma de completar nada.'))
add(P('Hay dos cosas que los documentos no dicen. Una es cuántas solicitudes se desecharon en la propia ventanilla por no completar a tiempo, porque eso no se publica. La otra es si a esas 79 personas se les avisó del faltante dentro de los cinco días.'))
add(H3('Árbol de problemas'))
add(P('Usamos el árbol de problemas como técnica de análisis. Lo armamos solo con cosas que están en las fuentes. Las causas son condiciones documentadas del trámite. Que expliquen los rechazos es la lectura que hacemos nosotros.'))
add(T([1500, 7860], ['Nivel', 'Qué encontramos'], [
 [b('Efectos'), 'La solicitud incompleta se desecha (CONV-087).\nEn PSAHEM 2026, 79 de 143 solicitudes no factibles fueron por requisitos (LST-003).\nEl resultado se publica meses después y el fallo es inapelable (CONV-094, CONV-124).\nPROBOSQUE no reembolsa lo que la persona gastó en participar si no se aprueba (CONV-090).'],
 [dict(t='Problema', bold=True, fill='CFE3D6'), dict(t='Hay solicitudes que se reciben en ventanilla con documentos incompletos o que no cumplen, y terminan desechadas o como no factibles.', bold=True, fill='CFE3D6')],
 [b('Causas'), 'Los documentos que se piden cambian según el programa, el tipo de persona y si es refrendo (FORM-009, PSAH-058, PSAH-059, PSAH-063, FORM-012).\nLa revisión en ventanilla se hace marcando con X la lista que trae el formato (FORM-009, FORM-015).\nEl plazo para completar es de cinco días hábiles y no puede pasar del cierre (CONV-085, CONV-086).\nLa solicitud solo se entrega en persona, en la Delegación del municipio y en horario de oficina (CONV-076, CONV-079).\nAlgunos documentos dependen de un tercero: las actas de asamblea deben estar inscritas o en trámite ante el Registro Agrario Nacional (PSAH-063, PSAH-064).'],
], zebra=False))
add(H2('1.5 Alternativas'))
add(P('Del análisis de los seis programas salieron cuatro ideas de proyecto. Las comparamos por tres cosas: qué tan bien documentado está el problema, a cuánta gente le sirve y qué tan grande es el desarrollo.'))
add(T([2000, 2660, 2800, 1900], ['Alternativa', 'Qué resolvería', 'Qué tan documentado está', 'Tamaño'], [
 [b('A. Ventanilla para la Solicitud Única'), 'Solicitudes incompletas y control del plazo de cinco días.', 'Bien. La convocatoria describe el paso completo y hay un dato medido de rechazos (CONV-085, LST-003).', 'Chico. Una etapa del trámite y un tipo de usuario principal.'],
 [b('B. Seguimiento de pagos'), 'Saber qué se ha pagado y qué falta de cada apoyo.', 'A medias. Las reglas dicen cómo se paga (CONV-099, PSAH-110, PSAH-160), pero no tenemos los procedimientos internos de Administración.', 'Grande. Cada programa paga distinto e intervienen varias áreas y una fiduciaria.'],
 [b('C. Bitácora del guardabosque'), 'Registrar recorridos y armar el reporte mensual.', 'Bien en las reglas (PEGR-055, PEGR-060), pero en 2026 fueron 35 núcleos beneficiarios (LST-016).', 'Mediano. Sería una aplicación para teléfono, que es otro tipo de desarrollo.'],
 [b('D. Listados con totales calculados'), 'Errores de suma y conteo en los listados publicados.', 'Bien. Encontramos errores concretos (LST-005, LST-017).', 'Chico, pero necesita que alguien capture antes los datos.'],
]))
add(P('Nos quedamos con la A. Es la que tiene el problema mejor documentado y además medido, le sirve a los cinco programas de la convocatoria porque todos se reciben igual, y es el primer paso del trámite. Lo que se capture ahí es lo que después necesitarían las otras tres.'))
add(H2('1.6 Objetivos y alcance'))
add(P('El objetivo general es que la oficina receptora de cada Delegación pueda recibir una Solicitud Única sabiendo en ese momento qué documentos le corresponden, cuáles faltan y hasta qué día se pueden completar.'))
add(B(['Registrar a la persona solicitante, su predio y los programas que pide con los mismos datos del formato FO-PB-501A.',
       'Mostrar la lista de documentos que aplica a cada solicitud y marcar los que se entregaron.',
       'Calcular el plazo de cinco días hábiles con tope en el cierre de la convocatoria.',
       'Generar el folio y el comprobante de recepción, con los faltantes y su fecha límite.',
       'Dar una consulta por folio para la persona solicitante, sin datos personales.',
       'Dejar configurables por año la lista de documentos, la fecha de cierre y los días inhábiles.']))
add(P('Dejamos fuera varias cosas a propósito. La aplicación no sustituye la entrega en persona ni la firma y el sello, porque la convocatoria y el formato los piden (CONV-076, CONV-083, FORM-020). No dictamina, no calcula montos y no se conecta con otros sistemas. El dictamen, el comité, los contratos y los pagos están analizados en el documento largo y quedan como etapas siguientes.'))
add(H2('1.7 Justificación'))
add(P('El proyecto ataca un problema que está en las reglas y en los resultados publicados, no uno que supusimos. Es chico: una etapa del trámite y dos tipos de usuario. Y es la base de lo demás, porque el registro de personas, predios y solicitudes con folio es lo primero que necesitan el dictamen, los pagos y los listados.'))

# =====================================================================
add(H1('Fase 2. Diseño de la solución'))
add(P('Seguimos los cinco pasos del pensamiento de diseño: empatizar, definir, idear, prototipar y probar. Como el análisis es documental, en el primer paso no describimos lo que piensan o sienten las personas, porque eso no está en ningún documento. Describimos lo que la regla les pide y lo que les puede pasar según la misma regla.'))
add(H2('2.1 Empatizar: quiénes usan la ventanilla'))
add(T([1700, 3830, 3830], ['', 'Oficina receptora de la Delegación (ROL-04)', 'Persona solicitante (ROL-01)'], [
 [b('Quién es'), 'Personal de una de las nueve Delegaciones Regionales Forestales. Atiende de lunes a viernes de 9:00 a 17:00 (MGO-186, CONV-079).', 'Persona propietaria o poseedora de un predio: persona física, sociedad o núcleo agrario. El formato pregunta si pertenece a un grupo en situación de vulnerabilidad (FORM-003, FORM-004).'],
 [b('Qué le pide la regla'), 'Recibir la solicitud, revisar los documentos contra la lista del formato, entregar el comprobante y responder por que el expediente esté bien integrado (FORM-009, CONV-083, CONV-077).', 'Ir a la Delegación del municipio donde está su predio, entregar la solicitud con los documentos y completar lo que falte en cinco días hábiles (CONV-076, CONV-085).'],
 [b('Qué se le puede complicar'), 'La lista cambia según el programa, el tipo de persona y si es refrendo. El plazo de cada solicitud pendiente se cuenta por separado y no puede pasar del cierre (FORM-012, PSAH-063, CONV-086).', 'Si no completa a tiempo, la solicitud se desecha. El resultado llega meses después, el fallo es inapelable y no se reembolsa lo gastado (CONV-087, CONV-094, CONV-090).'],
 [b('Lo que no sabemos'), 'Cómo lleva hoy el control de los pendientes. Ningún documento lo describe.', 'Cuántas personas tienen acceso a internet o a un teléfono para consultar. Ningún documento lo dice.'],
], zebra=False))
add(H2('2.2 Definir: las necesidades'))
add(P('De las 21 necesidades del análisis general, la ventanilla atiende cinco. La tabla tiene los campos que se pidieron: rol, identificador, necesidad, prioridad y origen. La necesidad es lo que al rol le hace falta, y los requerimientos de la fase 3 son los que la cumplen.'))
rows = []
for k in ['NG-01', 'NG-02', 'NG-13', 'NG-15', 'NG-21']:
    n = NEC[k]
    rows.append([dict(lines=[dict(t=re.sub(r'^ROL-\d+ ', '', r) + f" ({r.split(' ')[0]})", bold=(j == 0), size=15) for j, r in enumerate(n['roles'])]), b(k), n['necesidad'], pri(n['prioridad']), n['origen']])
add(T([1800, 1250, 2250, 950, 3110], ['Rol', 'Identificador', 'Necesidad', 'Prioridad', 'Origen'], rows, small=[4], split=True))
add(P('Algunos requerimientos del MVP tocan además las necesidades NG-03, NG-06, NG-12 y NG-16, pero solo en una parte. Esas se cubren completas en las etapas siguientes.'))
add(P('La prioridad sale del método del análisis general: cuántos programas comparten la necesidad y qué pasa si no se atiende. NG-01 y NG-02 son altas porque de ellas depende que una solicitud se acepte o se deseche en los cinco programas.'))
add(H2('2.3 Idear: la propuesta de valor'))
add(T([4680, 4680], ['Lo que pasa hoy según los documentos', 'Lo que ofrece la ventanilla'], [
 ['La lista de documentos es la misma hoja para todos y quien recibe decide cuáles aplican (FORM-009).', 'La lista se arma sola según el programa y el tipo de persona. Solo aparecen los documentos que aplican.'],
 ['El plazo de cinco días hábiles se cuenta a mano para cada solicitud (CONV-085, CONV-086).', 'La fecha límite se calcula al recibir y la Delegación ve las pendientes ordenadas por vencimiento.'],
 ['El comprobante se entrega cuando la solicitud cumple con todo (CONV-083).', 'El comprobante sale impreso con folio. Si falta algo, dice qué falta y hasta cuándo se puede entregar.'],
 ['Para saber cómo va el trámite, la persona depende de la Delegación (PSAH-097, FORM-013).', 'La persona consulta con su folio el estado de la solicitud, sin datos personales.'],
 ['Las reglas y los requisitos cambian cada año (PSAH-002, CONV-146).', 'La lista de documentos, el cierre y los días inhábiles se cambian desde una pantalla de configuración.'],
]))
add(P('En una frase: que ninguna solicitud se pierda por un documento que se pudo pedir a tiempo.'))
add(H2('2.4 Prototipar'))
add(P('Hicimos un prototipo que funciona en el navegador. Las pantallas siguen el orden de las secciones I a IV del formato FO-PB-501A. Los datos de ejemplo son inventados y se nota en los nombres. El prototipo no guarda documentos escaneados ni tiene inicio de sesión. Esas dos partes están en el segundo sprint.'))
add(IMG('proto/p1_solicitudes.png', 590, 'Figura 1. Solicitudes de la Delegación, ordenadas por fecha de vencimiento.'))
add(IMG('proto/p2_nueva.png', 400, 'Figura 2. Nueva solicitud. Los documentos de la sección IV cambian según lo que se marca arriba.'))
add(IMG('proto/p3_comprobante.png', 590, 'Figura 3. Comprobante de recepción con folio, documentos faltantes y fecha límite.'))
add(IMG('proto/p4_consulta.png', 590, 'Figura 4. Consulta por folio para la persona solicitante.'))
add(IMG('proto/p5_configuracion.png', 500, 'Figura 5. Configuración del cierre, los días inhábiles y la lista de documentos.'))
add(H2('2.5 Probar'))
add(P('Revisamos el prototipo con pruebas automáticas en el navegador. Cada prueba compara lo que hace la pantalla con lo que dice la regla o el formato.'))
add(T([600, 4160, 3500, 1100], ['#', 'Prueba', 'Resultado', 'Estado'],
      [[c(k + 1), x['prueba'], x['detalle'], dict(t='Pasa' if x['ok'] else 'Falla', bold=True, color='2E6B4A' if x['ok'] else '9B2C2C')] for k, x in enumerate(PRUEBAS)], small=[2]))
add(P('Las fechas del plazo las revisamos también a mano. Una solicitud recibida el martes 3 de marzo de 2026 vence el martes 10. Una recibida el miércoles 25 vence el viernes 27, que fue el cierre. Una recibida el martes 10 vence el miércoles 18, porque el lunes 16 fue día inhábil.'))
add(P('Falta la prueba con personas que no conozcan el prototipo. La planeamos con compañeros de otro equipo que hagan el papel de la ventanilla. No la hemos aplicado, así que la tabla va sin resultados.'))
add(T([600, 4460, 2300, 2000], ['#', 'Tarea', 'Qué medimos', 'Resultado'], [
 [c(1), 'Registrar la solicitud de un núcleo agrario que pide PSAHEM y entrega cuatro de sus seis documentos.', 'Tiempo y errores de captura.', ''],
 [c(2), 'Decirle a la persona qué le falta y hasta qué día puede entregarlo.', 'Si lo encuentra sin ayuda.', ''],
 [c(3), 'Encontrar la solicitud que vence primero.', 'Tiempo.', ''],
 [c(4), 'Consultar un folio como si fuera la persona solicitante.', 'Si entiende el estado.', ''],
 [c(5), 'Agregar un día inhábil y ver qué plazo cambia.', 'Si lo logra sin ayuda.', ''],
], center=[0]))
add(H2('2.6 Lean Canvas'))
add(T([2300, 7060], ['Bloque', 'Contenido'], [
 [b('Problema'), 'Solicitudes con documentos incompletos que terminan desechadas o no factibles. Lista de documentos distinta en cada caso. Plazo de cinco días que se cuenta a mano (LST-003, FORM-009, CONV-085).'],
 [b('Segmento de clientes'), 'El cliente es PROBOSQUE. Los usuarios son las oficinas receptoras de las nueve Delegaciones y las personas solicitantes (MGO-186).'],
 [b('Propuesta de valor'), 'Que ninguna solicitud se pierda por un documento que se pudo pedir a tiempo.'],
 [b('Solución'), 'Registro de la Solicitud Única, lista de documentos por caso, cálculo del plazo, comprobante con folio y consulta por folio.'],
 [b('Canales'), 'Presentación a la Unidad de Comunicación Social y Tecnologías de la Información, que es la que implanta los sistemas (MGO-076). Arranque en una Delegación.'],
 [b('Ingresos'), f'Venta e implantación del sistema ({m(ing_venta)}) y póliza anual de soporte y actualización ({m(sup["Póliza anual de soporte y actualización"])}). Son supuestos del equipo, antes de IVA.'],
 [b('Costos'), f'Desarrollo del MVP ({m(inv["Costo de desarrollo (sueldos)"])}), equipo de cómputo ({m(inv["Inversión fija"])}), servidor, dominio y mantenimiento anual.'],
 [b('Métricas'), 'Solicitudes recibidas con todos sus documentos a la primera. Solicitudes pendientes que se completan dentro del plazo. Solicitudes no factibles por requisitos, que en PSAHEM 2026 fueron 79.'],
 [b('Ventaja'), 'Las reglas del sistema salen de la convocatoria, las reglas de operación y el formato oficial, y cada una tiene anotado de dónde viene.'],
], zebra=False))

# =====================================================================
add(H1('Fase 3. Reporte técnico'))
add(H2('3.1 Plan de gestión del proyecto'))
add(H3('Alcance y entregables'))
add(P('El alcance es el MVP de la ventanilla: 11 requerimientos funcionales y 9 no funcionales, repartidos en 10 historias y dos sprints. Los entregables son la aplicación instalada, el manual de usuario para la ventanilla, el manual de instalación y este documento.'))
add(H3('Equipo'))
add(T([2300, 1500, 5560], ['Rol', 'Dedicación', 'Qué hace'], [
 [b('Líder de proyecto'), 'Tiempo completo', 'Planea los sprints, cuida el alcance, habla con el cliente y lleva la trazabilidad de requerimientos a reglas.'],
 [b('Desarrolladores (2)'), 'Tiempo completo', 'Programan la aplicación, las pruebas automáticas y la instalación.'],
 [b('Tester'), 'Medio tiempo', 'Prepara los casos de prueba a partir de los criterios de aceptación y revisa cada historia antes de darla por terminada.'],
]))
add(H3('Cronograma'))
add(P('Son doce semanas. El análisis y el prototipo ya están hechos y son los de este documento.'))
ACT = [('Análisis y diseño (hecho)', [1, 2]), ('Prototipo y pruebas del prototipo (hecho)', [2, 3]), ('Preparar servidor, base de datos y repositorio', [3]), ('Sprint 1: registro, documentos, plazo, folio y comprobante', [4, 5]),
       ('Sprint 2: escaneados, usuarios, configuración y consulta', [6, 7]), ('Pruebas de sistema y de carga', [8, 9]), ('Instalación y arranque en una Delegación', [10]), ('Manuales y capacitación', [10, 11]), ('Ajustes y entrega', [12])]
add(T([3240] + [510] * 12, ['Actividad'] + [dict(t=str(i), align='center') for i in range(1, 13)],
      [[a] + [dict(t='', fill='1F4D3A') if w in ws else '' for w in range(1, 13)] for a, ws in ACT], zebra=False))
add(H3('Comunicación y seguimiento'))
add(P('El equipo se reúne quince minutos al día durante los sprints. Al final de cada sprint hay una revisión de lo terminado y una reunión para ver qué mejorar. El avance se lleva en un tablero con las historias y su estado. Al cliente se le presenta lo terminado al cierre de cada sprint.'))
add(H3('Riesgos'))
add(P('La matriz completa tiene 19 riesgos y está en el análisis general. Estos son los que tocan al MVP. La probabilidad y el impacto van del 1 al 5 y el nivel es su producto: de 15 a 25 es crítico, de 10 a 14 es alto y de 5 a 9 es medio.'))
add(T([650, 3560, 420, 420, 1050, 3260], ['ID', 'Riesgo', 'P', 'I', 'Nivel', 'Qué vamos a hacer'],
      [[b(k), RISK[k]['riesgo'], c(RISK[k]['P']), c(RISK[k]['I']), dict(t=f"{RISK[k]['P'] * RISK[k]['I']} {RISK[k]['nivel']}", bold=True, fill=LVL[RISK[k]['nivel']]), RISK[k]['accion']]
       for k in ['R-01', 'R-13', 'R-04', 'R-05', 'R-06', 'R-12', 'R-15', 'R-17', 'R-19']], zebra=False))
add(H3('Calidad'))
add(P('Una historia se da por terminada cuando cumple sus criterios de aceptación, la revisó alguien que no la programó, las reglas que usa tienen anotada la clave de evidencia de donde salen y los cálculos de fechas y folios tienen pruebas automáticas que pasan.'))

add(H2('3.2 Plan de desarrollo'))
add(H3('Requerimientos'))
add(P('Son los requerimientos marcados como MVP en el análisis general. Cada uno cumple una o más necesidades y cita la regla o el formato de donde sale.'))
def reqrows(ids): return [[b(k), REQ[k]['texto'], ', '.join(REQ[k]['ng']), dict(t=', '.join(REQ[k]['norma']), size=14), pri(REQ[k]['prioridad']), REQ[k]['acepta']] for k in ids]
RFM = ['RF-01', 'RF-02', 'RF-03', 'RF-04', 'RF-05', 'RF-06', 'RF-07', 'RF-08', 'RF-39', 'RF-42', 'RF-50']
RNFM = ['RNF-01', 'RNF-02', 'RNF-03', 'RNF-05', 'RNF-06', 'RNF-08', 'RNF-09', 'RNF-10', 'RNF-12']
W = [800, 2850, 900, 1300, 900, 2610]; HD = ['ID', 'Requerimiento', 'Necesidad', 'Regla o formato', 'Prioridad', 'Cómo sabemos que se cumple']
add(P('Funcionales:', keep=True)); add(T(W, HD, reqrows(RFM), small=[5], split=True))
add(P('No funcionales:', keep=True)); add(T(W, HD, reqrows(RNFM), small=[5], split=True))
add(P('Tres de los no funcionales vienen del sistema completo y en el MVP aplican en chico. RNF-03 se limita a calcular plazos y folios, porque la ventanilla no calcula montos. RNF-08 se prueba con las 733 solicitudes de PSAHEM 2026. En RF-39, la consulta del MVP muestra tres estados: completa, pendiente o desechada.'))
add(H3('Arquitectura'))
add(P('Es una aplicación web de tres capas en un solo servidor. La ventanilla y la persona solicitante entran con el navegador y no hay nada que instalar en las Delegaciones.'))
add(IMG('v5/arq.png', 330, 'Figura 6. Arquitectura del MVP.'))
add(T([2300, 2300, 4760], ['Componente', 'Tecnología', 'Por qué'], [
 [b('Aplicación'), 'Python con Django', 'Trae resueltos los usuarios, los permisos y la pantalla de administración, que es justo lo que piden RF-42 y RF-50.'],
 [b('Base de datos'), 'PostgreSQL', 'Es software libre, y las solicitudes, los predios y los documentos son datos relacionados entre sí.'],
 [b('Servidor web'), 'Nginx con certificado de Let\'s Encrypt', 'Cifra la comunicación sin costo de licencia (RNF-01).'],
 [b('Servidor'), 'Linux en la nube, 2 vCPU y 4 GB', 'Alcanza para nueve Delegaciones y el volumen de 2026. Es el que se cotiza en el presupuesto.'],
 [b('Respaldos'), 'Copia diaria de la base y de los archivos', 'RNF-09.'],
]))
add(P('Todo es software libre, así que no hay licencias que pagar y la Unidad de Tecnologías de la Información de PROBOSQUE lo puede mantener (RNF-12). Los datos principales son la persona solicitante, el predio, la solicitud con sus programas, el catálogo de documentos por ejercicio, los documentos de cada solicitud con su estado, la Delegación, el usuario y la bitácora de cambios.'))
add(H3('Programación'))
add(P('Dos sprints de dos semanas. Al terminar el primero, una Delegación ya puede recibir una solicitud, revisar sus documentos y entregar el comprobante con folio.'))
def hurows(ids): return [[b(k), HU[k]['historia'], HU[k]['criterios'], ', '.join(HU[k]['rf']), c(HU[k]['pts'])] for k in ids]
S1 = [f'HU-{i:02d}' for i in range(1, 7)]; S2 = [f'HU-{i:02d}' for i in range(7, 11)]
add(P(f"Sprint 1 ({sum(HU[k]['pts'] for k in S1)} puntos):", keep=True)); add(T([800, 3700, 2560, 1500, 800], ['ID', 'Historia', 'Criterios de aceptación', 'Requerimiento', 'Puntos'], hurows(S1), split=True))
add(P(f"Sprint 2 ({sum(HU[k]['pts'] for k in S2)} puntos):", keep=True)); add(T([800, 3700, 2560, 1500, 800], ['ID', 'Historia', 'Criterios de aceptación', 'Requerimiento', 'Puntos'], hurows(S2), split=True))
add(P('Los requerimientos no funcionales no tienen historia propia. Se cumplen con la forma de construir las historias y se revisan en las pruebas.'))
add(H3('Pruebas'))
add(T([1900, 3900, 3560], ['Tipo', 'Qué se prueba', 'Con qué'], [
 [b('Unitarias'), 'Cálculo del plazo, generación del folio y lista de documentos por caso.', 'Pruebas automáticas que corren con cada cambio.'],
 [b('De integración'), 'Que una solicitud capturada llegue completa a la base y salga igual en el comprobante y en la consulta.', 'Pruebas automáticas sobre una base de prueba.'],
 [b('De sistema'), 'Los criterios de aceptación de las diez historias.', 'Casos de prueba que ejecuta el tester.'],
 [b('De carga'), 'Recepción de 733 solicitudes, que es el volumen de PSAHEM 2026 (RNF-08).', 'Herramienta de carga contra el servidor de prueba.'],
 [b('De seguridad'), 'Que una Delegación no vea solicitudes de otra y que la consulta no muestre datos personales (RF-42, RNF-01).', 'Casos de prueba manuales.'],
 [b('De aceptación'), 'Las cinco tareas de la sección 2.5.', 'Personas ajenas al equipo.'],
]))
add(P('Casos de prueba que ya tenemos definidos, con su resultado esperado según la regla:', keep=True))
add(T([800, 4860, 2600, 1100], ['Caso', 'Entrada', 'Resultado esperado', 'Regla'], [
 [b('CP-01'), 'Solicitud recibida el martes 3 de marzo de 2026 con un documento faltante.', 'Vence el martes 10 de marzo.', 'CONV-085'],
 [b('CP-02'), 'Solicitud recibida el miércoles 25 de marzo de 2026 con un documento faltante.', 'Vence el viernes 27, que es el cierre.', 'CONV-086, CONV-091'],
 [b('CP-03'), 'Solicitud pendiente cuyo plazo ya pasó.', 'Aparece como desechada.', 'CONV-087'],
 [b('CP-04'), 'Núcleo agrario que pide PSAHEM.', 'Lista con los documentos 1 a 6.', 'FORM-009'],
 [b('CP-05'), 'Persona física que pide PSAHEM.', 'Lista con los documentos 1 a 4.', 'FORM-009'],
 [b('CP-06'), 'Solicitud con Restauración Forestal Integral.', 'Se agrega el proyecto técnico.', 'FORM-011'],
 [b('CP-07'), 'Predio de un municipio que le toca a otra Delegación.', 'No se puede recibir.', 'CONV-076, CONV-078'],
 [b('CP-08'), 'Sexta solicitud del año en la Delegación 01.', 'Folio PB2601006.', 'LST-021'],
 [b('CP-09'), 'Consulta de un folio pendiente.', 'Estado, faltantes y fecha límite, sin nombres ni CURP.', 'PSAH-055, PSAH-098'],
], small=[3]))
add(H3('Despliegue y mantenimiento'))
add(P('La aplicación se instala en un servidor en la nube y se arranca en una sola Delegación, para corregir lo que salga antes de pasar a las otras ocho. La instalación queda escrita en un manual para que la pueda repetir la Unidad de Tecnologías de la Información (MGO-076).'))
add(P('El mantenimiento tiene una tarea fija cada enero: revisar la nueva convocatoria y actualizar la lista de documentos, la fecha de cierre y los días inhábiles (R-01). El resto del año se corrigen fallas y se revisa que los respaldos se puedan restaurar. Para eso el presupuesto considera una parte del tiempo de un desarrollador y del líder.'))
add(H3('Documentación'))
add(B(['Manual de usuario para la ventanilla, con las mismas secciones del formato.', 'Manual de instalación y lista de componentes con sus licencias (RNF-12).',
       'Matriz de trazabilidad en Excel: fuente, evidencia, necesidad, requerimiento, riesgo e historia.', 'Este documento y el análisis general.']))
add(H2('3.3 Gestión del conocimiento'))
add(P('Lo que el equipo aprendió de las reglas está en la matriz de trazabilidad, con 494 evidencias citadas textualmente. Cada regla programada lleva en el código la clave de su evidencia, para que quien actualice el sistema el siguiente año sepa qué renglón de la convocatoria revisar. Las lecturas que tomamos donde la regla es ambigua quedan anotadas. La principal es que el folio se da al recibir la solicitud y no hasta que se completa, porque la convocatoria menciona el folio en el mismo párrafo que el plazo y no aclara el momento (CONV-086).'))
add(H2('3.4 Sostenibilidad'))
add(P('Revisamos el proyecto con las cinco áreas del estándar P5. Son efectos que esperamos, no mediciones.'))
add(T([1700, 4060, 3600], ['Área', 'Efecto esperado', 'Qué hacemos'], [
 [b('Personas'), 'La persona sabe el mismo día qué le falta y hasta cuándo. Quien no tiene internet no queda fuera (R-05).', 'La ventanilla y el comprobante impreso se mantienen. La consulta por folio es un extra.'],
 [b('Planeta'), 'El consumo es el de un servidor pequeño. El comprobante se sigue imprimiendo porque lleva firma y sello (FORM-020).', 'Un solo servidor compartido por las nueve Delegaciones.'],
 [b('Prosperidad'), 'El costo anual de operación es bajo y no hay licencias.', 'Software libre y póliza anual que cubre la actualización de reglas.'],
 [b('Proceso'), 'El proyecto no cambia el trámite. Lo acompaña tal como está en la convocatoria.', 'Pantallas en el orden del formato y arranque en una Delegación.'],
 [b('Producto'), 'El sistema sigue sirviendo cuando cambian las reglas.', 'Requisitos, fechas y días inhábiles configurables por ejercicio (RF-50).'],
]))

# =====================================================================
add(H1('Fase 4. Presupuestos'))
add(P('Los números de esta fase y de la siguiente están en el archivo «Presupuestos y evaluación financiera», con fórmulas. Si se cambia un supuesto, todo se recalcula.'))
add(H2('4.1 Desde dónde evaluamos'))
add(P('Evaluamos el proyecto como un equipo que desarrolla el sistema y se lo vende a PROBOSQUE. Cobra una vez por el desarrollo y la implantación, y cada año por una póliza de soporte y actualización. Elegimos este punto de vista porque es el único en el que podemos poner ingresos y costos sin inventar datos de PROBOSQUE. Los documentos no dicen cuánto le cuesta a PROBOSQUE recibir una solicitud ni cuánto vale una solicitud desechada, así que no podemos calcular el ahorro que tendría.'))
add(P('PROBOSQUE no nos ha contratado ni hay una cotización. El precio y la póliza son supuestos del equipo. Tampoco revisamos el procedimiento de contratación pública que tendría que seguirse.'))
add(H2('4.2 Supuestos'))
def fuente(prefix):
    r = next(v for v in REFS if v['concepto'].startswith(prefix)); return r['fuente'].split(',')[0].split(' (')[0]
add(T([3700, 1700, 1100, 2860], ['Concepto', 'Valor', 'Tipo', 'Fuente o razón'], [
 ['Duración del desarrollo', '3 meses', 'Supuesto', 'Cronograma de la fase 3.'],
 ['Sueldo de líder de proyecto', f"{m(sup['Sueldo de líder de proyecto'])} al mes", 'Dato', fuente('Sueldo mensual - Líder') + ', noviembre de 2026.'],
 ['Sueldo de desarrollador web', f"{m(sup['Sueldo de desarrollador web'])} al mes", 'Dato', fuente('Sueldo mensual - Desarrollador web') + ', noviembre de 2026.'],
 ['Sueldo de tester', f"{m(sup['Sueldo de tester (QA)'])} al mes", 'Dato', fuente('Sueldo mensual - Tester') + ', octubre de 2026.'],
 ['Laptop para desarrollo', m(sup['Laptop para desarrollo']), 'Dato', fuente('Laptop') + ', HP ProBook 4 de 16 pulgadas.'],
 ['Servidor en la nube', f"{sup['Servidor en la nube (2 vCPU, 4 GB)']:.0f} dólares al mes", 'Dato', 'DigitalOcean, 2 vCPU y 4 GB.'],
 ['Tipo de cambio', f"{sup['Tipo de cambio FIX']:.4f} pesos por dólar", 'Dato', 'Banco de México, FIX del 10 de noviembre de 2026.'],
 ['Dominio .com.mx', f"{m(sup['Dominio .com.mx'])} al año", 'Dato', 'Akky.'],
 ['Mantenimiento', f"{pct(sup['Desarrollador para mantenimiento'], 0)} de un desarrollador y {pct(sup['Líder para seguimiento'], 0)} del líder", 'Supuesto', 'Actualización de reglas cada enero y corrección de fallas.'],
 ['Gastos de administración y de venta', f"{m(sup['Gastos de administración'])} y {m(sup['Gastos de venta'])} al mes", 'Supuesto', 'Contabilidad, facturación y traslados.'],
 ['Imprevistos', pct(sup['Imprevistos'], 0) + ' de los egresos', 'Supuesto', 'Reserva.'],
 ['Margen sobre el costo de desarrollo', pct(sup['Margen sobre el costo de desarrollo'], 0), 'Supuesto', 'Define el precio de venta.'],
 ['Póliza anual', m(sup['Póliza anual de soporte y actualización']), 'Supuesto', 'Hospedaje, soporte y actualización anual de reglas.'],
 ['Inflación', pct(sup['Inflación anual'], 2), 'Dato', 'INPC de octubre de 2026 (INEGI).'],
 ['ISR', pct(sup['ISR de personas morales'], 0), 'Dato', 'Ley del Impuesto sobre la Renta, artículo 9.'],
 ['Premio al riesgo', pct(sup['Premio al riesgo'], 0), 'Supuesto', 'Lo que pedimos ganar por encima de la inflación.'],
], small=[3]))
add(P('Los sueldos son promedios de vacantes publicadas y los portales no dicen si son brutos o netos. Los tomamos como costo mensual sin agregar prestaciones. Los precios son antes de IVA.'))
add(H2('4.3 Presupuesto de inversión'))
add(T([5200, 1400, 2760], ['Concepto', 'Importe', 'Cómo se calcula'], [
 ['Equipo de cómputo', m(inv['Equipo de cómputo']), 'Tres laptops.'],
 ['Líder de proyecto', m(inv['Líder de proyecto']), 'Tres meses.'],
 ['Desarrolladores', m(inv['Desarrolladores']), 'Dos personas, tres meses.'],
 ['Tester', m(inv['Tester']), 'Medio tiempo, tres meses.'],
 ['Servidor y dominio durante el desarrollo', m(inv['Servidor durante el desarrollo'] + inv['Dominio']), 'Tres meses de servidor y un año de dominio.'],
 ['Capital de trabajo', m(inv['Capital de trabajo']), 'Dos meses de egresos del año 1.'],
 [b('Inversión total'), b(m(inv['Inversión total'])), 'Toda con recursos propios.'],
], zebra=False))
add(H2('4.4 Presupuesto de egresos'))
YH = ['Concepto'] + [f'Año {i}' for i in range(1, 6)]; YW = [3360] + [1200] * 5
def yrow(sheet, label, name=None, bold=False): return [b(name or label) if bold else (name or label)] + [dict(t=m(v), align='center', bold=bold) for v in col(sheet, label)]
add(T(YW, YH, [yrow('Egresos', 'Servidor en la nube'), yrow('Egresos', 'Dominio'), yrow('Egresos', 'Desarrollador para mantenimiento'), yrow('Egresos', 'Líder para seguimiento'),
               yrow('Egresos', 'Total de costos de operación', bold=True), yrow('Egresos', 'Gastos de venta'), yrow('Egresos', 'Gastos de administración'),
               yrow('Egresos', 'Gastos financieros'), yrow('Egresos', 'Otros gastos (imprevistos)'), yrow('Egresos', 'Total de egresos', bold=True)], zebra=False))
add(P('Del año 2 en adelante cada concepto sube con la inflación. No hay gastos financieros porque no hay crédito.'))
add(H2('4.5 Presupuesto de ingresos'))
add(T(YW, YH, [yrow('Ingresos', 'Venta e implantación del sistema'), yrow('Ingresos', 'Póliza de soporte y actualización'), yrow('Ingresos', 'Total de ingresos', bold=True)], zebra=False))
add(P(f"La venta es el costo de desarrollo más el margen: {m(inv['Costo de desarrollo (sueldos)'])} por 1.6. La póliza sube cada año con la inflación."))

# =====================================================================
add(H1('Fase 5. Evaluación financiera'))
add(H2('5.1 Estado de resultados proforma'))
ER = 'Estado de resultados'
add(T(YW, YH, [yrow(ER, 'Ingresos'), yrow(ER, 'Costos de operación'), yrow(ER, 'Utilidad bruta', bold=True), yrow(ER, 'Gastos de venta'), yrow(ER, 'Gastos de administración'), yrow(ER, 'Otros gastos'),
               yrow(ER, 'Depreciación del equipo'), yrow(ER, 'Amortización del desarrollo'), yrow(ER, 'Utilidad de operación', bold=True), yrow(ER, 'ISR'), yrow(ER, 'Utilidad neta', bold=True)], zebra=False))
add(P('El equipo de cómputo se deprecia al 30% anual, que es la tasa de la Ley del Impuesto sobre la Renta. El desarrollo se amortiza en cinco años, que es el horizonte de la evaluación.'))
add(H2('5.2 Flujos netos de efectivo'))
FW = [2760] + [1100] * 6
def frow(label, bold=False): return [b(label) if bold else label] + [dict(t=m(v), align='center', bold=bold) for v in col('Flujos', label, 6)]
add(T(FW, ['Concepto'] + [f'Año {i}' for i in range(0, 6)], [frow('Utilidad neta'), frow('Depreciación y amortización'), frow('Inversión'), frow('Recuperación del capital de trabajo'),
                                                              frow('Flujo neto de efectivo', True), frow('Flujo acumulado')], zebra=False))
add(P('La depreciación y la amortización se suman de vuelta porque no son salidas de dinero. El capital de trabajo se recupera en el año 5.'))
add(H2('5.3 Indicadores'))
add(T([3300, 1500, 4560], ['Indicador', 'Valor', 'Cómo se lee'], [
 [b('Tasa mínima aceptable (TREMA)'), pct(TREMA), 'Inflación más premio al riesgo, con la fórmula de Baca Urbina.'],
 [b('Valor presente neto (VPN)'), m(VPN), 'Es positivo. El proyecto deja más de lo que pide la TREMA.'],
 [b('Tasa interna de retorno (TIR)'), pct(TIR), 'Es mayor que la TREMA.'],
 [b('Retorno de la inversión (ROI)'), pct(ROI), 'Utilidad neta de cinco años entre la inversión.'],
 [b('Relación costo-beneficio'), f'{BC:.2f}', 'Es mayor que 1. Por cada peso que sale entran ' + f'{BC:.2f}' + ' a valor presente.'],
 [b('Recuperación de la inversión'), 'Año 1', 'El flujo acumulado ya es positivo al cierre del primer año.'],
], zebra=False))
add(P(f'La TIR es alta porque en el año 1 se cobran juntas la venta y la primera póliza, y con eso se recupera casi toda la inversión. Como referencia, los CETES a 364 días pagaban {pct(sup["CETES a 364 días (referencia)"], 2)} en la colocación del 12 de noviembre de 2026.'))
add(H2('5.4 Sensibilidad'))
add(P(f'El resultado depende de la póliza. Si PROBOSQUE compra el sistema y no contrata la póliza, el VPN es de {m(VPN_SIN)} y el proyecto no conviene. Cambiando el valor en la hoja de supuestos, la póliza mínima para que el VPN no sea negativo es de unos {m(round(POLIZA_EQ, -3))} al año. Es el riesgo financiero principal, y se junta con el riesgo R-19: la adopción depende de la Unidad de Tecnologías de la Información de PROBOSQUE.'))
add(H2('5.5 Matriz de análisis integral'))
add(P('Juntamos en una sola tabla lo que salió en cada fase. Los pesos y las calificaciones del 1 al 5 son del equipo.'))
MI = [r for r in X['Matriz integral'].iter_rows(min_row=5, max_row=9, values_only=True)]
add(T([1900, 800, 1150, 1100, 4410], ['Criterio', 'Peso', 'Calificación', 'Ponderado', 'En qué se basa'],
      [[b(r[0]), c(pct(r[1], 0)), c(r[2]), c(f'{r[3]:.2f}'), r[4]] for r in MI] + [[b('Total'), c('100%'), '', dict(t=f"{X['Matriz integral']['D10'].value:.2f}", bold=True, align='center'), b(X['Matriz integral']['B12'].value)]], zebra=False, small=[4]))
add(P('Con 3.5 o más se sigue con el proyecto. El punto más débil es el de riesgos, por depender de un solo cliente.'))
add(H2('5.6 Conclusión'))
add(P('El problema está documentado y medido, la solución es chica y el prototipo ya hace lo que dice la regla. En lo financiero el proyecto se acepta con los supuestos que tomamos, y deja de convenir si no hay póliza anual. Lo que sigue es aplicar la prueba con personas ajenas al equipo y presentar la propuesta.'))

# =====================================================================
add(H1('Referencias'))
add(H2('Documentos de PROBOSQUE'))
DOCS = [('Convocatoria 2026 de los programas PSAHEM, Restauración Hidrológico-Forestal, Capturando Carbono, Plantaciones Sustentables y Manejo Forestal Sustentable.', 'Gaceta del Gobierno del Estado de México, 27 de enero de 2026.'),
        ('Reglas de Operación 2026 de PSAHEM, Capturando Carbono, Plantaciones Sustentables y Manejo Forestal Sustentable.', 'Misma Gaceta.'),
        ('Reglas de Operación y Convocatoria del Programa Estatal de Guardabosques.', 'Gaceta del Gobierno, 23 de marzo de 2026.'),
        ('Manual General de Organización de la Protectora de Bosques del Estado de México.', 'Gaceta del Gobierno, 16 de diciembre de 2025.'),
        ('Formatos de Solicitud Única FO-PB-501A (versión 15) y FO-PB-501B (versión 6).', 'PROBOSQUE, revisión del 29 de enero de 2026.'),
        ('Listados de resultados de la Convocatoria 2026: personas beneficiarias, solicitudes factibles sin recursos y solicitudes no factibles.', 'Portal de PROBOSQUE.')]
for t, pub in DOCS: add(dict(type='ref', key='', t=f'{t} {pub}'))
add(H2('Datos para la evaluación financiera'))
for pre in ['Sueldo mensual - Líder', 'Sueldo mensual - Desarrollador web', 'Sueldo mensual - Tester', 'Laptop', 'Servidor en la nube 2 vCPU / 4 GB RAM - DigitalOcean', 'Tipo de cambio FIX', 'Dominio .com.mx', 'Inflación', 'Tasa del ISR', 'CETES a 364']:
    r = next(v for v in REFS if v['concepto'].startswith(pre))
    add(dict(type='ref', key='', t=f"{r['fuente']}. {r['concepto']}. Consultado el 10 de noviembre de 2026.", url=r['url']))
add(H2('Bibliografía del curso'))
for t in ['Angulo, L. (2016). Proyectos. Formulación y evaluación. Alfaomega.', 'Baca, G. (2005). Formulación y evaluación de proyectos informáticos. McGraw-Hill Interamericana.',
          'Pressman, R. (2010). Ingeniería del software. Un enfoque práctico. McGraw-Hill Educación.', 'Project Management Institute (2017). Guía de los fundamentos para la dirección de proyectos (Guía del PMBOK).',
          'Serrano, M. y Blázquez, P. (2016). Design Thinking. Lidera el presente. Crea el futuro. Alfaomega.']:
    add(dict(type='ref', key='', t=t))

# ---------- anexo de evidencias citadas y cotejo
text = json.dumps(blocks, ensure_ascii=False)
ids = sorted(set(ids_in(text)), key=idkey)
errors = [i for i in ids if i not in EV] ; bad = [i for i in ids if i in EV and not check_cite(i)]
add(H1('Anexo. Evidencias citadas'))
add(P('Cada clave citada en este documento, con la frase del documento oficial y dónde está. En las claves LST va el conteo que hicimos y el listado del que sale.'))
add(T([1000, 5560, 2800], ['Clave', 'Texto de la fuente', 'Dónde está'],
      [[b(i), (EV[i]['hecho'] if i in LSTD else '«' + EV[i]['cita'] + '»'), dict(t=(corto(EV[i]) + '. ' if i not in LSTD else '') + ubic(EV[i]), size=14)] for i in ids if i in EV], small=[1], split=True))

model = dict(titulo='Ventanilla digital para la Solicitud Única de PROBOSQUE', landscape=False, toc=True, pie='Ventanilla para la Solicitud Única de PROBOSQUE',
             portada=['Proyecto integrador por fases. Formulación y Evaluación de Proyectos Informáticos, ESCOM-IPN. Noviembre de 2026.'], blocks=[dict(type='toc'), dict(type='pagebreak')] + blocks)
json.dump(model, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False)
print(len(ids), 'evidencias citadas; inexistentes:', errors, '; cita no encontrada:', bad)
print('VPN', round(VPN), 'TIR', round(TIR, 4), 'póliza de equilibrio', round(POLIZA_EQ))
for k in RFM + RNFM: assert REQ[k]['etapa'] == 'MVP', k
print('NG del MVP:', sorted({n for k in RFM + RNFM for n in REQ[k]['ng']}))
