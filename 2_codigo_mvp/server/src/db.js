// Base de datos: PostgreSQL embebido (PGlite). No hay que instalar nada; los datos quedan en server/datos.
// El SQL es PostgreSQL estándar, así que en producción se cambia por un servidor PostgreSQL sin tocar las consultas.
import { PGlite } from '@electric-sql/pglite';
import { randomBytes, scryptSync } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as S from './semilla.js';

const ESQUEMA = `
create table if not exists delegaciones (clave text primary key, nombre text not null);
create table if not exists municipios (id serial primary key, nombre text not null unique, delegacion text not null references delegaciones);
create table if not exists programas (clave text primary key, nombre text not null, formato text not null, en_mvp boolean not null);
create table if not exists convocatorias (id serial primary key, ejercicio int not null unique, nombre text not null, inicio text not null,
  cierre text not null, plazo_dias int not null, estado text not null default 'borrador');
create table if not exists dias_inhabiles (id serial primary key, convocatoria_id int not null references convocatorias, fecha text not null, motivo text);
create table if not exists conceptos (id serial primary key, convocatoria_id int not null references convocatorias, clave text not null,
  programa text not null references programas, nombre text not null, monto double precision, sup_min double precision, sup_max double precision,
  refrendo boolean not null default false, abierto boolean not null default true, params jsonb not null default '{}');
create table if not exists requisitos (id serial primary key, convocatoria_id int not null references convocatorias, numero int not null,
  descripcion text not null, regla jsonb not null);
create table if not exists personas (id serial primary key, tipo text not null, nombre text not null, curp text, creada text not null);
create table if not exists predios (id serial primary key, nombre text not null, municipio_id int not null references municipios, localidad text,
  certificado boolean not null default false);
create table if not exists usuarios (id serial primary key, usuario text not null unique, nombre text not null, perfil text not null,
  delegacion text references delegaciones, sal text not null, hash text not null, activo boolean not null default true);
create table if not exists sesiones (token text primary key, usuario_id int not null references usuarios, creada text not null);
create table if not exists solicitudes (id serial primary key, folio text not null unique, convocatoria_id int not null references convocatorias,
  delegacion text not null references delegaciones, persona_id int not null references personas, predio_id int not null references predios,
  representante boolean not null default false, fecha_recepcion text not null, fecha_limite text not null, refrendo_folio text,
  doc_legal_vigente boolean not null default false, turnada_en text, creada_por int references usuarios);
create table if not exists solicitud_conceptos (solicitud_id int not null references solicitudes, concepto_id int not null references conceptos,
  superficie double precision not null, primary key (solicitud_id, concepto_id));
create table if not exists documentos (id serial primary key, solicitud_id int not null references solicitudes, requisito_id int not null references requisitos,
  entregado boolean not null default false, observacion text);
create table if not exists avisos (id serial primary key, solicitud_id int not null references solicitudes, fecha text not null, medio text not null,
  texto text not null, usuario_id int references usuarios);
create table if not exists bitacora (id serial primary key, fecha text not null, usuario_id int references usuarios, accion text not null,
  entidad text not null, entidad_id text, detalle text);
create table if not exists preregistros (id serial primary key, clave text not null unique, convocatoria_id int not null references convocatorias,
  delegacion text not null references delegaciones, creado text not null, datos jsonb not null, solicitud_id int references solicitudes);
create table if not exists criterios (id serial primary key, convocatoria_id int not null references convocatorias, programa text not null references programas,
  numero int not null, texto text not null, opciones jsonb not null);
create table if not exists asignaciones (id serial primary key, convocatoria_id int not null references convocatorias, programa text not null references programas,
  presupuesto double precision not null, acuerdo text, fecha text not null, publicada boolean not null default false);
alter table solicitudes add column if not exists juridico text, add column if not exists motivo_juridico text;
alter table solicitud_conceptos add column if not exists tecnico text, add column if not exists sup_factible double precision, add column if not exists respuestas jsonb,
  add column if not exists puntos int, add column if not exists motivo text, add column if not exists lista text, add column if not exists monto double precision, add column if not exists orden int;
create table if not exists ajustes (clave text primary key, valor text);
alter table solicitud_conceptos add column if not exists datos jsonb;
create table if not exists constancias (id serial primary key, codigo text not null unique, solicitud_id int not null references solicitudes, tipo text not null, fecha text not null,
  momento text not null, usuario_id int references usuarios, emisor text not null, datos jsonb not null, anterior text not null, huella text not null);
create table if not exists apoyos (id serial primary key, solicitud_id int not null references solicitudes, concepto_id int not null references conceptos, monto double precision not null,
  contrato text, notificada text, medio text, limite_firma text, firmada text, comprobada text, verificada text, pct double precision, baja_fecha text, baja_motivo text, baja_acuerdo text,
  reintegro double precision, reintegro_fecha text, cerrada text, unique (solicitud_id, concepto_id));
create table if not exists pagos (id serial primary key, apoyo_id int not null references apoyos, numero int not null, monto double precision not null, solicitada text,
  dispersada text, medio text, recibida text, cancelada boolean not null default false, unique (apoyo_id, numero));
alter table convocatorias add column if not exists documentos jsonb not null default '[]';
alter table solicitudes add column if not exists formato jsonb not null default '{}', add column if not exists juridico_puntos jsonb;
create table if not exists visitas (id serial primary key, solicitud_id int not null unique references solicitudes, fecha text not null, tecnico text not null, poligono jsonb not null default '[]',
  superficie_poligono double precision, conceptos jsonb not null, observaciones text, usuario_id int references usuarios);
create table if not exists listados (id serial primary key, convocatoria_id int not null references convocatorias, programa text not null references programas, fecha text not null,
  usuario_id int references usuarios, datos jsonb not null);
create table if not exists sesiones_comite (id serial primary key, convocatoria_id int not null references convocatorias, programa text not null references programas, numero int not null, tipo text not null,
  convocada_en text not null, fecha text not null, hora text not null, lugar text not null, orden_dia jsonb not null, listado_id int not null references listados, estado text not null default 'convocada',
  asistentes jsonb, vocales jsonb, votos jsonb, presupuesto double precision, acuerdo text, unique (convocatoria_id, programa, numero));
alter table asignaciones drop constraint if exists asignaciones_convocatoria_id_programa_key;
alter table asignaciones add column if not exists sesion_id int references sesiones_comite;
alter table solicitud_conceptos add column if not exists sesion_id int references sesiones_comite;
alter table pagos add column if not exists reportes_esperados int, add column if not exists reportes_entregados int;
create table if not exists plantas (id serial primary key, apoyo_id int not null unique references apoyos, especie text not null, piezas int not null, vivero text not null, vale text not null, emitido text not null,
  limite text not null, entregada text);
create table if not exists informes (id serial primary key, convocatoria_id int not null references convocatorias, fecha text not null, usuario_id int references usuarios, datos jsonb not null);
`;

export function hashClave(clave, sal = randomBytes(16).toString('hex')) {
  return { sal, hash: scryptSync(clave, sal, 32).toString('hex') };
}

export async function abrir(dir) {
  const carpeta = dir === undefined ? path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'datos') : dir;
  const db = carpeta ? new PGlite(carpeta) : new PGlite(); // sin carpeta: en memoria (pruebas)
  await db.exec(ESQUEMA);
  const { rows } = await db.query('select count(*)::int as n from delegaciones');
  if (rows[0].n === 0) await sembrar(db);
  await completar(db);
  if (process.env.DATOS_EJEMPLO === '1') await (await import('./ejemplo.js')).cargarEjemplo(db);
  return db;
}

// Lo que se agregó después de la primera versión: se carga también en bases que ya existían.
async function completar(db) {
  const c = (await db.query('select id from convocatorias order by ejercicio desc limit 1')).rows[0];
  if ((await db.query('select count(*)::int as n from criterios')).rows[0].n === 0)
    for (const [programa, lista] of Object.entries(S.CRITERIOS_2026)) for (const [numero, texto, opciones] of lista)
      await db.query('insert into criterios (convocatoria_id, programa, numero, texto, opciones) values ($1,$2,$3,$4,$5)', [c.id, programa, numero, texto, JSON.stringify(opciones)]);
  for (const [u, n, p, d] of S.USUARIOS) {
    if ((await db.query('select 1 from usuarios where usuario=$1', [u])).rows.length) continue;
    const { sal, hash } = hashClave(S.CLAVE_DEMO);
    await db.query('insert into usuarios (usuario, nombre, perfil, delegacion, sal, hash) values ($1,$2,$3,$4,$5,$6)', [u, n, p, d, sal, hash]);
  }
}

async function sembrar(db) {
  await db.transaction(async (tx) => {
    for (const [c, n] of S.DELEGACIONES) await tx.query('insert into delegaciones values ($1,$2)', [c, n]);
    for (const [n, d] of S.MUNICIPIOS) await tx.query('insert into municipios (nombre, delegacion) values ($1,$2)', [n, d]);
    for (const p of S.PROGRAMAS) await tx.query('insert into programas values ($1,$2,$3,$4)', p);
    const c = S.CONVOCATORIA_2026;
    const { rows } = await tx.query(`insert into convocatorias (ejercicio, nombre, inicio, cierre, plazo_dias, estado, documentos) values ($1,$2,$3,$4,$5,'publicada',$6) returning id`,
      [c.ejercicio, c.nombre, c.inicio, c.cierre, c.plazo_dias, JSON.stringify(c.documentos)]);
    const id = rows[0].id;
    for (const [f, m] of c.inhabiles) await tx.query('insert into dias_inhabiles (convocatoria_id, fecha, motivo) values ($1,$2,$3)', [id, f, m]);
    for (const k of S.CONCEPTOS_2026)
      await tx.query('insert into conceptos (convocatoria_id, clave, programa, nombre, monto, sup_min, sup_max, refrendo, params) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
        [id, k.clave, k.programa, k.nombre, k.monto, k.sup_min, k.sup_max, k.refrendo, JSON.stringify(k.params)]);
    for (const r of S.REQUISITOS_2026)
      await tx.query('insert into requisitos (convocatoria_id, numero, descripcion, regla) values ($1,$2,$3,$4)', [id, r.numero, r.descripcion, JSON.stringify(r.regla)]);
    for (const [u, n, p, d] of S.USUARIOS) {
      const { sal, hash } = hashClave(S.CLAVE_DEMO);
      await tx.query('insert into usuarios (usuario, nombre, perfil, delegacion, sal, hash) values ($1,$2,$3,$4,$5,$6)', [u, n, p, d, sal, hash]);
    }
    // La convocatoria 2026 ya cerró. Para poder demostrar el sistema se simula la fecha de hoy; se cambia o se quita en Configuración.
    await tx.query(`insert into ajustes values ('fecha_simulada', '2026-03-10')`);
  });
}
