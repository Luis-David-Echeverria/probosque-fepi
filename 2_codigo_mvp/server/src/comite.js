// M4: listado preliminar, sesión del comité, listas según el presupuesto y publicación de resultados.
import * as R from './reglas.js';
import * as C from './constancias.js';
import { COMITES, ORDEN_DIA } from './semilla.js';
import { archivoValido } from './archivos.js';
import { FILAS } from './dictaminacion.js';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const ESTADO_LISTA = { beneficiaria: 'beneficiaria', espera: 'lista de espera', no_factible: 'no factible' };

export function montarComite(app, { db, q, uno, ruta, conSesion, exigir, hoy, anotar, avisar, sello, convocatorias, convocatoriaPorId, criteriosDe, seg }) {
  // Monto que corresponde a la superficie factible, sin pasar del tope del concepto. Con certificación FSC aplican la cuota y el tope de la convocatoria (CONV-035, CONV-037).
  const montoDe = (f) => {
    const p = f.params || {}, fsc = f.datos?.fsc, tope = (fsc && p.supMaxFsc) || f.sup_max || f.sup_factible;
    return Math.min(f.sup_factible, tope) * ((fsc && p.montoFsc) || f.monto_ha || 0);
  };
  const motivoDe = (f) => [f.motivo, f.motivo_juridico].filter(Boolean).join('. ');
  const publico = (f) => ({ folio: f.folio, municipio: f.municipio, concepto: f.concepto, superficie: f.params?.unidad ? null : f.sup_factible, puntos: f.puntos, monto: f.monto, motivo: f.motivo });
  const factible = (f) => f.tecnico === 'factible' && f.juridico === 'procedente';
  const elegida = async (id) => { const c = await convocatoriaPorId(id); exigir(c && c.estado !== 'borrador', 'Esa convocatoria no existe.', 404); return c; };

  // Expedientes que el comité todavía no resuelve, separados en factibles y no factibles.
  async function preliminar(c) {
    const filas = await q(FILAS + ' and s.convocatoria_id=$1 and sc.lista is null order by s.fecha_recepcion, s.folio', [c.id]);
    const listas = filas.filter((f) => f.tecnico && f.juridico);
    return { recibidas: filas.length, listas: listas.length, sinDictamen: filas.length - listas.length, pendientes: filas.filter((f) => !f.tecnico || !f.juridico).map((f) => ({ folio: f.folio, concepto: f.concepto, tecnico: !!f.tecnico, juridico: !!f.juridico })),
      factibles: listas.filter(factible).map((f) => ({ ...f, fecha: f.fecha_recepcion, monto: montoDe(f) })),
      noFactibles: listas.filter((f) => !factible(f)).map((f) => ({ ...f, lista: 'no_factible', motivo: motivoDe(f) })) };
  }
  const clave = (f) => `${f.folio}-${f.concepto_id}`;
  const resumenListado = (p) => ({ factibles: p.factibles.map((f) => ({ clave: clave(f), ...publico(f) })), no_factibles: p.noFactibles.map((f) => ({ clave: clave(f), ...publico(f) })) });
  const ultimoListado = (c) => uno('select * from listados where convocatoria_id=$1 order by id desc limit 1', [c.id]);
  const huella = (d) => JSON.stringify([d.factibles.map((f) => [f.clave, f.superficie, f.puntos]), d.no_factibles.map((f) => f.clave)]);
  const enListado = (d) => new Set([...d.factibles, ...d.no_factibles].map((f) => f.clave));

  // Listado preliminar de solicitudes factibles y no factibles (CC-149, PSAH-148, PEGR-109). Lo que no tiene sus dos dictámenes se queda para otra sesión.
  async function emitirListado(convocatoria, u) {
    const c = await elegida(convocatoria), h = await hoy();
    exigir(!COMITES[c.programa].alCierre || !c.recepcion.abierta, 'Este programa se dictamina al cierre de la convocatoria: primero cierra la recepción.');   // CONV-092
    const p = await preliminar(c);
    exigir(p.listas > 0, p.recibidas ? 'Todavía no hay solicitudes con sus dos dictámenes.' : 'No hay expedientes turnados en esta convocatoria.');
    const { id } = (await db.query('insert into listados (convocatoria_id, programa, fecha, usuario_id, datos) values ($1,$2,$3,$4,$5) returning id', [c.id, c.programa, h, u.id, JSON.stringify(resumenListado(p))])).rows[0];
    await anotar(db, u, 'emitir listado preliminar', 'convocatoria', c.nombre, `${p.factibles.length} factibles, ${p.noFactibles.length} no factibles, ${p.sinDictamen} sin dictamen`);
    return { id };
  }

  async function convocar(convocatoria, u, b = {}) {
    const c = await elegida(convocatoria), comite = COMITES[c.programa], h = await hoy(), l = await ultimoListado(c), p = await preliminar(c), invitacion = b.invitacion || h;
    exigir(l && p.listas > 0, 'Primero emite el listado preliminar.');
    exigir(huella(resumenListado(p)) === huella(l.datos), 'Los dictámenes cambiaron después del listado preliminar: emítelo de nuevo.');
    exigir(!(await uno(`select 1 as x from sesiones_comite where convocatoria_id=$1 and estado='convocada'`, [c.id])), 'Esta convocatoria ya tiene una sesión convocada.');
    exigir(['ordinaria', 'extraordinaria'].includes(b.tipo), 'Elige si la sesión es ordinaria o extraordinaria.');
    exigir(FECHA.test(invitacion) && invitacion <= h, 'La fecha de la invitación no puede ser posterior a hoy.');
    const minima = R.primeraSesion(invitacion, b.tipo, comite.dias);
    exigir(FECHA.test(b.fecha || '') && b.fecha >= h, 'La sesión no puede ser antes de hoy.');
    exigir(b.fecha >= minima, `Una sesión ${b.tipo} con invitación del ${R.enPalabras(invitacion)} puede ser a partir del ${R.enPalabras(minima)}.`);
    exigir(/^\d{2}:\d{2}$/.test(b.hora || ''), 'Captura la hora de la sesión.');
    const lugar = String(b.lugar || '').trim(); exigir(lugar.length > 2, 'Captura el lugar o la plataforma digital.');
    const orden = (b.orden_dia || ORDEN_DIA).map((x) => String(x).trim()).filter(Boolean); exigir(orden.length > 0, 'Captura el orden del día.');
    const { n } = await uno('select count(*)::int as n from sesiones_comite where convocatoria_id=$1', [c.id]);
    const { id } = (await db.query(`insert into sesiones_comite (convocatoria_id, programa, numero, tipo, convocada_en, fecha, hora, lugar, orden_dia, listado_id) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id`,
      [c.id, c.programa, n + 1, b.tipo, invitacion, b.fecha, b.hora, lugar, JSON.stringify(orden), l.id])).rows[0];
    await anotar(db, u, 'convocar sesión', 'comité', c.nombre, `sesión ${b.tipo} ${n + 1}, invitación del ${invitacion}, ${b.fecha} ${b.hora}`);
    return sesion(id);
  }

  // La sesión valida el quórum y la votación. Si se aprueba, reparte el presupuesto y deja las tres listas: beneficiarias, espera y no factibles.
  async function celebrar(id, u, b = {}) {
    const s = await uno('select * from sesiones_comite where id=$1', [id]); exigir(s, 'Esa sesión no existe.', 404);
    exigir(s.estado === 'convocada', 'Esta sesión ya se celebró.');
    const c = await convocatoriaPorId(s.convocatoria_id), comite = COMITES[s.programa], h = await hoy(), acuerdo = String(b.acuerdo || '').trim();
    exigir(h >= s.fecha, `La sesión está convocada para el ${R.enPalabras(s.fecha)}.`);
    const asistentes = b.asistentes || [], qr = R.quorum(comite, asistentes, b.vocales);
    const cargo = (k) => [...comite.integrantes, ...comite.invitados].find(([x]) => x === k)[1];
    exigir(qr.faltan.length === 0, `La sesión no es válida sin ${qr.faltan.map(cargo).join(' ni ')}.`);
    exigir(qr.hay, `No hay quórum: asistieron ${qr.presentes} de ${qr.total} integrantes y se necesitan ${qr.minimo}.`);
    const v = R.votacion(b.votos, qr.presentes), aprobado = v.aprobado;
    exigir(v.validos, `Los votos a favor, en contra y abstenciones deben sumar ${qr.presentes}, que son los integrantes presentes con voto.`);
    const listado = enListado((await uno('select datos from listados where id=$1', [s.listado_id])).datos), p = await preliminar(c), factibles = p.factibles.filter((f) => listado.has(clave(f)));
    const presupuesto = Number(b.presupuesto) || 0;
    if (aprobado) { exigir(presupuesto > 0 || factibles.every((f) => f.monto === 0), 'Captura el presupuesto disponible del programa.'); exigir(acuerdo, 'Captura el número de acuerdo del comité.'); }
    const filas = [...R.asignar(factibles, presupuesto).lista, ...p.noFactibles.filter((f) => listado.has(clave(f)))];
    await db.transaction(async (tx) => {
      await tx.query('update sesiones_comite set estado=$1, asistentes=$2, vocales=$3, votos=$4, presupuesto=$5, acuerdo=$6 where id=$7',
        [aprobado ? 'celebrada' : 'no_aprobada', JSON.stringify(asistentes), JSON.stringify(b.vocales || null), JSON.stringify({ favor: v.favor, contra: v.contra, abstencion: v.abstencion, calidad: v.calidad }), aprobado ? presupuesto : null, acuerdo || null, s.id]);
      if (aprobado) {
        for (const f of filas) await tx.query('update solicitud_conceptos set lista=$1, monto=$2, orden=$3, sesion_id=$4 where solicitud_id=$5 and concepto_id=$6',
          [f.lista, f.lista === 'no_factible' ? null : f.monto, f.orden ?? null, s.id, f.id, f.concepto_id]);
        await tx.query('insert into asignaciones (convocatoria_id, programa, presupuesto, acuerdo, fecha, publicada, sesion_id) values ($1,$2,$3,$4,$5,false,$6)', [c.id, s.programa, presupuesto, acuerdo, h, s.id]);
      }
      await anotar(tx, u, 'celebrar sesión', 'comité', c.nombre, `${aprobado ? `acuerdo ${acuerdo}` : 'las listas no se aprobaron'}: ${v.favor} a favor, ${v.contra} en contra, ${v.abstencion} abstenciones`);
    });
    return sesion(s.id);
  }

  // Publica las listas aprobadas: cada solicitud recibe su acuse de resultado y las beneficiarias abren su apoyo.
  async function publicar(id, u) {
    const s = await uno('select * from sesiones_comite where id=$1', [id]), h = await hoy(), sellado = await sello();
    exigir(s, 'Esa sesión no existe.', 404); exigir(s.estado === 'celebrada', 'Esa sesión no tiene listas aprobadas.');
    const a = await uno('select * from asignaciones where sesion_id=$1', [id]); exigir(!a.publicada, 'Los resultados de esta sesión ya se publicaron.');
    const filas = await q(FILAS + ' and sc.sesion_id=$1 order by sc.orden, s.folio', [id]), n = (l) => filas.filter((f) => f.lista === l).length;
    await db.transaction(async (tx) => {
      for (const f of filas) {
        if (f.lista === 'beneficiaria') await seg.abrirApoyo(tx, { solicitud_id: f.id, concepto_id: f.concepto_id, monto: f.monto });
        await C.sellar(tx, sellado, { solicitud_id: f.id, folio: f.folio, tipo: 'resultado', fecha: h, usuario: u, datos: { concepto: f.concepto, lista: ESTADO_LISTA[f.lista], acuerdo: s.acuerdo,
          ...(f.lista === 'no_factible' ? { motivo: motivoDe(f) } : { monto: f.monto, orden: f.orden, ...(f.puntos != null && { puntos: f.puntos }) }) } });
        await avisar(tx, f.id, h, f.lista === 'no_factible' ? `Tu solicitud ${f.folio} no fue aprobada. ${motivoDe(f)}.` : f.lista === 'espera' ? `Tu solicitud ${f.folio} cumple con los requisitos y quedó en la lista de espera, en el lugar ${f.orden}.` : `Tu solicitud ${f.folio} fue aprobada.`, u);
      }
      await tx.query('update asignaciones set publicada=true, fecha=$1 where id=$2', [h, a.id]);
      await anotar(tx, u, 'publicar resultados', 'programa', s.programa, `acuerdo ${s.acuerdo}: ${n('beneficiaria')} beneficiarias, ${n('espera')} en espera, ${n('no_factible')} no factibles`);
    });
    return sesion(id);
  }

  // Una sesión con sus listas. Es también el contenido del acta.
  async function sesion(id) {
    const s = await uno('select s.*, c.ejercicio, c.nombre as convocatoria, p.nombre as programa_nombre from sesiones_comite s join convocatorias c on c.id=s.convocatoria_id join programas p on p.clave=s.programa where s.id=$1', [id]);
    exigir(s, 'Esa sesión no existe.', 404);
    const comite = COMITES[s.programa], a = await uno('select * from asignaciones where sesion_id=$1', [id]);
    const filas = (await q(FILAS + ' and sc.sesion_id=$1 order by sc.orden, s.folio', [id])).map((f) => ({ clave: clave(f), persona: f.persona, fecha_recepcion: f.fecha_recepcion, lista: f.lista, orden: f.orden,
      ...publico({ ...f, motivo: f.lista === 'no_factible' ? motivoDe(f) : null }) }));
    const de = (l) => filas.filter((f) => f.lista === l), suma = (l) => l.reduce((t, f) => t + (f.monto || 0), 0);
    return { ...s, acta: s.acta && (await uno('select id, nombre from archivos where id=$1', [s.acta])), comite: { nombre: comite.nombre, integrantes: comite.integrantes, invitados: comite.invitados, vocalesPorNumero: !!comite.vocalesPorNumero }, quorum: s.asistentes && R.quorum(comite, s.asistentes, s.vocales || {}),
      publicada: !!a?.publicada, publicada_en: a?.publicada ? a.fecha : null, beneficiarias: de('beneficiaria'), espera: de('espera'), no_factibles: de('no_factible'),
      asignado: suma(de('beneficiaria')), en_espera: suma(de('espera')), listado: (await uno('select datos from listados where id=$1', [s.listado_id])).datos };
  }

  app.get('/api/comite', conSesion('ejecutora', 'area'), ruta(async (req, res) => {
    const todas = await convocatorias(), por = new Map((await q(`select s.convocatoria_id as id, count(*)::int as n from solicitud_conceptos sc join solicitudes s on s.id=sc.solicitud_id where s.turnada_en is not null and sc.lista is null group by s.convocatoria_id`)).map((x) => [x.id, x.n]));
    const lista = todas.map(({ id, programa, programa_nombre, ejercicio, nombre, estado, recepcion }) => ({ id, programa, programa_nombre, ejercicio, nombre, estado, recepcion, por_resolver: por.get(id) || 0 }));
    const pedida = req.query.convocatoria || (lista.find((c) => c.por_resolver) || lista[0])?.id, c = await elegida(pedida), h = await hoy();
    const comite = COMITES[c.programa], pre = await preliminar(c), l = await ultimoListado(c), sesiones = [];
    for (const s of await q('select id from sesiones_comite where convocatoria_id=$1 order by numero desc', [c.id])) sesiones.push(await sesion(s.id));
    // por qué tiene sus puntos cada solicitud: los criterios de prioridad que sí suman. Solo lo ve el comité.
    const criterios = await criteriosDe(c.programa), razones = Object.fromEntries(pre.factibles.map((f) => [clave(f), criterios.map((k) => { const o = k.opciones[f.respuestas?.[k.numero]]; return o?.[1] > 0 && `${k.texto}: ${o[0]}, ${o[1]}`; }).filter(Boolean)]));
    const convocada = sesiones.find((s) => s.estado === 'convocada'), presupuesto = Number(req.query.presupuesto) || 0;
    const simulada = convocada && presupuesto > 0 ? R.asignar(pre.factibles.filter((f) => enListado(convocada.listado).has(clave(f))), presupuesto) : null;
    res.json({ hoy: h, orden_dia: ORDEN_DIA, convocatorias: lista, convocatoria: { id: c.id, programa: c.programa, programa_nombre: c.programa_nombre, ejercicio: c.ejercicio, nombre: c.nombre, estado: c.estado, cierre: c.cierre, recepcion: c.recepcion },
      comite, recibidas: pre.recibidas, sinDictamen: pre.sinDictamen, pendientes: pre.pendientes, preliminar: resumenListado(pre), razones,
      listado: l && pre.listas > 0 ? { id: l.id, fecha: l.fecha, vigente: huella(resumenListado(pre)) === huella(l.datos) } : null, sesiones,
      invitacion: { ordinaria: R.ultimaInvitacion(h, 'ordinaria', comite.dias), extraordinaria: R.ultimaInvitacion(h, 'extraordinaria', comite.dias) },
      simulada: simulada && { ...simulada, lista: simulada.lista.map((f) => ({ clave: clave(f), lista: f.lista, orden: f.orden, fecha_recepcion: f.fecha, ...publico(f) })) }, liberado: await seg.liberado(c) });
  }));
  app.get('/api/comite/sesiones/:id', conSesion('ejecutora', 'area'), ruta(async (req, res) => res.json(await sesion(req.params.id))));
  app.post('/api/comite/:convocatoria/listado', conSesion('ejecutora', 'area'), ruta(async (req, res) => res.status(201).json(await emitirListado(req.params.convocatoria, req.usuario))));
  app.post('/api/comite/:convocatoria/sesiones', conSesion('ejecutora'), ruta(async (req, res) => res.status(201).json(await convocar(req.params.convocatoria, req.usuario, req.body))));
  app.post('/api/comite/sesiones/:id/celebrar', conSesion('ejecutora'), ruta(async (req, res) => res.json(await celebrar(req.params.id, req.usuario, req.body))));
  app.post('/api/comite/sesiones/:id/publicar', conSesion('ejecutora'), ruta(async (req, res) => res.json(await publicar(req.params.id, req.usuario))));

  // El acta se imprime, la firman los integrantes y se guarda escaneada en la sesión.
  app.post('/api/comite/sesiones/:id/acta', conSesion('ejecutora'), ruta(async (req, res) => {
    const s = await uno('select id, estado, programa from sesiones_comite where id=$1', [Number(req.params.id) || 0]), a = await archivoValido(uno, req.body?.archivo);
    exigir(s && s.estado !== 'convocada', 'El acta se adjunta cuando la sesión ya se celebró.', 404); exigir(a, 'Adjunta el acta firmada.');
    await db.query('update sesiones_comite set acta=$1 where id=$2', [a.id, s.id]); await anotar(db, req.usuario, 'adjuntar acta firmada', 'comité', s.programa, a.nombre);
    res.json(await sesion(s.id));
  }));

  // Resultados públicos: los totales se calculan de los mismos registros, y no llevan nombres (PSAH-055).
  app.get('/api/publico/resultados', ruta(async (req, res) => {
    const salida = [];
    for (const a of await q('select a.*, p.nombre, c.ejercicio, c.nombre as convocatoria from asignaciones a join programas p on p.clave=a.programa join convocatorias c on c.id=a.convocatoria_id where a.publicada order by c.ejercicio desc, a.programa, a.id')) {
      const filas = await q(FILAS + ' and sc.sesion_id=$1 order by sc.orden, s.folio', [a.sesion_id]);
      const de = (l) => filas.filter((f) => f.lista === l).map((f) => publico({ ...f, motivo: l === 'no_factible' ? motivoDe(f) : undefined }));
      const total = (l, campo) => l.reduce((t, f) => t + (f[campo] || 0), 0), ben = de('beneficiaria'), esp = de('espera');
      salida.push({ id: a.id, convocatoria: a.convocatoria, ejercicio: a.ejercicio, programa: a.programa, nombre: a.nombre, acuerdo: a.acuerdo, fecha: a.fecha, presupuesto: a.presupuesto, beneficiarias: ben, espera: esp, no_factibles: de('no_factible'),
        totales: { beneficiarias: ben.length, superficie: total(ben, 'superficie'), monto: total(ben, 'monto'), espera: esp.length, monto_espera: total(esp, 'monto') } });
    }
    res.json(salida);
  }));
  return { emitirListado, convocar, celebrar, publicar };
}
