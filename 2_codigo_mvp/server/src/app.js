import express from 'express';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as R from './reglas.js';
import { hashClave } from './db.js';
import { FICHAS, GRUPOS, NOMBRES_CORTOS, OFICINAS, SEMBLANZAS, TIPOS_PERSONA } from './semilla.js';
import * as C from './constancias.js';
import { montarSeguimiento } from './seguimiento.js';
import { consultasConvocatoria, montarConvocatorias } from './convocatorias.js';
import { LIMITE_MB, montarArchivos } from './archivos.js';
import { CUENTA, EN_LINEA, ESTADOS, estadoDe, montarSolicitudes } from './solicitudes.js';
import { montarDictaminacion } from './dictaminacion.js';
import { montarComite } from './comite.js';
import { montarInformes } from './informes.js';
import { montarMasaForestal } from './masaForestal.js';
import { montarDocumentos } from './documentos.js';

class Falla extends Error { constructor(estado, mensaje) { super(mensaje); this.estado = estado; } }
const exigir = (cond, mensaje, estado = 400) => { if (!cond) throw new Falla(estado, mensaje); };

export function crearApp(db) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  const q = async (sql, p = []) => (await db.query(sql, p)).rows;
  const uno = async (sql, p = []) => (await q(sql, p))[0];
  const ruta = (fn) => (req, res, next) => fn(req, res).catch(next);

  // La fecha de trabajo es la de hoy. fecha_simulada solo la usan las pruebas y la carga de los datos de ejemplo.
  async function hoy() {
    const a = await uno(`select valor from ajustes where clave='fecha_simulada'`);
    return a?.valor || R.hoyReal();
  }
  async function anotar(tx, usuario, accion, entidad, id, detalle) {
    await tx.query('insert into bitacora (fecha, usuario_id, accion, entidad, entidad_id, detalle) values ($1,$2,$3,$4,$5,$6)',
      [new Date().toISOString(), usuario?.id ?? null, accion, entidad, String(id ?? ''), detalle ?? null]);
  }
  let llave; const sello = async () => (llave ??= await C.secreto(db));   // llave de los acuses
  const { convocatorias, convocatoriaPorId, convocatoriaDe, conceptosVigentes } = consultasConvocatoria({ q, uno, hoy });

  // Aviso automático a la persona solicitante: lo ve al consultar su folio.
  const avisar = (tx, solicitud, fecha, texto, usuario) => tx.query('insert into avisos (solicitud_id, fecha, medio, texto, usuario_id) values ($1,$2,$3,$4,$5)', [solicitud, fecha, EN_LINEA, texto, usuario?.id ?? null]);

  // ---------- sesión y permisos (función común)
  const conSesion = (...perfiles) => (req, res, next) => (async () => {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    const u = token && await uno('select u.id, u.usuario, u.nombre, u.perfil, u.delegacion, u.persona_id from sesiones s join usuarios u on u.id=s.usuario_id where s.token=$1 and u.activo', [token]);
    exigir(u, 'Inicia sesión para continuar.', 401);
    exigir(!perfiles.length || perfiles.includes(u.perfil), 'Tu perfil no tiene permiso para esto.', 403);
    req.usuario = u; next();
  })().catch(next);

  async function abrirSesion(u) {
    const token = randomBytes(24).toString('hex');
    await db.query('insert into sesiones values ($1,$2,$3)', [token, u.id, new Date().toISOString()]);
    return { token, usuario: { id: u.id, usuario: u.usuario, nombre: u.nombre, perfil: u.perfil, delegacion: u.delegacion } };
  }
  app.post('/api/login', ruta(async (req, res) => {
    const { usuario, clave } = req.body || {};
    const u = await uno('select * from usuarios where usuario=$1 and activo', [String(usuario || '')]);
    const ok = u && timingSafeEqual(Buffer.from(u.hash, 'hex'), scryptSync(String(clave || ''), u.sal, 32));
    exigir(ok, 'Usuario o contraseña incorrectos.', 401);
    res.json(await abrirSesion(u));
  }));
  app.post('/api/logout', conSesion(), ruta(async (req, res) => {
    await db.query('delete from sesiones where token=$1', [req.headers.authorization.replace(/^Bearer /, '')]); res.json({ ok: true });
  }));
  app.get('/api/yo', conSesion(), ruta(async (req, res) => res.json({ usuario: req.usuario, hoy: await hoy() })));

  const ctx = { db, q, uno, ruta, conSesion, exigir, hoy, anotar, avisar, convocatorias, convocatoriaPorId, convocatoriaDe, sello, abrirSesion };
  montarArchivos(app, ctx);
  const seg = montarSeguimiento(app, ctx);
  montarConvocatorias(app, ctx);

  // ---------- parte pública: convocatorias de cada programa y calculadora (HU-02 y HU-03)
  const resumida = ({ id, programa, programa_nombre, ejercicio, numero, nombre, semblanza, inicio, cierre, estado, publicada_en, documentos, recepcion }) => ({ id, programa, programa_nombre, ejercicio, numero, nombre, semblanza, inicio, cierre, estado, publicada_en, documentos, recepcion });
  app.get('/api/publico/convocatoria', ruta(async (req, res) => {
    res.json({ convocatorias: (await convocatorias()).map(resumida), programas: Object.entries(NOMBRES_CORTOS).map(([clave, nombre]) => ({ clave, nombre, semblanza: SEMBLANZAS[clave] })), conceptos: await conceptosVigentes(), tipos: TIPOS_PERSONA, grupos: GRUPOS, fichas: FICHAS,
      municipios: await q('select id, nombre, delegacion from municipios order by nombre'), hoy: await hoy(),
      delegaciones: (await q('select d.clave, d.nombre, coalesce(string_agg(m.nombre, \', \' order by m.nombre), \'\') as municipios from delegaciones d left join municipios m on m.delegacion=d.clave group by d.clave, d.nombre order by d.clave'))
        .map((d) => ({ ...d, direccion: OFICINAS[d.clave]?.[0] ?? null, telefono: OFICINAS[d.clave]?.[1] ?? null })) });
  }));
  app.get('/api/publico/convocatorias/:id', ruta(async (req, res) => {
    const c = await convocatoriaPorId(req.params.id); exigir(c && c.estado !== 'borrador', 'Esa convocatoria no existe.', 404);
    res.json({ ...resumida(c), conceptos: c.conceptos.filter((k) => k.abierto), requisitos: c.requisitos.map((r) => ({ numero: r.numero, descripcion: r.descripcion })),
      erratas: c.erratas.map(({ numero, fecha, campo, dice, debe_decir, motivo, oficio }) => ({ numero, fecha, campo, dice, debe_decir, motivo, oficio })) });
  }));
  // Comprobar un acuse con su código. Sin nombre, CURP ni datos del predio.
  app.get('/api/publico/verificar/:codigo', ruta(async (req, res) => {
    const v = await C.verificar(db, await sello(), req.params.codigo);
    exigir(v, 'No existe un acuse con ese código. Revisa que esté bien escrito.', 404);
    res.json(v);
  }));
  // Estimación para la solicitud: revisa los criterios del concepto con lo que declara la persona y dice cuánto y cómo se pagaría (RN-10).
  app.post('/api/publico/estimacion', ruta(async (req, res) => {
    const c = await convocatoriaDe(req.body?.conceptos);
    res.json((req.body?.conceptos || []).map((x) => {
      const k = c?.conceptos.find((y) => y.id === x.id); if (!k) return null;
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
    res.json({ tipos: TIPOS_PERSONA, grupos: GRUPOS, delegaciones: await q('select * from delegaciones order by clave'), municipios: await q('select * from municipios order by nombre'), programas: await q('select * from programas'),
      convocatorias: (await convocatorias()).map(resumida), conceptos: await conceptosVigentes(), fichas: FICHAS, hoy: await hoy() });
  }));
  app.get('/api/personas', conSesion('ventanilla'), ruta(async (req, res) => {   // HU-04
    const t = `%${String(req.query.q || '').trim()}%`;
    if (t.length < 5) return res.json([]);
    const personas = await q('select id, tipo, nombre, partes, curp from personas where curp ilike $1 or nombre ilike $1 order by nombre limit 8', [t]);
    for (const p of personas)   // sus predios ya registrados, para no capturarlos de nuevo
      p.predios = await q(`select distinct on (lower(pr.nombre), pr.municipio_id) pr.id, pr.nombre, pr.municipio_id, pr.localidad, pr.certificado, m.nombre as municipio, m.delegacion
        from solicitudes s join predios pr on pr.id=s.predio_id join municipios m on m.id=pr.municipio_id where s.persona_id=$1 order by lower(pr.nombre), pr.municipio_id, pr.id desc`, [p.id]);
    res.json(personas);
  }));

  const { detalle } = montarSolicitudes(app, { ...ctx, seg });

  // ---------- M3 dictaminación, M4 comité y resultados, padrón e informe anual
  const { criteriosDe } = montarDictaminacion(app, { ...ctx, detalle });
  const comite = montarComite(app, { ...ctx, criteriosDe, seg });
  montarInformes(app, { ...ctx, seg });
  montarMasaForestal(app, ctx);
  montarDocumentos(app, { ...ctx, detalle, seg });

  // ---------- tablero de la instancia ejecutora (HU-20)
  app.get('/api/tablero', conSesion('ejecutora', 'admin'), ruta(async (req, res) => {
    const h = await hoy(), ejercicio = Number(req.query.ejercicio) || Number(h.slice(0, 4)), del = 'convocatoria_id in (select id from convocatorias where ejercicio=$1)';
    const sol = (await q(`select s.delegacion, s.fecha_limite, s.turnada_en, ${CUENTA} from solicitudes s where s.${del}`, [ejercicio])).map((f) => ({ ...f, estado: estadoDe(f, h) }));
    const cuenta = (l) => Object.fromEntries(ESTADOS.map((e) => [e, l.filter((f) => f.estado === e).length]));
    res.json({ ejercicio, ejercicios: (await q(`select distinct ejercicio from convocatorias where estado<>'borrador' order by ejercicio desc`)).map((x) => x.ejercicio), total: sol.length, porEstado: cuenta(sol),
      porDelegacion: (await q('select clave, nombre from delegaciones order by clave')).map((d) => { const m = sol.filter((f) => f.delegacion === d.clave); return { ...d, total: m.length, ...cuenta(m) }; }),
      porPrograma: await q(`select p.clave, p.nombre, count(*)::int as solicitudes, sum(sc.superficie) as superficie, sum(sc.superficie * coalesce(k.monto, 0)) as monto
        from solicitud_conceptos sc join conceptos k on k.id=sc.concepto_id join programas p on p.clave=k.programa where k.${del} group by p.clave, p.nombre order by p.nombre`, [ejercicio]),
      faltantes: await q(`select r.numero, r.descripcion, count(*)::int as veces from documentos x join requisitos r on r.id=x.requisito_id where (not x.entregado or x.estado='invalido') and r.${del}
        group by r.numero, r.descripcion order by veces desc, r.numero limit 5`, [ejercicio]),
      preregistros: await uno(`select count(*)::int as total, count(solicitud_id)::int as recibidos from preregistros where ${del}`, [ejercicio]), apoyos: await seg.resumen(ejercicio) });
  }));

  // ---------- usuarios y bitácora (función común)
  app.get('/api/usuarios', conSesion('admin'), ruta(async (req, res) => res.json(await q('select id, usuario, nombre, perfil, delegacion, activo from usuarios order by id'))));
  app.post('/api/usuarios', conSesion('admin'), ruta(async (req, res) => {
    const b = req.body || {};
    exigir(/^[a-z0-9._-]{3,30}$/.test(b.usuario || ''), 'El usuario lleva de 3 a 30 letras minúsculas, números o puntos.');
    exigir(String(b.clave || '').length >= 8, 'La contraseña debe tener al menos 8 caracteres.');
    exigir(['ventanilla', 'tecnico', 'ejecutora', 'admin', 'area', 'juridica', 'finanzas'].includes(b.perfil), 'Elige un perfil.');
    const conDelegacion = ['ventanilla', 'tecnico'].includes(b.perfil);
    exigir(!conDelegacion || b.delegacion, 'Ese perfil necesita una Delegación.');
    exigir(!(await uno('select 1 as x from usuarios where usuario=$1', [b.usuario])), 'Ese usuario ya existe.');
    const { sal, hash } = hashClave(b.clave);
    await db.query('insert into usuarios (usuario, nombre, perfil, delegacion, sal, hash) values ($1,$2,$3,$4,$5,$6)',
      [b.usuario, b.nombre || b.usuario, b.perfil, conDelegacion ? b.delegacion : null, sal, hash]);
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
    if (err.type === 'entity.too.large') return res.status(413).json({ error: `El archivo pesa más de ${LIMITE_MB} MB.` });
    if (!(err instanceof Falla)) console.error(err);
    res.status(err.estado || 500).json({ error: err instanceof Falla ? err.message : 'Ocurrió un error en el servidor.' });
  });
  return app;
}
