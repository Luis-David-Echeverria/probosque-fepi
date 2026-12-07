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

def servicios(D, HU):
    """Lista de servicios, en el orden de los módulos: id, módulo, nombre, qué hace, necesidad e historia."""
    mod_de = {n[0]: n[1] for n in D['NEC']}
    out = []
    for m in D['MOD']:
        hs = [h for h in HU if mod_de[h['nec']] == m]
        for i, h in enumerate(hs, 1):
            q = h['quiero']
            out.append(dict(id=f'{m}-S{i}', mod=m, nombre=h['t'], hace=q[0].upper() + q[1:] + '.', nec=h['nec'], hu=h['id']))
    assert len(out) == len(HU) and {s['nec'] for s in out} == set(mod_de), 'servicios, historias y necesidades no cuadran'
    return out

def origen_historia(h, serv_de, D):
    """Origen de una historia: su servicio, su necesidad y los documentos oficiales que justifican esa necesidad."""
    n = next(n for n in D['NEC'] if n[0] == h['nec'])
    return f"Servicio {serv_de[h['id']]['id']}, necesidad {h['nec']}. " + '; '.join(origen(n[7]).split('\n')) + '.'
