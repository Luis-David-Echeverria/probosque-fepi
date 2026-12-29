// M5 a M7: lo que pasa con un apoyo después de que el comité lo aprueba. Contrato, firma, ministraciones, informe final, verificación en campo,
// bajas, reintegros, reasignación de lo liberado y cierre (HU-12, HU-14, HU-15, HU-16, HU-17, HU-19 y HU-20). Cada paso deja su acuse en el expediente.
import * as R from './reglas.js';
import * as C from './constancias.js';

const QUIEN = { area: 'el área responsable del programa', ventanilla: 'la Delegación', finanzas: 'la Dirección de Administración y Finanzas', ejecutora: 'la instancia ejecutora' };

export function montarSeguimiento(app, { db, q, uno, ruta, conSesion, exigir, hoy, anotar, avisar, convocatoriaPorId, sello }) {
  const APOYOS = `select a.*, s.folio, s.delegacion, d.nombre as delegacion_nombre, p.nombre as persona, m.nombre as municipio, k.nombre as concepto, k.programa,
      sc.sup_factible, c.ejercicio, s.convocatoria_id, k.params, s.formato->>'propuesta' as propuesta, (select nombre from archivos where id=a.informe_archivo) as informe_nombre
    from apoyos a join solicitudes s on s.id=a.solicitud_id join solicitud_conceptos sc on sc.solicitud_id=a.solicitud_id and sc.concepto_id=a.concepto_id
    join conceptos k on k.id=a.concepto_id join personas p on p.id=s.persona_id join predios pr on pr.id=s.predio_id join municipios m on m.id=pr.municipio_id
    join delegaciones d on d.clave=s.delegacion join convocatorias c on c.id=s.convocatoria_id`;
  const pagado = (a) => a.pagos.filter((x) => x.dispersada).reduce((t, x) => t + x.monto, 0);
  async function cargar(donde = '', params = [], h) {
    const filas = await q(`${APOYOS} ${donde} order by s.folio, a.id`, params), pagos = await q('select * from pagos order by numero'), plantas = await q('select * from plantas');
    return filas.map((a) => { const ps = pagos.filter((x) => x.apoyo_id === a.id); return { ...a, pagos: ps, planta: plantas.find((x) => x.apoyo_id === a.id) || null, etapa: R.etapa(a, ps, h) }; });
  }
  const abrirApoyo = (tx, f) => tx.query('insert into apoyos (solicitud_id, concepto_id, monto) values ($1,$2,$3)', [f.solicitud_id, f.concepto_id, f.monto]);

  // Da el siguiente paso de un apoyo. Qué paso toca lo decide la regla de etapas, no quien llama.
  async function avanzar(id, u, b = {}) {
    const h = await hoy(), llave = await sello();
    const a = (await cargar('where a.id=$1', [id], h))[0];
    exigir(a, 'Ese apoyo no existe.', 404);
    const e = a.etapa, pago = a.pagos.find((x) => x.numero === e.pago);
    exigir(e.toca, 'Este apoyo ya no tiene pasos pendientes.');
    exigir(e.clave !== 'firma_vencida', `El plazo para firmar venció el ${a.limite_firma}. Es causa de baja.`);
    exigir(!['incumplimiento', 'reintegro'].includes(e.clave), 'Este apoyo tiene un incumplimiento: lo resuelve la instancia ejecutora con la baja y el reintegro.');
    exigir(u.perfil === e.toca, `Este paso le toca a ${QUIEN[e.toca]}.`, 403);
    exigir(u.perfil !== 'ventanilla' || u.delegacion === a.delegacion, 'Ese apoyo es de otra Delegación.', 403);
    const pct = Number(b.pct);
    if (e.clave === 'notificar') exigir(String(b.medio || '').trim(), 'Captura el medio por el que se notificó a la persona.');
    if (e.clave === 'firmar' && a.programa !== 'PSAHEM') exigir(b.documento_bancario, 'Para firmar hay que recibir la copia del documento bancario.');
    if (e.clave === 'dispersar') {
      // PSAHEM paga con cheque; los demás por transferencia y, solo con causa justificada, con cheque
      exigir(['transferencia', 'cheque'].includes(b.medio), 'Elige si el pago fue por transferencia o con cheque.');
      exigir(a.programa !== 'PSAHEM' || b.medio === 'cheque', 'PSAHEM entrega el apoyo con cheque.');
      exigir(a.programa === 'PSAHEM' || b.medio === 'transferencia' || String(b.justificacion || '').trim().length > 4, 'Escribe la causa justificada para pagar con cheque.');
    }
    const esperados = Number(b.esperados), entregados = Number(b.entregados);
    if (e.clave === 'reportes') exigir(Number.isInteger(esperados) && Number.isInteger(entregados) && esperados >= 1 && esperados <= 6 && entregados >= 0 && entregados <= esperados, 'Captura cuántos reportes tocaban en el periodo y cuántos se entregaron.');
    if (e.clave === 'verificar') {
      exigir(b.pct !== '' && b.pct != null && pct >= 0 && pct <= 100, 'Captura el porcentaje de la superficie en el que se realizaron las actividades, de 0 a 100.');
      exigir(b.minuta, 'Sin la minuta de verificación firmada no se puede liberar el pago.');
    }
    const consecutivo = e.clave === 'contrato' ? (await uno(`select count(*)::int as n from apoyos a join conceptos k on k.id=a.concepto_id join convocatorias e on e.id=k.convocatoria_id where k.programa=$1 and e.ejercicio=$2 and a.contrato is not null`, [a.programa, a.ejercicio])).n + 1 : 0;
    await db.transaction(async (tx) => {
      const acuse = (tipo, datos) => C.sellar(tx, llave, { solicitud_id: a.solicitud_id, folio: a.folio, tipo, fecha: h, usuario: u, datos: { concepto: a.concepto, ...datos } });
      let detalle = '';
      if (e.clave === 'contrato') {
        const contrato = `CA-${a.programa}-${a.ejercicio}-${String(consecutivo).padStart(3, '0')}`; detalle = contrato;
        await tx.query('update apoyos set contrato=$1 where id=$2', [contrato, a.id]);
      } else if (e.clave === 'notificar') {
        const limite = R.limiteFirma(h); detalle = `${b.medio}; firma hasta el ${limite}`;
        await tx.query('update apoyos set notificada=$1, medio=$2, limite_firma=$3 where id=$4', [h, String(b.medio).trim(), limite, a.id]);
        await acuse('notificacion', { medio: String(b.medio).trim(), limite_firma: limite, contrato: a.contrato });
        await avisar(tx, a.solicitud_id, h, `Preséntate en tu Delegación a firmar el Contrato de Adhesión ${a.contrato} a más tardar el ${R.enPalabras(limite)}.`, u);
      } else if (e.clave === 'firmar') {
        await tx.query('update apoyos set firmada=$1 where id=$2', [h, a.id]);
        const ms = R.ministraciones(a.programa, a.sup_factible, a.monto); detalle = `${a.contrato}, ${ms.length} ministración${ms.length > 1 ? 'es' : ''}`;
        for (const m of ms) await tx.query('insert into pagos (apoyo_id, numero, monto) values ($1,$2,$3)', [a.id, m.numero, m.monto]);
        await acuse('contrato', { contrato: a.contrato, monto: a.monto, superficie: a.sup_factible, ministraciones: ms.map((m) => m.monto) });
      } else if (e.clave === 'reportes') {   // el monto de la ministración baja con los reportes que no se entregaron (PEGR-065, PEGR-068)
        const monto = R.montoPorReportes(pago.monto, esperados, entregados); detalle = `ministración ${pago.numero}: ${entregados} de ${esperados} reportes`;
        await tx.query('update pagos set reportes_esperados=$1, reportes_entregados=$2, monto=$3, cancelada=$4 where id=$5', [esperados, entregados, monto, monto === 0, pago.id]);
        await acuse('reportes', { ministracion: pago.numero, reportes: `${entregados} de ${esperados}`, monto });
      } else if (e.clave === 'informar') {
        await tx.query('update apoyos set comprobada=$1 where id=$2', [h, a.id]); await acuse('informe_nucleo', { contrato: a.contrato });
      } else if (e.clave === 'solicitar') {
        detalle = `ministración ${pago.numero}`; await tx.query('update pagos set solicitada=$1 where id=$2', [h, pago.id]);
      } else if (e.clave === 'dispersar') {
        detalle = `ministración ${pago.numero} por ${b.medio}${b.medio === 'cheque' && b.justificacion ? `: ${String(b.justificacion).trim()}` : ''}`; await tx.query('update pagos set dispersada=$1, medio=$2 where id=$3', [h, b.medio, pago.id]);
        await acuse('pago', { ministracion: pago.numero, monto: pago.monto, medio: b.medio });
        await avisar(tx, a.solicitud_id, h, b.medio === 'cheque' ? `El cheque del pago ${pago.numero} está listo: recógelo en tu Delegación.` : `Se transfirió el pago ${pago.numero} a tu cuenta.`, u);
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
      if (R.etapa({ ...ahora, programa: a.programa }, ps, h).clave === 'cerrado' && !ahora.cerrada) {
        await tx.query('update apoyos set cerrada=$1 where id=$2', [h, a.id]);
        await acuse('cierre', { contrato: a.contrato, pagado: ps.filter((x) => x.dispersada).reduce((t, x) => t + x.monto, 0), ...(ahora.pct != null && { realizado_pct: ahora.pct }) });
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
  // Un reintegro solo se cierra con el depósito registrado (HU-19).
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
  async function liberado(c) {
    const h = await hoy(), programa = c.programa;
    const { presupuesto } = await uno('select sum(presupuesto) as presupuesto from asignaciones where convocatoria_id=$1 and programa=$2 and publicada', [c.id, programa]);
    if (presupuesto == null) return null;
    const comprometido = (await cargar('where k.programa=$1 and s.convocatoria_id=$2', [programa, c.id], h))
      .reduce((t, a) => t + (a.baja_fecha ? (a.reintegro_fecha ? 0 : a.reintegro || 0) : a.cerrada ? pagado(a) : a.monto), 0);
    const siguiente = await uno(`select sc.solicitud_id, sc.concepto_id, sc.monto, sc.orden, s.folio, k.nombre as concepto from solicitud_conceptos sc join solicitudes s on s.id=sc.solicitud_id
      join conceptos k on k.id=sc.concepto_id join asignaciones x on x.sesion_id=sc.sesion_id and x.publicada
      where k.programa=$1 and s.convocatoria_id=$2 and sc.lista='espera' order by sc.sesion_id, sc.orden limit 1`, [programa, c.id]);
    return { disponible: Math.round((presupuesto - comprometido) * 100) / 100, siguiente: siguiente || null };
  }
  async function reasignar(convocatoria, u, b = {}) {
    const c = await convocatoriaPorId(convocatoria); exigir(c, 'Esa convocatoria no existe.', 404);
    const acuerdo = String(b.acuerdo || '').trim(), h = await hoy(), llave = await sello(), l = await liberado(c);
    exigir(l, 'Los resultados de este programa no se han publicado.'); exigir(acuerdo, 'Captura el acuerdo del comité que autoriza la reasignación.');
    exigir(l.siguiente, 'No hay solicitudes en la lista de espera de este programa.');
    exigir(l.siguiente.monto <= l.disponible, `Lo disponible (${l.disponible}) no alcanza para la siguiente solicitud de la lista de espera, que necesita ${l.siguiente.monto}.`);
    const f = l.siguiente;
    await db.transaction(async (tx) => {
      await tx.query(`update solicitud_conceptos set lista='beneficiaria' where solicitud_id=$1 and concepto_id=$2`, [f.solicitud_id, f.concepto_id]);
      await abrirApoyo(tx, f);
      await C.sellar(tx, llave, { solicitud_id: f.solicitud_id, folio: f.folio, tipo: 'resultado', fecha: h, usuario: u, datos: { concepto: f.concepto, lista: 'beneficiaria', monto: f.monto, acuerdo, reasignacion: true } });
      await avisar(tx, f.solicitud_id, h, `Tu solicitud ${f.folio} pasó de la lista de espera a aprobada.`, u);
      await anotar(tx, u, 'reasignar', 'convocatoria', c.nombre, `${f.folio} pasa de la lista de espera a beneficiaria; acuerdo ${acuerdo}`);
    });
    return { folio: f.folio };
  }

  // Avance de los apoyos por programa: sale de los mismos registros, sin captura adicional (HU-20).
  async function resumen(ejercicio) {
    const todos = await cargar('where c.ejercicio=$1', [ejercicio], await hoy()), salida = [];
    for (const p of await q('select clave, nombre from programas where en_mvp order by clave')) {
      const m = todos.filter((a) => a.programa === p.clave); if (!m.length) continue;
      const suma = (l, fn) => Math.round(l.reduce((t, a) => t + fn(a), 0) * 100) / 100, bajas = m.filter((a) => a.baja_fecha);
      salida.push({ ...p, apoyos: m.length, firmados: m.filter((a) => a.firmada).length, asignado: suma(m.filter((a) => !a.baja_fecha), (a) => a.monto), pagado: suma(m, pagado),
        verificados: m.filter((a) => a.verificada).length, bajas: bajas.length, por_reintegrar: suma(bajas.filter((a) => !a.reintegro_fecha), (a) => a.reintegro || 0),
        reintegrado: suma(bajas.filter((a) => a.reintegro_fecha), (a) => a.reintegro || 0), cerrados: m.filter((a) => a.cerrada).length });
    }
    return salida;
  }

  // Entrega de planta de Plantaciones: el área emite el vale y la Delegación registra cuando se recoge en el vivero (PLAN-007, PLAN-074, PLAN-077, PLAN-079).
  async function emitirVale(id, u, b = {}) {
    const h = await hoy(), llave = await sello(), a = (await cargar('where a.id=$1', [id], h))[0];
    exigir(a, 'Ese apoyo no existe.', 404); exigir(a.programa === 'PLAN', 'Solo Plantaciones Sustentables entrega planta.');
    exigir(!a.baja_fecha && !a.cerrada, 'Este apoyo ya está cerrado o dado de baja.'); exigir(!a.planta, 'Este apoyo ya tiene su vale de salida de planta.');
    const especie = String(b.especie || '').trim(), vivero = String(b.vivero || '').trim(), piezas = Number(b.piezas), tope = Math.floor(a.sup_factible * (a.params?.plantaMax || 2500));
    exigir(especie.length > 2, 'Captura la especie.'); exigir(vivero.length > 2, 'Captura el vivero donde se recoge.');
    exigir(Number.isInteger(piezas) && piezas > 0 && piezas <= tope, `Para ${a.sup_factible} hectáreas se pueden entregar hasta ${tope} piezas.`);
    const { n } = await uno('select count(*)::int as n from plantas p join apoyos x on x.id=p.apoyo_id join solicitudes s on s.id=x.solicitud_id join convocatorias e on e.id=s.convocatoria_id where e.ejercicio=$1', [a.ejercicio]), vale = `VP-${a.ejercicio}-${String(n + 1).padStart(3, '0')}`, limite = R.limitePlanta(h);
    await db.transaction(async (tx) => {
      await tx.query('insert into plantas (apoyo_id, especie, piezas, vivero, vale, emitido, limite) values ($1,$2,$3,$4,$5,$6,$7)', [a.id, especie, piezas, vivero, vale, h, limite]);
      await C.sellar(tx, llave, { solicitud_id: a.solicitud_id, folio: a.folio, tipo: 'vale_planta', fecha: h, usuario: u, datos: { vale, especie, piezas, vivero, limite_planta: limite } });
      await anotar(tx, u, 'emitir vale de planta', 'apoyo', a.folio, `${vale}: ${piezas} piezas de ${especie}`);
    });
    return (await cargar('where a.id=$1', [id], h))[0];
  }
  async function entregarPlanta(id, u) {
    const h = await hoy(), llave = await sello(), a = (await cargar('where a.id=$1', [id], h))[0];
    exigir(a, 'Ese apoyo no existe.', 404); exigir(u.delegacion === a.delegacion, 'Ese apoyo es de otra Delegación.', 403);
    exigir(a.planta && !a.planta.entregada, 'Este apoyo no tiene planta pendiente de entregar.');
    await db.transaction(async (tx) => {
      await tx.query('update plantas set entregada=$1 where id=$2', [h, a.planta.id]);
      await C.sellar(tx, llave, { solicitud_id: a.solicitud_id, folio: a.folio, tipo: 'entrega_planta', fecha: h, usuario: u, datos: { vale: a.planta.vale, especie: a.planta.especie, piezas: a.planta.piezas, vivero: a.planta.vivero } });
      await anotar(tx, u, 'entregar planta', 'apoyo', a.folio, `${a.planta.vale}: ${a.planta.piezas} piezas`);
    });
    return (await cargar('where a.id=$1', [id], h))[0];
  }

  // ---------- nómina: Finanzas dispersa en un solo lote las ministraciones que el área ya solicitó. Cada pago conserva su acuse.
  const fila = (a, p) => ({ pago_id: p.id, apoyo_id: a.id, folio: a.folio, persona: a.propuesta || a.persona, programa: a.programa, concepto: a.concepto, contrato: a.contrato, delegacion: a.delegacion_nombre, numero: p.numero, monto: p.monto, solicitada: p.solicitada });
  async function porPagar() {
    return (await cargar('', [], await hoy())).filter((a) => a.etapa.clave === 'dispersar').map((a) => fila(a, a.pagos.find((p) => p.numero === a.etapa.pago)));
  }
  async function nomina(id) {
    const n = await uno('select n.*, u.nombre as elaboro from nominas n left join usuarios u on u.id=n.usuario_id where n.id=$1', [Number(id) || 0]); exigir(n, 'Esa nómina no existe.', 404);
    const apoyos = await cargar('where a.id in (select apoyo_id from pagos where nomina_id=$1)', [n.id], await hoy());
    return { ...n, pagos: apoyos.flatMap((a) => a.pagos.filter((p) => p.nomina_id === n.id).map((p) => fila(a, p))) };
  }
  async function dispersarNomina(u, b = {}) {
    const ids = [...new Set((b.pagos || []).map(Number))], pendientes = await porPagar(), lote = pendientes.filter((p) => ids.includes(p.pago_id)), justificacion = String(b.justificacion || '').trim();
    exigir(lote.length > 0 && lote.length === ids.length, 'Elige los pagos de la nómina entre los que ya están solicitados.');
    exigir(['transferencia', 'cheque'].includes(b.medio), 'Elige si la nómina se paga por transferencia o con cheque.');
    // PSAHEM paga con cheque; los demás por transferencia y, solo con causa justificada, con cheque
    const fuera = lote.find((p) => (p.programa === 'PSAHEM') !== (b.medio === 'cheque') && !(b.medio === 'cheque' && justificacion.length > 4));
    exigir(!fuera, fuera?.programa === 'PSAHEM' ? `El pago de ${fuera?.folio} es de PSAHEM, que se entrega con cheque.` : `Escribe la causa justificada para pagar con cheque el folio ${fuera?.folio}.`);
    const h = await hoy(), { n } = await uno('select count(*)::int as n from nominas where fecha like $1', [`${h.slice(0, 4)}%`]), total = Math.round(lote.reduce((t, p) => t + p.monto, 0) * 100) / 100;
    const { id } = await uno('insert into nominas (numero, fecha, medio, justificacion, total, usuario_id) values ($1,$2,$3,$4,$5,$6) returning id', [`NOM-${h.slice(0, 4)}-${String(n + 1).padStart(3, '0')}`, h, b.medio, justificacion || null, total, u.id]);
    for (const p of lote) { await avanzar(p.apoyo_id, u, { medio: b.medio, justificacion }); await db.query('update pagos set nomina_id=$1 where id=$2', [id, p.pago_id]); }
    await anotar(db, u, 'dispersar nómina', 'nomina', id, `${lote.length} pagos, ${total}`);
    return nomina(id);
  }
  app.get('/api/nominas', conSesion('finanzas', 'ejecutora'), ruta(async (req, res) => res.json({ por_pagar: await porPagar(),
    nominas: await q('select n.id, n.numero, n.fecha, n.medio, n.total, (select count(*)::int from pagos p where p.nomina_id=n.id) as pagos from nominas n order by n.id desc') })));
  app.post('/api/nominas', conSesion('finanzas'), ruta(async (req, res) => res.status(201).json(await dispersarNomina(req.usuario, req.body))));

  app.get('/api/apoyos', conSesion('ventanilla', 'area', 'finanzas', 'ejecutora'), ruta(async (req, res) => {
    const u = req.usuario;
    res.json(await cargar('where ($1::text is null or s.delegacion=$1)', [u.perfil === 'ventanilla' ? u.delegacion : null], await hoy()));
  }));
  app.post('/api/apoyos/:id/avanzar', conSesion('ventanilla', 'area', 'finanzas'), ruta(async (req, res) => res.json(await avanzar(req.params.id, req.usuario, req.body))));
  app.post('/api/apoyos/:id/baja', conSesion('ejecutora'), ruta(async (req, res) => res.json(await baja(req.params.id, req.usuario, req.body))));
  app.post('/api/apoyos/:id/planta', conSesion('area'), ruta(async (req, res) => res.status(201).json(await emitirVale(req.params.id, req.usuario, req.body))));
  app.post('/api/apoyos/:id/planta/entregar', conSesion('ventanilla'), ruta(async (req, res) => res.json(await entregarPlanta(req.params.id, req.usuario))));
  app.post('/api/apoyos/:id/reintegro', conSesion('ejecutora'), ruta(async (req, res) => res.json(await reintegro(req.params.id, req.usuario))));
  app.post('/api/comite/:convocatoria/reasignar', conSesion('ejecutora'), ruta(async (req, res) => res.status(201).json(await reasignar(req.params.convocatoria, req.usuario, req.body))));

  return { cargar, abrirApoyo, avanzar, baja, reintegro, liberado, reasignar, resumen, emitirVale, entregarPlanta, nomina, dispersarNomina };
}
