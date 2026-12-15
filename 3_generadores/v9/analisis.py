# -*- coding: utf-8 -*-
"""Análisis de necesidades de PROBOSQUE, entrega final (incluye los cambios del 25/11/2026).
Necesidades genéricas redactadas como «Mecanismo para…», desde el lado de PROBOSQUE, con particularidades por programa
y una propuesta de solución por módulos."""
import json, sys, re
import os as _os; S = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))).replace(chr(92), '/') + '/'
sys.path.insert(0, S + 'shared')
from base import EV, LSTD, ubic, check_cite, ids_in, idkey, corto, origen, SRC, ORDER

M4 = json.load(open(S + 'v4/model.json', encoding='utf-8'))
B4 = M4['blocks']; NG = {n['id']: n for n in M4['nec']}
D = json.load(open(S + 'v9/datos.json', encoding='utf-8'))
PROB, PEV, NEC, PART, ETAPAS, USA, MAPN = D['PROB'], D['PEV'], D['NEC'], D['PART'], D['ETAPAS'], D['USA'], D['MAPN']
NECD = {n[0]: n for n in NEC}
NP, NN = len(PROB), len(NEC)

def P(t, **k): return dict(type='p', t=t, **k)
def H1(t, brk=True): return dict(type='h1', t=t, brk=brk)
def H2(t): return dict(type='h2', t=t)
def T(widths, header, rows, **o): return dict(type='table', widths=widths, header=header, rows=rows, opts=o)
def b(t, **k): return dict(t=t, bold=True, **k)

# ------------------------------------------------------------------ documento
blocks = []; add = blocks.append
add(H2('Lo que encontramos'))
add(dict(B4[1]))
add(dict(type='pagebreak')); add(dict(type='toc'))

add(H1('1. Cómo trabajamos'))
add(P('Leímos completos los documentos oficiales y sacamos cada regla que dice quién hace qué, con la frase textual, el numeral y la página de la Gaceta. Después cotejamos cada frase contra su fuente. Un programa la busca en el PDF, y las que no salen idénticas al extraer el texto, casi todas de tablas, las revisamos leyendo la página. El resultado de cada clave está en la hoja Cotejo de la Matriz de trazabilidad.'))
add(P('Con esa base seguimos cinco pasos. Identificamos los roles que nombran los documentos. Reconstruimos cómo se hace hoy cada trámite, paso por paso. De ahí sacamos los problemas: lo que hoy se resuelve a mano, se repite o depende de avisos y plazos que nadie controla. Escribimos las necesidades como los mecanismos que PROBOSQUE y los demás actores necesitan para atender esos problemas. Al final agrupamos las necesidades en los módulos de la propuesta de solución.'))
add(T([2280] * 6, ['Fuente', 'Evidencia', 'Proceso actual', 'Problema', 'Necesidad', 'Módulo'], [[
 'Reglas de Operación, convocatorias, Manual General de Organización, formatos y listados oficiales', 'Frase textual con numeral y página, por ejemplo PSAH-110',
 'Quién hace cada paso hoy, según las reglas (sección 4)', f'Qué se complica, a quién afecta y cómo se resolvería (P-01 a P-{NP:02d})', f'El mecanismo que se necesita para resolverlo (NEC-01 a NEC-{NN:02d})', 'Dónde queda en la propuesta (M1 a M7 y base común)']], zebra=False))
add(P('Para seguir el rastro de cualquier cosa: cada módulo dice qué necesidades cubre, cada necesidad dice qué problema atiende y de qué numerales sale, cada problema dice en qué evidencias se basa, y cada clave de evidencia tiene en el Anexo A su frase textual y su página.'))
add(H2('1.1 Claves que usamos'))
t9 = json.loads(json.dumps(B4[9])); t9['rows'] = [r for r in t9['rows'] if not (r[0]['t'].startswith('ROL, NG') or r[0]['t'].startswith('MEC'))]
t9['rows'] += [[b('OBS'), 'Observaciones nuestras con cita', 'OBS-001: la tabla de puntaje de PSAHEM pasa del criterio 9 al 12'],
               [b('ROL, P, NEC, M'), 'Rol, problema, necesidad y módulo de la propuesta', f"{MAPN['NEC-11']}, el dictamen jurídico, queda en el módulo M3"]]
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
for x in blocks:   # formato de Guardabosques, que no estaba en la matriz de fuentes original
    if x.get('type') == 'table' and x['header'][:2] == ['Clave', 'Documento'] and any(r[0]['t'] == 'F501B' for r in x['rows']):
        i = next(i for i, r in enumerate(x['rows']) if r[0]['t'] == 'F501B')
        x['rows'].insert(i + 1, [b('FPEG'), 'Formato «Solicitud Única (Programa Estatal de Guardabosques)» (versión 1)', 'Registro Estatal de Trámites y Servicios, formato en PDF, revisión de noviembre de 2025', '2 hojas'])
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
add(P('El eje es PROBOSQUE. La mayoría de los mecanismos los ocupan sus áreas: la Delegación recibe y verifica, el área responsable dictamina y formaliza, la Unidad Jurídica dictamina lo legal, la Dirección de Administración paga. Las personas solicitantes y beneficiarias reciben lo que esas áreas emiten. Lo que ellas hacen directamente es presentar su solicitud, adjuntar sus documentos, comprobar sus actividades y confirmar lo que reciben. En Guardabosques, además, el núcleo agrario propone a su guardabosque y lo ratifica cada año.'))
add(P('Los seis programas siguen casi el mismo trámite, así que las necesidades son comunes y la columna de programas dice en cuáles aplica. Lo que cambia de un programa a otro (plazos, porcentajes de pago, formatos, quién interviene) está en la sección 6.2.'))
add(H2('6.1 Necesidades comunes'))
W = [850, 1600, 2550, 3800, 1250, 1000, 2630]; HD = ['ID', 'Actor', 'Necesidad', 'Descripción procedimental', 'Programas', 'Problema', 'Origen / documento que lo justifica']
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
add(P(f"Lo que cambia por programa no se programa aparte. Se configura en el módulo de convocatorias cada ejercicio ({MAPN['NEC-02']}), y cada módulo lo aplica cuando trabaja con una solicitud de ese programa. Las particularidades de la sección 6.2 son justo lo que esa configuración tiene que permitir. El detalle de cada módulo está en el documento Propuesta de solución."))
add(T([700, 2100, 5200, 2600, 3080], ['Clave', 'Módulo', 'Qué hace', 'Necesidades que cubre', 'Quién lo usa'],
      [[b(m[0]), b(m[1]), m[2], ', '.join(n[0] for n in NEC if n[1] == m[0]),
        USA[m[0]]] for m in ETAPAS]))
add(P(f'Las {NN} necesidades quedan en algún módulo y ninguna en dos. La base común no ofrece un servicio propio: agrupa el control de acceso y de datos personales, que son funciones de todos los módulos, y el registro de quejas.'))

# referencias y anexo
add(H1('8. Referencias'))
for i in range(98, 132):
    add(dict(B4[i]))
    if 'FO-PB-501BSolicitudUnica' in B4[i].get('t', ''): add(dict(B4[i], key='FPEG', t='Protectora de Bosques del Estado de México (PROBOSQUE). Formato «Solicitud Única (Programa Estatal de Guardabosques)» (versión 1). Registro Estatal de Trámites y Servicios del Gobierno del Estado de México, revisión de noviembre de 2025, 2 hojas. Archivo: Formato_Solicitud_Unica_PEG_2026.pdf.'))
text = json.dumps(blocks, ensure_ascii=False)
ids = sorted(set(ids_in(text)), key=idkey)
miss = [i for i in ids if i not in EV]; LECT = json.load(open(S + 'v9/cotejo_lectura.json', encoding='utf-8'))['claves']
bad = [i for i in ids if i in EV and not check_cite(i) and i not in LECT]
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
  'Este documento analiza quién hace cada cosa en los seis programas de apoyo de la Protectora de Bosques del Estado de México (PROBOSQUE), qué problemas tiene hoy cada trámite, qué mecanismos se necesitan para resolverlos y cómo se agrupan en los módulos de un sistema. Es el primero de tres documentos: le siguen la Propuesta de solución y el Plan del MVP.',
  M4['portada'][2],
  'El análisis es documental. Todo sale de las Reglas de Operación y convocatorias de 2026, el Manual General de Organización, los formatos de Solicitud Única y los listados de resultados que publica PROBOSQUE. Cuando un documento no dice algo lo señalamos en vez de suponerlo.'],
 blocks=blocks)
OUT = sys.argv[1] if len(sys.argv) > 1 else S + 'v9/model_an.json'
json.dump(model, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
json.dump(dict(prob=[dict(id=p[0], problema=p[2], actor=p[3], solucion=p[4], origen=origen(PEV[p[0]])) for p in PROB],
               nec=[dict(id=n[0], modulo=n[1], actor=n[2], necesidad=n[3], desc=n[4], programas=n[5], prob=n[6], origen=origen(n[7]), evid=n[7]) for n in NEC],
               part=[dict(prog=k, nec=r[0], texto=r[1], origen=origen(r[2]), evid=r[2]) for k, v in PART.items() for r in v],
               mod=[dict(id=m[0], nombre=m[1], hace=m[2], nec=[n[0] for n in NEC if n[1] == m[0]]) for m in ETAPAS]),
          open(OUT.replace('.json', '_data.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print('necesidades', len(NEC), '| particularidades', sum(len(v) for v in PART.values()), '| problemas', len(PROB), '| evidencias citadas', len(ids), '| inexistentes', miss, '| cita no encontrada', bad)
print('problemas sin necesidad:', [p[0] for p in PROB if not por_prob(p[0])])
print('necesidades que no empiezan con Mecanismo:', [n[0] for n in NEC if not n[3].startswith('Mecanismo')])
print('restos:', sorted(set(re.findall(r'NG-\d+|RF-\d+|RNF-\d+|HU-\d+|\bR-\d\d\b|MVP|sprint', text))))
