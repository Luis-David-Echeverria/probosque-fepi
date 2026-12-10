// Datos de ejemplo para demostrar el sistema sin capturar todo a mano. Solo se cargan con DATOS_EJEMPLO=1 y si no hay solicitudes.
// Son ficticios: ninguna persona ni predio existe. Las reglas (plazo, folio, puntaje) son las mismas que usa el sistema.
import * as R from './reglas.js';
import * as C from './constancias.js';

const CASOS = [   // [municipio, concepto, superficie, tipo, estado al que llega]
  ['Toluca', 'PSA-ALTA', 120, 'nucleo_agrario', 'dictaminada'], ['Zinacantepec', 'PSA-ALTA', 85, 'propietario', 'dictaminada'], ['Valle de Bravo', 'PSA-ALTA', 300, 'nucleo_agrario', 'dictaminada'],
  ['Amanalco', 'PSA-ALTA', 210, 'nucleo_agrario', 'dictaminada'], ['Temascaltepec', 'PSA-MEDIA', 60, 'propietario', 'dictaminada'], ['Villa de Allende', 'PSA-ALTA', 150, 'nucleo_agrario', 'dictaminada'],
  ['Ocuilan', 'PSA-ALTA', 95, 'poseedor', 'no_factible'], ['Tenancingo', 'PSA-MEDIA', 40, 'propietario', 'no_procede'], ['Jilotepec', 'PSA-ALTA', 180, 'nucleo_agrario', 'dictaminada'],
  ['Amecameca', 'PSA-ALTA', 260, 'nucleo_agrario', 'turnada'], ['Texcoco', 'CC', 35, 'propietario', 'dictaminada'], ['Atlacomulco', 'CC', 12, 'propietario', 'dictaminada'],
  ['Lerma', 'CC', 48, 'nucleo_agrario', 'dictaminada'], ['Toluca', 'PSA-ALTA', 70, 'propietario', 'pendiente'], ['Metepec', 'PFC', 8, 'propietario', 'completa'],
];

export async function cargarEjemplo(db) {
  const q = async (sql, p = []) => (await db.query(sql, p)).rows;
  if ((await q('select count(*)::int as n from solicitudes'))[0].n > 0) return;
  const c = (await q('select * from convocatorias order by ejercicio desc limit 1'))[0];
  const inhabiles = (await q('select fecha from dias_inhabiles where convocatoria_id=$1', [c.id])).map((x) => x.fecha);
  const requisitos = await q('select * from requisitos where convocatoria_id=$1 order by numero', [c.id]);
  const conceptos = await q('select * from conceptos where convocatoria_id=$1', [c.id]);
  const consecutivo = {}, llave = await C.secreto(db);
  const quien = (nombre) => ({ id: null, nombre });
  for (const [i, [municipio, clave, superficie, tipo, llega]] of CASOS.entries()) {
    const mun = (await q('select m.*, d.nombre as delegacion_nombre from municipios m join delegaciones d on d.clave=m.delegacion where m.nombre=$1', [municipio]))[0], k = conceptos.find((x) => x.clave === clave);
    const recepcion = `2026-02-${String(3 + i).padStart(2, '0')}`, n = (consecutivo[mun.delegacion] = (consecutivo[mun.delegacion] || 0) + 1);
    const nombre = tipo === 'nucleo_agrario' ? `Ejido de ejemplo ${i + 1}` : `Persona de ejemplo ${i + 1}`;
    const persona = (await q('insert into personas (tipo, nombre, curp, creada) values ($1,$2,null,$3) returning id', [tipo, nombre, recepcion]))[0];
    const predio = (await q('insert into predios (nombre, municipio_id, localidad) values ($1,$2,$3) returning id', [`Predio de ejemplo ${i + 1}`, mun.id, 'Localidad de ejemplo']))[0];
    const s = (await q(`insert into solicitudes (folio, convocatoria_id, delegacion, persona_id, predio_id, fecha_recepcion, fecha_limite, turnada_en) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
      [R.folio(c.ejercicio, mun.delegacion, n), c.id, mun.delegacion, persona.id, predio.id, llega === 'pendiente' ? '2026-03-09' : recepcion,
        R.fechaLimite(llega === 'pendiente' ? '2026-03-09' : recepcion, c.plazo_dias, inhabiles, c.cierre), ['pendiente', 'completa'].includes(llega) ? null : recepcion]))[0];
    await db.query('insert into solicitud_conceptos (solicitud_id, concepto_id, superficie) values ($1,$2,$3)', [s.id, k.id, superficie]);
    const aplican = R.requisitosAplicables(requisitos, { tipo, representante: false, certificado: false, refrendo: false, docLegalVigente: false, conceptos: [k] });
    for (const [j, r] of aplican.entries()) await db.query('insert into documentos (solicitud_id, requisito_id, entregado) values ($1,$2,$3)', [s.id, r.id, llega !== 'pendiente' || j < 2]);
    const acuse = (tipo, usuario, datos) => C.sellar(db, llave, { solicitud_id: s.id, folio: R.folio(c.ejercicio, mun.delegacion, n), tipo, fecha: recepcion, usuario, datos });
    const faltan = llega === 'pendiente' ? aplican.slice(2).map((r) => r.numero) : [];
    await acuse('recepcion', quien(`Ventanilla ${mun.delegacion_nombre}`), { recibida: recepcion, conceptos: [`${k.nombre}: ${superficie} ha`], documentos_faltantes: faltan });
    if (['pendiente', 'completa'].includes(llega)) continue;
    await acuse('turno', quien(`Ventanilla ${mun.delegacion_nombre}`), { documentos: aplican.length });
    if (llega === 'turnada') continue;
    // dictámenes: la tabla de puntos se contesta con opciones variadas para que los puntajes sean distintos
    const criterios = await q('select numero, opciones from criterios where programa=$1 order by numero', [k.programa]);
    const respuestas = Object.fromEntries(criterios.map((cr) => [cr.numero, (i * 3 + cr.numero) % cr.opciones.length]));
    if (llega === 'no_factible') await db.query(`update solicitud_conceptos set tecnico='no_factible', motivo=$1 where solicitud_id=$2`, ['La cobertura arbolada es menor al mínimo del concepto (CONV-033)', s.id]);
    else await db.query(`update solicitud_conceptos set tecnico='factible', sup_factible=$1, respuestas=$2, puntos=$3 where solicitud_id=$4`,
      [Math.round(superficie * 0.9), criterios.length ? JSON.stringify(respuestas) : null, criterios.length ? R.puntaje(criterios, respuestas).puntos : null, s.id]);
    await db.query('update solicitudes set juridico=$1, motivo_juridico=$2 where id=$3', llega === 'no_procede'
      ? ['no_procedente', 'El documento de propiedad no está a nombre de la persona solicitante', s.id] : ['procedente', null, s.id]);
    await acuse('dictamen_tecnico', quien('Área responsable del programa'), llega === 'no_factible' ? { concepto: k.nombre, resultado: 'no factible' }
      : { concepto: k.nombre, resultado: 'factible', superficie_factible: Math.round(superficie * 0.9) });
    await acuse('dictamen_juridico', quien('Unidad Jurídica'), { resultado: llega === 'no_procede' ? 'no procedente' : 'procedente' });
  }
  // un pre-registro listo para que la ventanilla de Toluca lo reciba
  const toluca = (await q(`select * from municipios where nombre='Toluca'`))[0];
  await db.query('insert into preregistros (clave, convocatoria_id, delegacion, creado, datos) values ($1,$2,$3,$4,$5)', ['PRE-EJEMPLO', c.id, toluca.delegacion, '2026-03-09', JSON.stringify({
    tipo: 'propietario', nombre: 'Persona de ejemplo en línea', curp: '', representante: false, predio: 'Predio de ejemplo La Cañada', municipio_id: toluca.id, localidad: 'Localidad de ejemplo',
    certificado: false, conceptos: [{ id: conceptos.find((x) => x.clave === 'PSA-ALTA').id, superficie: 90 }], refrendo_folio: '', doc_legal_vigente: false, listos: [1, 2, 3] })]);
}

// Segunda parte: deja Capturando Carbono con resultados publicados y tres apoyos en etapas distintas, para mostrar el seguimiento sin recorrerlo todo.
// Usa los mismos servicios que la aplicación (publicar y avanzar), así que aplican las mismas reglas y cada paso deja su acuse.
export async function avanzarEjemplo(db, s) {
  const q = async (sql, p = []) => (await db.query(sql, p)).rows;
  if ((await q('select count(*)::int as n from apoyos'))[0].n > 0 || !(await q(`select 1 from preregistros where clave='PRE-EJEMPLO'`)).length) return;
  const u = Object.fromEntries((await q('select id, usuario, nombre, perfil, delegacion from usuarios')).map((x) => [x.usuario, x]));
  await s.publicar('CC', u.ejecutora, { presupuesto: 200000, acuerdo: 'CC-01/2026' });
  const apoyos = await s.cargar('', [], '2026-03-10'), de = (municipio) => apoyos.find((a) => a.municipio === municipio);
  const ventanilla = (a) => ({ id: null, perfil: 'ventanilla', delegacion: a.delegacion, nombre: `Ventanilla ${a.delegacion_nombre}` });
  const pasos = async (a, hasta) => {   // avanza en el orden del trámite hasta la etapa indicada
    for (let i = 0; i < 20; i++) {
      const e = (await s.cargar('where a.id=$1', [a.id], '2026-03-10'))[0].etapa;
      if (e.clave === hasta || !e.toca) return;
      await s.avanzar(a.id, e.toca === 'ventanilla' ? ventanilla(a) : e.toca === 'area' ? u['area.tecnica'] : u.finanzas,
        { medio: e.clave === 'dispersar' ? 'transferencia' : 'teléfono', documento_bancario: true, pct: 100, minuta: true });
    }
  };
  await pasos(de('Texcoco'), 'cerrado');      // recorrido completo
  await pasos(de('Atlacomulco'), 'recibido'); // primera ministración dispersada, falta confirmar que se recibió
  await pasos(de('Lerma'), 'notificar');      // contrato generado: la ventanilla de Toluca notifica y cita a firma
}
