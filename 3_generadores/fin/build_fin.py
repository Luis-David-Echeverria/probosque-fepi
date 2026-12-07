# -*- coding: utf-8 -*-
"""Presupuestos y evaluación financiera del proyecto (fases 4 y 5 del temario). Todo con fórmulas sobre la hoja Supuestos."""
import json, sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter as L

REF = {r['concepto']: r for r in json.load(open('/tmp/claude-0/-home-claude/aa0af9f1-a4cc-5d58-a059-ef1d15977a9e/scratchpad/fin/referencias.json', encoding='utf-8'))}
def ref(prefix): return next(v for k, v in REF.items() if k.startswith(prefix))
F = Font(name='Arial', size=10); FB = Font(name='Arial', size=10, bold=True); FI = Font(name='Arial', size=10, color='0000FF'); FH = Font(name='Arial', size=10, bold=True, color='FFFFFF')
FT = Font(name='Arial', size=14, bold=True, color='1F4D3A'); FN = Font(name='Arial', size=9, italic=True, color='555555')
HFILL = PatternFill('solid', start_color='1F4D3A'); SUB = PatternFill('solid', start_color='E6EFE9'); TOT = PatternFill('solid', start_color='CFE3D6')
th = Side(style='thin', color='B9CBBE'); BD = Border(top=th, bottom=th, left=th, right=th)
MX = '$#,##0;($#,##0);"-"'; PC = '0.0%'; WR = Alignment(wrap_text=True, vertical='top')
wb = Workbook()

def head(ws, title, note=None):
    ws['A1'] = title; ws['A1'].font = FT
    if note: ws['A2'] = note; ws['A2'].font = FN
def hrow(ws, r, labels):
    for j, t in enumerate(labels, 1):
        c = ws.cell(row=r, column=j, value=t); c.font = FH; c.fill = HFILL; c.border = BD; c.alignment = Alignment(wrap_text=True, vertical='center', horizontal='center' if j > 1 else 'left')
def put(ws, r, c, v, fmt=None, font=F, fill=None):
    x = ws.cell(row=r, column=c, value=v); x.font = font; x.border = BD
    if fmt: x.number_format = fmt
    if fill: x.fill = fill
    return x

# ============ Supuestos
ws = wb.active; ws.title = 'Supuestos'
head(ws, 'Supuestos del proyecto', 'Los valores en azul se pueden cambiar y todo lo demás se recalcula. Cada uno dice si es un dato con fuente o un supuesto del equipo.')
hrow(ws, 4, ['Concepto', 'Valor', 'Unidad', 'Tipo', 'Fuente o nota'])
P = {}; r = 5
def sec(t):
    global r
    for c in range(1, 6): put(ws, r, c, t if c == 1 else None, font=FB, fill=SUB)
    r += 1
def par(key, label, val, unit, tipo, nota, fmt=None):
    global r
    put(ws, r, 1, label); put(ws, r, 2, val, fmt, FI); put(ws, r, 3, unit); put(ws, r, 4, tipo); c = put(ws, r, 5, nota); c.alignment = WR
    P[key] = f"Supuestos!$B${r}"; r += 1
jl, jd, iq = ref('Sueldo mensual - Líder'), ref('Sueldo mensual - Desarrollador web'), ref('Sueldo mensual - Tester')
lap, vps, fix = ref('Laptop'), ref('Servidor en la nube 2 vCPU / 4 GB RAM - DigitalOcean'), ref('Tipo de cambio FIX')
dom, inf, isr, cet = ref('Dominio .com.mx'), ref('Inflación'), ref('Tasa del ISR'), ref('CETES a 364')
sec('Desarrollo del MVP')
par('meses', 'Duración del desarrollo', 3, 'meses', 'Supuesto', 'Doce semanas: análisis y diseño, prototipo, dos sprints, pruebas y puesta en marcha (cronograma del reporte técnico).')
par('s_lider', 'Sueldo de líder de proyecto', 24898, 'pesos al mes', 'Dato', f"{jl['fuente']}, promedio de vacantes, {jl['fecha_dato'][:7]}. {jl['url']}", MX)
par('s_dev', 'Sueldo de desarrollador web', 20486, 'pesos al mes', 'Dato', f"{jd['fuente']}, promedio de vacantes, {jd['fecha_dato'][:10]}. {jd['url']}", MX)
par('s_qa', 'Sueldo de tester (QA)', 19334, 'pesos al mes', 'Dato', f"{iq['fuente']}, promedio de sueldos publicados, {iq['fecha_dato']}. {iq['url']}", MX)
par('n_dev', 'Desarrolladores', 2, 'personas', 'Supuesto', 'Equipo mínimo para dos sprints de dos semanas.')
par('d_qa', 'Dedicación del tester', 0.5, 'del tiempo', 'Supuesto', 'Medio tiempo durante el desarrollo.', PC)
par('laptop', 'Laptop para desarrollo', 23909, 'pesos', 'Dato', f"{lap['fuente']}, HP ProBook 4 de 16 pulgadas, consultado el 10/11/2026. {lap['url']}", MX)
par('n_lap', 'Laptops', 3, 'piezas', 'Supuesto', 'Una para el líder y una por desarrollador.')
sec('Operación')
par('vps', 'Servidor en la nube (2 vCPU, 4 GB)', 24, 'dólares al mes', 'Dato', f"{vps['fuente']}, consultado el 10/11/2026. {vps['url']}", '0.00')
par('fix', 'Tipo de cambio FIX', 18.6678, 'pesos por dólar', 'Dato', f"Banco de México, FIX del 10/11/2026. {fix['url']}", '0.0000')
par('dominio', 'Dominio .com.mx', 249, 'pesos al año', 'Dato', f"{dom['fuente']}, registro por un año, IVA incluido. {dom['url']}", MX)
par('m_dev', 'Desarrollador para mantenimiento', 0.15, 'del tiempo', 'Supuesto', 'Actualizar cada enero requisitos y fechas de la convocatoria y corregir fallas.', PC)
par('m_lider', 'Líder para seguimiento', 0.05, 'del tiempo', 'Supuesto', 'Atención al cliente y coordinación de cambios.', PC)
par('g_admin', 'Gastos de administración', 2000, 'pesos al mes', 'Supuesto', 'Contabilidad, facturación y papelería.', MX)
par('g_venta', 'Gastos de venta', 500, 'pesos al mes', 'Supuesto', 'Traslados y presentaciones con el cliente.', MX)
par('imprev', 'Imprevistos', 0.05, 'de los egresos', 'Supuesto', 'Reserva para otros gastos.', PC)
par('ct', 'Capital de trabajo', 2, 'meses de egresos', 'Supuesto', 'Para operar mientras llega el primer pago.')
sec('Ingresos')
par('margen', 'Margen sobre el costo de desarrollo', 0.6, 'del costo', 'Supuesto', 'El precio de venta e implantación es el costo de desarrollo más este margen, antes de IVA.', PC)
par('poliza', 'Póliza anual de soporte y actualización', 180000, 'pesos al año', 'Supuesto', 'Incluye hospedaje, soporte y la actualización anual de reglas. Antes de IVA.', MX)
sec('Financieros')
par('infl', 'Inflación anual', 0.0375, 'anual', 'Dato', f"INPC de octubre de 2026 (INEGI), tomado de {inf['fuente'].split(',')[0]}. {inf['url']}", '0.00%')
par('isr', 'ISR de personas morales', 0.30, 'de la utilidad', 'Dato', f"Ley del Impuesto sobre la Renta, artículo 9. {isr['url']}", PC)
par('dep', 'Depreciación del equipo de cómputo', 0.30, 'anual', 'Dato', f"Ley del Impuesto sobre la Renta, artículo 34, fracción VII. {isr['url']}", PC)
par('amort', 'Amortización del desarrollo', 0.20, 'anual', 'Supuesto', 'En línea recta a cinco años, que es el horizonte de evaluación.', PC)
par('premio', 'Premio al riesgo', 0.12, 'anual', 'Supuesto', 'Lo que el equipo pide ganar por encima de la inflación. La TREMA se calcula como inflación + premio + inflación × premio (Baca Urbina).', PC)
par('cetes', 'CETES a 364 días (referencia)', 0.0695, 'anual', 'Dato', f"Banco de México, colocación del 12/11/2026. Sirve para comparar la TIR con una inversión sin riesgo. {cet['url']}", '0.00%')
par('fin', 'Parte de la inversión con crédito', 0, 'de la inversión', 'Supuesto', 'Toda la inversión es propia, así que no hay gastos financieros. Si se cambia, se calculan intereses con la tasa de abajo.', PC)
par('tasa', 'Tasa del crédito', 0.18, 'anual', 'Supuesto', 'Solo aplica si hay crédito.', PC)
for c, w in zip('ABCDE', (42, 14, 18, 11, 95)): ws.column_dimensions[c].width = w
ws.freeze_panes = 'A5'
p = lambda k: P[k]

# ============ Inversión (4.1)
wi = wb.create_sheet('Inversión')
head(wi, 'Presupuesto de inversión', 'Año 0. Es lo que hay que poner antes de cobrar el primer peso.')
hrow(wi, 4, ['Concepto', 'Cantidad', 'Costo unitario', 'Importe', 'Nota'])
rows = [
 ('sec', 'Inversión fija'),
 ('equipo', 'Equipo de cómputo', f"={p('n_lap')}", f"={p('laptop')}", 'Laptops para el equipo de desarrollo.'),
 ('sec', 'Inversión diferida: desarrollo del MVP'),
 ('lider', 'Líder de proyecto', f"={p('meses')}", f"={p('s_lider')}", 'Meses por sueldo mensual.'),
 ('devs', 'Desarrolladores', f"={p('n_dev')}*{p('meses')}", f"={p('s_dev')}", 'Personas por meses por sueldo mensual.'),
 ('qa', 'Tester', f"={p('d_qa')}*{p('meses')}", f"={p('s_qa')}", 'Dedicación por meses por sueldo mensual.'),
 ('host0', 'Servidor durante el desarrollo', f"={p('meses')}", f"={p('vps')}*{p('fix')}", 'Meses por costo mensual en pesos.'),
 ('dom0', 'Dominio', 1, f"={p('dominio')}", 'Primer año.'),
]
r = 5; I = {}
for row in rows:
    if row[0] == 'sec':
        for c in range(1, 6): put(wi, r, c, row[1] if c == 1 else None, font=FB, fill=SUB)
    else:
        k, lab, q, cu, nota = row
        put(wi, r, 1, lab); put(wi, r, 2, q, '0.0'); put(wi, r, 3, cu, MX); put(wi, r, 4, f'=B{r}*C{r}', MX); put(wi, r, 5, nota)
        I[k] = f'Inversión!$D${r}'
    r += 1
def tot(ws_, r_, label, formula, key=None, store=None, fill=TOT):
    put(ws_, r_, 1, label, font=FB, fill=fill); put(ws_, r_, 2, None, fill=fill); put(ws_, r_, 3, None, fill=fill); put(ws_, r_, 4, formula, MX, FB, fill); put(ws_, r_, 5, None, fill=fill)
    if key: store[key] = f"{ws_.title}!$D${r_}"
tot(wi, r, 'Inversión fija', f"={I['equipo'].split('!')[1]}", 'fija', I, SUB); r += 1
tot(wi, r, 'Costo de desarrollo (sueldos)', f"={I['lider'].split('!')[1]}+{I['devs'].split('!')[1]}+{I['qa'].split('!')[1]}", 'desarrollo', I, SUB); r += 1
tot(wi, r, 'Inversión diferida', f"={I['desarrollo'].split('!')[1]}+{I['host0'].split('!')[1]}+{I['dom0'].split('!')[1]}", 'diferida', I, SUB); r += 1
r_ct = r; r += 1   # capital de trabajo: se llena después (depende de Egresos)
tot(wi, r, 'Inversión total', f"={I['fija'].split('!')[1]}+{I['diferida'].split('!')[1]}+$D${r_ct}", 'total', I); r += 2
put(wi, r, 1, 'Inversión propia'); put(wi, r, 4, f"={I['total'].split('!')[1]}*(1-{p('fin')})", MX); I['propia'] = f'Inversión!$D${r}'; r += 1
put(wi, r, 1, 'Inversión financiada'); put(wi, r, 4, f"={I['total'].split('!')[1]}*{p('fin')}", MX); I['deuda'] = f'Inversión!$D${r}'
for c, w in zip('ABCDE', (44, 12, 16, 16, 60)): wi.column_dimensions[c].width = w

# ============ Egresos (4.2)
we = wb.create_sheet('Egresos')
head(we, 'Presupuesto de egresos', 'Años 1 a 5. Del año 2 en adelante cada concepto sube con la inflación. El costo de desarrollo del año 0 está en la hoja Inversión.')
YC = ['B', 'C', 'D', 'E', 'F']
hrow(we, 4, ['Concepto'] + [f'Año {i}' for i in range(1, 6)] + ['Cómo se calcula'])
E = {}; r = 5
def erow(key, label, f1, nota, grow=True, bold=False, fill=None, formula_all=None):
    global r
    put(we, r, 1, label, font=FB if bold else F, fill=fill)
    for k, col in enumerate(YC):
        if formula_all: f = formula_all(col)
        elif k == 0: f = f1
        else: f = f'={YC[k - 1]}{r}*(1+{p("infl")})' if grow else f1
        put(we, r, k + 2, f, MX, FB if bold else F, fill)
    put(we, r, 7, nota, fill=fill); E[key] = r; r += 1
def esec(t):
    global r
    for c in range(1, 8): put(we, r, c, t if c == 1 else None, font=FB, fill=SUB)
    r += 1
esec('Costos de operación')
erow('host', 'Servidor en la nube', f"=12*{p('vps')}*{p('fix')}", 'Doce meses por costo mensual en pesos.')
erow('dom', 'Dominio', f"={p('dominio')}", 'Renovación anual.')
erow('mdev', 'Desarrollador para mantenimiento', f"=12*{p('s_dev')}*{p('m_dev')}", 'Sueldo anual por la parte de su tiempo.')
erow('mlid', 'Líder para seguimiento', f"=12*{p('s_lider')}*{p('m_lider')}", 'Sueldo anual por la parte de su tiempo.')
erow('cop', 'Total de costos de operación', None, None, bold=True, fill=SUB, formula_all=lambda c: f"=SUM({c}{E['host']}:{c}{E['mlid']})")
esec('Gastos')
erow('venta', 'Gastos de venta', f"=12*{p('g_venta')}", 'Doce meses.')
erow('admin', 'Gastos de administración', f"=12*{p('g_admin')}", 'Doce meses.')
erow('finan', 'Gastos financieros', None, 'Intereses del crédito. Es cero porque toda la inversión es propia.', formula_all=lambda c: f"={I['deuda']}*{p('tasa')}")
erow('otros', 'Otros gastos (imprevistos)', None, 'Porcentaje sobre costos de operación, venta y administración.', formula_all=lambda c: f"=({c}{E['cop']}+{c}{E['venta']}+{c}{E['admin']})*{p('imprev')}")
erow('total', 'Total de egresos', None, None, bold=True, fill=TOT, formula_all=lambda c: f"={c}{E['cop']}+{c}{E['venta']}+{c}{E['admin']}+{c}{E['finan']}+{c}{E['otros']}")
for c, w in zip('ABCDEFG', (40, 14, 14, 14, 14, 14, 62)): we.column_dimensions[c].width = w
# capital de trabajo en Inversión
put(wi, r_ct, 1, 'Capital de trabajo', font=FB, fill=SUB); put(wi, r_ct, 2, f"={p('ct')}", '0.0', fill=SUB); put(wi, r_ct, 3, f"=(Egresos!$B${E['cop']}+Egresos!$B${E['venta']}+Egresos!$B${E['admin']}+Egresos!$B${E['otros']})/12", MX, fill=SUB)
put(wi, r_ct, 4, f'=B{r_ct}*C{r_ct}', MX, FB, SUB); put(wi, r_ct, 5, 'Meses de egresos del año 1, sin gastos financieros.', fill=SUB); I['ct'] = f'Inversión!$D${r_ct}'

# ============ Ingresos (4.3)
wg = wb.create_sheet('Ingresos')
head(wg, 'Presupuesto de ingresos', 'Años 1 a 5, antes de IVA. Hay un solo cliente: PROBOSQUE.')
hrow(wg, 4, ['Concepto'] + [f'Año {i}' for i in range(1, 6)] + ['Cómo se calcula'])
put(wg, 5, 1, 'Venta e implantación del sistema'); put(wg, 5, 2, f"={I['desarrollo']}*(1+{p('margen')})", MX)
for col in YC[1:]: put(wg, 5, YC.index(col) + 2, 0, MX)
put(wg, 5, 7, 'Costo de desarrollo más el margen. Se cobra una vez, al entregar.')
put(wg, 6, 1, 'Póliza de soporte y actualización'); put(wg, 6, 2, f"={p('poliza')}", MX)
for k, col in enumerate(YC[1:], 1): put(wg, 6, k + 2, f'={YC[k - 1]}6*(1+{p("infl")})', MX)
put(wg, 6, 7, 'Se cobra cada año y sube con la inflación.')
put(wg, 7, 1, 'Total de ingresos', font=FB, fill=TOT)
for k, col in enumerate(YC): put(wg, 7, k + 2, f'={col}5+{col}6', MX, FB, TOT)
put(wg, 7, 7, None, fill=TOT)
for c, w in zip('ABCDEFG', (40, 14, 14, 14, 14, 14, 62)): wg.column_dimensions[c].width = w

# ============ Estado de resultados (5.1)
wr = wb.create_sheet('Estado de resultados')
head(wr, 'Estado de resultados proforma', 'Años 1 a 5.')
hrow(wr, 4, ['Concepto'] + [f'Año {i}' for i in range(1, 6)])
R = {}; r = 5
def rrow(key, label, fn, bold=False, fill=None, fmt=MX):
    global r
    put(wr, r, 1, label, font=FB if bold else F, fill=fill)
    for k, col in enumerate(YC): put(wr, r, k + 2, fn(col, k), fmt, FB if bold else F, fill)
    R[key] = r; r += 1
rrow('ing', 'Ingresos', lambda c, k: f'=Ingresos!{c}7')
rrow('cop', 'Costos de operación', lambda c, k: f"=Egresos!{c}{E['cop']}")
rrow('ub', 'Utilidad bruta', lambda c, k: f"={c}{R['ing']}-{c}{R['cop']}", True, SUB)
rrow('venta', 'Gastos de venta', lambda c, k: f"=Egresos!{c}{E['venta']}")
rrow('admin', 'Gastos de administración', lambda c, k: f"=Egresos!{c}{E['admin']}")
rrow('otros', 'Otros gastos', lambda c, k: f"=Egresos!{c}{E['otros']}")
rrow('depe', 'Depreciación del equipo', lambda c, k: f"=MIN({I['fija']}*{p('dep')},{I['fija']}-" + (f"SUM($B{r}:{YC[k - 1]}{r})" if k else '0') + ')')
rrow('amor', 'Amortización del desarrollo', lambda c, k: f"=MIN({I['diferida']}*{p('amort')},{I['diferida']}-" + (f"SUM($B{r}:{YC[k - 1]}{r})" if k else '0') + ')')
rrow('uo', 'Utilidad de operación', lambda c, k: f"={c}{R['ub']}-{c}{R['venta']}-{c}{R['admin']}-{c}{R['otros']}-{c}{R['depe']}-{c}{R['amor']}", True, SUB)
rrow('finan', 'Gastos financieros', lambda c, k: f"=Egresos!{c}{E['finan']}")
rrow('uai', 'Utilidad antes de impuestos', lambda c, k: f"={c}{R['uo']}-{c}{R['finan']}", True, SUB)
rrow('isr', 'ISR', lambda c, k: f"=MAX(0,{c}{R['uai']})*{p('isr')}")
rrow('un', 'Utilidad neta', lambda c, k: f"={c}{R['uai']}-{c}{R['isr']}", True, TOT)
rrow('mar', 'Margen neto', lambda c, k: f"={c}{R['un']}/{c}{R['ing']}", fmt=PC)
wr.column_dimensions['A'].width = 40
for c in YC: wr.column_dimensions[c].width = 15

# ============ Flujos (5.2)
wf = wb.create_sheet('Flujos')
head(wf, 'Flujos netos de efectivo', 'Año 0 a 5. El flujo de cada año es la utilidad neta más la depreciación y la amortización, que no son salidas de dinero.')
FCc = ['B', 'C', 'D', 'E', 'F', 'G']
hrow(wf, 4, ['Concepto'] + [f'Año {i}' for i in range(0, 6)])
FL = {}; r = 5
def frow(key, label, fn, bold=False, fill=None):
    global r
    put(wf, r, 1, label, font=FB if bold else F, fill=fill)
    for k, col in enumerate(FCc): put(wf, r, k + 2, fn(col, k), MX, FB if bold else F, fill)
    FL[key] = r; r += 1
ER = "'Estado de resultados'"
frow('un', 'Utilidad neta', lambda c, k: 0 if k == 0 else f"={ER}!{YC[k - 1]}{R['un']}")
frow('dep', 'Depreciación y amortización', lambda c, k: 0 if k == 0 else f"={ER}!{YC[k - 1]}{R['depe']}+{ER}!{YC[k - 1]}{R['amor']}")
frow('inv', 'Inversión', lambda c, k: f"=-{I['total']}" if k == 0 else 0)
frow('rct', 'Recuperación del capital de trabajo', lambda c, k: f"={I['ct']}" if k == 5 else 0)
frow('fne', 'Flujo neto de efectivo', lambda c, k: f"=SUM({c}{FL['un']}:{c}{FL['rct']})", True, TOT)
frow('acu', 'Flujo acumulado', lambda c, k: f"={c}{FL['fne']}" if k == 0 else f"={FCc[k - 1]}{r}+{c}{FL['fne']}")
frow('des', 'Flujo descontado con la TREMA', lambda c, k: f"={c}{FL['fne']}/(1+Indicadores!$B$5)^{k}")
wf.column_dimensions['A'].width = 40
for c in FCc: wf.column_dimensions[c].width = 15

# ============ Indicadores (5.3)
wk = wb.create_sheet('Indicadores')
head(wk, 'Indicadores financieros', 'Con un horizonte de cinco años.')
hrow(wk, 4, ['Indicador', 'Valor', 'Cómo se lee'])
fne = f"Flujos!$B${FL['fne']}:$G${FL['fne']}"
ind = [
 ('TREMA (tasa mínima aceptable)', f"={p('infl')}+{p('premio')}+{p('infl')}*{p('premio')}", '0.00%', 'Lo mínimo que debe rendir el proyecto para que valga la pena: inflación más premio al riesgo.'),
 ('Valor presente neto (VPN)', f"=NPV(B5,Flujos!$C${FL['fne']}:$G${FL['fne']})+Flujos!$B${FL['fne']}", MX, 'Si es mayor que cero, el proyecto deja más que la TREMA.'),
 ('Tasa interna de retorno (TIR)', f"=IRR({fne})", '0.0%', 'Se compara con la TREMA. Si es mayor, se acepta.'),
 ('Retorno de la inversión (ROI)', f"=SUM({ER}!$B${R['un']}:$F${R['un']})/{I['total']}", '0.0%', 'Utilidad neta de los cinco años entre la inversión total.'),
 ('Relación costo-beneficio', f"=NPV(B5,Ingresos!$B$7:$F$7)/({I['total']}+NPV(B5,Egresos!$B${E['total']}:$F${E['total']})+NPV(B5,{ER}!$B${R['isr']}:$F${R['isr']}))", '0.00', 'Valor presente de los ingresos entre el valor presente de la inversión, los egresos y el ISR. Si es mayor que 1, conviene.'),
 ('Año en que se recupera la inversión', f"=COUNTIF(Flujos!$B${FL['acu']}:$G${FL['acu']},\"<0\")", '0', 'Primer año en que el flujo acumulado deja de ser negativo.'),
 ('TIR menos CETES a 364 días', f"=B7-{p('cetes')}", '0.0%', 'Cuánto rinde por encima de una inversión sin riesgo.'),
 ('Dictamen financiero', '=IF(AND(B6>0,B7>B5),"Se acepta","Se rechaza")', None, 'Se acepta si el VPN es positivo y la TIR supera a la TREMA.'),
]
for k, (lab, f, fmt, nota) in enumerate(ind, 5):
    put(wk, k, 1, lab, font=FB); put(wk, k, 2, f, fmt, FB); put(wk, k, 3, nota)
r = 15; put(wk, r, 1, 'Sensibilidad: si PROBOSQUE no contrata la póliza', font=FB, fill=SUB); put(wk, r, 2, None, fill=SUB); put(wk, r, 3, None, fill=SUB)
put(wk, 16, 1, 'VPN solo con la venta del año 1'); put(wk, 16, 2, f"=Flujos!$B${FL['fne']}+(Ingresos!$B$5-Egresos!$B${E['total']}-MAX(0,Ingresos!$B$5-Egresos!$B${E['total']}-{ER}!$B${R['depe']}-{ER}!$B${R['amor']})*{p('isr')})/(1+B5)", MX)
put(wk, 16, 3, 'Supone que solo se cobra la venta e implantación, se opera un año y no hay más ingresos. Es el peor caso razonable.')
for c, w in zip('ABC', (44, 16, 100)): wk.column_dimensions[c].width = w

# ============ Matriz integral (5.4)
wm = wb.create_sheet('Matriz integral')
head(wm, 'Matriz de análisis integral', 'Cada criterio se califica del 1 al 5. Los pesos y las calificaciones (en azul) son del equipo y se pueden cambiar.')
hrow(wm, 4, ['Criterio', 'Peso', 'Calificación', 'Ponderado', 'En qué se basa'])
crit = [
 ('Necesidad', 0.25, 4, 'El problema está documentado y medido en fuentes oficiales: 79 de 143 solicitudes no factibles de PSAHEM 2026 por requisitos. No se pudo medir cuántas se desechan en ventanilla.'),
 ('Viabilidad técnica', 0.20, 5, 'Es una aplicación web con tecnología conocida, sin integraciones, y el prototipo ya pasa las pruebas funcionales.'),
 ('Viabilidad financiera', 0.25, None, 'Sale de la hoja Indicadores: 4 si el VPN es positivo y la TIR supera a la TREMA; 2 si no.'),
 ('Sostenibilidad', 0.15, 4, 'Menos traslados y menos papel para la persona solicitante; no excluye a quien no tiene internet porque la ventanilla se mantiene.'),
 ('Riesgos', 0.15, 3, 'Hay un solo cliente y la adopción depende de la Unidad de Tecnologías de la Información de PROBOSQUE y de la Agencia Digital (riesgo R-19).'),
]
for k, (c1, w, s, nota) in enumerate(crit, 5):
    put(wm, k, 1, c1, font=FB); put(wm, k, 2, w, PC, FI)
    if s is None: put(wm, k, 3, '=IF(Indicadores!B12="Se acepta",4,2)', '0')
    else: put(wm, k, 3, s, '0', FI)
    put(wm, k, 4, f'=B{k}*C{k}', '0.00'); x = put(wm, k, 5, nota); x.alignment = WR
put(wm, 10, 1, 'Total', font=FB, fill=TOT); put(wm, 10, 2, '=SUM(B5:B9)', PC, FB, TOT); put(wm, 10, 3, None, fill=TOT); put(wm, 10, 4, '=SUM(D5:D9)', '0.00', FB, TOT); put(wm, 10, 5, None, fill=TOT)
put(wm, 12, 1, 'Decisión', font=FB); put(wm, 12, 2, '=IF(D10>=3.5,"Seguir con el proyecto",IF(D10>=2.5,"Replantear","No seguir"))', None, FB)
put(wm, 12, 5, 'Con 3.5 o más se sigue; entre 2.5 y 3.5 se replantea; menos de 2.5 no se sigue.')
for c, w in zip('ABCDE', (26, 10, 13, 12, 110)): wm.column_dimensions[c].width = w

# ============ Fuentes
wsr = wb.create_sheet('Fuentes')
head(wsr, 'Fuentes de los datos', 'Consultadas el 10 de noviembre de 2026.')
hrow(wsr, 4, ['Concepto', 'Valor', 'Fecha del dato', 'Fuente', 'Dirección', 'Texto de la página', 'Nota'])
usados = [jl, jd, iq, lap, vps, fix, dom, inf, isr, cet, ref('Tasa del IVA'), ref('Certificado SSL')]
for k, x in enumerate(usados, 5):
    for j, v in enumerate([x['concepto'], f"{x['valor']} {x.get('unidad', '')}", x.get('fecha_dato', ''), x['fuente'], x['url'], x.get('cita', ''), x.get('nota', '')], 1):
        c = put(wsr, k, j, v); c.alignment = WR
for c, w in zip('ABCDEFG', (38, 30, 22, 30, 50, 60, 60)): wsr.column_dimensions[c].width = w
wb.save(sys.argv[1]); print('ok')
