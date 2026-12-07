import express from 'express';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as R from './reglas.js';
import { hashClave } from './db.js';
import { OFICINAS, TIPOS_PERSONA } from './semilla.js';

class Falla extends Error { constructor(estado, mensaje) { super(mensaje); this.estado = estado; } }
const exigir = (cond, mensaje, estado = 400) => { if (!cond) throw new Falla(estado, mensaje); };
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export function crearApp(db) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  const q = async (sql, p = []) => (await db.query(sql, p)).rows;
  const uno = async (sql, p = []) => (await q(sql, p))[0];
  const ruta = (fn) => (req, res, next) => fn(req, res).catch(next);

  async function hoy() {
    const a = await uno(`select valor from ajustes where clave='fecha_simulada'`);
    return a?.valor || new Date().toLocaleDateString('en-CA');
  }
  async function anotar(tx, usuario, accion, entidad, id, detalle) {
    await tx.query('insert into bitacora (fecha, usuario_id, accion, entidad, entidad_id, detalle) values ($1,$2,$3,$4,$5,$6)',
      [new Date().toISOString(), usuario?.id ?? null, accion, entidad, String(id ?? ''), detalle ?? null]);
  }
  async function convocatoriaVigente() {
    const c = await uno('select * from convocatorias order by ejercicio desc limit 1');
    c.inhabiles = await q('select id, fecha, motivo from dias_inhabiles where convocatoria_id=$1 order by fecha', [c.id]);
    c.conceptos = await q('select k.*, p.nombre as programa_nombre, p.en_mvp from conceptos k join programas p on p.clave=k.programa where convocatoria_id=$1 order by k.id', [c.id]);
    c.requisitos = await q('select * from requisitos where convocatoria_id=$1 order by numero', [c.id]);
    return c;
  }

  // ---------- sesión y permisos (HU-10)
  const conSesion = (...perfiles) => (req, res, next) => (async () => {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    const u = token && await uno('select u.id, u.usuario, u.nombre, u.perfil, u.delegacion from sesiones s join usuarios u on u.id=s.usuario_id where s.token=$1 and u.activo', [token]);
    exigir(u, 'Inicia sesión para continuar.', 401);
    exigir(!perfiles.length || perfiles.includes(u.perfil), 'Tu perfil no tiene permiso para esto.', 403);
    req.usuario = u; next();
  })().catch(next);

  app.post('/api/login', ruta(async (req, res) => {
    const { usuario, clave } = req.body || {};
    const u = await uno('select * from usuarios where usuario=$1 and activo', [String(usuario || '')]);
    const ok = u && timingSafeEqual(Buffer.from(u.hash, 'hex'), scryptSync(String(clave || ''), u.sal, 32));
    exigir(ok, 'Usuario o contraseña incorrectos.', 401);
    const token = randomBytes(24).toString('hex');
    await db.query('insert into sesiones values ($1,$2,$3)', [token, u.id, new Date().toISOString()]);
    res.json({ token, usuario: { id: u.id, usuario: u.usuario, nombre: u.nombre, perfil: u.perfil, delegacion: u.delegacion } });
  }));
  app.post('/api/logout', conSesion(), ruta(async (req, res) => {
    await db.query('delete from sesiones where token=$1', [req.headers.authorization.replace(/^Bearer /, '')]); res.json({ ok: true });
  }));
  app.get('/api/yo', conSesion(), ruta(async (req, res) => res.json({ usuario: req.usuario, hoy: await hoy() })));

  // ---------- parte pública: convocatoria, requisitos, consulta por folio y calculadora (HU-15, HU-19, HU-20)
  app.get('/api/publico/convocatoria', ruta(async (req, res) => {
    const c = await convocatoriaVigente();
    if (c.estado !== 'publicada') return res.json({ publicada: false, hoy: await hoy(), demo: !!(await uno(`select valor from ajustes where clave='fecha_simulada'`))?.valor });
    res.json({ publicada: true, ejercicio: c.ejercicio, nombre: c.nombre, inicio: c.inicio, cierre: c.cierre, plazo_dias: c.plazo_dias,
      conceptos: c.conceptos.filter((k) => k.abierto), tipos: TIPOS_PERSONA,
      municipios: await q('select id, nombre, delegacion from municipios order by nombre'), hoy: await hoy(), demo: !!(await uno(`select valor from ajustes where clave='fecha_simulada'`))?.valor,
      delegaciones: (await q('select d.clave, d.nombre, coalesce(string_agg(m.nombre, \', \' order by m.nombre), \'\') as municipios from delegaciones d left join municipios m on m.delegacion=d.clave group by d.clave, d.nombre order by d.clave'))
        .map((d) => ({ ...d, direccion: OFICINAS[d.clave]?.[0] ?? null, telefono: OFICINAS[d.clave]?.[1] ?? null })) });
  }));
  app.post('/api/publico/requisitos', ruta(async (req, res) => {
    const c = await convocatoriaVigente(); const b = req.body || {};
    const conceptos = c.conceptos.filter((k) => (b.conceptos || []).includes(k.id));
    res.json(R.requisitosAplicables(c.requisitos, { tipo: b.tipo, representante: !!b.representante, certificado: !!b.certificado,
      refrendo: !!b.refrendo, docLegalVigente: !!b.docLegalVigente, conceptos }).map((r) => ({ numero: r.numero, descripcion: r.descripcion })));
  }));
  app.get('/api/publico/folio/:folio', ruta(async (req, res) => {
    const s = await uno('select id, folio, fecha_recepcion, fecha_limite, turnada_en from solicitudes where folio=$1', [req.params.folio.trim().toUpperCase()]);
    exigir(s, 'No encontramos una solicitud con ese folio.', 404);
    const faltan = await q('select r.numero, r.descripcion from documentos d join requisitos r on r.id=d.requisito_id where d.solicitud_id=$1 and not d.entregado order by r.numero', [s.id]);
    // Sin nombre, CURP ni datos del predio (PSAH-055, PSAH-098).
    res.json({ folio: s.folio, fecha_recepcion: s.fecha_recepcion, fecha_limite: s.fecha_limite, faltantes: faltan,
      estado: R.estado({ faltantes: faltan.length, fechaLimite: s.fecha_limite, turnada: !!s.turnada_en }, await hoy()) });
  }));
  app.post('/api/publico/calculadora', ruta(async (req, res) => {
    const k = await uno('select * from conceptos where id=$1', [req.body?.concepto]);
    exigir(k, 'Elige un concepto.');
    res.json(R.calculadora(k, req.body));
  }));

  // ---------- catálogos
  app.get('/api/catalogos', conSesion(), ruta(async (req, res) => {
    const c = await convocatoriaVigente();
    res.json({ tipos: TIPOS_PERSONA, delegaciones: await q('select * from delegaciones order by clave'),
      municipios: await q('select * from municipios order by nombre'), programas: await q('select * from programas'),
      convocatoria: { id: c.id, ejercicio: c.ejercicio, inicio: c.inicio, cierre: c.cierre, estado: c.estado, plazo_dias: c.plazo_dias },
      conceptos: c.conceptos.filter((k) => k.abierto), hoy: await hoy() });
  }));
  app.get('/api/personas', conSesion(), ruta(async (req, res) => {   // HU-18
    const t = `%${String(req.query.q || '').trim()}%`;
    if (t.length < 5) return res.json([]);
    res.json(await q('select id, tipo, nombre, curp from personas where curp ilike $1 or nombre ilike $1 order by nombre limit 8', [t]));
  }));

  // ---------- M2 solicitudes
  async function detalle(id, usuario) {
    const s = await uno(`select s.*, p.tipo, p.nombre as persona, p.curp, pr.nombre as predio, pr.localidad, pr.certificado, m.nombre as municipio,
        d.nombre as delegacion_nombre, c.cierre, c.ejercicio
      from solicitudes s join personas p on p.id=s.persona_id join predios pr on pr.id=s.predio_id join municipios m on m.id=pr.municipio_id
      join delegaciones d on d.clave=s.delegacion join convocatorias c on c.id=s.convocatoria_id where s.id=$1`, [id]);
    exigir(s, 'La solicitud no existe.', 404);
    exigir(usuario.perfil !== 'ventanilla' || s.delegacion === usuario.delegacion, 'Esa solicitud es de otra Delegación.', 403);
    s.conceptos = await q('select k.id, k.nombre, k.programa, sc.superficie from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id where sc.solicitud_id=$1 order by k.id', [id]);
    s.documentos = await q('select d.id, d.entregado, d.observacion, r.numero, r.descripcion from documentos d join requisitos r on r.id=d.requisito_id where d.solicitud_id=$1 order by r.numero', [id]);
    s.avisos = await q('select a.*, u.nombre as usuario from avisos a left join usuarios u on u.id=a.usuario_id where solicitud_id=$1 order by a.id desc', [id]);
    s.estado = R.estado({ faltantes: s.documentos.filter((d) => !d.entregado).length, fechaLimite: s.fecha_limite, turnada: !!s.turnada_en }, await hoy());
    return s;
  }

  // Revisión que comparten el pre-registro en línea y la recepción en ventanilla.
  async function revisar(b, c) {
    exigir(TIPOS_PERSONA.some(([k]) => k === b.tipo), 'Elige el tipo de persona solicitante.');
    exigir(String(b.nombre || '').trim().length > 2, 'Captura el nombre o la denominación de la persona solicitante.');
    const curp = String(b.curp || '').trim().toUpperCase();
    exigir(!curp || /^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$/.test(curp), 'La CURP no tiene el formato correcto.');
    exigir(String(b.predio || '').trim().length > 1, 'Captura el nombre del predio.');
    const mun = await uno('select m.*, d.nombre as delegacion_nombre from municipios m join delegaciones d on d.clave=m.delegacion where m.id=$1', [b.municipio_id]);
    exigir(mun, 'Elige el municipio del predio.');
    const pedidos = (b.conceptos || []).map((x) => ({ k: c.conceptos.find((k) => k.id === x.id && k.abierto), sup: Number(x.superficie) }));
    exigir(pedidos.length > 0 && pedidos.every((x) => x.k), 'Elige al menos un concepto abierto en la convocatoria.');
    exigir(pedidos.every((x) => x.sup > 0), 'Captura la superficie de cada concepto.');
    const refrendo = String(b.refrendo_folio || '').trim().toUpperCase() || null;
    exigir(!refrendo || pedidos.every((x) => x.k.refrendo), 'Alguno de los conceptos elegidos no admite refrendo (FORM-012).');
    const aplican = R.requisitosAplicables(c.requisitos, { tipo: b.tipo, representante: !!b.representante, certificado: !!b.certificado,
      refrendo: !!refrendo, docLegalVigente: !!refrendo && !!b.doc_legal_vigente, conceptos: pedidos.map((x) => x.k) });
    return { curp, mun, pedidos, refrendo, aplican };
  }
  const oficina = (clave, nombre) => ({ clave, nombre, direccion: OFICINAS[clave]?.[0] ?? null, telefono: OFICINAS[clave]?.[1] ?? null });

  // ---------- pre-registro en línea: la persona llena su solicitud antes de ir a la Delegación (HU-58, HU-59)
  app.post('/api/publico/preregistros', ruta(async (req, res) => {
    const b = req.body || {}, h = await hoy(), c = await convocatoriaVigente();
    exigir(c.estado === 'publicada' && h >= c.inicio && h <= c.cierre, `La convocatoria recibe solicitudes del ${c.inicio} al ${c.cierre} (CONV-091).`);
    const { curp, mun, pedidos, refrendo, aplican } = await revisar(b, c);
    for (const { k, sup } of pedidos)   // los límites de superficie se revisan antes de que la persona vaya a la Delegación
      exigir((k.sup_min == null || sup >= k.sup_min) && (k.sup_max == null || sup <= k.sup_max),
        `En «${k.nombre}» la superficie va de ${k.sup_min ?? 'sin mínimo'} a ${k.sup_max ?? 'sin máximo'} hectáreas.`);
    const listos = (b.listos || []).map(Number).filter((n) => aplican.some((r) => r.numero === n));
    const datos = { tipo: b.tipo, nombre: b.nombre.trim(), curp, representante: !!b.representante, predio: b.predio.trim(), municipio_id: mun.id,
      localidad: String(b.localidad || '').trim(), certificado: !!b.certificado, conceptos: pedidos.map((x) => ({ id: x.k.id, superficie: x.sup })),
      refrendo_folio: refrendo || '', doc_legal_vigente: !!refrendo && !!b.doc_legal_vigente, listos };
    const LETRAS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';   // sin 0, 1, I ni O, que se confunden al dictarlas
    const clave = 'PRE-' + [...randomBytes(6)].map((x) => LETRAS[x % LETRAS.length]).join('');
    await db.query('insert into preregistros (clave, convocatoria_id, delegacion, creado, datos) values ($1,$2,$3,$4,$5)', [clave, c.id, mun.delegacion, h, JSON.stringify(datos)]);
    res.status(201).json(await preregistroPublico(clave));
  }));
  const buscarPreregistro = async (clave) => {
    const p = await uno(`select p.*, d.nombre as delegacion_nombre, s.folio, c.cierre from preregistros p join delegaciones d on d.clave=p.delegacion
      join convocatorias c on c.id=p.convocatoria_id left join solicitudes s on s.id=p.solicitud_id where p.clave=$1`, [String(clave).trim().toUpperCase()]);
    exigir(p, 'No encontramos un pre-registro con esa clave.', 404);
    return p;
  };
  // Lo que ve quien tiene la clave: sin nombre, CURP ni datos del predio (PSAH-055, PSAH-098).
  async function preregistroPublico(clave) {
    const p = await buscarPreregistro(clave), c = await convocatoriaVigente(), d = p.datos;
    const aplican = R.requisitosAplicables(c.requisitos, { tipo: d.tipo, representante: d.representante, certificado: d.certificado, refrendo: !!d.refrendo_folio,
      docLegalVigente: d.doc_legal_vigente, conceptos: c.conceptos.filter((k) => d.conceptos.some((x) => x.id === k.id)) });
    return { clave: p.clave, creado: p.creado, cierre: p.cierre, folio: p.folio || null, delegacion: oficina(p.delegacion, p.delegacion_nombre),
      documentos: aplican.map((r) => ({ numero: r.numero, descripcion: r.descripcion, listo: d.listos.includes(r.numero) })) };
  }
  app.get('/api/publico/preregistros/:clave', ruta(async (req, res) => res.json(await preregistroPublico(req.params.clave))));
  // Lo que ve la ventanilla: los datos completos, solo si el predio es de su Delegación y el pre-registro no se ha recibido.
  async function preregistroPara(clave, u) {
    const p = await buscarPreregistro(clave);
    exigir(p.delegacion === u.delegacion, `Ese pre-registro corresponde a la Delegación ${p.delegacion_nombre} (CONV-076).`, 403);
    exigir(!p.folio, `Ese pre-registro ya se recibió con el folio ${p.folio}.`, 409);
    return p;
  }
  app.get('/api/preregistros/:clave', conSesion('ventanilla'), ruta(async (req, res) => {
    const p = await preregistroPara(req.params.clave, req.usuario);
    res.json({ clave: p.clave, creado: p.creado, ...p.datos });
  }));

  app.get('/api/solicitudes', conSesion(), ruta(async (req, res) => {   // HU-12 bandeja
    const u = req.usuario, h = await hoy();
    const filas = await q(`select s.id, s.folio, s.delegacion, s.fecha_recepcion, s.fecha_limite, s.turnada_en, p.nombre as persona, pr.nombre as predio,
        (select count(*)::int from documentos d where d.solicitud_id=s.id and not d.entregado) as faltantes,
        (select string_agg(distinct k.programa, ', ') from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id where sc.solicitud_id=s.id) as programas
      from solicitudes s join personas p on p.id=s.persona_id join predios pr on pr.id=s.predio_id
      where ($1::text is null or s.delegacion=$1) order by s.fecha_limite, s.id`, [u.perfil === 'ventanilla' ? u.delegacion : null]);
    const orden = { pendiente: 0, completa: 1, turnada: 2, desechada: 3 };
    res.json(filas.map((f) => ({ ...f, estado: R.estado({ faltantes: f.faltantes, fechaLimite: f.fecha_limite, turnada: !!f.turnada_en }, h) }))
      .sort((a, b) => orden[a.estado] - orden[b.estado] || a.fecha_limite.localeCompare(b.fecha_limite)));
  }));

  app.post('/api/solicitudes', conSesion('ventanilla'), ruta(async (req, res) => {   // HU-04 a HU-09, HU-21
    const b = req.body || {}, u = req.usuario, h = await hoy(), c = await convocatoriaVigente();
    exigir(c.estado === 'publicada', 'La convocatoria no está publicada.');
    const recepcion = b.fecha_recepcion || h;
    exigir(FECHA.test(recepcion) && recepcion <= h, 'La fecha de recepción no es válida.');
    exigir(recepcion >= c.inicio && recepcion <= c.cierre, `La convocatoria recibe solicitudes del ${c.inicio} al ${c.cierre} (CONV-091).`);
    exigir(R.esHabil(recepcion, c.inhabiles.map((i) => i.fecha)), 'La fecha de recepción es un día inhábil.');
    const { curp, mun, pedidos, refrendo, aplican } = await revisar(b, c);
    // RN-4: solo recibe la Delegación del municipio del predio (CONV-076, CONV-078).
    exigir(mun.delegacion === u.delegacion, `El predio está en ${mun.nombre}, que corresponde a la Delegación ${mun.delegacion_nombre}. No se puede recibir aquí (CONV-076).`);
    const pre = b.preregistro ? await preregistroPara(b.preregistro, u) : null;
    const entregados = new Set(b.entregados || []);
    const limite = R.fechaLimite(recepcion, c.plazo_dias, c.inhabiles.map((i) => i.fecha), c.cierre);

    const id = await db.transaction(async (tx) => {
      const one = async (sql, p) => (await tx.query(sql, p)).rows[0];
      let persona = b.persona_id && await one('select id from personas where id=$1', [b.persona_id]);
      if (!persona && curp) persona = await one('select id from personas where curp=$1', [curp]);
      if (!persona) persona = await one('insert into personas (tipo, nombre, curp, creada) values ($1,$2,$3,$4) returning id', [b.tipo, b.nombre.trim(), curp || null, h]);
      const predio = await one('insert into predios (nombre, municipio_id, localidad, certificado) values ($1,$2,$3,$4) returning id',
        [b.predio.trim(), mun.id, b.localidad || null, !!b.certificado]);
      const { n } = await one(`select count(*)::int as n from solicitudes where delegacion=$1 and convocatoria_id=$2`, [u.delegacion, c.id]);
      const s = await one(`insert into solicitudes (folio, convocatoria_id, delegacion, persona_id, predio_id, representante, fecha_recepcion, fecha_limite,
          refrendo_folio, doc_legal_vigente, creada_por) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id, folio`,
        [R.folio(c.ejercicio, u.delegacion, n + 1), c.id, u.delegacion, persona.id, predio.id, !!b.representante, recepcion, limite, refrendo,
          !!refrendo && !!b.doc_legal_vigente, u.id]);
      for (const x of pedidos) await tx.query('insert into solicitud_conceptos values ($1,$2,$3)', [s.id, x.k.id, x.sup]);
      for (const r of aplican) await tx.query('insert into documentos (solicitud_id, requisito_id, entregado) values ($1,$2,$3)', [s.id, r.id, entregados.has(r.numero)]);
      if (pre) await tx.query('update preregistros set solicitud_id=$1 where id=$2', [s.id, pre.id]);
      await anotar(tx, u, 'recibir', 'solicitud', s.folio, `${aplican.length - aplican.filter((r) => entregados.has(r.numero)).length} documentos faltantes${pre ? `, pre-registro ${pre.clave}` : ''}`);
      return s.id;
    });
    res.status(201).json(await detalle(id, u));
  }));

  app.get('/api/solicitudes/:id', conSesion(), ruta(async (req, res) => res.json(await detalle(req.params.id, req.usuario))));

  app.put('/api/solicitudes/:id/documentos', conSesion('ventanilla', 'ejecutora'), ruta(async (req, res) => {
    const s = await detalle(req.params.id, req.usuario);
    exigir(s.estado === 'pendiente', s.estado === 'desechada' ? 'El plazo venció y la solicitud quedó desechada (CONV-087).' : 'La solicitud ya no admite cambios en sus documentos.');
    await db.transaction(async (tx) => {
      for (const d of req.body?.documentos || []) {
        const doc = s.documentos.find((x) => x.id === d.id); if (!doc) continue;
        await tx.query('update documentos set entregado=$1, observacion=$2 where id=$3', [!!d.entregado, d.observacion || null, doc.id]);
        if (!!d.entregado !== doc.entregado) await anotar(tx, req.usuario, d.entregado ? 'documento entregado' : 'documento desmarcado', 'solicitud', s.folio, `documento ${doc.numero}`);
      }
    });
    res.json(await detalle(s.id, req.usuario));
  }));

  app.post('/api/solicitudes/:id/avisos', conSesion('ventanilla', 'ejecutora'), ruta(async (req, res) => {   // HU-14
    const s = await detalle(req.params.id, req.usuario); const { medio, texto } = req.body || {};
    exigir(medio && String(texto || '').trim(), 'Captura el medio y el texto del aviso.');
    const h = await hoy();   // fuera de la transacción: PGlite usa una sola conexión
    await db.transaction(async (tx) => {
      await tx.query('insert into avisos (solicitud_id, fecha, medio, texto, usuario_id) values ($1,$2,$3,$4,$5)', [s.id, h, medio, texto.trim(), req.usuario.id]);
      await anotar(tx, req.usuario, 'aviso', 'solicitud', s.folio, medio);
    });
    res.json(await detalle(s.id, req.usuario));
  }));

  app.post('/api/solicitudes/:id/turnar', conSesion('ventanilla'), ruta(async (req, res) => {   // HU-17
    const s = await detalle(req.params.id, req.usuario);
    exigir(s.estado === 'completa', 'Solo se turnan expedientes completos (CONV-077).');
    const h = await hoy();
    await db.transaction(async (tx) => {
      await tx.query('update solicitudes set turnada_en=$1 where id=$2', [h, s.id]);
      await anotar(tx, req.usuario, 'turnar', 'solicitud', s.folio, 'al área responsable');
    });
    res.json(await detalle(s.id, req.usuario));
  }));

  // ---------- M1 convocatoria y parámetros (HU-01, HU-02, HU-03, HU-19, HU-25)
  app.get('/api/convocatoria', conSesion('ejecutora', 'admin'), ruta(async (req, res) => {
    res.json({ ...(await convocatoriaVigente()), fecha_simulada: (await uno(`select valor from ajustes where clave='fecha_simulada'`))?.valor || '' });
  }));
  app.put('/api/convocatoria', conSesion('ejecutora', 'admin'), ruta(async (req, res) => {
    const c = await convocatoriaVigente(), b = req.body || {};
    exigir(FECHA.test(b.inicio) && FECHA.test(b.cierre) && b.inicio <= b.cierre, 'Revisa las fechas de inicio y cierre.');
    exigir(Number(b.plazo_dias) >= 1 && Number(b.plazo_dias) <= 30, 'El plazo debe estar entre 1 y 30 días hábiles.');
    exigir(['borrador', 'publicada'].includes(b.estado), 'Estado no válido.');
    exigir(!b.fecha_simulada || FECHA.test(b.fecha_simulada), 'La fecha simulada no es válida.');
    await db.transaction(async (tx) => {
      await tx.query('update convocatorias set nombre=$1, inicio=$2, cierre=$3, plazo_dias=$4, estado=$5 where id=$6', [b.nombre || c.nombre, b.inicio, b.cierre, Number(b.plazo_dias), b.estado, c.id]);
      await tx.query(`update ajustes set valor=$1 where clave='fecha_simulada'`, [b.fecha_simulada || null]);
      for (const k of b.conceptos || []) {
        if (!c.conceptos.some((x) => x.id === k.id)) continue;
        const num = (v) => (v === '' || v == null ? null : Number(v));
        await tx.query('update conceptos set abierto=$1, monto=$2, sup_min=$3, sup_max=$4 where id=$5', [!!k.abierto, num(k.monto), num(k.sup_min), num(k.sup_max), k.id]);
      }
      await anotar(tx, req.usuario, 'actualizar', 'convocatoria', c.ejercicio, `estado ${b.estado}, cierre ${b.cierre}`);
    });
    res.json({ ok: true });
  }));
  app.post('/api/convocatoria/inhabiles', conSesion('ejecutora', 'admin'), ruta(async (req, res) => {
    const c = await convocatoriaVigente(); exigir(FECHA.test(req.body?.fecha), 'Elige la fecha.');
    await db.query('insert into dias_inhabiles (convocatoria_id, fecha, motivo) values ($1,$2,$3)', [c.id, req.body.fecha, req.body.motivo || null]);
    await anotar(db, req.usuario, 'agregar día inhábil', 'convocatoria', c.ejercicio, req.body.fecha);
    res.json({ ok: true });
  }));
  app.delete('/api/convocatoria/inhabiles/:id', conSesion('ejecutora', 'admin'), ruta(async (req, res) => {
    await db.query('delete from dias_inhabiles where id=$1', [req.params.id]); res.json({ ok: true });
  }));

  // ---------- usuarios y bitácora (HU-10, HU-11)
  app.get('/api/usuarios', conSesion('admin'), ruta(async (req, res) => res.json(await q('select id, usuario, nombre, perfil, delegacion, activo from usuarios order by id'))));
  app.post('/api/usuarios', conSesion('admin'), ruta(async (req, res) => {
    const b = req.body || {};
    exigir(/^[a-z0-9._-]{3,30}$/.test(b.usuario || ''), 'El usuario lleva de 3 a 30 letras minúsculas, números o puntos.');
    exigir(String(b.clave || '').length >= 8, 'La contraseña debe tener al menos 8 caracteres.');
    exigir(['ventanilla', 'ejecutora', 'admin'].includes(b.perfil), 'Elige un perfil.');
    exigir(b.perfil !== 'ventanilla' || b.delegacion, 'El perfil de ventanilla necesita una Delegación.');
    exigir(!(await uno('select 1 as x from usuarios where usuario=$1', [b.usuario])), 'Ese usuario ya existe.');
    const { sal, hash } = hashClave(b.clave);
    await db.query('insert into usuarios (usuario, nombre, perfil, delegacion, sal, hash) values ($1,$2,$3,$4,$5,$6)',
      [b.usuario, b.nombre || b.usuario, b.perfil, b.perfil === 'ventanilla' ? b.delegacion : null, sal, hash]);
    await anotar(db, req.usuario, 'crear', 'usuario', b.usuario, b.perfil);
    res.status(201).json({ ok: true });
  }));
  app.get('/api/bitacora', conSesion('admin', 'ejecutora'), ruta(async (req, res) => {
    res.json(await q('select b.*, u.nombre as usuario from bitacora b left join usuarios u on u.id=b.usuario_id order by b.id desc limit 200'));
  }));

  // ---------- aplicación web ya compilada (npm run build) y errores
  const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'client', 'dist');
  if (existsSync(dist)) {
    app.use(express.static(dist));
    app.get(/^(?!\/api\/).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  app.use((err, req, res, next) => {
    if (!(err instanceof Falla)) console.error(err);
    res.status(err.estado || 500).json({ error: err instanceof Falla ? err.message : 'Ocurrió un error en el servidor.' });
  });
  return app;
}
