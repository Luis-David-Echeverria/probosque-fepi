# -*- coding: utf-8 -*-
"""Agrega el diseño a los tres modelos: portada, resúmenes por sección, cifras y tarjetas. No cambia el contenido."""
import json, sys, copy
import os as _os; S = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))).replace(chr(92), '/') + '/'
D = json.load(open(S + 'v9/datos.json', encoding='utf-8')); HU = json.load(open(S + 'v9/hu.json', encoding='utf-8'))
M4 = json.load(open(S + 'v4/model.json', encoding='utf-8'))
NP, NN = len(D['PROB']), len(D['NEC']); NROL, NPASOS = len(M4['roles']), len(M4['procesos'])
sys.path.insert(0, S + 'v9')
from servicios import servicios, origen_historia
SERV = servicios(D, HU); SDE = {s['hu']: s for s in SERV}
SERIE = ['Análisis de necesidades', 'Propuesta de solución', 'Plan del MVP']
META = [['Materia', 'Formulación y Evaluación de Proyectos Informáticos'], ['Escuela', 'Escuela Superior de Cómputo, Instituto Politécnico Nacional'], ['Integrantes', ['Cornejo Morales Paola · 2024630071', 'Delgado Lucero Cristian Isaac · 2024630157', 'Echeverria Perez Luis David · 2022630724',
    'Garduño Villeda Joshua Hashem · 2024630366', 'Hernández Tovar Alejandro Tadeo · 2024630443', 'Oviedo Aparicio Nadia · 2024630385', 'Paredes Celis Itzayana Gabriela · 2024630012']], ['Fecha', 'Diciembre de 2026']]
EYE = 'Formulación y Evaluación de Proyectos Informáticos · ESCOM-IPN'
PRI = {'Alta': ('F4D6D2', '8A2A20'), 'Media': ('FBE8C8', '7A4A10'), 'Baja': ('E4E8E5', '4A5A50')}
def call(title, text=None, items=None, color=None): return dict(type='callout', title=title, text=text, items=items, **({'color': color} if color else {}))
def idx(B, typ, start):
    return next(i for i, b in enumerate(B) if b['type'] == typ and b.get('t', '').startswith(start))
def after_h1(B, start, block):
    i = idx(B, 'h1', start); j = i + 1
    B.insert(j, block)
def tbl(B, first):
    return next(i for i, b in enumerate(B) if b['type'] == 'table' and b['header'][:len(first)] == first)

# ======================= análisis
m = json.load(open(S + 'v9/model_an.json', encoding='utf-8')); B = m['blocks']
ev = 521
m['cover'] = dict(eyebrow=EYE, title='Análisis de necesidades de PROBOSQUE', subtitle='Programas de apoyo forestal del Estado de México, con fuentes oficiales de 2026',
                  doc='Documento 1 de 3', series=SERIE, current=0, meta=META,
                  stats=[['6', 'programas de apoyo'], [str(NROL), 'roles'], [str(NPASOS), 'pasos de proceso'], [str(NP), 'problemas'], [str(NN), 'necesidades'], [str(ev), 'evidencias citadas']])
assert B[0]['t'] == 'Lo que encontramos' and B[1]['type'] == 'bullets'
intro = call('De qué trata', text=m['portada'][1:])
found = call('Lo que encontramos', items=B[1]['items'], color='B5651D')
B[0:2] = [intro, found]
LP = 'Lo principal'
after_h1(B, '1. Cómo trabajamos', call(LP, 'Todo sale de documentos oficiales de PROBOSQUE, y cada dato se puede rastrear hasta la frase, el numeral y la página de donde viene. El análisis es documental: no hicimos entrevistas ni visitas.'))
after_h1(B, '2. Fuentes', call(LP, 'Usamos las reglas de operación y convocatorias 2026 de los seis programas, el Manual General de Organización, los dos formatos de Solicitud Única y los listados de resultados publicados. También decimos qué documentos no tenemos.'))
after_h1(B, '3. Roles', call(LP, f'Identificamos {NROL} roles. El trámite lo mueven sobre todo las Delegaciones Regionales Forestales, las áreas responsables de cada programa, la Unidad Jurídica, la Dirección de Administración y los comités de cada programa.'))
after_h1(B, '4. Cómo se hace hoy', call(LP, 'Los seis programas siguen casi el mismo trámite: convocatoria, solicitud en la Delegación, dictamen, aprobación del comité, contrato, pagos, seguimiento y cierre. Lo que cambia son los plazos, los porcentajes de pago y quién interviene.'))
after_h1(B, '5. Matriz de problemas', call(LP, f'{NP} problemas, cada uno con el actor al que afecta y una solución. El mejor medido está en la entrada del trámite: en PSAHEM 2026, 79 de las 143 solicitudes no factibles se rechazaron por incumplir requisitos (LST-003).'))
after_h1(B, '6. Matriz de necesidades', call(LP, f'{NN} necesidades, cada una redactada como un mecanismo para algo concreto, con el problema que atiende y el documento que la justifica. La mayoría las ocupan las áreas de PROBOSQUE, y lo que cambia en cada programa está en las particularidades.'))
after_h1(B, '7. Propuesta de solución', call(LP, 'Las necesidades se agrupan en siete módulos, uno por etapa del trámite, más una base común. Es un solo sistema para los seis programas.'))
i = tbl(B, ['Clave', 'Módulo', 'Qué hace'])
items = []
for r in B[i]['rows']:
    k = r[0]['t']; items.append(dict(kicker=k if k != 'BC' else 'Base común', title=r[1]['t'], body=[r[2]], foot='Necesidades: ' + r[3], listTitle='Lo usan', list=r[4].split('\n'), color='1F4D3A' if k != 'BC' else 'B5651D'))
B[i] = dict(type='cards', cols=2, items=items)
json.dump(m, open(S + 'v9/model_an2.json', 'w', encoding='utf-8'), ensure_ascii=False)

# ======================= propuesta
m = json.load(open(S + 'v9/model_prop.json', encoding='utf-8')); B = m['blocks']
m['cover'] = dict(eyebrow=EYE, title='Propuesta de solución', subtitle='Sistema de gestión de apoyos forestales de PROBOSQUE', doc='Documento 2 de 3', series=SERIE, current=1, meta=META,
                  stats=[['7', 'módulos por etapa'], ['1', 'base común'], [str(len(SERV)), 'servicios'], ['4', 'incrementos']])
after_h1(B, '1. Propósito', call('En una frase', 'Un solo sistema web para los seis programas, organizado por las etapas del trámite. Lo que cambia entre programas se configura cada ejercicio, no se programa aparte.'))
after_h1(B, '2. Partes interesadas', call(LP, 'Casi todo el trabajo lo hacen las áreas de PROBOSQUE. Las personas solicitantes y beneficiarias presentan, comprueban y consultan; en Guardabosques el núcleo agrario propone y ratifica a su guardabosque.'))
after_h1(B, '4. Descomposición', call(LP, 'Cada módulo atiende una etapa del trámite y le pasa al siguiente lo que necesita. Cada necesidad del análisis queda en un solo módulo.'))
after_h1(B, '5. Módulos', call(LP, f'{len(SERV)} servicios en siete módulos y una base común. Cada necesidad se cubre con uno o más servicios, y cada servicio se implementa en una historia de usuario.'))
after_h1(B, '8. Construcción', call(LP, 'Se construye en cuatro incrementos, en el orden del trámite. El primero es el MVP: convocatorias y solicitudes, que es donde está el problema medido y lo que usan todos los demás módulos.', color='B5651D'))
i = tbl(B, ['Clave', 'Módulo', 'Propósito'])
B[i] = dict(type='cards', cols=2, items=[dict(kicker=r[0]['t'] if r[0]['t'] != 'BC' else 'Base común', title=r[1]['t'], body=[r[2]], foot='Necesidades: ' + r[3],
                                               color='1F4D3A' if r[0]['t'] != 'BC' else 'B5651D') for r in B[i]['rows']])
json.dump(m, open(S + 'v9/model_prop2.json', 'w', encoding='utf-8'), ensure_ascii=False)

# ======================= plan del MVP
m = json.load(open(S + 'v9/model_mvp.json', encoding='utf-8')); B = m['blocks']
MVP = [h for h in HU if h['ent'] == 1]
m['cover'] = dict(eyebrow=EYE, title='Plan del MVP', subtitle='Sistema de gestión de apoyos forestales de PROBOSQUE, con Programación Extrema (XP)', doc='Documento 3 de 3', series=SERIE, current=2, meta=META,
                  stats=[[str(len(MVP)), 'historias del MVP'], [str(sum(h['pts'] for h in MVP)), 'puntos del MVP'], [str(len({h['it'] for h in MVP})), 'iteraciones del MVP'], [str(len(HU)), 'historias en total'], [str(len({h['it'] for h in HU})), 'iteraciones en total']])
after_h1(B, '1. Propósito', call('En una frase', 'El MVP es la ventanilla de recepción: convocatoria, captura de la solicitud, control de documentos y plazos, folio, comprobante y consulta por folio. Las historias consideran los seis programas y el código ya implementa tres.'))
after_h1(B, '2. Metodología', call('Por qué XP', items=['El equipo es chico y el tiempo es corto.', 'Las historias con sus pruebas de aceptación sustituyen a una especificación de requerimientos aparte.',
       'Lo que más cambia son las reglas de cada ejercicio, y XP lo maneja con entregas pequeñas y pruebas automáticas.', 'Los entregables que pide el curso (historias, backlog, sprints) están en este plan con su equivalente en XP.']))
after_h1(B, '3. Arquitectura', call(LP, 'Un monolito modular: una sola aplicación web y una sola base de datos para los seis programas, con un componente aparte para las reglas que cambian cada ejercicio.'))
after_h1(B, '4. Historias', call(LP, f'{len(HU)} historias en cuatro entregas. Cada tarjeta trae título, descripción y origen: el servicio que implementa, la necesidad de la que sale y los documentos oficiales que la justifican. También su prioridad, sus puntos y las pruebas que el cliente revisa para darla por terminada.'))
for e in (1, 2, 3, 4):
    h2 = idx(B, 'h2', f'4.{e} ')
    assert B[h2 + 1]['type'] == 'table'
    cards = []
    for h in [x for x in HU if x['ent'] == e]:
        f, tc = PRI[h['pri']]
        cards.append(dict(kicker=h['id'], title=h['t'], tsize=20, color='1F4D3A' if e == 1 else '2E6B4F',
                          chips=[[f"Prioridad {h['pri'].lower()}", f, tc], [f"{h['pts']} puntos", 'EEF4F0', '1F4D3A'], [f"Iteración {h['it']}", 'EDEFEC', '4A5A50']],
                          body=[f"Como {h['rol']}, quiero {h['quiero']}, para {h['para']}."], bsize=18, listTitle='Pruebas de aceptación', list=h['pa'], foot='Origen. ' + origen_historia(h, SDE, D)))
    B[h2 + 1] = dict(type='cards', cols=2, items=cards)
i = tbl(B, ['Entrega', 'Nombre'])
rows = B[i]['rows']
B[i] = dict(type='cards', cols=4, items=[dict(kicker=f"Entrega {r[0]['t']}", title=r[1]['t'], tsize=19, color='B5651D' if r[0]['t'] == '1' else '1F4D3A',
            chips=[[f"Iteraciones {r[4]['t']}", 'EEF4F0', '1F4D3A'], [f"{r[5]['t']} puntos", 'EEF4F0', '1F4D3A']], body=[r[3]], bsize=17, foot='Módulos: ' + r[2]) for r in rows if r[0].get('t') != 'Total' and r[0].get('t', '').isdigit()])
after_h1(B, '6. Iteraciones', call(LP, 'Tres iteraciones de dos semanas. La primera deja una solicitud recibida de punta a punta; la segunda, el control del expediente; la tercera, los casos particulares de cada programa.'))
json.dump(m, open(S + 'v9/model_mvp2.json', 'w', encoding='utf-8'), ensure_ascii=False)
print('ok', NROL, NPASOS)
