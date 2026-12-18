// Archivos adjuntos: las plantillas de cada convocatoria, los documentos de las solicitudes y las actas firmadas.
import express from 'express';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const OFICIALES = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'oficiales');
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const LIMITE_MB = 5;
// El tipo se decide por los primeros bytes del archivo, no por lo que diga quien lo sube: así no entra una página disfrazada de documento.
function tipoDe(b) {
  if (b.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (b[0] === 0xff && b[1] === 0xd8) return 'image/jpeg';
  if (b.subarray(0, 4).toString('latin1') === '\x89PNG') return 'image/png';
  if (b.subarray(0, 4).toString('latin1') === 'PK\x03\x04') return DOCX;
  return null;
}

export function montarArchivos(app, { uno, db, ruta, conSesion, exigir, hoy }) {
  const cuerpo = express.raw({ type: () => true, limit: `${LIMITE_MB}mb` });
  const guardar = (publico) => ruta(async (req, res) => {
    const b = req.body; exigir(Buffer.isBuffer(b) && b.length > 0, 'El archivo está vacío.');
    const tipo = tipoDe(b); exigir(tipo, 'Adjunta un PDF, una imagen JPG o PNG, o un documento de Word.');
    const id = randomBytes(16).toString('hex'), nombre = decodeURIComponent(String(req.query.nombre || 'documento')).replace(/[\r\n"\\/]/g, ' ').trim().slice(0, 150) || 'documento';
    await db.query('insert into archivos (id, nombre, tipo, tamano, contenido, publico, subido, usuario_id) values ($1,$2,$3,$4,$5,$6,$7,$8)', [id, nombre, tipo, b.length, b.toString('base64'), publico, await hoy(), req.usuario?.id ?? null]);
    res.status(201).json({ id, nombre, tipo, tamano: b.length });
  });
  // Los documentos de una solicitud nacen privados, los suba la persona o la ventanilla. Los de una convocatoria son públicos.
  app.post('/api/publico/archivos', cuerpo, guardar(false));
  app.post('/api/archivos', conSesion('ejecutora', 'admin'), cuerpo, guardar(true));
  app.post('/api/archivos/privado', conSesion(), cuerpo, guardar(false));

  const enviar = async (a, res) => {
    const datos = a.ruta ? await readFile(path.join(OFICIALES, a.ruta)) : Buffer.from(a.contenido, 'base64');
    res.set({ 'content-type': a.tipo, 'x-content-type-options': 'nosniff', 'content-disposition': `${a.tipo === DOCX ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(a.nombre)}`, 'cache-control': a.publico ? 'public, max-age=3600' : 'private, no-store' });
    res.send(datos);
  };
  app.get('/api/publico/archivos/:id', ruta(async (req, res) => {
    const a = await uno('select * from archivos where id=$1 and publico', [req.params.id]); exigir(a, 'Ese documento no existe.', 404); await enviar(a, res);
  }));
  // Un documento personal solo lo abre el personal, y la ventanilla solo los de su Delegación.
  app.get('/api/archivos/:id', conSesion(), ruta(async (req, res) => {
    const a = await uno('select * from archivos where id=$1', [req.params.id]), u = req.usuario; exigir(a, 'Ese documento no existe.', 404);
    exigir(u.perfil !== 'solicitante' || a.publico || a.usuario_id === u.id, 'Ese documento no es tuyo.', 403);   // una persona solicitante solo abre lo que ella subió
    if (u.perfil === 'ventanilla' && !a.publico && a.usuario_id !== u.id) {
      const de = await uno('select s.delegacion from documentos d join solicitudes s on s.id=d.solicitud_id where d.archivo_id=$1 and s.delegacion=$2', [a.id, u.delegacion]) || await uno(`select delegacion from preregistros where datos::text like '%' || $1 || '%' and delegacion=$2`, [a.id, u.delegacion])
        || await uno('select s.delegacion from apoyos x join solicitudes s on s.id=x.solicitud_id where x.informe_archivo=$1 and s.delegacion=$2', [a.id, u.delegacion]);
      exigir(de, 'Ese documento es de otra Delegación.', 403);
    }
    await enviar(a, res);
  }));
}

// Deja pasar solo identificadores de archivos que existen.
export const archivoValido = async (uno, id) => (id && (await uno('select id, nombre from archivos where id=$1', [String(id)]))) || null;
