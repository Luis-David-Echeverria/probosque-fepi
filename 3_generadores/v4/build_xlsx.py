import json, sys
sys.path.insert(0, '/tmp/claude-0/-home-claude/aa0af9f1-a4cc-5d58-a059-ef1d15977a9e/scratchpad/shared')
from base import EV, LSTD, SRC, ubic, idkey
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter as L
from openpyxl.formatting.rule import FormulaRule, CellIsRule
M = json.load(open(sys.argv[1], encoding='utf-8'))
HF = Font(name='Arial', bold=True, color='FFFFFF', size=10); BF = Font(name='Arial', size=10); BB = Font(name='Arial', size=10, bold=True); BLUE = Font(name='Arial', size=10, color='0000FF')
FH = PatternFill('solid', start_color='1F4D3A'); th = Side(style='thin', color='B9CBBE'); BD = Border(top=th, bottom=th, left=th, right=th)
WR = Alignment(wrap_text=True, vertical='top')
wb = Workbook(); first = [True]
def sheet(name, headers, rows, widths, bold=(0,)):
    ws = wb.active if first[0] else wb.create_sheet(); first[0] = False; ws.title = name
    ws.append(headers)
    for r in rows: ws.append(r)
    for c in range(1, len(headers) + 1):
        h = ws.cell(row=1, column=c); h.font = HF; h.fill = FH; h.border = BD; h.alignment = Alignment(wrap_text=True, vertical='center')
        ws.column_dimensions[L(c)].width = widths[c - 1]
    for row in ws.iter_rows(min_row=2, max_row=len(rows) + 1):
        for c in row: c.font = BB if (c.column - 1) in bold else BF; c.alignment = WR; c.border = BD
    ws.freeze_panes = 'B2'
    if rows: ws.auto_filter.ref = f'A1:{L(len(headers))}{len(rows) + 1}'
    return ws
nn, nr, nk = len(M['nec']), len(M['req']), len(M['risk'])
ws = sheet('Resumen', ['Elemento', 'Cantidad', 'Hoja'], [
 ['Fuentes', '=COUNTA(Fuentes!A:A)-1', 'Fuentes'], ['Evidencias', '=COUNTA(Evidencia!A:A)-1', 'Evidencia'], ['Pasos de proceso', '=COUNTA(Procesos!A:A)-1', 'Procesos'],
 ['Necesidades', f'=COUNTA(Necesidades!B2:B{nn + 1})', 'Necesidades'], ['Requerimientos', f'=COUNTA(Requerimientos!A2:A{nr + 1})', 'Requerimientos'],
 ['Requerimientos del MVP', f'=COUNTIF(Requerimientos!G2:G{nr + 1},"MVP")', 'Requerimientos'],
 ['Necesidades sin requerimiento', f'=COUNTIF(Trazabilidad!B{nr + 3}:{L(nn + 1)}{nr + 3},0)', 'Trazabilidad'],
 ['Riesgos', f'=COUNTA(Riesgos!A2:A{nk + 1})', 'Riesgos'], ['Riesgos críticos o altos', f'=COUNTIF(Riesgos!G2:G{nk + 1},"Crítico")+COUNTIF(Riesgos!G2:G{nk + 1},"Alto")', 'Riesgos'],
 ['Historias de usuario', '=COUNTA(Backlog!A:A)-1', 'Backlog'], ['Puntos del Sprint 1', '=SUMIF(Backlog!G:G,"MVP, Sprint 1",Backlog!E:E)', 'Backlog'], ['Puntos del Sprint 2', '=SUMIF(Backlog!G:G,"MVP, Sprint 2",Backlog!E:E)', 'Backlog']], [34, 12, 18])
ws.auto_filter.ref = None; ws.freeze_panes = None
sheet('Fuentes', ['Clave', 'Documento', 'Publicación', 'Páginas', 'Archivo', 'Referencia completa', 'URL'], [[f['key'], f['doc'], f['pub'], f['pags'], f['archivo'], f['ref'], f['url']] for f in M['fuentes']], [12, 50, 45, 10, 40, 70, 45])
ws = sheet('Necesidades', ['Rol', 'Identificador', 'Necesidad', 'Prioridad', 'Origen', 'Evidencia (claves)', 'En qué se basa', 'Programas', 'Núm. programas', 'Cobertura (1-3)', 'Impacto (1-3)', 'Suma'],
      [['\n'.join(n['roles']), n['id'], n['necesidad'], '', n['origen'], ', '.join(n['evid']), n['porque'], n['programas'], n['nprog'], '', n['impacto'], ''] for n in M['nec']],
      [38, 13, 50, 10, 70, 35, 70, 30, 10, 11, 11, 8], bold=(1,))
for i in range(2, nn + 2):
    ws.cell(row=i, column=10, value=f'=IF(I{i}>=5,3,IF(I{i}>=3,2,1))'); ws.cell(row=i, column=12, value=f'=J{i}+K{i}')
    ws.cell(row=i, column=4, value=f'=IF(L{i}>=6,"Alta",IF(L{i}=5,"Media","Baja"))'); ws.cell(row=i, column=11).font = BLUE
ws.cell(row=nn + 3, column=3, value='Prioridad = cobertura + impacto. Alta con 6, media con 5, baja con 4 o menos. El impacto (en azul) lo calificó el equipo y se puede cambiar.').font = Font(name='Arial', size=9, italic=True)
sheet('Requerimientos', ['ID', 'Tipo', 'Requerimiento', 'Necesidad que cumple', 'Regla que lo fija', 'Prioridad', 'Etapa', 'Cómo sabemos que se cumple', 'Evidencia (claves)'],
      [[r['id'], r['tipo'], r['texto'], ', '.join(r['ng']), r['regla'], r['prioridad'], r['etapa'], r['acepta'], ', '.join(r['norma'])] for r in M['req']], [9, 6, 60, 14, 50, 10, 10, 50, 28])
ngs = [n['id'] for n in M['nec']]
ws = wb.create_sheet('Trazabilidad'); ws.append(['Requerimiento'] + ngs)
for r in M['req']: ws.append([r['id']] + ['X' if g in r['ng'] else None for g in ngs])
ws.append([]); ws.append(['Requerimientos por necesidad'] + [f'=COUNTIF({L(i + 2)}2:{L(i + 2)}{nr + 1},"X")' for i in range(nn)])
ws.column_dimensions['A'].width = 28
for i in range(nn): ws.column_dimensions[L(i + 2)].width = 7
for row in ws.iter_rows():
    for c in row: c.font = BF; c.alignment = Alignment(horizontal='center', vertical='center'); c.border = BD
for c in ws[1]: c.font = HF; c.fill = FH
for row in ws.iter_rows(min_row=2, max_col=1):
    for c in row: c.font = BB; c.alignment = Alignment(horizontal='left')
ws.conditional_formatting.add(f'B2:{L(nn + 1)}{nr + 1}', CellIsRule(operator='equal', formula=['"X"'], fill=PatternFill('solid', start_color='CFE3D6')))
ws.conditional_formatting.add(f'B{nr + 3}:{L(nn + 1)}{nr + 3}', CellIsRule(operator='equal', formula=['0'], fill=PatternFill('solid', start_color='F4C7C3')))
ws.freeze_panes = 'B2'
ws = sheet('Riesgos', ['ID', 'Riesgo', 'Categoría', 'Probabilidad (1-5)', 'Impacto (1-5)', 'Nivel (P×I)', 'Clasificación', 'Qué haríamos', 'Necesidades', 'Requerimientos', 'De dónde sale'],
      [[r['id'], r['riesgo'], r['categoria'], r['P'], r['I'], '', '', r['accion'], ', '.join(r['ng']), ', '.join(r['rf']), ', '.join(r['evid'])] for r in M['risk']], [7, 65, 14, 12, 11, 10, 13, 55, 16, 20, 30])
for i in range(2, nk + 2):
    ws.cell(row=i, column=6, value=f'=D{i}*E{i}'); ws.cell(row=i, column=7, value=f'=IF(F{i}>=15,"Crítico",IF(F{i}>=10,"Alto",IF(F{i}>=5,"Medio","Bajo")))')
    ws.cell(row=i, column=4).font = BLUE; ws.cell(row=i, column=5).font = BLUE
for t, col in [('Crítico', 'F4C7C3'), ('Alto', 'F9DDB8'), ('Medio', 'FFF2B3'), ('Bajo', 'D9EAD3')]:
    ws.conditional_formatting.add(f'F2:G{nk + 1}', FormulaRule(formula=[f'$G2="{t}"'], fill=PatternFill('solid', start_color=col)))
ws.cell(row=nk + 3, column=2, value='Probabilidad e impacto (en azul) son la calificación del equipo y se pueden cambiar; el nivel se recalcula.').font = Font(name='Arial', size=9, italic=True)
sheet('Backlog', ['ID', 'Historia de usuario', 'Criterios de aceptación', 'Requerimientos', 'Puntos', 'Prioridad', 'Etapa'], [[h['id'], h['historia'], h['criterios'], ', '.join(h['rf']), h['pts'], h['prioridad'], h['etapa']] for h in M['hu']], [8, 65, 60, 18, 8, 10, 14])
sheet('Roles', ['ID', 'Rol', 'Qué hace en los programas', 'Programas', 'Evidencia (claves)', 'Necesidades que tiene'],
      [[r['id'], r['nombre'], r['hace'], r['programas'], ', '.join(r['evid']), ', '.join(n['id'] for n in M['nec'] if any(x.startswith(r['id'] + ' ') for x in n['roles']))] for r in M['roles']], [9, 40, 80, 30, 35, 35])
sheet('Procesos', ['Programa', '#', 'Actividad', 'Responsable', 'Documento o salida', 'Fuente', 'Evidencia (claves)'], [[p['prog'], p['n'], p['act'], p['resp'], p['salida'], p['fuente'], p['evid']] for p in M['procesos']], [10, 5, 70, 32, 30, 42, 26])
rows = []
for k in sorted(EV, key=idkey):
    e = EV[k]
    if k in LSTD: rows.append([k, LSTD[k]['listado'], e['cat'], e['actor'], LSTD[k]['dato'], '', ubic(e), None, None, M['usadas'].get(k, '')])
    else: rows.append([k, SRC.get(e['src'], (e['src'],))[0], e['cat'], e['actor'], e['hecho'], e['cita'], e['numeral'], e['gaceta'], e['pdf'], M['usadas'].get(k, '')])
sheet('Evidencia', ['Clave', 'Fuente', 'Categoría', 'Actor', 'Hecho', 'Texto del documento', 'Numeral o ubicación', 'Pág. Gaceta', 'Pág. PDF', 'Usada en'], rows, [11, 28, 13, 28, 55, 60, 26, 9, 8, 26])
wb.save(sys.argv[2]); print('ok', len(rows))
