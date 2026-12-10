// M5 a M7: lo que pasa con un apoyo después de que el comité lo aprueba. Contrato, firma, ministraciones, informe final, verificación en campo,
// bajas, reintegros, reasignación de lo liberado y cierre (HU-35, HU-39 a HU-46, HU-53, HU-55). Cada paso deja su acuse en el expediente.
import * as R from './reglas.js';
import * as C from './constancias.js';

const QUIEN = { area: 'el área responsable del programa', ventanilla: 'la Delegación', finanzas: 'la Dirección de Administración y Finanzas', ejecutora: 'la instancia ejecutora' };

export function montarSeguimiento(app, { db, q, uno, ruta, conSesion, exigir, hoy, anotar, convocatoriaVigente, sello }) {
  const APOYOS = `select a.*, s.folio, s.delegacion, d.nombre as delegacion_nombre, p.nombre as persona, m.nombre as municipio, k.nombre as concepto, k.programa,
      sc.sup_factible, c.ejercicio
    from apoyos a join solicitudes s on s.id=a.solicitud_id join solicitud_conceptos sc on sc.solicitud_id=a.solicitud_id and sc.concepto_id=a.concepto_id
    join conceptos k on k.id=a.concepto_id join personas p on p.id=s.persona_id join predios pr on pr.id=s.predio_id join municipios m on m.id=pr.municipio_id
    join delegaciones d on d.clave=s.delegacion join convocatorias c on c.id=s.convocatoria_id`;
  const pagado = (a) => a.pagos.filter((x) => x.dispersada).reduce((t, x) => t + x.monto, 0);
  async function cargar(donde = '', params = [], h) {
    const filas = await q(`${APOYOS} ${donde} order by s.folio, a.id`, params), pagos = await q('select * from pagos order by numero');
    return filas.map((a) => { const ps = pagos.filter((x) => x.apoyo_id === a.id); return { ...a, pagos: ps, etapa: R.etapa(a, ps, h) }; });
  }
  const abrirApoyo = (tx, f) => tx.query('insert into apoyos (solicitud_id, concepto_id, monto) values ($1,$2,$3)', [f.solicitud_id, f.concepto_id, f.monto]);

  // Da el siguiente paso de un apoyo. Qué paso toca lo decide la regla de etapas, no quien llama.
  async function avanzar(id, u, b = {}) {
    const h = await hoy(), llave = await sello(), c = await convocatoriaVigente();
    const a = (await cargar('where a.id=$1', [id], h))[0];
    exigir(a, 'Ese apoyo no existe.', 404);
    const e = a.etapa, pago = a.pagos.find((x) => x.numero === e.pago);
    exigir(e.toca, 'Este apoyo ya no tiene pasos pendientes.');
    exigir(e.clave !== 'firma_vencida', `El plazo para firmar venció el ${a.limite_firma}. Es causa de baja (CC-105, PLAN-089, PSAH-120).`);
    exigir(!['incumplimiento', 'reintegro'].includes(e.clave), 'Este apoyo tiene un incumplimiento: lo resuelve la instancia ejecutora con la baja y el reintegro.');
    exigir(u.perfil === e.toca, `Este paso le toca a ${QUIEN[e.toca]}.`, 403);
    exigir(u.perfil !== 'ventanilla' || u.delegacion === a.delegacion, 'Ese apoyo es de otra Delegación.', 403);
    const pct = Number(b.pct);
    if (e.clave === 'notificar') exigir(String(b.medio || '').trim(), 'Captura el medio por el que se notificó a la persona.');
    if (e.clave === 'firmar' && a.programa !== 'PSAHEM') exigir(b.documento_bancario, 'Para firmar hay que recibir la copia del documento bancario (CC-066, PLAN-055).');
    if (e.clave === 'dispersar') exigir(['transferencia', 'cheque'].includes(b.medio), 'Elige si el pago fue por transferencia o con cheque.');
    if (e.clave === 'verificar') {
      exigir(b.pct !== '' && b.pct != null && pct >= 0 && pct <= 100, 'Captura el porcentaje de la superficie en el que se realizaron las actividades, de 0 a 100.');
      exigir(b.minuta, 'Sin la minuta de verificación firmada no se puede liberar el pago (PSAH-024).');
    }
    const consecutivo = e.clave === 'contrato' ? (await uno(`select count(*)::int as n from apoyos a join conceptos k on k.id=a.concepto_id where k.programa=$1 and a.contrato is not null`, [a.programa])).n + 1 : 0;
    await db.transaction(async (tx) => {
      const acuse = (tipo, datos) => C.sellar(tx, llave, { solicitud_id: a.solicitud_id, folio: a.folio, tipo, fecha: h, usuario: u, datos: { concepto: a.concepto, ...datos } });
      let detalle = '';
      if (e.clave === 'contrato') {
        const contrato = `CA-${a.programa}-${a.ejercicio}-${String(consecutivo).padStart(3, '0')}`; detalle = contrato;
        await tx.query('update apoyos set contrato=$1 where id=$2', [contrato, a.id]);
      } else if (e.clave === 'notificar') {
        const limite = R.limiteFirma(h, c.inhabiles.map((i) => i.fecha)); detalle = `${b.medio}; firma hasta el ${limite}`;
        await tx.query('update apoyos set notificada=$1, medio=$2, limite_firma=$3 where id=$4', [h, String(b.medio).trim(), limite, a.id]);
        await acuse('notificacion', { medio: String(b.medio).trim(), limite_firma: limite, contrato: a.contrato });
      } else if (e.clave === 'firmar') {
        await tx.query('update apoyos set firmada=$1 where id=$2', [h, a.id]);
        const ms = R.ministraciones(a.programa, a.sup_factible, a.monto); detalle = `${a.contrato}, ${ms.length} ministración${ms.length > 1 ? 'es' : ''}`;
        for (const m of ms) await tx.query('insert into pagos (apoyo_id, numero, monto) values ($1,$2,$3)', [a.id, m.numero, m.monto]);
        await acuse('contrato', { contrato: a.contrato, monto: a.monto, superficie: a.sup_factible, ministraciones: ms.map((m) => m.monto) });
      } else if (e.clave === 'solicitar') {
        detalle = `ministración ${pago.numero}`; await tx.query('update pagos set solicitada=$1 where id=$2', [h, pago.id]);
      } else if (e.clave === 'dispersar') {
        detalle = `ministración ${pago.numero} por ${b.medio}`; await tx.query('update pagos set dispersada=$1, medio=$2 where id=$3', [h, b.medio, pago.id]);
        await acuse('pago', { ministracion: pago.numero, monto: pago.monto, medio: b.medio });
      } else if (e.clave === 'recibido') {
        detalle = `ministración ${pago.numero}`; await tx.query('update pagos set recibida=$1 where id=$2', [h, pago.id]);
        await acuse('recibido', { ministracion: pago.numero, monto: pago.monto });
      } else if (e.clave === 'comprobar') {
        await tx.query('update apoyos set comprobada=$1 where id=$2', [h, a.id]); await acuse('comprobacion', { contrato: a.contrato });
      } else if (e.clave === 'verificar') {
        detalle = `${pct}% de la superficie`; await tx.query('update apoyos set verificada=$1, pct=$2 where id=$3', [h, pct, a.id]);
        const segunda = a.pagos.find((x) => x.numero === 2), r = segunda && R.segundaMinistracion(a.monto, a.pagos.find((x) => x.numero === 1).monto, pct);
        if (segunda) await tx.query('update pagos set monto=$1, cancelada=$2 where id=$3', [r.monto, !r.procede || r.monto === 0, segunda.id]);
        await acuse('verificacion', { realizado_pct: pct, minuta: true, ...(segunda && { segunda_ministracion: r.monto }) });
      }
      await anotar(tx, u, e.texto.toLowerCase(), 'apoyo', a.folio, detalle);
      // si con este paso ya no queda nada pendiente, el apoyo se cierra solo
      const ahora = (await tx.query('select * from apoyos where id=$1', [a.id])).rows[0], ps = (await tx.query('select * from pagos where apoyo_id=$1', [a.id])).rows;
      if (R.etapa(ahora, ps, h).clave === 'cerrado' && !ahora.cerrada) {
        await tx.query('update apoyos set cerrada=$1 where id=$2', [h, a.id]);
        await acuse('cierre', { contrato: a.contrato, pagado: ps.filter((x) => x.dispersada).reduce((t, x) => t + x.monto, 0), realizado_pct: ahora.pct });
      }
    });
    return (await cargar('where a.id=$1', [id], h))[0];
  }

  // Baja del programa, con el acuerdo del comité. Lo ya pagado queda por reintegrar (PSAH-124, CC-113, PLAN-090).
  async function baja(id, u, b = {}) {
    const h = await hoy(), llave = await sello(), a = (await cargar('where a.id=$1', [id], h))[0];
    exigir(a, 'Ese apoyo no existe.', 404);
    exigir(!a.baja_fecha && !a.cerrada, 'Este apoyo ya está cerrado o dado de baja.');
    const motivo = String(b.motivo || '').trim(), acuerdo = String(b.acuerdo || '').trim();
    exigir(motivo.length > 4, 'Escribe la causa de la baja.'); exigir(acuerdo, 'Captura el acuerdo del comité que autoriza la baja.');
    const debe = pagado(a);
    await db.transaction(async (tx) => {
      await tx.query('update apoyos set baja_fecha=$1, baja_motivo=$2, baja_acuerdo=$3, reintegro=$4 where id=$5', [h, motivo, acuerdo, debe, a.id]);
      await tx.query('update pagos set cancelada=true where apoyo_id=$1 and dispersada is null', [a.id]);
      await C.sellar(tx, llave, { solicitud_id: a.solicitud_id, folio: a.folio, tipo: 'baja', fecha: h, usuario: u, datos: { concepto: a.concepto, causa: motivo, acuerdo, por_reintegrar: debe } });
      await anotar(tx, u, 'baja', 'apoyo', a.folio, `${motivo}; acuerdo ${acuerdo}; por reintegrar ${debe}`);
    });
    return (await cargar('where a.id=$1', [id], h))[0];
  }
  // Un reintegro solo se cierra con el depósito registrado (HU-53).
  async function reintegro(id, u) {
    const h = await hoy(), llave = await sello(), a = (await cargar('where a.id=$1', [id], h))[0];
    exigir(a, 'Ese apoyo no existe.', 404); exigir(a.etapa.clave === 'reintegro', 'Este apoyo no tiene un reintegro pendiente.');
    await db.transaction(async (tx) => {
      await tx.query('update apoyos set reintegro_fecha=$1 where id=$2', [h, a.id]);
      await C.sellar(tx, llave, { solicitud_id: a.solicitud_id, folio: a.folio, tipo: 'reintegro', fecha: h, usuario: u, datos: { concepto: a.concepto, monto: a.reintegro } });
      await anotar(tx, u, 'reintegro', 'apoyo', a.folio, String(a.reintegro));
    });
    return (await cargar('where a.id=$1', [id], h))[0];
  }

  // Lo que queda libre del presupuesto de un programa por bajas, reintegros y pagos proporcionales, y la siguiente solicitud de la lista de espera
  // (PSAH-127, CC-117, PLAN-096).
  async function liberado(programa) {
    const h = await hoy(), c = await convocatoriaVigente();
    const asig = await uno('select * from asignaciones where convocatoria_id=$1 and programa=$2 and publicada', [c.id, programa]);
    if (!asig) return null;
    const comprometido = (await cargar('where k.programa=$1', [programa], h))
      .reduce((t, a) => t + (a.baja_fecha ? (a.reintegro_fecha ? 0 : a.reintegro || 0) : a.cerrada ? pagado(a) : a.monto), 0);
    const siguiente = await uno(`select sc.solicitud_id, sc.concepto_id, sc.monto, sc.orden, s.folio, k.nombre as concepto from solicitud_conceptos sc join solicitudes s on s.id=sc.solicitud_id
      join conceptos k on k.id=sc.concepto_id where k.programa=$1 and sc.lista='espera' order by sc.orden limit 1`, [programa]);
    return { disponible: Math.round((asig.presupuesto - comprometido) * 100) / 100, siguiente: siguiente || null };
  }
  async function reasignar(programa, u, b = {}) {
    const acuerdo = String(b.acuerdo || '').trim(), h = await hoy(), llave = await sello(), l = await liberado(programa);
    exigir(l, 'Los resultados de este programa no se han publicado.'); exigir(acuerdo, 'Captura el acuerdo del comité que autoriza la reasignación.');
    exigir(l.siguiente, 'No hay solicitudes en la lista de espera de este programa.');
    exigir(l.siguiente.monto <= l.disponible, `Lo disponible (${l.disponible}) no alcanza para la siguiente solicitud de la lista de espera, que necesita ${l.siguiente.monto}.`);
    const f = l.siguiente;
    await db.transaction(async (tx) => {
      await tx.query(`update solicitud_conceptos set lista='beneficiaria' where solicitud_id=$1 and concepto_id=$2`, [f.solicitud_id, f.concepto_id]);
      await abrirApoyo(tx, f);
      await C.sellar(tx, llave, { solicitud_id: f.solicitud_id, folio: f.folio, tipo: 'resultado', fecha: h, usuario: u, datos: { concepto: f.concepto, lista: 'beneficiaria', monto: f.monto, acuerdo, reasignacion: true } });
      await anotar(tx, u, 'reasignar', 'programa', programa, `${f.folio} pasa de la lista de espera a beneficiaria; acuerdo ${acuerdo}`);
    });
    return { folio: f.folio };
  }

  // Avance de los apoyos por programa: sale de los mismos registros, sin captura adicional (HU-55).
  async function resumen() {
    const todos = await cargar('', [], await hoy()), salida = [];
    for (const p of await q('select clave, nombre from programas where en_mvp order by clave')) {
      const m = todos.filter((a) => a.programa === p.clave); if (!m.length) continue;
      const suma = (l, fn) => Math.round(l.reduce((t, a) => t + fn(a), 0) * 100) / 100, bajas = m.filter((a) => a.baja_fecha);
      salida.push({ ...p, apoyos: m.length, firmados: m.filter((a) => a.firmada).length, asignado: suma(m.filter((a) => !a.baja_fecha), (a) => a.monto), pagado: suma(m, pagado),
        verificados: m.filter((a) => a.verificada).length, bajas: bajas.length, por_reintegrar: suma(bajas.filter((a) => !a.reintegro_fecha), (a) => a.reintegro || 0),
        reintegrado: suma(bajas.filter((a) => a.reintegro_fecha), (a) => a.reintegro || 0), cerrados: m.filter((a) => a.cerrada).length });
    }
    return salida;
  }

  app.get('/api/apoyos', conSesion('ventanilla', 'area', 'finanzas', 'ejecutora'), ruta(async (req, res) => {
    const u = req.usuario;
    res.json(await cargar('where ($1::text is null or s.delegacion=$1)', [u.perfil === 'ventanilla' ? u.delegacion : null], await hoy()));
  }));
  app.post('/api/apoyos/:id/avanzar', conSesion('ventanilla', 'area', 'finanzas'), ruta(async (req, res) => res.json(await avanzar(req.params.id, req.usuario, req.body))));
  app.post('/api/apoyos/:id/baja', conSesion('ejecutora'), ruta(async (req, res) => res.json(await baja(req.params.id, req.usuario, req.body))));
  app.post('/api/apoyos/:id/reintegro', conSesion('ejecutora'), ruta(async (req, res) => res.json(await reintegro(req.params.id, req.usuario))));
  app.post('/api/asignacion/:programa/reasignar', conSesion('ejecutora'), ruta(async (req, res) => res.status(201).json(await reasignar(req.params.programa, req.usuario, req.body))));

  return { cargar, abrirApoyo, avanzar, baja, reintegro, liberado, reasignar, resumen };
}
