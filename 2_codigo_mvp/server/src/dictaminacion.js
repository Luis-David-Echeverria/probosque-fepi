// M3: visita en campo, dictamen técnico y dictamen jurídico de cada expediente turnado.
import * as R from './reglas.js';
import * as C from './constancias.js';
import { PUNTOS_JURIDICOS } from './semilla.js';

// Una fila por solicitud y concepto, con todo lo que se sabe del expediente.
export const FILAS = `select s.id, sc.concepto_id, s.convocatoria_id, c.ejercicio, s.folio, s.delegacion, s.fecha_recepcion, s.refrendo_folio, s.representante, s.juridico, s.motivo_juridico, s.juridico_puntos,
    p.nombre as persona, p.tipo, pr.nombre as predio, m.nombre as municipio, d.nombre as delegacion_nombre, k.nombre as concepto, k.programa, k.monto as monto_ha, k.sup_min, k.sup_max, k.params,
    sc.superficie, sc.tecnico, sc.sup_factible, sc.respuestas, sc.puntos, sc.motivo, sc.lista, sc.monto, sc.orden, sc.datos, sc.sesion_id,
    v.fecha as visita_fecha, v.tecnico as visita_tecnico, v.conceptos as visita_conceptos, v.observaciones as visita_observaciones, v.superficie_poligono,
    exists (select 1 from apoyos a2 join solicitudes s2 on s2.id=a2.solicitud_id where s2.persona_id=s.persona_id and a2.baja_fecha is not null and a2.reintegro > 0 and a2.reintegro_fecha is null) as incumplida
  from solicitud_conceptos sc join solicitudes s on s.id=sc.solicitud_id join convocatorias c on c.id=s.convocatoria_id join conceptos k on k.id=sc.concepto_id join personas p on p.id=s.persona_id
  join predios pr on pr.id=s.predio_id join municipios m on m.id=pr.municipio_id join delegaciones d on d.clave=s.delegacion left join visitas v on v.solicitud_id=s.id where s.turnada_en is not null`;

// Guardabosques se dictamina con documentos: sus reglas no piden visita al predio.
export const pideVisita = (programa) => programa !== 'PEG';
export const puntosJuridicos = (programa, tipo, representante) => (PUNTOS_JURIDICOS[programa] || PUNTOS_JURIDICOS.general)
  .filter(([, , aplica]) => !aplica || aplica === tipo || (aplica === 'representante' && representante)).map(([clave, texto]) => ({ clave, texto }));

export function montarDictaminacion(app, { db, q, uno, ruta, conSesion, exigir, hoy, anotar, sello, detalle }) {
  const FECHA = /^\d{4}-\d{2}-\d{2}$/;
  const criteriosDe = (programa) => q('select numero, texto, opciones from criterios where programa=$1 order by numero', [programa]);
  // Calculadora con lo medido en la visita: dice si el predio cumple el mínimo del concepto y cuánto le corresponde.
  const calculo = (f) => {
    const v = f.visita_conceptos?.find((x) => x.id === f.concepto_id);
    return v ? R.calculadora({ monto: f.monto_ha, sup_min: f.sup_min, sup_max: f.sup_max, params: f.params }, { fsc: f.datos?.fsc, ...v }) : null;
  };

  // ---------- visita en campo: la registra la Delegación que recibió la solicitud (CC-088, PLAN-076, PSAH-100)
  app.post('/api/solicitudes/:id/visita', conSesion('ventanilla'), ruta(async (req, res) => {
    const s = await detalle(req.params.id, req.usuario), b = req.body || {}, h = await hoy(), sellado = await sello();
    exigir(s.estado === 'turnada', 'La visita se registra cuando el expediente ya está turnado.');
    const conceptos = await q('select k.id, k.nombre, k.programa, k.params, sc.superficie, sc.tecnico from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id where sc.solicitud_id=$1 order by k.id', [s.id]);
    exigir(conceptos.some((k) => pideVisita(k.programa)), 'Este programa no lleva visita en campo.');
    exigir(!conceptos.some((k) => k.tecnico), 'El expediente ya tiene dictamen técnico; la visita no se puede cambiar.');
    exigir(FECHA.test(b.fecha || '') && b.fecha >= s.fecha_recepcion && b.fecha <= h, 'La fecha de la visita va de la recepción de la solicitud al día de hoy.');
    const tecnico = String(b.tecnico || '').trim(); exigir(tecnico.length > 2, 'Captura el nombre de quien hizo la visita.');
    const poligono = (b.poligono || []).map(([x, y]) => [Number(x), Number(y)]);
    exigir(poligono.length === 0 || (poligono.length >= 3 && poligono.every(([x, y]) => x > 0 && y > 0)), 'El polígono necesita al menos tres vértices con sus coordenadas X, Y.');
    const medidos = conceptos.map((k) => {
      const m = (b.conceptos || []).find((x) => x.id === k.id) || {}, sup = Number(m.superficie), metodo = k.params?.metodo;
      exigir(sup > 0, `Captura la superficie medida de «${k.nombre}».`);
      exigir(metodo !== 'cobertura' || (m.cobertura !== '' && m.cobertura != null && Number(m.cobertura) >= 0 && Number(m.cobertura) <= 100), `Captura la cobertura arbolada de «${k.nombre}», de 0 a 100.`);
      exigir(metodo !== 'densidad' || Number(m.arboles) > 0, `Captura el número de árboles de «${k.nombre}».`);
      return { id: k.id, superficie: sup, ...(metodo && { zona: ['templada', 'tropical', 'semiarida'].includes(m.zona) ? m.zona : 'templada' }),
        ...(metodo === 'cobertura' && { cobertura: Number(m.cobertura) }), ...(metodo === 'densidad' && { arboles: Number(m.arboles) }) };
    });
    const area = R.areaPoligono(poligono), observaciones = String(b.observaciones || '').trim() || null;
    await db.transaction(async (tx) => {
      await tx.query(`insert into visitas (solicitud_id, fecha, tecnico, poligono, superficie_poligono, conceptos, observaciones, usuario_id) values ($1,$2,$3,$4,$5,$6,$7,$8)
        on conflict (solicitud_id) do update set fecha=excluded.fecha, tecnico=excluded.tecnico, poligono=excluded.poligono, superficie_poligono=excluded.superficie_poligono, conceptos=excluded.conceptos,
          observaciones=excluded.observaciones, usuario_id=excluded.usuario_id`, [s.id, b.fecha, tecnico, JSON.stringify(poligono), area, JSON.stringify(medidos), observaciones, req.usuario.id]);
      await C.sellar(tx, sellado, { solicitud_id: s.id, folio: s.folio, tipo: 'visita', fecha: h, usuario: req.usuario,
        datos: { visitada: b.fecha, superficie: medidos.reduce((t, m) => t + m.superficie, 0), ...(area && { vertices: poligono.length }) } });
      await anotar(tx, req.usuario, 'visita en campo', 'solicitud', s.folio, `${medidos.map((m) => `${m.superficie} ha`).join(', ')}; ${tecnico}`);
    });
    res.status(201).json(await detalle(s.id, req.usuario));
  }));

  app.get('/api/dictamen', conSesion('area', 'juridica', 'ejecutora'), ruta(async (req, res) => {
    const criterios = {};
    for (const { programa } of await q('select distinct programa from criterios')) criterios[programa] = await criteriosDe(programa);
    const filas = await q(FILAS + ' order by c.ejercicio desc, s.fecha_recepcion, s.folio, k.id');
    res.json({ criterios, filas: filas.map((f) => ({ ...f, pide_visita: pideVisita(f.programa), calculo: calculo(f), revision: puntosJuridicos(f.programa, f.tipo, f.representante) })) });
  }));

  // ---------- dictamen técnico: superficie factible y, si el programa la publica, la tabla de puntos
  app.put('/api/dictamen/:id/tecnico/:concepto', conSesion('area'), ruta(async (req, res) => {
    const f = await uno(FILAS + ' and s.id=$1 and sc.concepto_id=$2', [req.params.id, req.params.concepto]), b = req.body || {};
    exigir(f, 'Ese expediente no está turnado para dictaminar.', 404);
    exigir(!f.lista, 'El comité ya resolvió esta solicitud; el dictamen no se puede cambiar.');
    exigir(!pideVisita(f.programa) || f.visita_fecha, 'Falta la visita en campo de la Delegación.');
    let puntos = null, sup = null, motivo = null, respuestas = null;
    if (b.factible) {
      const c = calculo(f), medida = f.visita_conceptos?.find((x) => x.id === f.concepto_id)?.superficie ?? f.superficie, tope = Math.min(f.superficie, medida);
      exigir(!c || c.elegible, c?.avisos?.[0] || 'El predio no cumple el mínimo del concepto.');
      sup = f.programa === 'PEG' ? 1 : Number(b.sup_factible);
      exigir(sup > 0 && sup <= tope, `La superficie factible va de más de 0 a ${tope} hectáreas.`);
      const criterios = await criteriosDe(f.programa);
      if (criterios.length) {
        const r = R.puntaje(criterios, b.respuestas);
        exigir(r.faltan.length === 0, `Falta calificar los criterios ${r.faltan.join(', ')} de la tabla de puntos.`);
        puntos = r.puntos; respuestas = JSON.stringify(b.respuestas);
      }
    } else { motivo = String(b.motivo || '').trim(); exigir(motivo.length > 4, 'Escribe el motivo por el que no es factible.'); }
    const h = await hoy(), sellado = await sello();
    await db.transaction(async (tx) => {
      await C.sellar(tx, sellado, { solicitud_id: f.id, folio: f.folio, tipo: 'dictamen_tecnico', fecha: h, usuario: req.usuario,
        datos: { concepto: f.concepto, resultado: b.factible ? 'factible' : 'no factible', ...(b.factible ? { ...(f.programa !== 'PEG' && { superficie_factible: sup }), ...(puntos != null && { puntos }) } : { motivo }) } });
      await tx.query('update solicitud_conceptos set tecnico=$1, sup_factible=$2, respuestas=$3, puntos=$4, motivo=$5 where solicitud_id=$6 and concepto_id=$7',
        [b.factible ? 'factible' : 'no_factible', sup, respuestas, puntos, motivo, f.id, f.concepto_id]);
      await anotar(tx, req.usuario, 'dictamen técnico', 'solicitud', f.folio, b.factible ? `factible${f.programa === 'PEG' ? '' : `, ${sup} ha`}${puntos == null ? '' : `, ${puntos} puntos`}` : `no factible: ${motivo}`);
    });
    res.json({ ok: true, puntos });
  }));

  // ---------- dictamen jurídico: procede solo si se cumplen todos los puntos; los que no, quedan como motivo fundado (PSAH-149)
  app.put('/api/dictamen/:id/juridico', conSesion('juridica'), ruta(async (req, res) => {
    const f = await uno(FILAS + ' and s.id=$1 limit 1', [req.params.id]), b = req.body || {};
    exigir(f, 'Ese expediente no está turnado para dictaminar.', 404);
    exigir(!(await uno('select 1 as x from solicitud_conceptos where solicitud_id=$1 and lista is not null', [f.id])), 'El comité ya resolvió esta solicitud; el dictamen no se puede cambiar.');
    const revision = puntosJuridicos(f.programa, f.tipo, f.representante), puntos = b.puntos || {}, observaciones = String(b.observaciones || '').trim();
    const sinRevisar = revision.filter((x) => typeof puntos[x.clave] !== 'boolean');
    exigir(sinRevisar.length === 0, `Falta revisar ${sinRevisar.length} punto${sinRevisar.length > 1 ? 's' : ''} del expediente.`);
    const fallan = revision.filter((x) => !puntos[x.clave]), procedente = fallan.length === 0;
    const motivo = procedente ? null : [`No cumple: ${fallan.map((x) => x.texto.charAt(0).toLowerCase() + x.texto.slice(1)).join('; ')}`, observaciones].filter(Boolean).join('. ');
    const h = await hoy(), sellado = await sello();
    await db.transaction(async (tx) => {
      await C.sellar(tx, sellado, { solicitud_id: f.id, folio: f.folio, tipo: 'dictamen_juridico', fecha: h, usuario: req.usuario,
        datos: { resultado: procedente ? 'procedente' : 'no procedente', revisados: revision.length, ...(motivo && { motivo }) } });
      await tx.query('update solicitudes set juridico=$1, motivo_juridico=$2, juridico_puntos=$3 where id=$4',
        [procedente ? 'procedente' : 'no_procedente', motivo, JSON.stringify(Object.fromEntries(revision.map((x) => [x.clave, puntos[x.clave]]))), f.id]);
      await anotar(tx, req.usuario, 'dictamen jurídico', 'solicitud', f.folio, procedente ? 'procedente' : motivo);
    });
    res.json({ ok: true, resultado: procedente ? 'procedente' : 'no_procedente' });
  }));
  return { criteriosDe };
}
