// M1: crear, publicar, cerrar y ajustar la convocatoria de cada ejercicio, con sus programas, conceptos, fechas y formatos.
import * as R from './reglas.js';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const ESTADOS = ['borrador', 'publicada', 'cerrada'];

// Consultas de la convocatoria, que usan los demás módulos.
export function consultasConvocatoria({ q, uno, hoy }) {
  async function completar(c) {
    c.inhabiles = await q('select id, fecha, motivo from dias_inhabiles where convocatoria_id=$1 order by fecha', [c.id]);
    c.conceptos = await q('select k.*, p.nombre as programa_nombre, p.en_mvp from conceptos k join programas p on p.clave=k.programa where convocatoria_id=$1 order by k.id', [c.id]);
    c.requisitos = await q('select * from requisitos where convocatoria_id=$1 order by numero', [c.id]);
    // programas que el comité ya sesionó: dejan de recibir solicitudes
    c.sesionados = (await q('select distinct programa from asignaciones where convocatoria_id=$1', [c.id])).map((x) => x.programa);
    const h = await hoy();
    for (const k of c.conceptos) k.recepcion = R.recepcion(k, c, h, c.sesionados);
    return c;
  }
  // La vigente es la más reciente que ya empezó. Un borrador del siguiente ejercicio no la desplaza.
  async function convocatoriaVigente() {
    const h = await hoy();
    return completar(await uno(`select * from convocatorias order by (estado<>'borrador') desc, (inicio<=$1) desc, ejercicio desc limit 1`, [h]));
  }
  const convocatoriaPorId = async (id) => { const c = await uno('select * from convocatorias where id=$1', [id]); return c && completar(c); };
  return { convocatoriaVigente, convocatoriaPorId };
}

export function montarConvocatorias(app, { db, q, uno, ruta, conSesion, exigir, anotar, convocatoriaVigente, convocatoriaPorId }) {
  const puede = conSesion('ejecutora', 'admin');
  const elegida = async (id) => { const c = id ? await convocatoriaPorId(id) : await convocatoriaVigente(); exigir(c, 'Esa convocatoria no existe.', 404); return c; };
  const num = (v) => (v === '' || v == null ? null : Number(v));
  const revisarFechas = (b) => exigir(FECHA.test(b.inicio) && FECHA.test(b.cierre) && b.inicio <= b.cierre, 'Revisa las fechas de inicio y cierre.');
  const textos = (l) => (Array.isArray(l) ? l : String(l || '').split('\n')).map((x) => String(x).trim()).filter(Boolean);

  app.get('/api/convocatorias', puede, ruta(async (req, res) => res.json(await q(`select c.id, c.ejercicio, c.nombre, c.inicio, c.cierre, c.estado,
    (select count(*)::int from solicitudes s where s.convocatoria_id=c.id) as solicitudes from convocatorias c order by c.ejercicio desc`))));
  // Una convocatoria nueva toma los conceptos, montos y documentos de la anterior y queda en borrador para revisarla antes de publicar.
  app.post('/api/convocatorias', puede, ruta(async (req, res) => {
    const b = req.body || {}, ejercicio = Number(b.ejercicio), programas = b.programas || [];
    exigir(ejercicio >= 2024 && ejercicio <= 2100, 'Captura el ejercicio de la convocatoria.');
    exigir(!(await uno('select 1 as x from convocatorias where ejercicio=$1', [ejercicio])), `La convocatoria ${ejercicio} ya existe.`, 409);
    revisarFechas(b);
    exigir(b.inicio.startsWith(String(ejercicio)), `La recepción debe iniciar en ${ejercicio}.`);
    const base = await uno('select id, plazo_dias from convocatorias order by ejercicio desc limit 1');
    const conceptos = (await q('select * from conceptos where convocatoria_id=$1 order by id', [base.id])).filter((k) => programas.includes(k.programa));
    exigir(conceptos.length > 0, 'Elige al menos un programa.');
    const id = await db.transaction(async (tx) => {
      const c = (await tx.query(`insert into convocatorias (ejercicio, nombre, inicio, cierre, plazo_dias, estado, documentos) values ($1,$2,$3,$4,$5,'borrador',$6) returning id`,
        [ejercicio, String(b.nombre || '').trim() || `Convocatoria ${ejercicio} de los programas de apoyo forestal`, b.inicio, b.cierre, base.plazo_dias, JSON.stringify(textos(b.documentos))])).rows[0];
      for (const k of conceptos) await tx.query('insert into conceptos (convocatoria_id, clave, programa, nombre, monto, sup_min, sup_max, refrendo, params) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
        [c.id, k.clave, k.programa, k.nombre, k.monto, k.sup_min, k.sup_max, k.refrendo, JSON.stringify(k.params.permanente ? { ...k.params, inicio: b.inicio, cierre: `${ejercicio}-12-31` } : k.params)]);
      await tx.query('insert into requisitos (convocatoria_id, numero, descripcion, regla) select $1, numero, descripcion, regla from requisitos where convocatoria_id=$2', [c.id, base.id]);
      await anotar(tx, req.usuario, 'crear', 'convocatoria', ejercicio, `${conceptos.length} conceptos, recepción del ${b.inicio} al ${b.cierre}`);
      return c.id;
    });
    res.status(201).json(await convocatoriaPorId(id));
  }));

  app.get('/api/convocatoria', puede, ruta(async (req, res) => {
    res.json({ ...(await elegida(req.query.id)), fecha_simulada: (await uno(`select valor from ajustes where clave='fecha_simulada'`))?.valor || '' });
  }));
  app.put('/api/convocatoria', puede, ruta(async (req, res) => {
    const b = req.body || {}, c = await elegida(b.id);
    revisarFechas(b);
    exigir(Number(b.plazo_dias) >= 1 && Number(b.plazo_dias) <= 30, 'El plazo debe estar entre 1 y 30 días hábiles.');
    exigir(ESTADOS.includes(b.estado), 'Estado no válido.');
    exigir(!b.fecha_simulada || FECHA.test(b.fecha_simulada), 'La fecha de trabajo no es válida.');
    exigir(b.estado === 'borrador' || (b.conceptos || c.conceptos).some((k) => k.abierto), 'Para publicar, la convocatoria necesita al menos un concepto abierto.');
    await db.transaction(async (tx) => {
      await tx.query('update convocatorias set nombre=$1, inicio=$2, cierre=$3, plazo_dias=$4, estado=$5, documentos=$6 where id=$7',
        [b.nombre || c.nombre, b.inicio, b.cierre, Number(b.plazo_dias), b.estado, JSON.stringify(textos(b.documentos ?? c.documentos)), c.id]);
      await tx.query(`insert into ajustes values ('fecha_simulada', $1) on conflict (clave) do update set valor=excluded.valor`, [b.fecha_simulada || null]);
      for (const k of b.conceptos || []) {
        if (!c.conceptos.some((x) => x.id === k.id)) continue;
        await tx.query('update conceptos set abierto=$1, monto=$2, sup_min=$3, sup_max=$4 where id=$5', [!!k.abierto, num(k.monto), num(k.sup_min), num(k.sup_max), k.id]);
      }
      const accion = b.estado === c.estado ? 'actualizar' : { publicada: 'publicar', cerrada: 'cerrar recepción', borrador: 'pasar a borrador' }[b.estado];
      await anotar(tx, req.usuario, accion, 'convocatoria', c.ejercicio, `estado ${b.estado}, cierre ${b.cierre}`);
    });
    res.json({ ok: true });
  }));
  app.post('/api/convocatoria/inhabiles', puede, ruta(async (req, res) => {
    const c = await elegida(req.body?.id); exigir(FECHA.test(req.body?.fecha), 'Elige la fecha.');
    await db.query('insert into dias_inhabiles (convocatoria_id, fecha, motivo) values ($1,$2,$3)', [c.id, req.body.fecha, req.body.motivo || null]);
    await anotar(db, req.usuario, 'agregar día inhábil', 'convocatoria', c.ejercicio, req.body.fecha);
    res.json({ ok: true });
  }));
  app.delete('/api/convocatoria/inhabiles/:id', puede, ruta(async (req, res) => {
    await db.query('delete from dias_inhabiles where id=$1', [req.params.id]); res.json({ ok: true });
  }));
}
