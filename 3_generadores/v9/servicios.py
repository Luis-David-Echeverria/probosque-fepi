# -*- coding: utf-8 -*-
"""Servicios de cada módulo, en el formato que acordó el equipo:
  módulo   = ID, descripción, servicios, necesidades y meta;
  servicio = lo que el módulo ofrece para cubrir una necesidad; cada servicio se implementa en una historia de usuario;
  historia = título, descripción (como, quiero, para) y origen.
Una necesidad puede tener varios servicios; cada servicio cubre una sola necesidad."""
import sys
import os as _os; S = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))).replace(chr(92), '/') + '/'
sys.path.insert(0, S + 'shared')
from base import origen

# Qué ofrece el servicio, dicho desde el sistema. Por omisión se toma el «quiero» de la historia; aquí van los que
# en la historia están en primera persona, para que el servicio no repita la voz de quien lo usa.
HACE = {
 'HU-04': 'Impedir que una Delegación registre una solicitud cuyo predio está en un municipio que atiende otra, e indicar cuál le corresponde.',
 'HU-08': 'Asignar a cada solicitud un folio con el año, la Delegación y un consecutivo.',
 'HU-12': 'Mostrar a cada Delegación sus solicitudes pendientes, ordenadas por fecha límite.',
 'HU-13': 'Pasar a desechada la solicitud que no se completó en el plazo.',
 'HU-15': 'Mostrar con el folio el estado de la solicitud, sin datos personales.',
 'HU-20': 'Mostrar los documentos que se piden según el programa y el tipo de persona.',
 'HU-24': 'Agregar el proyecto técnico y su shapefile al expediente abierto de la solicitud.',
 'HU-38': 'Sustituir el proyecto técnico de una solicitud aprobada cuando se asigna otra superficie.',
 'HU-45': 'Recibir la comprobación de actividades de la persona beneficiaria y su aviso de término.',
 'HU-48': 'Recibir el reporte mensual de actividades del guardabosque.',
 'HU-51': 'Recibir la evidencia de que el guardabosque informó a su núcleo agrario.',
 'HU-58': 'Recibir en línea la Solicitud Única e indicar al momento la Delegación que corresponde, si la superficie entra en el concepto y qué documentos faltan.',
 'HU-60': 'Emitir en cada paso del trámite un acuse con sello digital, guardarlo en el expediente y comprobarlo con su código.',
 'HU-61': 'Calcular con los datos del predio si entra en el concepto y estimar el apoyo y sus pagos.',
}

def servicios(D, HU):
    """Lista de servicios, en el orden de los módulos: id, módulo, nombre, qué hace, necesidad e historia."""
    mod_de = {n[0]: n[1] for n in D['NEC']}
    out = []
    for m in D['MOD']:
        hs = [h for h in HU if mod_de[h['nec']] == m]
        for i, h in enumerate(hs, 1):
            q = h['quiero']
            out.append(dict(id=f'{m}-S{i}', mod=m, nombre=h['t'], hace=HACE.get(h['id'], q[0].upper() + q[1:] + '.'), nec=h['nec'], hu=h['id']))
    assert len(out) == len(HU) and {s['nec'] for s in out} == set(mod_de), 'servicios, historias y necesidades no cuadran'
    return out

def origen_historia(h, serv_de, D):
    """Origen de una historia: su servicio, su necesidad y los documentos oficiales que justifican esa necesidad."""
    n = next(n for n in D['NEC'] if n[0] == h['nec'])
    return f"Servicio {serv_de[h['id']]['id']}, necesidad {h['nec']}. " + '; '.join(origen(n[7]).split('\n')) + '.'
