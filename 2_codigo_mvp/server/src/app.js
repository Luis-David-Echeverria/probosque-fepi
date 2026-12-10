import express from 'express';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as R from './reglas.js';
import { hashClave } from './db.js';
import { FICHAS, OFICINAS, TIPOS_PERSONA } from './semilla.js';
import * as C from './constancias.js';
import { montarSeguimiento } from './seguimiento.js';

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
  let llave; const sello = async () => (llave ??= await C.secreto(db));   // llave de los acuses
  async function convocatoriaVigente() {
    const c = await uno('select * from convocatorias order by ejercicio desc limit 1');
    c.inhabiles = await q('select id, fecha, motivo from dias_inhabiles where convocatoria_id=$1 order by fecha', [c.id]);
    c.conceptos = await q('select k.*, p.nombre as programa_nombre, p.en_mvp from conceptos k join programas p on p.clave=k.programa where convocatoria_id=$1 order by k.id', [c.id]);
    c.requisitos = await q('select * from requisitos where convocatoria_id=$1 order by numero', [c.id]);
    return c;
  }

  const acuses = (id) => q('select codigo, tipo, fecha, emisor, datos from constancias where solicitud_id=$1 order by id', [id]).then((l) => l.map((x) => ({ ...x, texto: C.TIPOS[x.tipo] })));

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

  const seg = montarSeguimiento(app, { db, q, uno, ruta, conSesion, exigir, hoy, anotar, convocatoriaVigente, sello });

  // ---------- parte pública: convocatoria, requisitos, consulta por folio y calculadora (HU-15, HU-19, HU-20)
  app.get('/api/publico/convocatoria', ruta(async (req, res) => {
    const c = await convocatoriaVigente();
    if (c.estado !== 'publicada') return res.json({ publicada: false, hoy: await hoy(), demo: !!(await uno(`select valor from ajustes where clave='fecha_simulada'`))?.valor });
    res.json({ publicada: true, ejercicio: c.ejercicio, nombre: c.nombre, inicio: c.inicio, cierre: c.cierre, plazo_dias: c.plazo_dias,
      conceptos: c.conceptos.filter((k) => k.abierto), tipos: TIPOS_PERSONA, fichas: FICHAS,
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
    const resultado = await q(`select k.nombre as concepto, sc.lista, sc.monto from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id
      join asignaciones a on a.programa=k.programa and a.publicada where sc.solicitud_id=$1 and sc.lista is not null`, [s.id]);
    const apoyos = (await seg.cargar('where a.solicitud_id=$1', [s.id], await hoy())).map((a) => ({ concepto: a.concepto, etapa: a.etapa.texto, clave: a.etapa.clave }));
    res.json({ folio: s.folio, fecha_recepcion: s.fecha_recepcion, fecha_limite: s.fecha_limite, faltantes: faltan, resultado, apoyos,
      acuses: (await acuses(s.id)).map(({ codigo, texto, fecha }) => ({ codigo, texto, fecha })),
      estado: R.estado({ faltantes: faltan.length, fechaLimite: s.fecha_limite, turnada: !!s.turnada_en }, await hoy()) });
  }));
  // Comprobar un acuse con su código. Sin nombre, CURP ni datos del predio.
  app.get('/api/publico/verificar/:codigo', ruta(async (req, res) => {
    const v = await C.verificar(db, await sello(), req.params.codigo);
    exigir(v, 'No existe un acuse con ese código. Revisa que esté bien escrito.', 404);
    res.json(v);
  }));
  // Estimación para la solicitud: revisa los criterios del concepto con lo que declara la persona y dice cuánto y cómo se pagaría (RN-10).
  app.post('/api/publico/estimacion', ruta(async (req, res) => {
    const c = await convocatoriaVigente();
    res.json((req.body?.conceptos || []).map((x) => {
      const k = c.conceptos.find((y) => y.id === x.id); if (!k) return null;
      const r = R.calculadora(k, { superficie: x.superficie, ...x.datos });
      return { id: k.id, ...r, pagos: r.monto ? R.ministraciones(k.programa, r.superficiePagable, r.monto) : [] };
    }).filter(Boolean));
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
      conceptos: c.conceptos.filter((k) => k.abierto), fichas: FICHAS, hoy: await hoy() });
  }));
  app.get('/api/personas', conSesion(), ruta(async (req, res) => {   // HU-18
    const t = `%${String(req.query.q || '').trim()}%`;
    if (t.length < 5) return res.json([]);
    const personas = await q('select id, tipo, nombre, curp from personas where curp ilike $1 or nombre ilike $1 order by nombre limit 8', [t]);
    for (const p of personas)   // sus predios ya registrados, para no capturarlos de nuevo
      p.predios = await q(`select distinct on (lower(pr.nombre), pr.municipio_id) pr.id, pr.nombre, pr.municipio_id, pr.localidad, pr.certificado, m.nombre as municipio, m.delegacion
        from solicitudes s join predios pr on pr.id=s.predio_id join municipios m on m.id=pr.municipio_id where s.persona_id=$1 order by lower(pr.nombre), pr.municipio_id, pr.id desc`, [p.id]);
    res.json(personas);
  }));

  // ---------- M2 solicitudes
  async function detalle(id, usuario) {
    const s = await uno(`select s.*, p.tipo, p.nombre as persona, p.curp, pr.nombre as predio, pr.localidad, pr.certificado, m.nombre as municipio,
        d.nombre as delegacion_nombre, c.cierre, c.ejercicio
      from solicitudes s join personas p on p.id=s.persona_id join predios pr on pr.id=s.predio_id join municipios m on m.id=pr.municipio_id
      join delegaciones d on d.clave=s.delegacion join convocatorias c on c.id=s.convocatoria_id where s.id=$1`, [id]);
    exigir(s, 'La solicitud no existe.', 404);
    exigir(usuario.perfil !== 'ventanilla' || s.delegacion === usuario.delegacion, 'Esa solicitud es de otra Delegación.', 403);
    s.conceptos = await q('select k.id, k.nombre, k.programa, sc.superficie, sc.datos from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id where sc.solicitud_id=$1 order by k.id', [id]);
    s.documentos = await q('select d.id, d.entregado, d.observacion, r.numero, r.descripcion from documentos d join requisitos r on r.id=d.requisito_id where d.solicitud_id=$1 order by r.numero', [id]);
    s.avisos = await q('select a.*, u.nombre as usuario from avisos a left join usuarios u on u.id=a.usuario_id where solicitud_id=$1 order by a.id desc', [id]);
    s.estado = R.estado({ faltantes: s.documentos.filter((d) => !d.entregado).length, fechaLimite: s.fecha_limite, turnada: !!s.turnada_en }, await hoy());
    s.acuses = await acuses(id);
    s.apoyos = await seg.cargar('where a.solicitud_id=$1', [id], await hoy());
    return s;
  }

  // Datos propios del concepto que declara la persona (los mismos de la calculadora). El dictamen técnico los confirma en campo.
  const datosDe = (d) => { if (!d) return null; const n = (v) => (v === '' || v == null || isNaN(Number(v)) ? undefined : Number(v));
    const r = { zona: ['templada', 'tropical', 'semiarida'].includes(d.zona) ? d.zona : undefined, cobertura: n(d.cobertura), arboles: n(d.arboles), fsc: d.fsc ? true : undefined };
    return Object.values(r).some((v) => v !== undefined) ? JSON.parse(JSON.stringify(r)) : null; };
  // Revisión que comparten el pre-registro en línea y la recepción en ventanilla.
  async function revisar(b, c) {
    exigir(TIPOS_PERSONA.some(([k]) => k === b.tipo), 'Elige el tipo de persona solicitante.');
    exigir(String(b.nombre || '').trim().length > 2, 'Captura el nombre o la denominación de la persona solicitante.');
    const curp = String(b.curp || '').trim().toUpperCase();
    exigir(!curp || /^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$/.test(curp), 'La CURP no tiene el formato correcto.');
    exigir(String(b.predio || '').trim().length > 1, 'Captura el nombre del predio.');
    const mun = await uno('select m.*, d.nombre as delegacion_nombre from municipios m join delegaciones d on d.clave=m.delegacion where m.id=$1', [b.municipio_id]);
    exigir(mun, 'Elige el municipio del predio.');
    const pedidos = (b.conceptos || []).map((x) => ({ k: c.conceptos.find((k) => k.id === x.id && k.abierto), sup: Number(x.superficie), datos: datosDe(x.datos) }));
    exigir(pedidos.length > 0 && pedidos.every((x) => x.k), 'Elige al menos un concepto abierto en la convocatoria.');
    exigir(pedidos.every((x) => x.sup > 0), 'Captura la superficie de cada concepto.');
    for (const { k, sup } of pedidos)   // límites de superficie de cada concepto (CONV-033 a CONV-057)
      exigir((k.sup_min == null || sup >= k.sup_min) && (k.sup_max == null || sup <= k.sup_max),
        `En «${k.nombre}» la superficie va de ${k.sup_min ?? 'sin mínimo'} a ${k.sup_max ?? 'sin máximo'} hectáreas.`);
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
    const listos = (b.listos || []).map(Number).filter((n) => aplican.some((r) => r.numero === n));
    const datos = { tipo: b.tipo, nombre: b.nombre.trim(), curp, representante: !!b.representante, predio: b.predio.trim(), municipio_id: mun.id,
      localidad: String(b.localidad || '').trim(), certificado: !!b.certificado, conceptos: pedidos.map((x) => ({ id: x.k.id, superficie: x.sup, ...(x.datos && { datos: x.datos }) })),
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
    const limite = R.fechaLimite(recepcion, c.plazo_dias, c.inhabiles.map((i) => i.fecha), c.cierre), sellado = await sello();

    const id = await db.transaction(async (tx) => {
      const one = async (sql, p) => (await tx.query(sql, p)).rows[0];
      let persona = b.persona_id && await one('select id from personas where id=$1', [b.persona_id]);
      if (!persona && curp) persona = await one('select id from personas where curp=$1', [curp]);
      if (!persona) persona = await one('insert into personas (tipo, nombre, curp, creada) values ($1,$2,$3,$4) returning id', [b.tipo, b.nombre.trim(), curp || null, h]);
      // si la persona ya tiene ese predio registrado, se usa el mismo (HU-18)
      const predio = await one(`select pr.id from predios pr join solicitudes s on s.predio_id=pr.id where s.persona_id=$1 and lower(pr.nombre)=lower($2) and pr.municipio_id=$3 limit 1`, [persona.id, b.predio.trim(), mun.id])
        || await one('insert into predios (nombre, municipio_id, localidad, certificado) values ($1,$2,$3,$4) returning id', [b.predio.trim(), mun.id, b.localidad || null, !!b.certificado]);
      const { n } = await one(`select count(*)::int as n from solicitudes where delegacion=$1 and convocatoria_id=$2`, [u.delegacion, c.id]);
      const s = await one(`insert into solicitudes (folio, convocatoria_id, delegacion, persona_id, predio_id, representante, fecha_recepcion, fecha_limite,
          refrendo_folio, doc_legal_vigente, creada_por) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id, folio`,
        [R.folio(c.ejercicio, u.delegacion, n + 1), c.id, u.delegacion, persona.id, predio.id, !!b.representante, recepcion, limite, refrendo,
          !!refrendo && !!b.doc_legal_vigente, u.id]);
      for (const x of pedidos) await tx.query('insert into solicitud_conceptos (solicitud_id, concepto_id, superficie, datos) values ($1,$2,$3,$4)', [s.id, x.k.id, x.sup, x.datos && JSON.stringify(x.datos)]);
      for (const r of aplican) await tx.query('insert into documentos (solicitud_id, requisito_id, entregado) values ($1,$2,$3)', [s.id, r.id, entregados.has(r.numero)]);
      if (pre) await tx.query('update preregistros set solicitud_id=$1 where id=$2', [s.id, pre.id]);
      const faltan = aplican.filter((r) => !entregados.has(r.numero)).map((r) => r.numero);
      await C.sellar(tx, sellado, { solicitud_id: s.id, folio: s.folio, tipo: 'recepcion', fecha: h, usuario: u, datos: { recibida: recepcion, conceptos: pedidos.map((x) => `${x.k.nombre}: ${x.sup} ha`),
        documentos_faltantes: faltan, ...(faltan.length && { fecha_limite: limite }), ...(pre && { preregistro: pre.clave }) } });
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
    const h = await hoy(), sellado = await sello();
    await db.transaction(async (tx) => {
      await tx.query('update solicitudes set turnada_en=$1 where id=$2', [h, s.id]);
      await C.sellar(tx, sellado, { solicitud_id: s.id, folio: s.folio, tipo: 'turno', fecha: h, usuario: req.usuario, datos: { documentos: s.documentos.length } });
      await anotar(tx, req.usuario, 'turnar', 'solicitud', s.folio, 'al área responsable');
    });
    res.json(await detalle(s.id, req.usuario));
  }));

  // ---------- M3 dictaminación: técnico con puntaje y jurídico por separado (HU-28, HU-30, HU-31, HU-32)
  const FILAS = `select s.id, sc.concepto_id, s.folio, s.delegacion, s.fecha_recepcion, s.juridico, s.motivo_juridico, p.nombre as persona, pr.nombre as predio, m.nombre as municipio,
      d.nombre as delegacion_nombre, k.nombre as concepto, k.programa, k.monto as monto_ha, k.sup_max, sc.superficie, sc.tecnico, sc.sup_factible, sc.respuestas, sc.puntos, sc.motivo,
      sc.lista, sc.monto, sc.orden, sc.datos
    from solicitud_conceptos sc join solicitudes s on s.id=sc.solicitud_id join conceptos k on k.id=sc.concepto_id join personas p on p.id=s.persona_id
    join predios pr on pr.id=s.predio_id join municipios m on m.id=pr.municipio_id join delegaciones d on d.clave=s.delegacion where s.turnada_en is not null`;
  const criteriosDe = async (programa) => (await q('select numero, texto, opciones from criterios where programa=$1 order by numero', [programa]));
  app.get('/api/dictamen', conSesion('area', 'juridica', 'ejecutora'), ruta(async (req, res) => {
    const criterios = {};
    for (const { programa } of await q('select distinct programa from criterios')) criterios[programa] = await criteriosDe(programa);
    res.json({ criterios, filas: await q(FILAS + ' order by s.fecha_recepcion, s.folio, k.id') });
  }));
  app.put('/api/dictamen/:id/tecnico/:concepto', conSesion('area'), ruta(async (req, res) => {
    const f = await uno(FILAS + ' and s.id=$1 and sc.concepto_id=$2', [req.params.id, req.params.concepto]), b = req.body || {};
    exigir(f, 'Ese expediente no está turnado para dictaminar.', 404);
    exigir(!f.lista, 'El apoyo de esta solicitud ya se asignó; el dictamen no se puede cambiar.');
    let puntos = null, sup = null, motivo = null, respuestas = null;
    if (b.factible) {
      sup = Number(b.sup_factible);
      exigir(sup > 0 && sup <= f.superficie, `La superficie factible va de más de 0 a ${f.superficie} hectáreas, que es lo solicitado.`);
      const criterios = await criteriosDe(f.programa);
      if (criterios.length) {   // el programa publica tabla de puntos
        const r = R.puntaje(criterios, b.respuestas);
        exigir(r.faltan.length === 0, `Falta calificar los criterios ${r.faltan.join(', ')} de la tabla de puntos.`);
        puntos = r.puntos; respuestas = JSON.stringify(b.respuestas);
      }
    } else { motivo = String(b.motivo || '').trim(); exigir(motivo.length > 4, 'Escribe el motivo por el que no es factible.'); }
    const h = await hoy(), sellado = await sello();
    await db.transaction(async (tx) => {
      await C.sellar(tx, sellado, { solicitud_id: f.id, folio: f.folio, tipo: 'dictamen_tecnico', fecha: h, usuario: req.usuario,
        datos: { concepto: f.concepto, resultado: b.factible ? 'factible' : 'no factible', ...(b.factible ? { superficie_factible: sup, ...(puntos != null && { puntos }) } : { motivo }) } });
      await tx.query('update solicitud_conceptos set tecnico=$1, sup_factible=$2, respuestas=$3, puntos=$4, motivo=$5 where solicitud_id=$6 and concepto_id=$7',
        [b.factible ? 'factible' : 'no_factible', sup, respuestas, puntos, motivo, f.id, f.concepto_id]);
      await anotar(tx, req.usuario, 'dictamen técnico', 'solicitud', f.folio, b.factible ? `factible, ${sup} ha${puntos == null ? '' : `, ${puntos} puntos`}` : `no factible: ${motivo}`);
    });
    res.json({ ok: true, puntos });
  }));
  app.put('/api/dictamen/:id/juridico', conSesion('juridica'), ruta(async (req, res) => {
    const f = await uno(FILAS + ' and s.id=$1 limit 1', [req.params.id]), b = req.body || {};
    exigir(f, 'Ese expediente no está turnado para dictaminar.', 404);
    exigir(!(await uno('select 1 as x from solicitud_conceptos where solicitud_id=$1 and lista is not null', [f.id])), 'El apoyo de esta solicitud ya se asignó; el dictamen no se puede cambiar.');
    const motivo = b.procedente ? null : String(b.motivo || '').trim();
    exigir(b.procedente || motivo.length > 4, 'Escribe el motivo por el que no procede.');
    const h = await hoy(), sellado = await sello();
    await db.transaction(async (tx) => {
      await C.sellar(tx, sellado, { solicitud_id: f.id, folio: f.folio, tipo: 'dictamen_juridico', fecha: h, usuario: req.usuario, datos: { resultado: b.procedente ? 'procedente' : 'no procedente', ...(motivo && { motivo }) } });
      await tx.query('update solicitudes set juridico=$1, motivo_juridico=$2 where id=$3', [b.procedente ? 'procedente' : 'no_procedente', motivo, f.id]);
      await anotar(tx, req.usuario, 'dictamen jurídico', 'solicitud', f.folio, b.procedente ? 'procedente' : `no procedente: ${motivo}`);
    });
    res.json({ ok: true });
  }));

  // ---------- M4 asignación según presupuesto, lista de espera y resultados (HU-34, HU-35, HU-36)
  const montoDe = (f) => Math.min(f.sup_factible, f.sup_max ?? f.sup_factible) * (f.monto_ha ?? 0);
  async function calcular(programa, presupuesto) {
    const filas = await q(FILAS + ' and k.programa=$1', [programa]);
    const sinDictamen = filas.filter((f) => !f.tecnico || !f.juridico);
    const factibles = filas.filter((f) => f.tecnico === 'factible' && f.juridico === 'procedente').map((f) => ({ ...f, fecha: f.fecha_recepcion, monto: montoDe(f) }));
    const noFactibles = filas.filter((f) => f.tecnico && f.juridico && !(f.tecnico === 'factible' && f.juridico === 'procedente'))
      .map((f) => ({ ...f, lista: 'no_factible', motivo: [f.motivo, f.motivo_juridico].filter(Boolean).join('. ') }));
    return { ...R.asignar(factibles, presupuesto), noFactibles, sinDictamen: sinDictamen.length, recibidas: filas.length };
  }
  const ESTADO_LISTA = { beneficiaria: 'beneficiaria', espera: 'lista de espera', no_factible: 'no factible' };
  const publico = (f) => ({ folio: f.folio, municipio: f.municipio, concepto: f.concepto, superficie: f.sup_factible, puntos: f.puntos, monto: f.monto, motivo: f.motivo });
  app.get('/api/asignacion', conSesion('ejecutora'), ruta(async (req, res) => {
    const c = await convocatoriaVigente(), salida = [];
    for (const p of await q('select clave, nombre from programas where en_mvp order by clave')) {
      const a = await uno('select * from asignaciones where convocatoria_id=$1 and programa=$2', [c.id, p.clave]);
      const r = await calcular(p.clave, req.query[p.clave] ?? a?.presupuesto ?? 0);
      salida.push({ ...p, presupuesto: Number(req.query[p.clave] ?? a?.presupuesto ?? 0), acuerdo: a?.acuerdo || '', publicada: !!a?.publicada, fecha: a?.fecha || null,
        conTabla: (await criteriosDe(p.clave)).length > 0, ...r, liberado: a?.publicada ? await seg.liberado(p.clave) : null });
    }
    res.json(salida);
  }));
  async function publicar(programa, usuario, b = {}) {
    const c = await convocatoriaVigente(), h = await hoy(), sellado = await sello();
    exigir(!(await uno('select 1 as x from asignaciones where convocatoria_id=$1 and programa=$2 and publicada', [c.id, programa])), 'Los resultados de este programa ya se publicaron.');
    exigir(Number(b.presupuesto) > 0, 'Captura el presupuesto del programa.');
    exigir(String(b.acuerdo || '').trim(), 'Captura el número de acuerdo del comité que aprueba las listas.');
    const r = await calcular(programa, b.presupuesto);
    exigir(r.recibidas > 0, 'No hay expedientes turnados de este programa.');
    exigir(r.sinDictamen === 0, `Faltan dictámenes en ${r.sinDictamen} solicitud${r.sinDictamen > 1 ? 'es' : ''}; no se puede asignar todavía.`);
    await db.transaction(async (tx) => {
      for (const f of [...r.lista, ...r.noFactibles])
      {
        await tx.query('update solicitud_conceptos set lista=$1, monto=$2, orden=$3 where solicitud_id=$4 and concepto_id=$5', [f.lista, f.lista === 'no_factible' ? null : f.monto, f.orden ?? null, f.id, f.concepto_id]);
        if (f.lista === 'beneficiaria') await seg.abrirApoyo(tx, { solicitud_id: f.id, concepto_id: f.concepto_id, monto: f.monto });
        await C.sellar(tx, sellado, { solicitud_id: f.id, folio: f.folio, tipo: 'resultado', fecha: h, usuario, datos: { concepto: f.concepto, lista: ESTADO_LISTA[f.lista], acuerdo: b.acuerdo.trim(),
          ...(f.lista === 'no_factible' ? { motivo: f.motivo } : { monto: f.monto, orden: f.orden, ...(f.puntos != null && { puntos: f.puntos }) }) } });
      }
      await tx.query(`insert into asignaciones (convocatoria_id, programa, presupuesto, acuerdo, fecha, publicada) values ($1,$2,$3,$4,$5,true)`, [c.id, programa, Number(b.presupuesto), b.acuerdo.trim(), h]);
      await anotar(tx, usuario, 'publicar resultados', 'programa', programa, `acuerdo ${b.acuerdo.trim()}: ${r.lista.filter((f) => f.lista === 'beneficiaria').length} beneficiarias, ${r.lista.filter((f) => f.lista === 'espera').length} en espera, ${r.noFactibles.length} no factibles`);
    });
  }
  app.post('/api/asignacion/:programa', conSesion('ejecutora'), ruta(async (req, res) => { await publicar(req.params.programa, req.usuario, req.body); res.status(201).json({ ok: true }); }));
  // Resultados públicos: los totales se calculan de los mismos registros, y no llevan nombres (PSAH-055).
  app.get('/api/publico/resultados', ruta(async (req, res) => {
    const salida = [];
    for (const a of await q('select a.*, p.nombre from asignaciones a join programas p on p.clave=a.programa where a.publicada order by a.programa')) {
      const filas = await q(FILAS + ' and k.programa=$1 and sc.lista is not null order by sc.orden, s.folio', [a.programa]);
      const de = (l) => filas.filter((f) => f.lista === l).map((f) => publico({ ...f, motivo: l === 'no_factible' ? [f.motivo, f.motivo_juridico].filter(Boolean).join('. ') : undefined }));
      const total = (l, campo) => l.reduce((t, f) => t + (f[campo] || 0), 0);
      const ben = de('beneficiaria'), esp = de('espera');
      salida.push({ programa: a.programa, nombre: a.nombre, acuerdo: a.acuerdo, fecha: a.fecha, presupuesto: a.presupuesto, beneficiarias: ben, espera: esp, no_factibles: de('no_factible'),
        totales: { beneficiarias: ben.length, superficie: total(ben, 'superficie'), monto: total(ben, 'monto'), espera: esp.length, monto_espera: total(esp, 'monto') } });
    }
    res.json(salida);
  }));

  // ---------- tablero de la instancia ejecutora (HU-56)
  app.get('/api/tablero', conSesion('ejecutora', 'admin'), ruta(async (req, res) => {
    const h = await hoy();
    const sol = (await q(`select s.delegacion, d.nombre, s.fecha_limite, s.turnada_en, (select count(*)::int from documentos x where x.solicitud_id=s.id and not x.entregado) as faltantes
      from solicitudes s join delegaciones d on d.clave=s.delegacion`)).map((f) => ({ ...f, estado: R.estado({ faltantes: f.faltantes, fechaLimite: f.fecha_limite, turnada: !!f.turnada_en }, h) }));
    const porDelegacion = (await q('select clave, nombre from delegaciones order by clave')).map((d) => {
      const m = sol.filter((f) => f.delegacion === d.clave), n = (e) => m.filter((f) => f.estado === e).length;
      return { ...d, total: m.length, pendiente: n('pendiente'), completa: n('completa'), turnada: n('turnada'), desechada: n('desechada') };
    });
    res.json({ total: sol.length, porDelegacion,
      porEstado: Object.fromEntries(['pendiente', 'completa', 'turnada', 'desechada'].map((e) => [e, sol.filter((f) => f.estado === e).length])),
      porPrograma: await q(`select p.nombre, count(*)::int as solicitudes, sum(sc.superficie) as superficie, sum(sc.superficie * coalesce(k.monto, 0)) as monto
        from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id join programas p on p.clave=k.programa group by p.nombre order by p.nombre`),
      faltantes: await q(`select r.numero, r.descripcion, count(*)::int as veces from documentos x join requisitos r on r.id=x.requisito_id where not x.entregado
        group by r.numero, r.descripcion order by veces desc, r.numero limit 5`),
      preregistros: await uno('select count(*)::int as total, count(solicitud_id)::int as recibidos from preregistros'), apoyos: await seg.resumen() });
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
    exigir(['ventanilla', 'ejecutora', 'admin', 'area', 'juridica', 'finanzas'].includes(b.perfil), 'Elige un perfil.');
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

  app.locals.servicios = { publicar, ...seg };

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
