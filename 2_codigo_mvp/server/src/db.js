// Base de datos: PostgreSQL embebido (PGlite). No hay que instalar nada; los datos quedan en server/datos.
// El SQL es PostgreSQL estándar, así que en producción se cambia por un servidor PostgreSQL sin tocar las consultas.
import { PGlite } from '@electric-sql/pglite';
import { randomBytes, scryptSync } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as S from './semilla.js';

const ESQUEMA = `
create table if not exists ajustes (clave text primary key, valor text);
create table if not exists delegaciones (clave text primary key, nombre text not null);
create table if not exists municipios (id serial primary key, nombre text not null unique, delegacion text not null references delegaciones);
create table if not exists programas (clave text primary key, nombre text not null, formato text not null, en_mvp boolean not null);
create table if not exists usuarios (id serial primary key, usuario text not null unique, nombre text not null, perfil text not null,
  delegacion text references delegaciones, sal text not null, hash text not null, activo boolean not null default true);
create table if not exists sesiones (token text primary key, usuario_id int not null references usuarios, creada text not null);
create table if not exists bitacora (id serial primary key, fecha text not null, usuario_id int references usuarios, accion text not null,
  entidad text not null, entidad_id text, detalle text);

-- archivos adjuntos. ruta: los oficiales que vienen con la aplicación; contenido: los que se suben, en base64. publico: cualquiera los puede abrir
create table if not exists archivos (id text primary key, nombre text not null, tipo text not null, tamano int not null, ruta text, contenido text, publico boolean not null default false,
  subido text not null, usuario_id int references usuarios);

-- cada convocatoria es de un solo programa; en un ejercicio puede haber más de una del mismo programa (Base SÉPTIMA de la Convocatoria 2026)
create table if not exists convocatorias (id serial primary key, programa text not null references programas, ejercicio int not null, numero int not null default 1, nombre text not null, semblanza text not null default '',
  inicio text, cierre text not null, plazo_dias int not null, estado text not null default 'borrador', documentos jsonb not null default '[]', publicada_en text, cerrada_en text, motivo_cierre text,
  unique (programa, ejercicio, numero));
create table if not exists erratas (id serial primary key, convocatoria_id int not null references convocatorias, numero int not null, fecha text not null, campo text not null, dice text not null, debe_decir text not null,
  motivo text not null, oficio text not null, usuario_id int references usuarios);
create table if not exists conceptos (id serial primary key, convocatoria_id int not null references convocatorias, clave text not null,
  programa text not null references programas, nombre text not null, monto double precision, sup_min double precision, sup_max double precision,
  refrendo boolean not null default false, abierto boolean not null default true, params jsonb not null default '{}');
create table if not exists requisitos (id serial primary key, convocatoria_id int not null references convocatorias, numero int not null,
  descripcion text not null, regla jsonb not null);
create table if not exists criterios (id serial primary key, programa text not null references programas, numero int not null, texto text not null, opciones jsonb not null);

-- nombre: completo, como se muestra. partes: {nombre, ap1, ap2} si es una persona física
create table if not exists personas (id serial primary key, tipo text not null, nombre text not null, partes jsonb, curp text, creada text not null);
create table if not exists predios (id serial primary key, nombre text not null, municipio_id int not null references municipios, localidad text,
  certificado boolean not null default false);
create table if not exists solicitudes (id serial primary key, folio text not null unique, convocatoria_id int not null references convocatorias,
  delegacion text not null references delegaciones, persona_id int not null references personas, predio_id int not null references predios,
  representante boolean not null default false, fecha_recepcion text not null, fecha_limite text not null, refrendo_folio text,
  doc_legal_vigente boolean not null default false, turnada_en text, creada_por int references usuarios, formato jsonb not null default '{}',
  juridico text, motivo_juridico text, juridico_puntos jsonb, juridico_notas jsonb, juridico_en text, juridico_por text);
create table if not exists preregistros (id serial primary key, clave text not null unique, convocatoria_id int not null references convocatorias,
  delegacion text not null references delegaciones, creado text not null, datos jsonb not null, solicitud_id int references solicitudes);
-- entregado: se recibió. estado: 'valido' o 'invalido', lo que decidió la ventanilla al revisarlo, con su motivo
create table if not exists documentos (id serial primary key, solicitud_id int not null references solicitudes, requisito_id int not null references requisitos,
  entregado boolean not null default false, archivo_id text references archivos, estado text, motivo text);
create table if not exists avisos (id serial primary key, solicitud_id int not null references solicitudes, fecha text not null, medio text not null,
  texto text not null, usuario_id int references usuarios);
create table if not exists constancias (id serial primary key, codigo text not null unique, solicitud_id int not null references solicitudes, tipo text not null, fecha text not null,
  momento text not null, usuario_id int references usuarios, emisor text not null, datos jsonb not null, anterior text not null, huella text not null);
create table if not exists visitas (id serial primary key, solicitud_id int not null unique references solicitudes, fecha text not null, tecnico text not null, poligono jsonb not null default '[]',
  superficie_poligono double precision, conceptos jsonb not null, observaciones text, usuario_id int references usuarios);

create table if not exists listados (id serial primary key, convocatoria_id int not null references convocatorias, programa text not null references programas, fecha text not null,
  usuario_id int references usuarios, datos jsonb not null);
-- convocada_en: fecha de la invitación. acta: archivo del acta firmada
create table if not exists sesiones_comite (id serial primary key, convocatoria_id int not null references convocatorias, programa text not null references programas, numero int not null, tipo text not null,
  convocada_en text not null, fecha text not null, hora text not null, lugar text not null, orden_dia jsonb not null, listado_id int not null references listados, estado text not null default 'convocada',
  asistentes jsonb, vocales jsonb, votos jsonb, presupuesto double precision, acuerdo text, acta text references archivos, unique (convocatoria_id, programa, numero));
create table if not exists solicitud_conceptos (solicitud_id int not null references solicitudes, concepto_id int not null references conceptos,
  superficie double precision not null, datos jsonb, tecnico text, tecnico_puntos jsonb, tecnico_notas jsonb, tecnico_en text, tecnico_por text, sup_factible double precision, respuestas jsonb, puntos int, motivo text,
  lista text, monto double precision, orden int, sesion_id int references sesiones_comite, primary key (solicitud_id, concepto_id));
create table if not exists asignaciones (id serial primary key, convocatoria_id int not null references convocatorias, programa text not null references programas,
  presupuesto double precision not null, acuerdo text, fecha text not null, publicada boolean not null default false, sesion_id int references sesiones_comite);

create table if not exists apoyos (id serial primary key, solicitud_id int not null references solicitudes, concepto_id int not null references conceptos, monto double precision not null,
  contrato text, notificada text, medio text, limite_firma text, firmada text, comprobada text, verificada text, pct double precision, baja_fecha text, baja_motivo text, baja_acuerdo text,
  reintegro double precision, reintegro_fecha text, cerrada text, unique (solicitud_id, concepto_id));
create table if not exists pagos (id serial primary key, apoyo_id int not null references apoyos, numero int not null, monto double precision not null, solicitada text,
  dispersada text, medio text, recibida text, cancelada boolean not null default false, reportes_esperados int, reportes_entregados int, unique (apoyo_id, numero));
create table if not exists plantas (id serial primary key, apoyo_id int not null unique references apoyos, especie text not null, piezas int not null, vivero text not null, vale text not null, emitido text not null,
  limite text not null, entregada text);
create table if not exists informes (id serial primary key, ejercicio int not null, fecha text not null, usuario_id int references usuarios, datos jsonb not null);

-- columnas que llegaron después: se agregan también a una base que ya existía
-- cuenta de la persona solicitante: a qué persona pertenece y la muestra de su firma, como trazos
alter table usuarios add column if not exists persona_id int references personas;
alter table usuarios add column if not exists firma jsonb;
-- nómina: lote de ministraciones que Finanzas dispersa en una sola operación
create table if not exists nominas (id serial primary key, numero text not null unique, fecha text not null, medio text not null, justificacion text, total double precision not null, usuario_id int references usuarios);
alter table pagos add column if not exists nomina_id int references nominas;
-- informe final que la persona beneficiaria envía desde su cuenta
alter table apoyos add column if not exists informe_archivo text references archivos;
alter table apoyos add column if not exists informe_en text;
-- técnico de campo al que se asignó la visita del predio
alter table solicitudes add column if not exists tecnico_id int references usuarios;
`;

export function hashClave(clave, sal = randomBytes(16).toString('hex')) {
  return { sal, hash: scryptSync(clave, sal, 32).toString('hex') };
}

export async function abrir(dir) {
  const carpeta = dir === undefined ? path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'datos') : dir;
  const db = carpeta ? new PGlite(carpeta) : new PGlite(); // sin carpeta: en memoria (pruebas)
  const vieja = (await db.query(`select 1 from information_schema.tables where table_name='convocatorias' and not exists (select 1 from information_schema.columns where table_name='convocatorias' and column_name='programa')`)).rows.length;
  if (vieja) throw new Error('Los datos locales son de una versión anterior del sistema. Bórralos con: npm run reiniciar-datos');
  await db.exec(ESQUEMA);
  const { rows } = await db.query('select count(*)::int as n from delegaciones');
  if (rows[0].n === 0) await sembrar(db);
  else for (const u of S.USUARIOS) await altaUsuario(db, u);   // cuentas del personal que se agregaron después a una base que ya existía
  if (process.env.DATOS_EJEMPLO === '1') await (await import('./ejemplo.js')).cargarEjemplo(db);
  // expedientes turnados que siguen sin visita y sin técnico (datos de ejemplo o anteriores a los técnicos): se reparten en el orden en que se turnaron
  const sueltos = await db.query(`select s.id, s.delegacion from solicitudes s join convocatorias c on c.id=s.convocatoria_id where s.turnada_en is not null and s.tecnico_id is null and c.programa<>'PEG'
    and not exists (select 1 from visitas v where v.solicitud_id=s.id) order by s.turnada_en, s.id`);
  for (const s of sueltos.rows) { const t = await siguienteTecnico(db, s.delegacion); if (t) await db.query('update solicitudes set tecnico_id=$1 where id=$2', [t.id, s.id]); }
  return db;
}

// Técnico de campo al que le toca la siguiente visita de una Delegación: el que tiene menos pendientes; en empate, el que se dio de alta primero.
export const siguienteTecnico = async (tx, delegacion) => (await tx.query(`select u.id, u.nombre from usuarios u where u.perfil='tecnico' and u.activo and u.delegacion=$1
  order by (select count(*) from solicitudes x where x.tecnico_id=u.id and not exists (select 1 from visitas v where v.solicitud_id=x.id)), u.id limit 1`, [delegacion])).rows[0] || null;

// Da de alta una convocatoria con los conceptos y requisitos de su programa. La usan la semilla, los datos de ejemplo y la pantalla de la ejecutora.
export async function insertarConvocatoria(tx, c, conceptos, requisitos) {
  const { rows } = await tx.query(`insert into convocatorias (programa, ejercicio, numero, nombre, semblanza, inicio, cierre, plazo_dias, estado, documentos, publicada_en) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning *`,
    [c.programa, c.ejercicio, c.numero || 1, c.nombre, c.semblanza || '', c.inicio || null, c.cierre, S.DIAS_COMPLETAR, c.estado || 'borrador', JSON.stringify(c.documentos || []), c.publicada_en || null]);
  for (const k of conceptos)
    await tx.query('insert into conceptos (convocatoria_id, clave, programa, nombre, monto, sup_min, sup_max, refrendo, params) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
      [rows[0].id, k.clave, k.programa, k.nombre, k.monto, k.sup_min, k.sup_max, k.refrendo, JSON.stringify(k.params)]);
  for (const r of requisitos)
    await tx.query('insert into requisitos (convocatoria_id, numero, descripcion, regla) values ($1,$2,$3,$4)', [rows[0].id, r.numero, r.descripcion, JSON.stringify(r.regla)]);
  return rows[0];
}

async function altaUsuario(tx, [u, n, p, d]) {
  const { sal, hash } = hashClave(S.CLAVE_DEMO);
  await tx.query('insert into usuarios (usuario, nombre, perfil, delegacion, sal, hash) values ($1,$2,$3,$4,$5,$6) on conflict (usuario) do nothing', [u, n, p, d, sal, hash]);
}
async function sembrar(db) {
  await db.transaction(async (tx) => {
    for (const [c, n] of S.DELEGACIONES) await tx.query('insert into delegaciones values ($1,$2)', [c, n]);
    for (const [n, d] of S.MUNICIPIOS) await tx.query('insert into municipios (nombre, delegacion) values ($1,$2)', [n, d]);
    for (const p of S.PROGRAMAS) await tx.query('insert into programas values ($1,$2,$3,$4)', p);
    for (const [id, nombre, ruta, tipo, tamano] of S.ARCHIVOS_OFICIALES)
      await tx.query('insert into archivos (id, nombre, tipo, tamano, ruta, publico, subido) values ($1,$2,$3,$4,$5,true,$6)', [id, nombre, tipo, tamano, ruta, '2026-01-27']);
    for (const [programa, lista] of Object.entries(S.CRITERIOS_2026)) for (const [numero, texto, opciones] of lista)
      await tx.query('insert into criterios (programa, numero, texto, opciones) values ($1,$2,$3,$4)', [programa, numero, texto, JSON.stringify(opciones)]);
    for (const c of S.CONVOCATORIAS_2026) await insertarConvocatoria(tx, c, S.conceptosDe(c.programa), S.requisitosDe(c.programa));
    for (const u of S.USUARIOS) await altaUsuario(tx, u);
  });
}
