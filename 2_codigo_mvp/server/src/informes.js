// Padrón de personas beneficiarias, listado de incumplidas e informe anual. Todo sale de los registros del trámite, sin captura adicional.
import * as R from './reglas.js';

export function montarInformes(app, { db, q, uno, ruta, conSesion, exigir, hoy, anotar, convocatoriaVigente, convocatoriaPorId, seg }) {
  const elegida = async (id) => { const c = id ? await convocatoriaPorId(id) : await convocatoriaVigente(); exigir(c, 'Esa convocatoria no existe.', 404); return c; };
  const convocatorias = () => q(`select id, ejercicio from convocatorias where estado<>'borrador' order by ejercicio desc`);
  const suma = (l, fn) => Math.round(l.reduce((t, x) => t + (fn(x) || 0), 0) * 100) / 100;
  const pagado = (a) => suma(a.pagos.filter((p) => p.dispersada), (p) => p.monto);

  // Padrón (CC-085, PLAN-073, PSAH-096, PEGR-045) y personas beneficiarias incumplidas (CC-011, CC-104, PSAH-117). Uso interno: lleva nombres.
  app.get('/api/padron', conSesion('ejecutora', 'area', 'juridica'), ruta(async (req, res) => {
    const c = await elegida(req.query.convocatoria), h = await hoy(), apoyos = await seg.cargar('where s.convocatoria_id=$1', [c.id], h);
    const fila = (a) => ({ id: a.id, folio: a.folio, persona: a.propuesta || a.persona, nucleo: a.propuesta ? a.persona : null, programa: a.programa, concepto: a.concepto, municipio: a.municipio, delegacion: a.delegacion_nombre,
      superficie: a.params?.unidad ? null : a.sup_factible, monto: a.monto, pagado: pagado(a), contrato: a.contrato, situacion: a.etapa.texto });
    res.json({ convocatoria: { id: c.id, ejercicio: c.ejercicio }, convocatorias: await convocatorias(), beneficiarias: apoyos.filter((a) => !a.baja_fecha).map(fila),
      incumplidas: (await seg.cargar('where a.baja_fecha is not null and a.reintegro > 0 and a.reintegro_fecha is null', [], h)).map((a) => ({ ...fila(a), ejercicio: a.ejercicio, causa: a.baja_motivo, acuerdo: a.baja_acuerdo, por_reintegrar: a.reintegro })) });
  }));

  // Informe anual de la ejecución, por programa (PSAH-180, CC-167, PLAN-133, PEGR-127).
  async function calcular(c) {
    const h = await hoy(), apoyos = await seg.cargar('where s.convocatoria_id=$1', [c.id], h), programas = [];
    const filas = await q(`select s.id, s.delegacion, s.turnada_en, s.fecha_limite, s.juridico, sc.tecnico, sc.lista, sc.superficie, k.programa,
        (select count(*)::int from documentos x where x.solicitud_id=s.id and not x.entregado) as faltantes, exists (select 1 from visitas v where v.solicitud_id=s.id) as visitada
      from solicitud_conceptos sc join solicitudes s on s.id=sc.solicitud_id join conceptos k on k.id=sc.concepto_id where s.convocatoria_id=$1`, [c.id]);
    const asignaciones = await q('select programa, presupuesto, acuerdo from asignaciones where convocatoria_id=$1 order by id', [c.id]);
    const sesiones = await q(`select programa, count(*)::int as n from sesiones_comite where convocatoria_id=$1 and estado<>'convocada' group by programa`, [c.id]);
    for (const p of await q('select clave, nombre from programas where en_mvp order by clave')) {
      const f = filas.filter((x) => x.programa === p.clave), a = apoyos.filter((x) => x.programa === p.clave), activos = a.filter((x) => !x.baja_fecha), bajas = a.filter((x) => x.baja_fecha), n = (cond) => f.filter(cond).length;
      if (!f.length) continue;
      programas.push({ ...p, recibidas: f.length, desechadas: n((x) => R.estado({ faltantes: x.faltantes, fechaLimite: x.fecha_limite, turnada: !!x.turnada_en }, h) === 'desechada'), visitadas: n((x) => x.visitada),
        factibles: n((x) => x.tecnico === 'factible' && x.juridico === 'procedente'), no_factibles: n((x) => x.tecnico && x.juridico && !(x.tecnico === 'factible' && x.juridico === 'procedente')),
        sesiones: sesiones.find((x) => x.programa === p.clave)?.n || 0, acuerdos: asignaciones.filter((x) => x.programa === p.clave).map((x) => x.acuerdo), presupuesto: suma(asignaciones.filter((x) => x.programa === p.clave), (x) => x.presupuesto),
        beneficiarias: activos.length, en_espera: n((x) => x.lista === 'espera'), superficie: p.clave === 'PEG' ? null : suma(activos, (x) => x.sup_factible), asignado: suma(activos, (x) => x.monto), pagado: suma(a, pagado),
        contratos: a.filter((x) => x.firmada).length, verificados: a.filter((x) => x.verificada).length, cerrados: a.filter((x) => x.cerrada).length, planta: suma(a, (x) => (x.planta?.entregada ? x.planta.piezas : 0)),
        bajas: bajas.length, por_reintegrar: suma(bajas.filter((x) => !x.reintegro_fecha), (x) => x.reintegro), reintegrado: suma(bajas.filter((x) => x.reintegro_fecha), (x) => x.reintegro) });
    }
    const porDelegacion = (await q('select clave, nombre from delegaciones order by clave')).map((d) => ({ nombre: d.nombre, recibidas: filas.filter((x) => x.delegacion === d.clave).length,
      beneficiarias: apoyos.filter((x) => x.delegacion === d.clave && !x.baja_fecha).length, pagado: suma(apoyos.filter((x) => x.delegacion === d.clave), pagado) })).filter((d) => d.recibidas);
    return { programas, porDelegacion };
  }
  app.get('/api/informe', conSesion('ejecutora'), ruta(async (req, res) => {
    const c = await elegida(req.query.convocatoria);
    const emitido = await uno('select i.fecha, i.datos, u.nombre as usuario from informes i left join usuarios u on u.id=i.usuario_id where i.convocatoria_id=$1 order by i.id desc limit 1', [c.id]);
    res.json({ convocatoria: { id: c.id, ejercicio: c.ejercicio, nombre: c.nombre }, convocatorias: await convocatorias(), emitido: emitido ? { fecha: emitido.fecha, usuario: emitido.usuario } : null, ...(emitido ? emitido.datos : await calcular(c)) });
  }));
  // Al emitirlo se guardan las cifras de ese día; si después cambia algo, se emite otro.
  app.post('/api/informe', conSesion('ejecutora'), ruta(async (req, res) => {
    const c = await elegida(req.body?.convocatoria), h = await hoy(), datos = await calcular(c);
    exigir(datos.programas.length > 0, 'Esta convocatoria no tiene solicitudes que informar.');
    await db.query('insert into informes (convocatoria_id, fecha, usuario_id, datos) values ($1,$2,$3,$4)', [c.id, h, req.usuario.id, JSON.stringify(datos)]);
    await anotar(db, req.usuario, 'emitir informe anual', 'convocatoria', c.ejercicio, `${datos.programas.length} programas`);
    res.status(201).json({ ok: true });
  }));
}
