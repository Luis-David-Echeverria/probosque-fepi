# -*- coding: utf-8 -*-
import json
S='/tmp/claude-0/-home-claude/aa0af9f1-a4cc-5d58-a059-ef1d15977a9e/scratchpad/'
d=json.load(open(S+'v7/model_data.json',encoding='utf-8'))
def P(t,**k): return dict(type='p',t=t,**k)
def H1(t): return dict(type='h1',t=t,brk=False)
def T(w,h,r,**o): return dict(type='table',widths=w,header=h,rows=r,opts=o)
def b(t): return dict(t=t,bold=True)
ENT={'M1':'Publica la convocatoria y guarda los parámetros del año: requisitos, montos, plazos y puntajes.',
'M2':'Recibe la solicitud, arma la lista de documentos del caso, controla los cinco días hábiles y da folio y comprobante.',
'M3':'Registra la visita técnica y emite por separado el dictamen técnico y el jurídico.',
'M4':'Lleva los acuerdos del comité, asigna según el presupuesto, maneja la lista de espera y publica resultados.',
'M5':'Genera el contrato con sus adjuntos y lleva cada ministración hasta la constancia de recibido.',
'M6':'Recibe la comprobación de actividades y registra verificaciones en campo, entrega de planta y reportes del guardabosque.',
'M7':'Lleva incumplimientos y reintegros, y saca resultados finales, informe anual y estadísticas.',
'BC':'Usuarios por área y por Delegación, protección de datos personales y registro de quejas. La usan todos los módulos.'}
B=[]
B.append(H1('La idea'))
B.append(P('Proponemos un solo sistema web para los seis programas de apoyo de PROBOSQUE. Cada solicitud se sigue con un mismo folio desde la convocatoria hasta el cierre. Lo que cambia entre programas se configura cada año, no se programa aparte.'))
B.append(P('El sistema se organiza por las etapas del trámite y no por programa. En el análisis vimos que los seis programas siguen casi los mismos pasos: se publica una convocatoria, se reciben solicitudes, se dictaminan, se aprueban, se formalizan y pagan, se les da seguimiento y se cierran.'))
B.append(H1('Qué entregamos'))
B.append(P('Una interfaz donde se elige el programa y se entra a siete módulos, más una base común.'))
B.append(T([650,2100,4410,2200],['Clave','Módulo','Qué entrega','Necesidades que cubre'],[[b(m['id']),b(m['nombre']),ENT[m['id']],', '.join(m['nec'])] for m in d['mod']],small=[3]))
B.append(P('Las 33 necesidades del análisis quedan en algún módulo y ninguna en dos. Así se puede revisar una por una si la propuesta la resuelve.'))
B.append(H1('Por qué así'))
B.append(dict(type='bullets',items=[
 'El trámite se repite. Un módulo por programa sería hacer casi lo mismo seis veces.',
 'Las reglas cambian cada ejercicio. La Convocatoria 2026 tiene 28 combinaciones de concepto, modalidad o zona con monto o condición propia (problema P-21). Si eso se configura en el módulo de convocatorias, el sistema no se rehace cada año.',
 'El eje es PROBOSQUE. Los módulos los usan sus áreas: la Delegación recibe y verifica, el área responsable dictamina y formaliza, la Unidad Jurídica dictamina lo legal y Administración paga. Las personas solicitantes presentan, comprueban y consultan.',
 'El dictamen técnico y el jurídico van separados dentro del mismo módulo, porque los emiten áreas distintas con criterios distintos.']))
B.append(H1('Por dónde empezamos'))
B.append(P('Proponemos construir primero los módulos M1 y M2, convocatorias y solicitudes. Son el arranque del trámite y lo que se captura ahí lo usan todos los demás. Ahí está también el problema que pudimos medir: en PSAHEM 2026, 79 de las 143 solicitudes no factibles se rechazaron por incumplir requisitos (LST-003). Ya tenemos un prototipo de la ventanilla de recepción, que corresponde al módulo M2.'))
B.append(P('Los módulos M3 a M7 quedan planteados como etapas siguientes, en el orden del trámite.'))
B.append(T([2300,7060],['Etapa','Módulos'],[[b('Primera'),'M1 Convocatorias, M2 Solicitudes y expedientes, y la base común'],[b('Segunda'),'M3 Dictaminación y M4 Aprobación y resultados'],[b('Tercera'),'M5 Formalización y pagos'],[b('Cuarta'),'M6 Seguimiento y M7 Cierre y estadísticas']],zebra=False))
B.append(H1('Lo que la propuesta no hace'))
B.append(P('No sustituye la entrega en persona ni la firma y el sello, porque la convocatoria y los formatos los piden. No decide por el comité ni por quien dictamina: registra lo que deciden y lleva los plazos. Tampoco supone cómo son los sistemas internos de PROBOSQUE, porque los documentos que revisamos no los describen.'))
json.dump(dict(titulo='Propuesta de solución: sistema de gestión de apoyos forestales',landscape=False,pie='Propuesta de solución · PROBOSQUE',
 portada=['Formulación y Evaluación de Proyectos Informáticos. Sale del Análisis de necesidades de PROBOSQUE y usa sus mismas claves.'],blocks=B),open('model.json','w',encoding='utf-8'),ensure_ascii=False)
