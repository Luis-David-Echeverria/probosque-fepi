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
import { consultasConvocatoria, montarConvocatorias } from './convocatorias.js';
import { montarDictaminacion } from './dictaminacion.js';
import { montarComite } from './comite.js';
import { montarInformes } from './informes.js';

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
  const { convocatoriaVigente, convocatoriaPorId } = consultasConvocatoria({ q, uno, hoy });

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

  const ctx = { db, q, uno, ruta, conSesion, exigir, hoy, anotar, convocatoriaVigente, convocatoriaPorId, sello };
  const seg = montarSeguimiento(app, ctx);
  montarConvocatorias(app, ctx);

  // ---------- parte pública: convocatoria, requisitos, consulta por folio y calculadora (HU-15, HU-19, HU-20)
  app.get('/api/publico/convocatoria', ruta(async (req, res) => {
    const c = await convocatoriaVigente(), h = await hoy();
    if (c.estado === 'borrador' || (c.estado === 'cerrada' && String(c.ejercicio) !== h.slice(0, 4))) return res.json({ publicada: false, hoy: h, demo: !!(await uno(`select valor from ajustes where clave='fecha_simulada'`))?.valor });
    res.json({ publicada: true, recibe: c.conceptos.some((k) => k.abierto && k.recepcion.abierta), estado: c.estado, documentos: c.documentos, ejercicio: c.ejercicio, nombre: c.nombre, inicio: c.inicio, cierre: c.cierre, plazo_dias: c.plazo_dias,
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
      join asignaciones a on a.sesion_id=sc.sesion_id and a.publicada where sc.solicitud_id=$1 and sc.lista is not null`, [s.id]);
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
    const s = await uno(`select s.*, p.tipo, p.nombre as persona, p.curp, pr.nombre as predio, pr.localidad, pr.certificado, pr.municipio_id, m.nombre as municipio,
        d.nombre as delegacion_nombre, c.cierre, c.ejercicio
      from solicitudes s join personas p on p.id=s.persona_id join predios pr on pr.id=s.predio_id join municipios m on m.id=pr.municipio_id
      join delegaciones d on d.clave=s.delegacion join convocatorias c on c.id=s.convocatoria_id where s.id=$1`, [id]);
    exigir(s, 'La solicitud no existe.', 404);
    exigir(usuario.perfil !== 'ventanilla' || s.delegacion === usuario.delegacion, 'Esa solicitud es de otra Delegación.', 403);
    s.conceptos = await q('select k.id, k.clave, k.nombre, k.programa, k.params, sc.superficie, sc.datos, sc.tecnico, sc.sup_factible from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id where sc.solicitud_id=$1 order by k.id', [id]);
    s.documentos = await q('select d.id, d.entregado, d.observacion, r.numero, r.descripcion from documentos d join requisitos r on r.id=d.requisito_id where d.solicitud_id=$1 order by r.numero', [id]);
    s.avisos = await q('select a.*, u.nombre as usuario from avisos a left join usuarios u on u.id=a.usuario_id where solicitud_id=$1 order by a.id desc', [id]);
    s.estado = R.estado({ faltantes: s.documentos.filter((d) => !d.entregado).length, fechaLimite: s.fecha_limite, turnada: !!s.turnada_en }, await hoy());
    s.acuses = await acuses(id);
    s.apoyos = await seg.cargar('where a.solicitud_id=$1', [id], await hoy());
    s.visita = await uno('select fecha, tecnico, poligono, superficie_poligono, conceptos, observaciones from visitas where solicitud_id=$1', [id]) || null;
    return s;
  }

  // Datos propios del concepto que declara la persona (los mismos de la calculadora). El dictamen técnico los confirma en campo.
  const datosDe = (d) => { if (!d) return null; const n = (v) => (v === '' || v == null || isNaN(Number(v)) ? undefined : Number(v));
    const r = { zona: ['templada', 'tropical', 'semiarida'].includes(d.zona) ? d.zona : undefined, cobertura: n(d.cobertura), arboles: n(d.arboles), fsc: d.fsc ? true : undefined,
      tipo: String(d.tipo || '').trim() || undefined, anio: n(d.anio), conafor_anio: n(d.conafor_anio), conafor_superficie: n(d.conafor_superficie) };
    return Object.values(r).some((v) => v !== undefined) ? JSON.parse(JSON.stringify(r)) : null; };
  // Datos del formato oficial que no cambian ninguna regla: solo se guardan para llenarlo completo (FORM-003 a FORM-007, FORM-021).
  const FORMATO = ['presidente', 'secretario', 'tesorero', 'segunda', 'grupo', 'certificado_tipo', 'otro_programa', 'propuesta_nombre', 'propuesta_ap1', 'propuesta_ap2', 'propuesta', 'propuesta_curp',
    'identificacion', 'identificacion_numero', 'nacionalidad', 'domicilio', 'vigencia', 'superficie_vigilar', 'observaciones'];
  const propuestaDe = (f = {}) => [f.propuesta_nombre, f.propuesta_ap1, f.propuesta_ap2].map((x) => String(x || '').trim()).filter(Boolean).join(' ') || String(f.propuesta || '').trim();
  const formatoDe = (f = {}) => ({ ...Object.fromEntries(FORMATO.map((k) => [k, String(f[k] || '').trim().slice(0, 300)]).filter(([, v]) => v)), ...(propuestaDe(f) && { propuesta: propuestaDe(f).slice(0, 300) }), ...(f.pmf && { pmf: true }), ...(f.lee === false && { lee: false }) });
  const cierreDe = (pedidos, c) => pedidos[0]?.k.params?.cierre || c.cierre;
  // Revisión que comparten el pre-registro en línea y la recepción en ventanilla. fecha: el día en que se presenta la solicitud.
  async function revisar(b, c, fecha, yaTenia = []) {
    exigir(TIPOS_PERSONA.some(([k]) => k === b.tipo), 'Elige el tipo de persona solicitante.');
    exigir(String(b.nombre || '').trim().length > 2, 'Captura el nombre o la denominación de la persona solicitante.');
    const curp = String(b.curp || '').trim().toUpperCase();
    exigir(!curp || /^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$/.test(curp), 'La CURP no tiene el formato correcto.');
    exigir(String(b.predio || '').trim().length > 1, 'Captura el nombre del predio.');
    const mun = await uno('select m.*, d.nombre as delegacion_nombre from municipios m join delegaciones d on d.clave=m.delegacion where m.id=$1', [b.municipio_id]);
    exigir(mun, 'Elige el municipio del predio.');
    const pedidos = (b.conceptos || []).map((x) => ({ k: c.conceptos.find((k) => k.id === x.id && k.abierto), sup: c.conceptos.find((k) => k.id === x.id)?.params?.unidad ? 1 : Number(x.superficie), datos: datosDe(x.datos) }));
    exigir(pedidos.length > 0 && pedidos.every((x) => x.k), 'Elige al menos un concepto abierto en la convocatoria.');
    for (const { k } of pedidos.filter((x) => !yaTenia.includes(x.k.id))) { const r = R.recepcion(k, c, fecha, c.sesionados); exigir(r.abierta, r.motivo); }   // nadie aplica fuera de plazo ni después de la sesión del comité
    exigir(pedidos.every((x) => x.sup > 0), 'Captura la superficie de cada concepto.');
    if (pedidos.some((x) => x.k.programa === 'PEG')) {   // PEGR-006, PEGR-014: lo pide un núcleo agrario y designa a una persona
      exigir(pedidos.every((x) => x.k.programa === 'PEG'), 'Guardabosques se solicita en su propio formato, aparte de los demás programas.');
      exigir(b.tipo === 'nucleo_agrario', 'Guardabosques lo solicita un núcleo agrario.');
      exigir(propuestaDe(b.formato).length > 2, 'Captura el nombre de la persona propuesta como Guardabosque.');
    }
    for (const { k, sup, datos } of pedidos) {   // límites de superficie de cada concepto (CONV-033 a CONV-057)
      const tope = (datos?.fsc && k.params?.supMaxFsc) || k.sup_max;
      exigir((k.sup_min == null || sup >= k.sup_min) && (tope == null || sup <= tope), `En «${k.nombre}» la superficie va de ${k.sup_min ?? 'sin mínimo'} a ${tope ?? 'sin máximo'} hectáreas.`);
    }
    const refrendo = String(b.refrendo_folio || '').trim().toUpperCase() || null;
    exigir(!refrendo || pedidos.every((x) => x.k.refrendo), 'Alguno de los conceptos elegidos no admite refrendo.');
    const aplican = R.requisitosAplicables(c.requisitos, { tipo: b.tipo, representante: !!b.representante, certificado: !!b.certificado,
      refrendo: !!refrendo, docLegalVigente: !!refrendo && !!b.doc_legal_vigente, conceptos: pedidos.map((x) => x.k) });
    return { curp, mun, pedidos, refrendo, aplican };
  }
  const oficina = (clave, nombre) => ({ clave, nombre, direccion: OFICINAS[clave]?.[0] ?? null, telefono: OFICINAS[clave]?.[1] ?? null });

  // ---------- refrendo: con el folio anterior se traen los datos que ya están en la base (FORM-012)
  async function solicitudAnterior(folio) {
    const c = await convocatoriaVigente(), h = await hoy();
    const s = await uno(`select s.id, s.folio, s.fecha_recepcion, s.representante, s.formato, e.ejercicio, p.tipo, p.nombre, p.curp, pr.nombre as predio, pr.municipio_id, pr.localidad, pr.certificado
      from solicitudes s join convocatorias e on e.id=s.convocatoria_id join personas p on p.id=s.persona_id join predios pr on pr.id=s.predio_id where s.folio=$1`, [String(folio || '').trim().toUpperCase()]);
    exigir(s, 'Los datos no se encuentran en la base: llénalos en el formulario.', 404);
    exigir(s.ejercicio < c.ejercicio, `El folio ${s.folio} es de esta misma convocatoria.`);
    const previos = await q('select k.clave, sc.superficie, sc.datos from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id where sc.solicitud_id=$1', [s.id]);
    const conceptos = previos.map((x) => ({ k: c.conceptos.find((k) => k.clave === x.clave && k.abierto && k.refrendo && k.recepcion.abierta), ...x })).filter((x) => x.k)
      .map((x) => ({ id: x.k.id, superficie: x.superficie, ...(x.datos && { datos: x.datos }) }));
    const limite = `${Number(h.slice(0, 4)) - 3}${h.slice(4)}`;   // la documentación legal sirve tres años
    return { folio: s.folio, ejercicio: s.ejercicio, tipo: s.tipo, nombre: s.nombre, curp: s.curp || '', representante: s.representante, predio: s.predio, municipio_id: s.municipio_id, localidad: s.localidad || '',
      certificado: s.certificado, formato: s.formato, conceptos, doc_legal_vigente: s.fecha_recepcion >= limite };
  }
  app.get('/api/refrendo/:folio', conSesion('ventanilla'), ruta(async (req, res) => res.json(await solicitudAnterior(req.params.folio))));
  // En línea los folios son públicos, así que además se pide la CURP registrada: sin ella no se muestra ningún dato personal.
  app.post('/api/publico/refrendo', ruta(async (req, res) => {
    const b = req.body || {}, curp = String(b.curp || '').trim().toUpperCase(), s = await solicitudAnterior(b.folio);
    exigir(curp && s.curp === curp, 'Los datos no se encuentran en la base: llénalos en el formulario.', 404);
    res.json(s);
  }));

  // ---------- pre-registro en línea: la persona llena su solicitud antes de ir a la Delegación (HU-58, HU-59)
  app.post('/api/publico/preregistros', ruta(async (req, res) => {
    const b = req.body || {}, h = await hoy(), c = await convocatoriaVigente();
    const { curp, mun, pedidos, refrendo, aplican } = await revisar(b, c, h);
    const listos = (b.listos || []).map(Number).filter((n) => aplican.some((r) => r.numero === n));
    const datos = { tipo: b.tipo, nombre: b.nombre.trim(), curp, representante: !!b.representante, predio: b.predio.trim(), municipio_id: mun.id,
      localidad: String(b.localidad || '').trim(), certificado: !!b.certificado, conceptos: pedidos.map((x) => ({ id: x.k.id, superficie: x.sup, ...(x.datos && { datos: x.datos }) })),
      refrendo_folio: refrendo || '', doc_legal_vigente: !!refrendo && !!b.doc_legal_vigente, listos, formato: formatoDe(b.formato) };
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
    return { clave: p.clave, creado: p.creado, cierre: cierreDe(d.conceptos.map((x) => ({ k: c.conceptos.find((k) => k.id === x.id) })).filter((x) => x.k), c), folio: p.folio || null, delegacion: oficina(p.delegacion, p.delegacion_nombre),
      documentos: aplican.map((r) => ({ numero: r.numero, descripcion: r.descripcion, listo: d.listos.includes(r.numero) })) };
  }
  app.get('/api/publico/preregistros/:clave', ruta(async (req, res) => res.json(await preregistroPublico(req.params.clave))));
  // Lo que ve la ventanilla: los datos completos, solo si el predio es de su Delegación y el pre-registro no se ha recibido.
  async function preregistroPara(clave, u) {
    const p = await buscarPreregistro(clave);
    exigir(p.delegacion === u.delegacion, `Ese pre-registro corresponde a la Delegación ${p.delegacion_nombre}.`, 403);
    exigir(!p.folio, `Ese pre-registro ya se recibió con el folio ${p.folio}.`, 409);
    return p;
  }
  app.get('/api/preregistros/:clave', conSesion('ventanilla'), ruta(async (req, res) => {
    const p = await preregistroPara(req.params.clave, req.usuario);
    res.json({ clave: p.clave, creado: p.creado, ...p.datos });
  }));

  app.get('/api/solicitudes', conSesion(), ruta(async (req, res) => {   // HU-12 bandeja
    const u = req.usuario, h = await hoy();
    const filas = await q(`select s.id, s.folio, s.delegacion, s.fecha_recepcion, s.fecha_limite, s.turnada_en, p.nombre as persona, pr.nombre as predio, e.ejercicio,
        (select count(*)::int from documentos d where d.solicitud_id=s.id and not d.entregado) as faltantes,
        (s.turnada_en is not null and not exists (select 1 from visitas v where v.solicitud_id=s.id) and exists (select 1 from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id where sc.solicitud_id=s.id and k.programa<>'PEG')) as por_visitar,
        (select string_agg(distinct k.programa, ', ') from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id where sc.solicitud_id=s.id) as programas
      from solicitudes s join personas p on p.id=s.persona_id join predios pr on pr.id=s.predio_id join convocatorias e on e.id=s.convocatoria_id
      where ($1::text is null or s.delegacion=$1) order by s.fecha_limite, s.id`, [u.perfil === 'ventanilla' ? u.delegacion : null]);
    const orden = { pendiente: 0, completa: 1, turnada: 2, desechada: 3 };
    res.json(filas.map((f) => ({ ...f, estado: R.estado({ faltantes: f.faltantes, fechaLimite: f.fecha_limite, turnada: !!f.turnada_en }, h) }))
      .sort((a, b) => b.ejercicio - a.ejercicio || orden[a.estado] - orden[b.estado] || a.fecha_limite.localeCompare(b.fecha_limite)));
  }));

  app.post('/api/solicitudes', conSesion('ventanilla'), ruta(async (req, res) => {   // HU-04 a HU-09, HU-21
    const b = req.body || {}, u = req.usuario, h = await hoy(), c = await convocatoriaVigente();
    exigir(c.estado !== 'borrador', 'La convocatoria no está publicada.');
    const recepcion = b.fecha_recepcion || h;
    exigir(FECHA.test(recepcion) && recepcion <= h, 'La fecha de recepción no es válida.');
    exigir(R.esHabil(recepcion, c.inhabiles.map((i) => i.fecha)), 'La fecha de recepción es un día inhábil.');
    const { curp, mun, pedidos, refrendo, aplican } = await revisar(b, c, recepcion);
    // RN-4: solo recibe la Delegación del municipio del predio (CONV-076, CONV-078).
    exigir(mun.delegacion === u.delegacion, `El predio está en ${mun.nombre}, que corresponde a la Delegación ${mun.delegacion_nombre}. No se puede recibir aquí.`);
    const pre = b.preregistro ? await preregistroPara(b.preregistro, u) : null;
    const entregados = new Set(b.entregados || []);
    const limite = R.fechaLimite(recepcion, c.plazo_dias, c.inhabiles.map((i) => i.fecha), cierreDe(pedidos, c)), sellado = await sello();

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
          refrendo_folio, doc_legal_vigente, creada_por, formato) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id, folio`,
        [R.folio(c.ejercicio, u.delegacion, n + 1), c.id, u.delegacion, persona.id, predio.id, !!b.representante, recepcion, limite, refrendo,
          !!refrendo && !!b.doc_legal_vigente, u.id, JSON.stringify(formatoDe(b.formato))]);
      for (const x of pedidos) await tx.query('insert into solicitud_conceptos (solicitud_id, concepto_id, superficie, datos) values ($1,$2,$3,$4)', [s.id, x.k.id, x.sup, x.datos && JSON.stringify(x.datos)]);
      for (const r of aplican) await tx.query('insert into documentos (solicitud_id, requisito_id, entregado) values ($1,$2,$3)', [s.id, r.id, entregados.has(r.numero)]);
      if (pre) await tx.query('update preregistros set solicitud_id=$1 where id=$2', [s.id, pre.id]);
      const faltan = aplican.filter((r) => !entregados.has(r.numero)).map((r) => r.numero);
      await C.sellar(tx, sellado, { solicitud_id: s.id, folio: s.folio, tipo: 'recepcion', fecha: h, usuario: u, datos: { recibida: recepcion, conceptos: pedidos.map((x) => (x.k.params?.unidad ? x.k.nombre : `${x.k.nombre}: ${x.sup} ha`)),
        documentos_faltantes: faltan, ...(faltan.length && { fecha_limite: limite }), ...(pre && { preregistro: pre.clave }) } });
      await anotar(tx, u, 'recibir', 'solicitud', s.folio, `${aplican.length - aplican.filter((r) => entregados.has(r.numero)).length} documentos faltantes${pre ? `, pre-registro ${pre.clave}` : ''}`);
      return s.id;
    });
    res.status(201).json(await detalle(id, u));
  }));

  app.get('/api/solicitudes/:id', conSesion(), ruta(async (req, res) => res.json(await detalle(req.params.id, req.usuario))));

  // Modificar una solicitud antes de turnarla: corrige sus datos o cambia los conceptos y vuelve a revisar límites y documentos. El folio y la fecha límite no cambian.
  app.put('/api/solicitudes/:id', conSesion('ventanilla'), ruta(async (req, res) => {
    const s = await detalle(req.params.id, req.usuario), b = req.body || {}, u = req.usuario, h = await hoy(), c = await convocatoriaPorId(s.convocatoria_id), sellado = await sello();
    exigir(['pendiente', 'completa'].includes(s.estado), 'La solicitud ya se turnó o se desechó; sus datos no se pueden cambiar.');
    const { curp, mun, pedidos, refrendo, aplican } = await revisar(b, c, h, s.conceptos.map((k) => k.id));
    exigir(mun.delegacion === u.delegacion, `El predio está en ${mun.nombre}, que corresponde a la Delegación ${mun.delegacion_nombre}. No se puede recibir aquí.`);
    const otra = curp && await uno('select id from personas where curp=$1 and id<>$2', [curp, s.persona_id]);
    exigir(!otra, 'Esa CURP ya está registrada con otra persona.', 409);
    const entregados = new Set([...s.documentos.filter((d) => d.entregado).map((d) => d.numero)]);
    await db.transaction(async (tx) => {
      await tx.query('update personas set tipo=$1, nombre=$2, curp=$3 where id=$4', [b.tipo, b.nombre.trim(), curp || null, s.persona_id]);
      await tx.query('update predios set nombre=$1, municipio_id=$2, localidad=$3, certificado=$4 where id=$5', [b.predio.trim(), mun.id, b.localidad || null, !!b.certificado, s.predio_id]);
      await tx.query('update solicitudes set representante=$1, refrendo_folio=$2, doc_legal_vigente=$3, formato=$4 where id=$5', [!!b.representante, refrendo, !!refrendo && !!b.doc_legal_vigente, JSON.stringify(formatoDe(b.formato)), s.id]);
      await tx.query('delete from solicitud_conceptos where solicitud_id=$1', [s.id]); await tx.query('delete from documentos where solicitud_id=$1', [s.id]);
      for (const x of pedidos) await tx.query('insert into solicitud_conceptos (solicitud_id, concepto_id, superficie, datos) values ($1,$2,$3,$4)', [s.id, x.k.id, x.sup, x.datos && JSON.stringify(x.datos)]);
      for (const r of aplican) await tx.query('insert into documentos (solicitud_id, requisito_id, entregado) values ($1,$2,$3)', [s.id, r.id, entregados.has(r.numero)]);
      const conceptos = pedidos.map((x) => (x.k.params?.unidad ? x.k.nombre : `${x.k.nombre}: ${x.sup} ha`));
      await C.sellar(tx, sellado, { solicitud_id: s.id, folio: s.folio, tipo: 'modificacion', fecha: h, usuario: u, datos: { conceptos, documentos_faltantes: aplican.filter((r) => !entregados.has(r.numero)).map((r) => r.numero) } });
      await anotar(tx, u, 'modificar', 'solicitud', s.folio, conceptos.join('; '));
    });
    res.json(await detalle(s.id, u));
  }));

  app.put('/api/solicitudes/:id/documentos', conSesion('ventanilla', 'ejecutora'), ruta(async (req, res) => {
    const s = await detalle(req.params.id, req.usuario);
    exigir(s.estado === 'pendiente', s.estado === 'desechada' ? 'El plazo venció y la solicitud quedó desechada.' : 'La solicitud ya no admite cambios en sus documentos.');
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
    exigir(s.estado === 'completa', 'Solo se turnan expedientes completos.');
    const h = await hoy(), sellado = await sello();
    await db.transaction(async (tx) => {
      await tx.query('update solicitudes set turnada_en=$1 where id=$2', [h, s.id]);
      await C.sellar(tx, sellado, { solicitud_id: s.id, folio: s.folio, tipo: 'turno', fecha: h, usuario: req.usuario, datos: { documentos: s.documentos.length } });
      await anotar(tx, req.usuario, 'turnar', 'solicitud', s.folio, 'al área responsable');
    });
    res.json(await detalle(s.id, req.usuario));
  }));

  // ---------- M3 dictaminación, M4 comité y resultados, padrón e informe anual
  const { criteriosDe } = montarDictaminacion(app, { ...ctx, detalle });
  const comite = montarComite(app, { ...ctx, criteriosDe, seg });
  montarInformes(app, { ...ctx, seg });

  // ---------- tablero de la instancia ejecutora (HU-56)
  app.get('/api/tablero', conSesion('ejecutora', 'admin'), ruta(async (req, res) => {
    const h = await hoy(), c = await convocatoriaVigente();
    const sol = (await q(`select s.delegacion, d.nombre, s.fecha_limite, s.turnada_en, (select count(*)::int from documentos x where x.solicitud_id=s.id and not x.entregado) as faltantes
      from solicitudes s join delegaciones d on d.clave=s.delegacion where s.convocatoria_id=$1`, [c.id])).map((f) => ({ ...f, estado: R.estado({ faltantes: f.faltantes, fechaLimite: f.fecha_limite, turnada: !!f.turnada_en }, h) }));
    const porDelegacion = (await q('select clave, nombre from delegaciones order by clave')).map((d) => {
      const m = sol.filter((f) => f.delegacion === d.clave), n = (e) => m.filter((f) => f.estado === e).length;
      return { ...d, total: m.length, pendiente: n('pendiente'), completa: n('completa'), turnada: n('turnada'), desechada: n('desechada') };
    });
    res.json({ ejercicio: c.ejercicio, total: sol.length, porDelegacion,
      porEstado: Object.fromEntries(['pendiente', 'completa', 'turnada', 'desechada'].map((e) => [e, sol.filter((f) => f.estado === e).length])),
      porPrograma: await q(`select p.clave, p.nombre, count(*)::int as solicitudes, sum(sc.superficie) as superficie, sum(sc.superficie * coalesce(k.monto, 0)) as monto
        from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id join programas p on p.clave=k.programa where k.convocatoria_id=$1 group by p.clave, p.nombre order by p.nombre`, [c.id]),
      faltantes: await q(`select r.numero, r.descripcion, count(*)::int as veces from documentos x join requisitos r on r.id=x.requisito_id where not x.entregado and r.convocatoria_id=$1
        group by r.numero, r.descripcion order by veces desc, r.numero limit 5`, [c.id]),
      preregistros: await uno('select count(*)::int as total, count(solicitud_id)::int as recibidos from preregistros where convocatoria_id=$1', [c.id]), apoyos: await seg.resumen(c.id) });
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

  app.locals.servicios = { ...comite, ...seg };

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
