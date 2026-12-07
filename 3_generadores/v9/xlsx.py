# -*- coding: utf-8 -*-
import json, sys
import os as _os; S = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))).replace(chr(92), '/') + '/'
sys.path.insert(0,S+'shared')
from base import EV, LSTD, ids_in, idkey, corto, ubic, origen
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
D=json.load(open(S+'v9/datos.json',encoding='utf-8')); HU=json.load(open(S+'v9/hu.json',encoding='utf-8'))
FUN={}
for m,(nm,pr,fs) in D['MOD'].items():
    for i,f in enumerate(fs,1): FUN[f[3]]=(f'{m}-F{i}',f[0],nm)
ETN={e[0]:e[1] for e in D['ETAPAS']}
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
ws['A2']='Cadena: evidencia → problema → necesidad → función de la propuesta → historia de usuario → entrega e iteración.'; ws['A2'].font=F
rows=[('Problemas',"=COUNTA(Problemas!A:A)-1"),('Necesidades',"=COUNTA(Necesidades!A:A)-1"),('Particularidades por programa',"=COUNTA(Particularidades!A:A)-1"),
      ('Funciones de la propuesta',"=COUNTA(Funciones!A:A)-1"),('Historias de usuario',"=COUNTA(Historias!A:A)-1"),('Puntos totales',"=SUM(Historias!H:H)"),
      ('Puntos del MVP (entrega 1)',"=SUMIF(Historias!I:I,1,Historias!H:H)"),('Necesidades sin historia',"=COUNTIF(Necesidades!J:J,0)"),('Evidencias citadas',"=COUNTA(Evidencia!A:A)-1")]
for i,(a,f) in enumerate(rows,4):
    ws.cell(row=i,column=1,value=a).font=F; c=ws.cell(row=i,column=2,value=f); c.font=FB
ws.column_dimensions['A'].width=34; ws.column_dimensions['B'].width=14
sheet(wb.create_sheet('Problemas'),['ID','Problema','Actor al que afecta','Solución','Origen'],[[p[0],p[2],p[3],p[4],origen(D['PEV'][p[0]])] for p in D['PROB']],[8,70,40,55,70])
nec_rows=[]
for i,n in enumerate(D['NEC'],2):
    nec_rows.append([n[0],n[1],ETN[n[1]],n[2],n[3],n[4],n[5],n[6],origen(n[7]),f'=COUNTIF(Historias!D:D,A{i})'])
sheet(wb.create_sheet('Necesidades'),['ID','Módulo','Nombre del módulo','Actor','Necesidad','Descripción procedimental','Programas','Problema','Origen / documento que lo justifica','Historias'],nec_rows,[9,8,22,28,50,70,25,11,55,10])
sheet(wb.create_sheet('Particularidades'),['Programa','Necesidad','Particularidad','Origen'],[[k,r[0],r[1],origen(r[2])] for k,v in D['PART'].items() for r in v],[35,11,80,55])
sheet(wb.create_sheet('Funciones'),['ID','Módulo','Función','Necesidad'],[[FUN[n[0]][0],FUN[n[0]][2],FUN[n[0]][1],n[0]] for n in D['NEC']],[9,26,80,11])
sheet(wb.create_sheet('Historias'),['ID','Historia','Como… quiero… para…','Necesidad','Función','Pruebas de aceptación','Prioridad','Puntos','Entrega','Iteración'],
      [[h['id'],h['t'],f"Como {h['rol']}, quiero {h['quiero']}, para {h['para']}.",h['nec'],FUN[h['nec']][0],'\n'.join('• '+p for p in h['pa']),h['pri'],h['pts'],h['ent'],h['it']] for h in HU],[8,32,60,11,9,70,10,8,8,9])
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
wb.save(S+'v9/Matriz_de_trazabilidad_PROBOSQUE.xlsx'); print('ok', len(ids))
