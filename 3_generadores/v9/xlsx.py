# -*- coding: utf-8 -*-
import json, sys
import os as _os; S = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))).replace(chr(92), '/') + '/'
sys.path.insert(0,S+'shared')
from base import EV, LSTD, ids_in, idkey, corto, ubic, origen
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
D=json.load(open(S+'v9/datos.json',encoding='utf-8'))
sys.path.insert(0,S+'v9')
from servicios import servicios, como, origen_historia, COMUNES
SERV=HU=servicios(D)
COT=json.load(open(S+'v9/cotejo.json',encoding='utf-8'))
ETN={e[0]:e[1] for e in D['ETAPAS']}; ETD={e[0]:e[2] for e in D['ETAPAS']}
wb=Workbook()
H=Font(name='Arial',bold=True,color='FFFFFF'); F=Font(name='Arial',size=10); FB=Font(name='Arial',size=10,bold=True)
G=PatternFill('solid',start_color='1F4D3A'); W=Alignment(wrap_text=True,vertical='top')
def sheet(ws,head,rows,widths):
    ws.append(head)
    for c in ws[1]: c.font=H; c.fill=G; c.alignment=Alignment(wrap_text=True,vertical='center')
    for r in rows: ws.append(r)
    for row in ws.iter_rows(min_row=2):
        for c in row: c.font=F; c.alignment=W
    for i,w in enumerate(widths): ws.column_dimensions[chr(65+i)].width=w
    ws.freeze_panes='A2'; ws.auto_filter.ref=ws.dimensions
ws=wb.active; ws.title='Resumen'
ws['A1']='Matriz de trazabilidad · PROBOSQUE'; ws['A1'].font=Font(name='Arial',size=14,bold=True,color='1F4D3A')
ws['A2']='Cadena: fuente oficial → evidencia cotejada → problema → necesidad → servicio → historia de usuario → entrega.'; ws['A2'].font=F
rows=[('Problemas',"=COUNTA(Problemas!A:A)-1"),('Necesidades',"=COUNTA(Necesidades!A:A)-1"),('Particularidades por programa',"=COUNTA(Particularidades!A:A)-1"),
      ('Módulos',"=COUNTA(Módulos!A:A)-1"),('Servicios de la propuesta',"=COUNTA(Servicios!A:A)-1"),('Historias de usuario',"=COUNTA(Historias!A:A)-1"),('Puntos totales',"=SUM(Historias!H:H)"),
      ('Necesidades cubiertas por un servicio','=COUNTIF(Necesidades!J:J,">0")'),('Necesidades sin servicio (función común o fuera)','=COUNTIF(Necesidades!J:J,0)'),('Evidencias citadas',"=COUNTA(Cotejo!A:A)-1"),('Cotejadas: cita textual en la fuente','=COUNTIF(Cotejo!I:I,"Textual")'),('Cotejadas: por lectura de la fuente','=COUNTIF(Cotejo!I:I,"Por lectura")'),('Datos contados en listados','=COUNTIF(Cotejo!I:I,"Dato contado")'),('Pendientes de cotejar','=COUNTIF(Cotejo!I:I,"Pendiente")')]
for i,(a,f) in enumerate(rows,4):
    ws.cell(row=i,column=1,value=a).font=F; c=ws.cell(row=i,column=2,value=f); c.font=FB
ws.column_dimensions['A'].width=34; ws.column_dimensions['B'].width=14
sheet(wb.create_sheet('Problemas'),['ID','Problema','Actor al que afecta','Solución','Origen'],[[p[0],p[2],p[3],p[4],origen(D['PEV'][p[0]])] for p in D['PROB']],[8,70,40,55,70])
nec_rows=[]
for i,n in enumerate(D['NEC'],2):
    nec_rows.append([n[0],n[1],ETN[n[1]],n[2],n[3],n[4],n[5],n[6],origen(n[7]),f'=COUNTIF(Servicios!F:F,"*"&A{i}&"*")',COMUNES.get(n[0],'')])
sheet(wb.create_sheet('Necesidades'),['ID','Módulo','Nombre del módulo','Actor','Necesidad','Descripción procedimental','Programas','Problema','Origen / documento que lo justifica','Servicios que la cubren','Nota'],nec_rows,[9,8,22,28,50,70,25,11,55,12,45])
sheet(wb.create_sheet('Particularidades'),['Programa','Necesidad','Particularidad','Origen'],[[k,r[0],r[1],origen(r[2])] for k,v in D['PART'].items() for r in v],[35,11,80,55])
sheet(wb.create_sheet('Módulos'),['ID','Módulo','Descripción','Servicios','Necesidades','Meta'],[[k,v[0],ETD[k],'\n'.join(f"{s['id']} {s['nombre']}" for s in SERV if s['mod']==k),', '.join(n[0] for n in D['NEC'] if n[1]==k),v[1]] for k,v in D['MOD'].items() if k!='BC'],[7,24,60,50,30,50])
sheet(wb.create_sheet('Servicios'),['ID','Módulo','Servicio','Qué se obtiene','Funciones que incluye','Necesidades','Historia'],[[s['id'],ETN[s['mod']],s['nombre'],s['obtiene'],'\n'.join('• '+x for x in s['funciones']),', '.join(s['nec']),s['hu']] for s in SERV],[9,26,40,55,60,24,9])
sheet(wb.create_sheet('Historias'),['ID','Título','Descripción','Servicio','Necesidades','Pruebas de aceptación','Prioridad','Puntos','Entrega','Iteración','Origen'],
      [[h['hu'],h['nombre'],como(h),h['id'],', '.join(h['nec']),'\n'.join('• '+p for p in h['pa']),h['pri'],h['pts'],h['ent'],h['it'],origen_historia(h)] for h in HU],[8,32,70,9,24,60,10,8,8,9,70])
ws=wb.create_sheet('Plan de entregas')
sheet(ws,['Iteración','Entrega','Historias','Puntos','Velocidad supuesta','Holgura'],[],[10,10,12,10,18,10])
its=sorted({h['it'] for h in HU})
for i,it in enumerate(its,2):
    ent=next(h['ent'] for h in HU if h['it']==it)
    for j,v in enumerate([it,ent,f'=COUNTIF(Historias!J:J,A{i})',f'=SUMIF(Historias!J:J,A{i},Historias!H:H)',34,f'=E{i}-D{i}'],1):
        c=ws.cell(row=i,column=j,value=v); c.font=F
        if j==5: c.font=Font(name='Arial',size=10,color='0000FF')
r=len(its)+2
ws.cell(row=r,column=1,value='Total').font=FB
for j,col in ((3,'C'),(4,'D')): ws.cell(row=r,column=j,value=f'=SUM({col}2:{col}{r-1})').font=FB
txt=' '.join(json.dumps(json.load(open(S+f'v9/{m}.json',encoding='utf-8')),ensure_ascii=False) for m in ('model_an','model_prop','model_mvp'))
ids=sorted(set(ids_in(txt)),key=idkey)
sheet(wb.create_sheet('Evidencia'),['Clave','Fuente','Texto de la fuente','Dónde está'],
      [[i,('Cálculo del equipo' if i in LSTD else corto(EV[i])),(EV[i]['hecho'] if (i in LSTD or not EV[i]['cita']) else EV[i]['cita']),ubic(EV[i])] for i in ids if i in EV],[11,30,90,50])
sheet(wb.create_sheet('Cotejo'),['Clave','Documento','Archivo en 4_fuentes_oficiales','Numeral o ubicación','Pág. Gaceta','Pág. PDF','Lo que afirmamos','Texto de la fuente','Resultado del cotejo','Nota'],
      [[r['clave'],r['documento'],r['archivo'],r['numeral'],r['gaceta'],r['pdf'],r['afirmamos'],r['texto'],r['resultado'],r['nota']] for r in COT],[11,28,40,34,9,8,60,70,14,55])
wb.save(S+'v9/Matriz_de_trazabilidad_PROBOSQUE.xlsx'); print('ok', len(ids))
