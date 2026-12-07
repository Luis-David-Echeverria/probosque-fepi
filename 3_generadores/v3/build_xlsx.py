import json, sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from openpyxl.formatting.rule import FormulaRule, CellIsRule
M = json.load(open(sys.argv[1], encoding='utf-8'))
HF = Font(name='Arial', bold=True, color='FFFFFF', size=10); BF = Font(name='Arial', size=10); BB = Font(name='Arial', size=10, bold=True)
FH = PatternFill('solid', start_color='1F4D3A'); th = Side(style='thin', color='B9CBBE'); BD = Border(top=th, bottom=th, left=th, right=th)
WR = Alignment(wrap_text=True, vertical='top')
wb = Workbook(); first = [True]
def sheet(name, headers, rows, widths):
    ws = wb.active if first[0] else wb.create_sheet(); first[0] = False; ws.title = name
    ws.append(headers)
    for r in rows: ws.append(r)
    for c in range(1, len(headers) + 1):
        h = ws.cell(row=1, column=c); h.font = HF; h.fill = FH; h.border = BD; h.alignment = Alignment(wrap_text=True, vertical='center')
        ws.column_dimensions[get_column_letter(c)].width = widths[c - 1]
    for row in ws.iter_rows(min_row=2):
        for c in row: c.font = BB if c.column == 1 else BF; c.alignment = WR; c.border = BD
    ws.freeze_panes = 'B2'; return ws
def txt(c): return c['t'] if isinstance(c, dict) else c
sheet('Necesidades', ['Rol', 'Identificador', 'Necesidad', 'Prioridad', 'Origen', 'Evidencia (claves)'], [[n['rol'], n['id'], n['necesidad'], n['prioridad'], n['origen'], ', '.join(n['evid'])] for n in M['nec']], [34, 13, 55, 10, 80, 40])
sheet('Requerimientos', ['ID', 'Requerimiento', 'Necesidad que cumple', 'Regla o formato (evidencia)', 'Prioridad', 'Cómo sabemos que se cumple'],
      [[r['id'], r['texto'], ', '.join(r['n']), r['regla'], r['prioridad'], r['acepta']] for r in M['rf']], [9, 60, 14, 30, 10, 55])
ns = [n['id'] for n in M['nec']]
ws = sheet('Trazabilidad', ['Requerimiento'] + ns, [[r['id']] + ['X' if n in r['n'] else '' for n in ns] for r in M['rf']], [18] + [9] * len(ns))
n = len(M['rf'])
ws.append(['Requerimientos por necesidad'] + [f'=COUNTIF({get_column_letter(i + 2)}2:{get_column_letter(i + 2)}{n + 1},"X")' for i in range(len(ns))])
for c in ws[n + 2]: c.font = BB; c.border = BD
ws.column_dimensions['A'].width = 30
for row in ws.iter_rows(min_row=2, min_col=2):
    for c in row: c.alignment = Alignment(horizontal='center')
ws.conditional_formatting.add(f'B2:{get_column_letter(len(ns) + 1)}{n + 1}', CellIsRule(operator='equal', formula=['"X"'], fill=PatternFill('solid', start_color='CFE3D6')))
ws = sheet('Riesgos', ['ID', 'Riesgo', 'Probabilidad (1-3)', 'Impacto (1-3)', 'Nivel (P×I)', 'Clasificación', 'Qué vamos a hacer', 'De dónde sale'], [], [7, 70, 13, 11, 10, 13, 60, 22])
for i, r in enumerate(M['riesgos'], start=2):
    vals = [r['id'], r['riesgo'], r['P'], r['I'], f'=C{i}*D{i}', f'=IF(E{i}>=6,"Alto",IF(E{i}>=3,"Medio","Bajo"))', r['accion'], r['origen']]
    for j, v in enumerate(vals, start=1):
        c = ws.cell(row=i, column=j, value=v); c.font = BB if j == 1 else BF; c.alignment = WR; c.border = BD
    for j in (3, 4): ws.cell(row=i, column=j).font = Font(name='Arial', size=10, color='0000FF')
last = len(M['riesgos']) + 1
for t, col in [('Alto', 'F4C7C3'), ('Medio', 'FFF2B3'), ('Bajo', 'D9EAD3')]:
    ws.conditional_formatting.add(f'E2:F{last}', FormulaRule(formula=[f'$F2="{t}"'], fill=PatternFill('solid', start_color=col)))
ws.cell(row=last + 2, column=2, value='Probabilidad e impacto (en azul) son la calificación del equipo y se pueden cambiar; el nivel se recalcula.').font = Font(name='Arial', size=9, italic=True)
ws = sheet('Backlog', ['ID', 'Historia', 'Criterios de aceptación', 'Requerimiento', 'Puntos', 'Sprint'],
      [[h['id'], h['historia'], h['criterios'], ', '.join(h['rf']), h['pts'], h['sprint']] for h in M['hu']], [8, 70, 60, 16, 8, 10])
r0 = len(M['hu']) + 3
for k, s in enumerate(['Sprint 1', 'Sprint 2']):
    ws.cell(row=r0 + k, column=2, value=f'Puntos {s}').font = BB
    ws.cell(row=r0 + k, column=5, value=f'=SUMIF(F2:F{r0 - 2},"{s}",E2:E{r0 - 2})').font = BB
sheet('Evidencia', ['Clave', 'Fuente', 'Texto del documento o dato', 'Dónde está'], [[e['id'], e['grupo'], e['texto'], e['ubic']] for e in M['anexo']], [11, 34, 90, 45])
wb.save(sys.argv[2]); print('ok')
