// Datos de ejemplo para recorrer el sistema sin capturar todo a mano. Solo se cargan con DATOS_EJEMPLO=1 y si no hay solicitudes.
// Son ficticios: ninguna persona ni predio existe. Las reglas (plazo, folio, puntaje, quórum, pagos) son las mismas que usa el sistema.
// 2025: un ejercicio ya ejecutado, para los refrendos, el padrón y el informe anual.
// 2026: las convocatorias oficiales. PSAHEM, Carbono y Plantaciones cerraron en marzo y tienen expedientes por dictaminar y por sesionar; Guardabosques sigue recibiendo.
import * as R from './reglas.js';
import * as C from './constancias.js';
import { insertarConvocatoria } from './db.js';
import { puntosJuridicos } from './dictaminacion.js';
import { NOMBRES_CORTOS, ORDEN_DIA, PUNTOS_TECNICOS, SEMBLANZAS, conceptosDe, requisitosDe } from './semilla.js';

const N = 'nucleo_agrario', P = 'propietario', E = 'poseedor';
// [municipio, concepto, superficie, tipo, recepción, hasta dónde llega]. Un número en la recepción son días antes de hoy.
const CASOS = { 2025: [
  ['Toluca', 'PSA-ALTA', 80, P, '2025-02-10', 'dictaminada'], ['Amanalco', 'PSA-ALTA', 120, N, '2025-02-11', 'dictaminada'], ['Texcoco', 'CC', 12, P, '2025-02-12', 'dictaminada'], ['Atlacomulco', 'CC', 10, P, '2025-02-13', 'dictaminada'],
  ['Lerma', 'CC', 30, N, '2025-02-14', 'dictaminada'], ['Villa del Carbón', 'CC', 20, E, '2025-02-17', 'dictaminada'], ['Metepec', 'PFC', 8, P, '2025-02-18', 'dictaminada'], ['Zacualpan', 'PFC', 5, P, '2025-02-19', 'dictaminada'],
], 2026: [
  ['Toluca', 'PSA-ALTA', 120, N, '2026-02-03', 'dictaminada'], ['Zinacantepec', 'PSA-ALTA', 85, P, '2026-02-04', 'dictaminada'], ['Valle de Bravo', 'PSA-ALTA', 300, N, '2026-02-05', 'dictaminada'],
  ['Villa de Allende', 'PSA-ALTA', 150, N, '2026-02-06', 'dictaminada'], ['Temascaltepec', 'PSA-MEDIA', 60, P, '2026-02-09', 'dictaminada'], ['Jilotepec', 'PSA-ALTA', 180, N, '2026-02-10', 'dictaminada'],
  ['Ocuilan', 'PSA-ALTA', 95, E, '2026-02-11', 'no_factible'], ['Tenancingo', 'PSA-MEDIA', 40, P, '2026-02-12', 'no_procede'], ['Amecameca', 'PSA-ALTA', 260, N, '2026-02-13', 'visitada'], ['Toluca', 'PSA-ALTA', 70, P, '2026-03-12', 'turnada'],
  ['Toluca', 'PSA-ALTA', 45, P, '2026-03-20', 'pendiente'],   // no completó sus documentos a tiempo: quedó desechada
  ['Texcoco', 'CC', 35, P, '2026-02-16', 'dictaminada'], ['Atlacomulco', 'CC', 12, P, '2026-02-17', 'dictaminada'], ['Lerma', 'CC', 48, N, '2026-02-18', 'dictaminada'], ['Villa del Carbón', 'CC', 20, N, '2026-02-19', 'dictaminada'],
  ['Amanalco', 'CC', 4, P, '2026-02-20', 'dictaminada'], ['Tejupilco', 'CC', 60, N, '2026-02-23', 'no_factible'], ['Almoloya de Juárez', 'CC', 15, P, '2026-03-11', 'visitada'],
  ['Metepec', 'PFC', 8, P, '2026-02-03', 'dictaminada'], ['Zacualpan', 'PFC', 15, E, '2026-02-05', 'dictaminada'], ['Otumba', 'PFC', 6, P, '2026-02-09', 'dictaminada'], ['San José del Rincón', 'PFC-MANT', 10, N, '2026-02-11', 'dictaminada'],
  ['Amecameca', 'PFC-MANT', 3, P, '2026-02-13', 'dictaminada'], ['Villa Victoria', 'PFC', 12, N, '2026-02-16', 'no_procede'], ['Almoloya de Juárez', 'PFC', 9, P, '2026-03-23', 'visitada'],
  ['Temoaya', 'PEG', 1, N, '2026-03-24', 'dictaminada'], ['Ocuilan', 'PEG', 1, N, '2026-03-24', 'dictaminada'],
  ['Amecameca', 'PEG', 1, N, 30, 'dictaminada'], ['Donato Guerra', 'PEG', 1, N, 28, 'dictaminada'], ['Aculco', 'PEG', 1, N, 26, 'dictaminada'], ['Texcoco', 'PEG', 1, N, 12, 'turnada'],
  ['Toluca', 'PEG', 1, N, 6, 'completa'], ['Zinacantepec', 'PEG', 1, N, 2, 'por_validar'], ['Lerma', 'PEG', 1, N, 1, 'pendiente'],
] };
const SIN_TURNAR = ['pendiente', 'por_validar', 'completa'];
const habil = (f) => { let d = f; while (!R.esHabil(d)) d = R.masDias(d, -1); return d; };

// Un PDF de una página con una línea de texto, para que los expedientes de ejemplo tengan qué abrir.
function pdf(texto) {
  const hoja = `BT /F1 18 Tf 72 720 Td (${texto}) Tj ET`, partes = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
    `<</Length ${hoja.length}>>stream\n${hoja}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
  let s = '%PDF-1.4\n'; const pos = partes.map((x, i) => { const p = s.length; s += `${i + 1} 0 obj${x}endobj\n`; return p; }), inicio = s.length;
  return Buffer.from(`${s}xref\n0 6\n0000000000 65535 f \n${pos.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${inicio}\n%%EOF`, 'latin1');
}

export async function cargarEjemplo(db) {
  const q = async (sql, p = []) => (await db.query(sql, p)).rows, uno = async (sql, p) => (await q(sql, p))[0], hoy = R.hoyReal();
  if ((await uno('select count(*)::int as n from solicitudes')).n > 0) return;
  const llave = await C.secreto(db), archivo = { id: 'ejemplo-documento', nombre: 'Documento de ejemplo.pdf' }, b = pdf('Documento de ejemplo. Sin validez oficial.');
  await q('insert into archivos (id, nombre, tipo, tamano, contenido, subido) values ($1,$2,$3,$4,$5,$6)', [archivo.id, archivo.nombre, 'application/pdf', b.length, b.toString('base64'), hoy]);
  for (const programa of ['PSAHEM', 'CC', 'PLAN']) await insertarConvocatoria(db, { programa, ejercicio: 2025, nombre: `Convocatoria 2025 ${NOMBRES_CORTOS[programa]}`, semblanza: SEMBLANZAS[programa], inicio: '2025-01-29', cierre: '2025-03-28', estado: 'publicada', publicada_en: '2025-01-28' }, conceptosDe(programa), requisitosDe(programa));

  const consecutivo = {}; let i = 0;
  for (const [ejercicio, casos] of Object.entries(CASOS)) {
    const conceptos = await q('select k.*, c.cierre, c.plazo_dias from conceptos k join convocatorias c on c.id=k.convocatoria_id where c.ejercicio=$1', [ejercicio]);
    for (const [municipio, clave, superficie, tipo, cuando, llega] of casos) {
      i++;
      const k = conceptos.find((x) => x.clave === clave), peg = k.programa === 'PEG', mun = await uno('select m.*, d.nombre as delegacion_nombre from municipios m join delegaciones d on d.clave=m.delegacion where m.nombre=$1', [municipio]);
      const tope = hoy < k.cierre ? hoy : k.cierre, dia = (f) => (f > hoy ? hoy : f), recepcion = typeof cuando === 'string' ? cuando : habil(R.masDias(tope, -cuando));
      const requisitos = await q('select * from requisitos where convocatoria_id=$1 order by numero', [k.convocatoria_id]);
      const folio = R.folio(ejercicio, mun.delegacion, (consecutivo[ejercicio + mun.delegacion] = (consecutivo[ejercicio + mun.delegacion] || 0) + 1)), dos = String(i).padStart(2, '0'), mes = String(1 + (i % 12)).padStart(2, '0');
      const partes = tipo === N ? null : { nombre: `Persona ${i}`, ap1: 'Ejemplo', ap2: '' }, nombre = partes ? `Persona ${i} Ejemplo` : `Ejido de ejemplo ${i}`, curp = `EJPX80${mes}${String(1 + (i % 28)).padStart(2, '0')}HMCJMX${dos}`;
      const persona_ = (clave, texto) => ({ [`${clave}_nombre`]: texto, [`${clave}_ap1`]: `Ejemplo ${i}`, [clave]: `${texto} Ejemplo ${i}` });
      const formato = { correo: `persona${i}@example.com`, ...(tipo === N && { ...persona_('presidente', 'Presidencia'), ...persona_('secretario', 'Secretaría'), ...persona_('tesorero', 'Tesorería') }),
        ...(peg ? { ...persona_('propuesta', 'Guardabosque'), propuesta_curp: `GUEE92${mes}15${i % 2 ? 'H' : 'M'}MCJMX${dos}`, identificacion: 'Credencial para votar', nacionalidad: 'Mexicana', vigencia: '2027', superficie_vigilar: '350', ...(i % 3 === 0 && { grupos: ['Pueblos indígenas'] }) }
          : tipo === N ? { ...persona_('segunda', 'Secretaría'), segunda_cargo: 'secretario' } : persona_('segunda', 'Segunda persona')) };
      const persona = await uno('insert into personas (tipo, nombre, partes, curp, creada) values ($1,$2,$3,$4,$5) returning id', [tipo, nombre, partes && JSON.stringify(partes), curp, recepcion]);
      const predio = await uno('insert into predios (nombre, municipio_id, localidad) values ($1,$2,$3) returning id', [`Predio de ejemplo ${i}`, mun.id, 'Localidad de ejemplo']);
      const turnada = SIN_TURNAR.includes(llega) ? null : recepcion, limite = R.fechaLimite(recepcion, k.plazo_dias, k.cierre);
      const s = await uno('insert into solicitudes (folio, convocatoria_id, delegacion, persona_id, predio_id, fecha_recepcion, fecha_limite, turnada_en, formato) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id',
        [folio, k.convocatoria_id, mun.delegacion, persona.id, predio.id, recepcion, limite, turnada, JSON.stringify(formato)]);
      const metodo = k.params.metodo, declarado = { ...(k.params.tipos && { tipo: k.params.tipos[i % 3] }), ...(metodo && { zona: 'templada' }), ...(metodo === 'cobertura' && { cobertura: 80 }), ...(metodo === 'densidad' && { arboles: superficie * 850 }) };
      await q('insert into solicitud_conceptos (solicitud_id, concepto_id, superficie, datos) values ($1,$2,$3,$4)', [s.id, k.id, superficie, Object.keys(declarado).length ? JSON.stringify(declarado) : null]);
      // el caso pendiente tiene un documento que no fue válido y dos que faltan; el que está por validar ya los entregó todos
      const aplican = R.requisitosAplicables(requisitos, { tipo, representante: false, certificado: false, refrendo: false, docLegalVigente: false, conceptos: [k] }), falta = (j) => llega === 'pendiente' && j >= aplican.length - 2, mal = (j) => llega === 'pendiente' && j === 0;
      for (const [j, r] of aplican.entries()) {
        const e = falta(j) || llega === 'por_validar' ? null : mal(j) ? 'invalido' : 'valido';
        await q('insert into documentos (solicitud_id, requisito_id, entregado, archivo_id, estado, motivo) values ($1,$2,$3,$4,$5,$6)', [s.id, r.id, !falta(j), falta(j) ? null : archivo.id, e, e === 'valido' ? 'Cumple' : e ? 'La identificación está vencida' : null]);
      }
      const acuse = (t, fecha, emisor, datos) => C.sellar(db, llave, { solicitud_id: s.id, folio, tipo: t, fecha, usuario: { id: null, nombre: emisor }, datos }), ventanilla = `Ventanilla ${mun.delegacion_nombre}`, faltan = aplican.filter((_, j) => falta(j)).map((r) => r.numero);
      const avisar = (fecha, texto) => q(`insert into avisos (solicitud_id, fecha, medio, texto) values ($1,$2,'Consulta por folio',$3)`, [s.id, fecha, texto]);
      await acuse('recepcion', recepcion, ventanilla, { recibida: recepcion, conceptos: [peg ? k.nombre : `${k.nombre}: ${superficie} ha`], documentos_faltantes: faltan });
      if (llega === 'pendiente') {
        await acuse('observaciones', recepcion, ventanilla, { documentos_faltantes: [aplican[0].numero, ...faltan], fecha_limite: limite });
        await avisar(recepcion, `Tu solicitud ${folio} tiene documentos por corregir a más tardar el ${R.enPalabras(limite)}: ${aplican[0].descripcion} (no válido: La identificación está vencida); ${aplican.slice(-2).map((r) => `${r.descripcion} (falta)`).join('; ')}.`);
      }
      if (!turnada) { if (llega === 'completa') await acuse('validacion', recepcion, ventanilla, { documentos: aplican.length }); continue; }
      await acuse('validacion', recepcion, ventanilla, { documentos: aplican.length }); await acuse('turno', recepcion, ventanilla, { documentos: aplican.length });
      await avisar(recepcion, `Los documentos de tu solicitud ${folio} están completos y pasó a revisión.`);
      if (llega === 'turnada') continue;

      // visita en campo: un polígono cuadrado con la superficie medida
      const medida = peg ? 1 : Math.round(superficie * 0.95 * 10) / 10, baja = llega === 'no_factible', fechaVisita = dia(R.masDias(recepcion, 6));
      if (!peg) {
        const lado = Math.round(Math.sqrt(medida * 10000)), x = 400000 + i * 1500, y = 2130000 + i * 900, poligono = [[x, y], [x + lado, y], [x + lado, y + lado], [x, y + lado]];
        const medido = { id: k.id, superficie: medida, ...(metodo && { zona: 'templada' }), ...(metodo === 'cobertura' && { cobertura: baja ? 35 : 60 + (i * 7) % 36 }), ...(metodo === 'densidad' && { arboles: Math.round(medida * (baja ? 420 : 720 + (i * 31) % 240)) }) };
        await q('insert into visitas (solicitud_id, fecha, tecnico, poligono, superficie_poligono, conceptos, observaciones) values ($1,$2,$3,$4,$5,$6,$7)',
          [s.id, fechaVisita, `Personal técnico de ${mun.delegacion_nombre}`, JSON.stringify(poligono), R.areaPoligono(poligono), JSON.stringify([medido]), baja ? 'Arbolado disperso en la mayor parte del predio' : null]);
        await acuse('visita', fechaVisita, ventanilla, { visitada: fechaVisita, superficie: medida, vertices: 4 });
      }
      if (llega === 'visitada') continue;

      // dictámenes: la tabla de prioridad se contesta con opciones variadas para que los puntajes sean distintos
      const criterios = await q('select numero, opciones from criterios where programa=$1 order by numero', [k.programa]), fechaDictamen = dia(R.masDias(recepcion, peg ? 5 : 10));
      const respuestas = Object.fromEntries(criterios.map((cr) => [cr.numero, k.programa === 'PSAHEM' ? (i * 3 + cr.numero) % cr.opciones.length : ((i * cr.numero) % 5 < 2 ? 1 : 0)]));
      const revisionT = PUNTOS_TECNICOS[k.programa].map(([clave_, texto]) => ({ clave: clave_, texto })), revisionJ = puntosJuridicos(k.programa, tipo, false), noProcede = llega === 'no_procede';
      const contestar = (revision, falla, nota) => { const puntos = Object.fromEntries(revision.map((r) => [r.clave, r.clave !== falla])), notas = falla ? { [falla]: nota } : {}; return { puntos, notas, ...R.dictaminar(revision, puntos, notas) }; };
      const t = contestar(revisionT, baja && 'masa', 'Se midió menos del mínimo en la visita'), j = contestar(revisionJ, noProcede && 'propiedad', 'El documento presentado no es de este predio'), puntos = t.cumple ? R.puntaje(criterios, respuestas).puntos : null;
      await q('update solicitud_conceptos set tecnico=$1, motivo=$2, sup_factible=$3, respuestas=$4, puntos=$5, tecnico_puntos=$6, tecnico_notas=$7, tecnico_en=$8, tecnico_por=$9 where solicitud_id=$10',
        [t.cumple ? 'factible' : 'no_factible', t.motivo, t.cumple ? medida : null, t.cumple ? JSON.stringify(respuestas) : null, puntos, JSON.stringify(t.puntos), JSON.stringify(t.notas), fechaDictamen, 'Área responsable del programa', s.id]);
      await acuse('dictamen_tecnico', fechaDictamen, 'Área responsable del programa', { concepto: k.nombre, resultado: t.cumple ? 'factible' : 'no factible', revisados: revisionT.length, ...(t.cumple ? { ...(!peg && { superficie_factible: medida }), puntos } : { motivo: t.motivo }) });
      await q('update solicitudes set juridico=$1, motivo_juridico=$2, juridico_puntos=$3, juridico_notas=$4, juridico_en=$5, juridico_por=$6 where id=$7', [j.cumple ? 'procedente' : 'no_procedente', j.motivo, JSON.stringify(j.puntos), JSON.stringify(j.notas), fechaDictamen, 'Unidad Jurídica', s.id]);
      await acuse('dictamen_juridico', fechaDictamen, 'Unidad Jurídica', { resultado: j.cumple ? 'procedente' : 'no procedente', revisados: revisionJ.length, ...(j.motivo && { motivo: j.motivo }) });
    }
  }
  // un pre-registro con sus documentos adjuntos, listo para que la ventanilla de Toluca lo reciba
  const toluca = await uno(`select * from municipios where nombre='Toluca'`), peg = await uno(`select k.id, k.convocatoria_id from conceptos k join convocatorias c on c.id=k.convocatoria_id where k.clave='PEG' and c.ejercicio=2026`);
  const numeros = (await q('select numero from requisitos where convocatoria_id=$1 and numero<116 order by numero', [peg.convocatoria_id])).map((r) => r.numero), p = (clave, n, a) => ({ [`${clave}_nombre`]: n, [`${clave}_ap1`]: a, [clave]: `${n} ${a}` });
  await q('insert into preregistros (clave, convocatoria_id, delegacion, creado, datos) values ($1,$2,$3,$4,$5)', ['PRE-EJEMPLO', peg.convocatoria_id, toluca.delegacion, hoy, JSON.stringify({
    tipo: N, nombre: 'Ejido de ejemplo en línea', partes: null, curp: '', representante: false, predio: 'Predio de ejemplo La Cañada', municipio_id: toluca.id, localidad: 'Localidad de ejemplo', certificado: false,
    conceptos: [{ id: peg.id, superficie: 1 }], refrendo_folio: '', doc_legal_vigente: false, listos: numeros, archivos: Object.fromEntries(numeros.map((n) => [n, archivo])),
    formato: { correo: 'ejido@example.com', ...p('presidente', 'Presidencia', 'En Línea'), ...p('secretario', 'Secretaría', 'En Línea'), ...p('tesorero', 'Tesorería', 'En Línea'), ...p('propuesta', 'Guardabosque', 'En Línea'), propuesta_curp: 'GUEE920115MMCJMX09', identificacion: 'Credencial para votar', nacionalidad: 'Mexicana', vigencia: '2027', superficie_vigilar: '420', grupos: ['Mujeres o grupo de mujeres'] } })]);
}

// Segunda parte: ejecuta el ejercicio 2025, adelanta dos apoyos de Guardabosques y deja convocada para hoy la sesión de Plantaciones 2026.
// Usa los mismos servicios que la aplicación, así que aplican las mismas reglas y cada paso deja su acuse. Al terminar, el sistema trabaja con la fecha real.
const FECHAS = { contrato: '2025-06-09', notificar: '2025-06-10', firmar: '2025-06-17', solicitar1: '2025-06-20', dispersar1: '2025-06-27', recibido1: '2025-07-01', comprobar: '2025-11-10', verificar: '2025-11-18', solicitar2: '2025-11-24', dispersar2: '2025-12-02', recibido2: '2025-12-05' };
const FECHAS_PEG = { contrato: '2026-04-27', notificar: '2026-04-28', firmar: '2026-05-06', reportes1: '2026-08-07', solicitar1: '2026-08-10', dispersar1: '2026-08-17', recibido1: '2026-08-19' };
export async function avanzarEjemplo(db, s) {
  const q = async (sql, p = []) => (await db.query(sql, p)).rows, hoy = (f) => q(`insert into ajustes values ('fecha_simulada', $1) on conflict (clave) do update set valor=excluded.valor`, [f]);
  if ((await q('select count(*)::int as n from sesiones_comite'))[0].n > 0 || !(await q(`select 1 from preregistros where clave='PRE-EJEMPLO'`)).length) return;
  const u = Object.fromEntries((await q('select id, usuario, nombre, perfil, delegacion from usuarios')).map((x) => [x.usuario, x])), ejecutora = u.ejecutora;
  const conv = async (programa, ejercicio) => (await q('select id from convocatorias where programa=$1 and ejercicio=$2 order by numero', [programa, ejercicio]))[0].id;
  const MESA = ['presidencia', 'secretaria', 'contraloria', 'conafor', 'semarnat', 'uach', 'uaemex', 'ejidos', 'colegio', 'dpf', 'daf', 'uippe', 'uj'], lugar = 'Conjunto SEDAGRO, Metepec';
  for (const [programa, ejercicio, dia, presupuesto, acuerdo] of [['CC', 2025, '2025-06-02', 160000, 'CC-01/2025'], ['PSAHEM', 2025, '2025-06-02', 700000, 'CT-01/2025'], ['PLAN', 2025, '2025-06-02', 130000, 'PS-01/2025'], ['PEG', 2026, '2026-04-20', 51100, 'CASPEG-01/2026']]) {
    const c = await conv(programa, ejercicio), recientes = programa === 'PEG' && await q(`select id, turnada_en from solicitudes where convocatoria_id=$1 and turnada_en>$2`, [c, dia]);
    if (recientes) await q('update solicitudes set turnada_en=null where id = any($1::int[])', [recientes.map((x) => x.id)]);   // las solicitudes posteriores a esta sesión todavía no existían
    await hoy(dia); await s.emitirListado(c, ejecutora);
    const manana = R.masDias(dia, 2), sesion = await s.convocar(c, ejecutora, { tipo: 'extraordinaria', fecha: manana, hora: '11:00', lugar, orden_dia: ORDEN_DIA }), vocales = { total: 5, presentes: 4 };
    await hoy(manana);
    const { presentes } = R.quorum({ ...sesion.comite, requeridos: [] }, MESA, vocales);
    await s.celebrar(sesion.id, ejecutora, { asistentes: MESA, vocales, votos: { favor: presentes }, presupuesto, acuerdo });
    await s.publicar(sesion.id, ejecutora);
    for (const x of recientes || []) await q('update solicitudes set turnada_en=$1 where id=$2', [x.turnada_en, x.id]);
  }
  const apoyos = await s.cargar('', [], '2025-06-04'), de = (municipio, programa) => apoyos.find((a) => a.municipio === municipio && (!programa || a.programa === programa));
  const ventanilla = (a) => ({ id: null, perfil: 'ventanilla', delegacion: a.delegacion, nombre: `Ventanilla ${a.delegacion_nombre}` });
  const pasos = async (a, hasta, pct = 100, fechas = FECHAS) => {   // avanza en el orden del trámite hasta la etapa indicada
    for (let i = 0; i < 20; i++) {
      const e = (await s.cargar('where a.id=$1', [a.id], '2025-06-12'))[0].etapa, clave = e.clave + (e.pago || '');
      if (clave === hasta || !e.toca || e.clave === 'incumplimiento') return;
      await hoy(fechas[clave]);
      await s.avanzar(a.id, e.toca === 'ventanilla' ? ventanilla(a) : e.toca === 'area' ? u['area.tecnica'] : u.finanzas, { medio: e.clave !== 'dispersar' ? 'Teléfono' : a.programa === 'PSAHEM' ? 'cheque' : 'transferencia', documento_bancario: true, pct, minuta: true, esperados: 3, entregados: 3 });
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
  await pasos(de('Temoaya', 'PEG'), 'reportes2', 100, FECHAS_PEG);    // tocan los reportes del segundo periodo en Toluca
  await pasos(de('Ocuilan', 'PEG'), 'dispersar1', 100, FECHAS_PEG);   // falta que Finanzas transfiera el primer pago

  const real = R.hoyReal(), plan = await conv('PLAN', 2026);
  await hoy(R.ultimaInvitacion(real, 'ordinaria', 3)); await s.emitirListado(plan, ejecutora);
  await s.convocar(plan, ejecutora, { tipo: 'ordinaria', fecha: real, hora: '11:00', lugar, orden_dia: ORDEN_DIA });
  await q(`delete from ajustes where clave='fecha_simulada'`);
}
