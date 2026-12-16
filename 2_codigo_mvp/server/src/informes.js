// Padrón de personas beneficiarias, listado de incumplidas e informe anual. Todo sale de los registros del trámite, sin captura adicional.
import { CUENTA, estadoDe } from './solicitudes.js';

export function montarInformes(app, { db, q, uno, ruta, conSesion, exigir, hoy, anotar, seg }) {
  const ejercicios = async () => (await q(`select distinct ejercicio from convocatorias where estado<>'borrador' order by ejercicio desc`)).map((x) => x.ejercicio);
  // Sin elegir, el año en curso.
  const elegido = async (valor) => { const e = Number(valor) || Number((await hoy()).slice(0, 4)); exigir((await ejercicios()).includes(e), 'Ese ejercicio no tiene convocatorias.', 404); return e; };
  const suma = (l, fn) => Math.round(l.reduce((t, x) => t + (fn(x) || 0), 0) * 100) / 100;
  const pagado = (a) => suma(a.pagos.filter((p) => p.dispersada), (p) => p.monto);

  // Padrón (CC-085, PLAN-073, PSAH-096, PEGR-045) y personas beneficiarias incumplidas (CC-011, CC-104, PSAH-117). Uso interno: lleva nombres.
  app.get('/api/padron', conSesion('ejecutora', 'area', 'juridica'), ruta(async (req, res) => {
    const ejercicio = await elegido(req.query.ejercicio), h = await hoy(), apoyos = await seg.cargar('where c.ejercicio=$1', [ejercicio], h);
    const fila = (a) => ({ id: a.id, folio: a.folio, persona: a.propuesta || a.persona, nucleo: a.propuesta ? a.persona : null, programa: a.programa, concepto: a.concepto, municipio: a.municipio, delegacion: a.delegacion_nombre,
      superficie: a.params?.unidad ? null : a.sup_factible, monto: a.monto, pagado: pagado(a), contrato: a.contrato, situacion: a.etapa.texto });
    res.json({ ejercicio, ejercicios: await ejercicios(), beneficiarias: apoyos.filter((a) => !a.baja_fecha).map(fila),
      incumplidas: (await seg.cargar('where a.baja_fecha is not null and a.reintegro > 0 and a.reintegro_fecha is null', [], h)).map((a) => ({ ...fila(a), ejercicio: a.ejercicio, causa: a.baja_motivo, acuerdo: a.baja_acuerdo, por_reintegrar: a.reintegro })) });
  }));

  // Informe anual de la ejecución, por programa (PSAH-180, CC-167, PLAN-133, PEGR-127).
  async function calcular(ejercicio) {
    const h = await hoy(), apoyos = await seg.cargar('where c.ejercicio=$1', [ejercicio], h), del = 'convocatoria_id in (select id from convocatorias where ejercicio=$1)', programas = [];
    const filas = await q(`select s.id, s.delegacion, s.turnada_en, s.fecha_limite, s.juridico, sc.tecnico, sc.lista, sc.superficie, k.programa,
        ${CUENTA}, exists (select 1 from visitas v where v.solicitud_id=s.id) as visitada
      from solicitud_conceptos sc join solicitudes s on s.id=sc.solicitud_id join conceptos k on k.id=sc.concepto_id where s.${del}`, [ejercicio]);
    const asignaciones = await q(`select programa, presupuesto, acuerdo from asignaciones where ${del} order by id`, [ejercicio]);
    const sesiones = await q(`select programa, count(*)::int as n from sesiones_comite where ${del} and estado<>'convocada' group by programa`, [ejercicio]);
    for (const p of await q('select clave, nombre from programas where en_mvp order by clave')) {
      const f = filas.filter((x) => x.programa === p.clave), a = apoyos.filter((x) => x.programa === p.clave), activos = a.filter((x) => !x.baja_fecha), bajas = a.filter((x) => x.baja_fecha), n = (cond) => f.filter(cond).length;
      if (!f.length) continue;
      programas.push({ ...p, recibidas: f.length, desechadas: n((x) => estadoDe(x, h) === 'desechada'), visitadas: n((x) => x.visitada),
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
    const ejercicio = await elegido(req.query.ejercicio);
    const emitido = await uno('select i.fecha, i.datos, u.nombre as usuario from informes i left join usuarios u on u.id=i.usuario_id where i.ejercicio=$1 order by i.id desc limit 1', [ejercicio]);
    res.json({ ejercicio, ejercicios: await ejercicios(), emitido: emitido ? { fecha: emitido.fecha, usuario: emitido.usuario } : null, ...(emitido ? emitido.datos : await calcular(ejercicio)) });
  }));
  // Al emitirlo se guardan las cifras de ese día; si después cambia algo, se emite otro.
  app.post('/api/informe', conSesion('ejecutora'), ruta(async (req, res) => {
    const ejercicio = await elegido(req.body?.ejercicio), h = await hoy(), datos = await calcular(ejercicio);
    exigir(datos.programas.length > 0, 'Este ejercicio no tiene solicitudes que informar.');
    await db.query('insert into informes (ejercicio, fecha, usuario_id, datos) values ($1,$2,$3,$4)', [ejercicio, h, req.usuario.id, JSON.stringify(datos)]);
    await anotar(db, req.usuario, 'emitir informe anual', 'ejercicio', ejercicio, `${datos.programas.length} programas`);
    res.status(201).json({ ok: true });
  }));
}
