// Datos de ejemplo para recorrer el sistema sin capturar todo a mano. Solo se cargan con DATOS_EJEMPLO=1 y si no hay solicitudes.
// Son ficticios: ninguna persona ni predio existe. Las reglas (plazo, folio, puntaje, quórum, pagos) son las mismas que usa el sistema.
// Hay dos ejercicios: 2025, ya ejecutado, para los refrendos, el padrón y el informe anual; y 2026, con la recepción abierta y expedientes en cada etapa.
import * as R from './reglas.js';
import * as C from './constancias.js';
import { puntosJuridicos } from './dictaminacion.js';
import { ORDEN_DIA } from './semilla.js';

export const HOY_EJEMPLO = '2026-03-26';
const N = 'nucleo_agrario', P = 'propietario', E = 'poseedor';
// [municipio, concepto, superficie, tipo, recepción, hasta dónde llega]
const CASOS_2025 = [
  ['Toluca', 'PSA-ALTA', 80, P, '2025-02-10', 'dictaminada'], ['Amanalco', 'PSA-ALTA', 120, N, '2025-02-11', 'dictaminada'], ['Texcoco', 'CC', 12, P, '2025-02-12', 'dictaminada'], ['Atlacomulco', 'CC', 10, P, '2025-02-13', 'dictaminada'],
  ['Lerma', 'CC', 30, N, '2025-02-14', 'dictaminada'], ['Villa del Carbón', 'CC', 20, E, '2025-02-17', 'dictaminada'], ['Metepec', 'PFC', 8, P, '2025-02-18', 'dictaminada'], ['Zacualpan', 'PFC', 5, P, '2025-02-19', 'dictaminada'],
];
const CASOS_2026 = [
  ['Toluca', 'PSA-ALTA', 120, N, '2026-02-03', 'dictaminada'], ['Zinacantepec', 'PSA-ALTA', 85, P, '2026-02-04', 'dictaminada'], ['Valle de Bravo', 'PSA-ALTA', 300, N, '2026-02-05', 'dictaminada'],
  ['Villa de Allende', 'PSA-ALTA', 150, N, '2026-02-06', 'dictaminada'], ['Temascaltepec', 'PSA-MEDIA', 60, P, '2026-02-09', 'dictaminada'], ['Jilotepec', 'PSA-ALTA', 180, N, '2026-02-10', 'dictaminada'],
  ['Ocuilan', 'PSA-ALTA', 95, E, '2026-02-11', 'no_factible'], ['Tenancingo', 'PSA-MEDIA', 40, P, '2026-02-12', 'no_procede'], ['Amecameca', 'PSA-ALTA', 260, N, '2026-02-13', 'visitada'], ['Toluca', 'PSA-ALTA', 70, P, '2026-03-12', 'turnada'],
  ['Texcoco', 'CC', 35, P, '2026-02-16', 'dictaminada'], ['Atlacomulco', 'CC', 12, P, '2026-02-17', 'dictaminada'], ['Lerma', 'CC', 48, N, '2026-02-18', 'dictaminada'], ['Villa del Carbón', 'CC', 20, N, '2026-02-19', 'dictaminada'],
  ['Amanalco', 'CC', 4, P, '2026-02-20', 'dictaminada'], ['Tejupilco', 'CC', 60, N, '2026-02-23', 'no_factible'],
  ['Metepec', 'PFC', 8, P, '2026-02-03', 'dictaminada'], ['Zacualpan', 'PFC', 15, E, '2026-02-05', 'dictaminada'], ['Otumba', 'PFC', 6, P, '2026-02-09', 'dictaminada'], ['San José del Rincón', 'PFC-MANT', 10, N, '2026-02-11', 'dictaminada'],
  ['Amecameca', 'PFC-MANT', 3, P, '2026-02-13', 'dictaminada'], ['Villa Victoria', 'PFC', 12, N, '2026-02-16', 'no_procede'],
  ['Temoaya', 'PEG', 1, N, '2026-03-24', 'dictaminada'], ['Ocuilan', 'PEG', 1, N, '2026-03-24', 'dictaminada'], ['Amecameca', 'PEG', 1, N, '2026-03-24', 'dictaminada'], ['Donato Guerra', 'PEG', 1, N, '2026-03-25', 'dictaminada'],
  ['Aculco', 'PEG', 1, N, '2026-03-25', 'dictaminada'], ['Toluca', 'PEG', 1, N, '2026-03-25', 'completa'],
  ['Toluca', 'PSA-ALTA', 45, P, '2026-03-24', 'pendiente'], ['Almoloya de Juárez', 'PFC', 9, P, '2026-03-23', 'completa'],
];
const SIN_TURNAR = ['pendiente', 'completa'], masDias = (f, n) => new Date(Date.parse(f + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);

export async function cargarEjemplo(db) {
  const q = async (sql, p = []) => (await db.query(sql, p)).rows, uno = async (sql, p) => (await q(sql, p))[0];
  if ((await uno('select count(*)::int as n from solicitudes')).n > 0) return;
  const c26 = await uno('select * from convocatorias where ejercicio=2026'), llave = await C.secreto(db);
  // el ejercicio anterior usa los mismos conceptos y documentos que 2026, sin Guardabosques
  const c25 = await uno(`insert into convocatorias (ejercicio, nombre, inicio, cierre, plazo_dias, estado) values (2025, 'Convocatoria 2025 de los programas de apoyo forestal', '2025-01-29', '2025-03-28', $1, 'cerrada') returning *`, [c26.plazo_dias]);
  await q(`insert into conceptos (convocatoria_id, clave, programa, nombre, monto, sup_min, sup_max, refrendo, params) select $1, clave, programa, nombre, monto, sup_min, sup_max, refrendo, params from conceptos where convocatoria_id=$2 and programa<>'PEG' order by id`, [c25.id, c26.id]);
  await q('insert into requisitos (convocatoria_id, numero, descripcion, regla) select $1, numero, descripcion, regla from requisitos where convocatoria_id=$2', [c25.id, c26.id]);

  const consecutivo = {}; let i = 0;
  for (const [c, casos] of [[c25, CASOS_2025], [c26, CASOS_2026]]) {
    const inhabiles = (await q('select fecha from dias_inhabiles where convocatoria_id=$1', [c.id])).map((x) => x.fecha), requisitos = await q('select * from requisitos where convocatoria_id=$1 order by numero', [c.id]);
    const conceptos = await q('select * from conceptos where convocatoria_id=$1', [c.id]);
    for (const [municipio, clave, superficie, tipo, recepcion, llega] of casos) {
      i++;
      const mun = await uno('select m.*, d.nombre as delegacion_nombre from municipios m join delegaciones d on d.clave=m.delegacion where m.nombre=$1', [municipio]), k = conceptos.find((x) => x.clave === clave), peg = k.programa === 'PEG';
      const llaveFolio = c.ejercicio + mun.delegacion, folio = R.folio(c.ejercicio, mun.delegacion, (consecutivo[llaveFolio] = (consecutivo[llaveFolio] || 0) + 1)), dos = String(i).padStart(2, '0');
      const nombre = tipo === N ? `Ejido de ejemplo ${i}` : `Persona de ejemplo ${i}`, curp = `EJPX80${String(1 + (i % 12)).padStart(2, '0')}${String(1 + (i % 28)).padStart(2, '0')}HMCJMX${dos}`.slice(0, 18);
      const formato = { ...(tipo === N && { presidente: `Presidencia de ejemplo ${i}`, secretario: `Secretaría de ejemplo ${i}`, tesorero: `Tesorería de ejemplo ${i}` }), ...(peg ? { propuesta: `Guardabosque Ejemplo ${i}`, propuesta_nombre: 'Guardabosque', propuesta_ap1: `Ejemplo ${i}`, propuesta_curp: `GUEE92${String(1 + (i % 12)).padStart(2, '0')}15MMCJMX${dos}`, identificacion: 'Credencial para votar', nacionalidad: 'Mexicana', vigencia: '2027', superficie_vigilar: '350' } : { segunda: `Segunda persona de ejemplo ${i}` }) };
      const persona = await uno('insert into personas (tipo, nombre, curp, creada) values ($1,$2,$3,$4) returning id', [tipo, nombre, curp, recepcion]);
      const predio = await uno('insert into predios (nombre, municipio_id, localidad) values ($1,$2,$3) returning id', [`Predio de ejemplo ${i}`, mun.id, 'Localidad de ejemplo']);
      const turnada = SIN_TURNAR.includes(llega) ? null : recepcion;
      const s = await uno('insert into solicitudes (folio, convocatoria_id, delegacion, persona_id, predio_id, fecha_recepcion, fecha_limite, turnada_en, formato) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id',
        [folio, c.id, mun.delegacion, persona.id, predio.id, recepcion, R.fechaLimite(recepcion, c.plazo_dias, inhabiles, k.params.cierre || c.cierre), turnada, JSON.stringify(formato)]);
      const metodo = k.params.metodo, declarado = { ...(k.params.tipos && { tipo: k.params.tipos[i % 3] }), ...(metodo && { zona: 'templada' }), ...(metodo === 'cobertura' && { cobertura: 80 }), ...(metodo === 'densidad' && { arboles: superficie * 850 }) };
      await q('insert into solicitud_conceptos (solicitud_id, concepto_id, superficie, datos) values ($1,$2,$3,$4)', [s.id, k.id, superficie, Object.keys(declarado).length ? JSON.stringify(declarado) : null]);
      const aplican = R.requisitosAplicables(requisitos, { tipo, representante: false, certificado: false, refrendo: false, docLegalVigente: false, conceptos: [k] });
      for (const [j, r] of aplican.entries()) await q('insert into documentos (solicitud_id, requisito_id, entregado) values ($1,$2,$3)', [s.id, r.id, llega !== 'pendiente' || j < 2]);
      const acuse = (t, fecha, emisor, datos) => C.sellar(db, llave, { solicitud_id: s.id, folio, tipo: t, fecha, usuario: { id: null, nombre: emisor }, datos }), ventanilla = `Ventanilla ${mun.delegacion_nombre}`;
      await acuse('recepcion', recepcion, ventanilla, { recibida: recepcion, conceptos: [peg ? k.nombre : `${k.nombre}: ${superficie} ha`], documentos_faltantes: llega === 'pendiente' ? aplican.slice(2).map((r) => r.numero) : [] });
      if (!turnada) continue;
      await acuse('turno', recepcion, ventanilla, { documentos: aplican.length });
      if (llega === 'turnada') continue;

      // visita en campo: un polígono cuadrado con la superficie medida
      const medida = peg ? 1 : Math.round(superficie * 0.95 * 10) / 10, baja = llega === 'no_factible', fechaVisita = masDias(recepcion, 6);
      if (!peg) {
        const lado = Math.round(Math.sqrt(medida * 10000)), x = 400000 + i * 1500, y = 2130000 + i * 900, poligono = [[x, y], [x + lado, y], [x + lado, y + lado], [x, y + lado]];
        const medido = { id: k.id, superficie: medida, ...(k.params.metodo && { zona: 'templada' }), ...(k.params.metodo === 'cobertura' && { cobertura: baja ? 35 : 60 + (i * 7) % 36 }), ...(k.params.metodo === 'densidad' && { arboles: Math.round(medida * (baja ? 420 : 720 + (i * 31) % 240)) }) };
        await q('insert into visitas (solicitud_id, fecha, tecnico, poligono, superficie_poligono, conceptos, observaciones) values ($1,$2,$3,$4,$5,$6,$7)',
          [s.id, fechaVisita, `Personal técnico de ${mun.delegacion_nombre}`, JSON.stringify(poligono), R.areaPoligono(poligono), JSON.stringify([medido]), baja ? 'Arbolado disperso en la mayor parte del predio' : null]);
        await acuse('visita', fechaVisita, ventanilla, { visitada: fechaVisita, superficie: medida, vertices: 4 });
      }
      if (llega === 'visitada') continue;

      // dictámenes: la tabla de puntos se contesta con opciones variadas para que los puntajes sean distintos
      const criterios = await q('select numero, opciones from criterios where programa=$1 order by numero', [k.programa]), fechaDictamen = peg ? recepcion : masDias(recepcion, 10);
      const respuestas = Object.fromEntries(criterios.map((cr) => [cr.numero, peg ? ((i * cr.numero) % 5 < 2 ? 1 : 0) : (i * 3 + cr.numero) % cr.opciones.length])), puntos = criterios.length ? R.puntaje(criterios, respuestas).puntos : null;
      if (baja) await q(`update solicitud_conceptos set tecnico='no_factible', motivo=$1 where solicitud_id=$2`, ['La cobertura o densidad arbolada es menor al mínimo del concepto', s.id]);
      else await q(`update solicitud_conceptos set tecnico='factible', sup_factible=$1, respuestas=$2, puntos=$3 where solicitud_id=$4`, [medida, criterios.length ? JSON.stringify(respuestas) : null, puntos, s.id]);
      await acuse('dictamen_tecnico', fechaDictamen, 'Área responsable del programa', { concepto: k.nombre, resultado: baja ? 'no factible' : 'factible', ...(!baja && !peg && { superficie_factible: medida }), ...(!baja && puntos != null && { puntos }) });
      const noProcede = llega === 'no_procede', revision = puntosJuridicos(k.programa, tipo, false);
      await q('update solicitudes set juridico=$1, motivo_juridico=$2, juridico_puntos=$3 where id=$4', [noProcede ? 'no_procedente' : 'procedente', noProcede ? 'No cumple: acredita la propiedad o posesión del terreno' : null,
        JSON.stringify(Object.fromEntries(revision.map((r) => [r.clave, !(noProcede && r.clave === 'propiedad')]))), s.id]);
      await acuse('dictamen_juridico', fechaDictamen, 'Unidad Jurídica', { resultado: noProcede ? 'no procedente' : 'procedente', revisados: revision.length });
    }
  }
  // un pre-registro listo para que la ventanilla de Toluca lo reciba
  const toluca = await uno(`select * from municipios where nombre='Toluca'`), alta = await uno(`select id from conceptos where clave='PSA-ALTA' and convocatoria_id=$1`, [c26.id]);
  await q('insert into preregistros (clave, convocatoria_id, delegacion, creado, datos) values ($1,$2,$3,$4,$5)', ['PRE-EJEMPLO', c26.id, toluca.delegacion, '2026-03-25', JSON.stringify({
    tipo: P, nombre: 'Persona de ejemplo en línea', curp: '', representante: false, predio: 'Predio de ejemplo La Cañada', municipio_id: toluca.id, localidad: 'Localidad de ejemplo',
    certificado: false, conceptos: [{ id: alta.id, superficie: 90, datos: { zona: 'templada', cobertura: 75 } }], refrendo_folio: '', doc_legal_vigente: false, listos: [1, 2, 3], formato: { segunda: 'Segunda persona de ejemplo en línea' } })]);
}

// Segunda parte: ejecuta el ejercicio 2025 y deja convocada para hoy la sesión de Plantaciones 2026. Usa los mismos servicios que la aplicación,
// así que aplican las mismas reglas y cada paso deja su acuse. La fecha de trabajo avanza con cada paso.
const FECHAS = { contrato: '2025-06-09', notificar: '2025-06-10', firmar: '2025-06-17', solicitar1: '2025-06-20', dispersar1: '2025-06-27', recibido1: '2025-07-01', comprobar: '2025-11-10', verificar: '2025-11-18', solicitar2: '2025-11-24', dispersar2: '2025-12-02', recibido2: '2025-12-05' };
export async function avanzarEjemplo(db, s) {
  const q = async (sql, p = []) => (await db.query(sql, p)).rows, hoy = (f) => q(`insert into ajustes values ('fecha_simulada', $1) on conflict (clave) do update set valor=excluded.valor`, [f]);
  if ((await q('select count(*)::int as n from sesiones_comite'))[0].n > 0 || !(await q(`select 1 from preregistros where clave='PRE-EJEMPLO'`)).length) return;
  const u = Object.fromEntries((await q('select id, usuario, nombre, perfil, delegacion from usuarios')).map((x) => [x.usuario, x])), ejecutora = u.ejecutora;
  const c25 = (await q('select id from convocatorias where ejercicio=2025'))[0].id, MESA = ['presidencia', 'secretaria', 'contraloria', 'conafor', 'semarnat', 'uach', 'uaemex', 'ejidos', 'colegio'];
  for (const [programa, presupuesto, acuerdo] of [['CC', 160000, 'CC-01/2025'], ['PSAHEM', 700000, 'CT-01/2025'], ['PLAN', 130000, 'PS-01/2025']]) {
    await hoy('2025-06-02'); await s.emitirListado(programa, ejecutora, c25);
    const sesion = await s.convocar(programa, ejecutora, { convocatoria: c25, tipo: 'extraordinaria', fecha: '2025-06-04', hora: '11:00', lugar: 'Conjunto SEDAGRO, Metepec', orden_dia: ORDEN_DIA });
    await hoy('2025-06-04');
    await s.celebrar(sesion.id, ejecutora, { asistentes: MESA, vocales: { total: 5, presentes: 4 }, votos: { favor: 5, contra: 0 }, presupuesto, acuerdo });
    await s.publicar(sesion.id, ejecutora);
  }
  const apoyos = await s.cargar('', [], '2025-06-04'), de = (municipio) => apoyos.find((a) => a.municipio === municipio);
  const ventanilla = (a) => ({ id: null, perfil: 'ventanilla', delegacion: a.delegacion, nombre: `Ventanilla ${a.delegacion_nombre}` });
  const pasos = async (a, hasta, pct = 100) => {   // avanza en el orden del trámite hasta la etapa indicada
    for (let i = 0; i < 20; i++) {
      const e = (await s.cargar('where a.id=$1', [a.id], '2025-06-12'))[0].etapa, clave = e.clave + (e.pago || '');
      if (clave === hasta || !e.toca || e.clave === 'incumplimiento') return;
      await hoy(FECHAS[clave]);
      await s.avanzar(a.id, e.toca === 'ventanilla' ? ventanilla(a) : e.toca === 'area' ? u['area.tecnica'] : u.finanzas, { medio: e.clave === 'dispersar' ? 'transferencia' : 'Teléfono', documento_bancario: true, pct, minuta: true });
    }
  };
  for (const [municipio, especie, piezas] of [['Metepec', 'Pinus greggii', 8000], ['Zacualpan', 'Cedrela odorata', 5000]]) {
    const a = de(municipio); await hoy('2025-06-11'); await s.emitirVale(a.id, u['area.tecnica'], { especie, piezas, vivero: 'Vivero de PROBOSQUE en Metepec' });
    await hoy('2025-06-25'); await s.entregarPlanta(a.id, ventanilla(a));
  }
  for (const m of ['Toluca', 'Texcoco', 'Lerma', 'Zacualpan']) await pasos(de(m), 'cerrado');
  await pasos(de('Villa del Carbón'), 'dispersar2');   // falta que Finanzas disperse el segundo pago
  await pasos(de('Metepec'), 'verificar');             // falta la verificación de la ventanilla de Toluca
  await pasos(de('Amanalco'), 'comprobar');            // falta el informe final en Valle de Bravo
  await pasos(de('Atlacomulco'), 'cerrado', 40);       // se verificó menos del 70%: baja con reintegro pendiente
  await hoy('2025-12-10'); await s.baja(de('Atlacomulco').id, ejecutora, { motivo: 'Se realizó el 40% de las actividades comprometidas', acuerdo: 'CC-02/2025' });

  await hoy('2026-03-19'); await s.emitirListado('PLAN', ejecutora);
  await s.convocar('PLAN', ejecutora, { tipo: 'ordinaria', fecha: HOY_EJEMPLO, hora: '11:00', lugar: 'Conjunto SEDAGRO, Metepec', orden_dia: ORDEN_DIA });
  await hoy(HOY_EJEMPLO);
}
