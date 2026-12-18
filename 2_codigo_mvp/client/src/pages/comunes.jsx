import { useState } from 'react';
import { Link } from 'react-router-dom';
import { abrirArchivo, abrirDocumento, ESTADOS, fecha, pesos, subirArchivo } from '../api.js';
export const Estado = ({ valor }) => <span className={`estado ${valor}`}>{ESTADOS[valor] || valor}</span>;
export const Error = ({ texto }) => texto ? <p className="error" role="alert">{texto}</p> : null;
export const Campo = ({ etiqueta, ayuda, children, ancho }) => (
  <label className={`campo ${ancho || ''}`}><span>{etiqueta}</span>{children}{ayuda && <small>{ayuda}</small>}</label>
);
export const CORTOS = { PSAHEM: 'Servicios Ambientales', CC: 'Capturando Carbono', PLAN: 'Plantaciones', PEG: 'Guardabosques' };
// Encabezado con el nombre del programa en el que se trabaja. Cada programa tiene su tono de verde.
export const Programa = ({ clave, nombre, children }) => <div className={`programa ${clave}`}><span>Programa</span><b>{nombre}</b>{children}</div>;
// Nombre de una persona, siempre en tres campos. valor: {nombre, ap1, ap2}
export function Persona({ etiqueta, valor = {}, alCambiar, obligatorio }) {
  const pon = (campo) => (e) => alCambiar({ ...valor, [campo]: e.target.value }), de = etiqueta ? ` de ${etiqueta}` : '';
  return (
    <fieldset className="persona">{etiqueta && <legend>{etiqueta}</legend>}
      <div className="rejilla">
        <Campo etiqueta="Nombre"><input aria-label={`Nombre${de}`} value={valor.nombre || ''} onChange={pon('nombre')} required={obligatorio} /></Campo>
        <Campo etiqueta="Apellido paterno"><input aria-label={`Apellido paterno${de}`} value={valor.ap1 || ''} onChange={pon('ap1')} required={obligatorio} /></Campo>
        <Campo etiqueta="Apellido materno"><input aria-label={`Apellido materno${de}`} value={valor.ap2 || ''} onChange={pon('ap2')} /></Campo>
      </div>
    </fieldset>);
}
export const nombreCompleto = (p) => [p?.nombre, p?.ap1, p?.ap2].map((x) => (x || '').trim()).filter(Boolean).join(' ');
// Botón para adjuntar un archivo. Al terminar entrega {id, nombre}.
export function Adjuntar({ ruta, alSubir, texto = 'Adjuntar', para = '' }) {
  const [subiendo, setSubiendo] = useState(false), [error, setError] = useState('');
  const elegir = async (e) => {
    const archivo = e.target.files[0]; e.target.value = ''; if (!archivo) return;
    setError(''); setSubiendo(true);
    try { if (archivo.size > 5 * 1024 * 1024) throw new window.Error('El archivo pesa más de 5 MB.'); await alSubir(await subirArchivo(archivo, ruta)); } catch (x) { setError(x.message); } finally { setSubiendo(false); }
  };
  return (<>
    <label className={`btn fantasma chico adjuntar ${subiendo ? 'ocupado' : ''}`}>{subiendo ? 'Subiendo…' : texto}<input type="file" accept=".pdf,.jpg,.jpeg,.png,.docx" aria-label={`${texto} ${para}`.trim()} onChange={elegir} disabled={subiendo} /></label>
    {error && <small className="error-chico" role="alert">{error}</small>}
  </>);
}
// Enlace a un documento. Los del expediente se piden con la sesión; los de la convocatoria son públicos.
export function Archivo({ id, nombre, publico, texto }) {
  const [error, setError] = useState('');
  if (!id) return null;
  if (publico) return <a className="archivo" href={`/api/publico/archivos/${id}`} target="_blank" rel="noreferrer">{texto || nombre}</a>;
  return <><button type="button" className="archivo" onClick={() => { setError(''); abrirArchivo(id, nombre).catch((x) => setError(x.message)); }}>{texto || nombre}</button>{error && <small className="error-chico" role="alert">{error}</small>}</>;
}
// Enlace a un PDF que arma el sistema con lo registrado: dictámenes, contrato o nómina.
export function Documento({ ruta, texto, nombre }) {
  const [error, setError] = useState('');
  return <><button type="button" className="archivo" onClick={() => { setError(''); abrirDocumento(`/documentos/${ruta}`, nombre || `${texto}.pdf`).catch((x) => setError(x.message)); }}>{texto}</button>{error && <small className="error-chico" role="alert">{error}</small>}</>;
}
// Documentos que se piden, cada uno con su archivo. valor: { numero: {recibido, id, nombre} }. En ventanilla también se marca lo que se recibió en papel.
export function DocumentosPorEntregar({ docs, valor, alCambiar, ventanilla }) {
  const hay = (d) => !!(valor[d.numero]?.recibido || valor[d.numero]?.id), n = docs.filter(hay).length, pon = (numero, v) => alCambiar((x) => ({ ...x, [numero]: v && { ...x[numero], ...v } }));
  return (<>
    <div className="avance"><div className="tramos" aria-hidden="true">{docs.map((d) => <i key={d.numero} className={hay(d) ? 'si' : ''} />)}</div><span><b>{n}</b> de {docs.length} {ventanilla ? 'recibidos' : 'adjuntos'}</span></div>
    <ul className="docs">{docs.map((d) => { const v = valor[d.numero]; return (
      <li key={d.numero} className={hay(d) ? 'si' : ''}>
        {ventanilla ? <label><input type="checkbox" checked={hay(d)} onChange={(e) => pon(d.numero, e.target.checked ? { recibido: true } : null)} /><span className="num">{d.numero % 100}</span><span>{d.descripcion}</span></label>
          : <div className="doc"><span className="num">{d.numero % 100}</span><span>{d.descripcion}</span></div>}
        <div className="doc-archivo">{v?.id && (ventanilla ? <Archivo id={v.id} nombre={v.nombre} /> : <span className="archivo-nombre">{v.nombre}</span>)}
          <Adjuntar ruta={ventanilla ? '/archivos/privado' : '/publico/archivos'} para={d.descripcion} texto={v?.id ? 'Cambiar' : 'Adjuntar'} alSubir={(a) => pon(d.numero, { recibido: true, ...a })} />
          {v?.id && !ventanilla && <button type="button" className="btn fantasma chico" onClick={() => pon(d.numero, null)}>Quitar</button>}</div>
      </li>); })}</ul>
  </>);
}
// Comprobante del pre-registro en línea: clave, oficina que le toca y documentos. Sin nombre, CURP ni datos del predio.
export function FichaPreregistro({ r }) {
  const faltan = r.documentos.filter((d) => !d.listo), d = r.delegacion;
  return (
    <div className="tarjeta">
      <Programa clave={r.programa} nombre={r.programa_nombre} />
      <p className="sub">Clave de pre-registro</p>
      <h2 className="folio clave-pre">{r.clave}</h2>
      {r.folio
        ? <p className="aviso ok">La Delegación ya recibió esta solicitud con el folio <Link to={`/consulta?folio=${r.folio}`}><b>{r.folio}</b></Link>.</p>
        : <p>Preséntate con esta clave y tus documentos originales a más tardar el <b>{fecha(r.cierre)}</b>.</p>}
      <dl className="datos">
        <div><dt>Convocatoria</dt><dd>{r.convocatoria}</dd></div>
        <div><dt>Delegación Regional Forestal</dt><dd><b>{d.nombre}</b></dd></div>
        <div><dt>Oficina</dt><dd>{d.direccion}{d.telefono ? <><br />Teléfono {d.telefono}</> : null}</dd></div>
      </dl>
      {!r.folio && <>
        <h3>{faltan.length ? `Documentos que te falta reunir (${faltan.length})` : 'Adjuntaste todos los documentos'}</h3>
        <ol className="lista-docs">{faltan.map((x) => <li key={x.numero} value={x.numero % 100}>{x.descripcion}</li>)}</ol>
      </>}
    </div>
  );
}

// Cómo se lee cada dato de un acuse.
const ETIQUETAS = { concepto: 'Concepto', recibida: 'Fecha de recepción', conceptos: 'Conceptos solicitados', documentos_faltantes: 'Documentos faltantes', fecha_limite: 'Fecha límite para completar',
  preregistro: 'Pre-registro en línea', documentos: 'Documentos del expediente', resultado: 'Resultado', superficie_factible: 'Superficie factible', puntos: 'Puntos', motivo: 'Motivo',
  visitada: 'Fecha de la visita', vertices: 'Vértices del polígono', revisados: 'Puntos revisados', lista: 'Lista', acuerdo: 'Acuerdo del comité', monto: 'Monto', orden: 'Lugar en el orden', reasignacion: 'Reasignación desde la lista de espera', medio: 'Medio', limite_firma: 'Fecha límite para firmar',
  contrato: 'Contrato de Adhesión', superficie: 'Superficie', ministraciones: 'Ministraciones', ministracion: 'Ministración', realizado_pct: 'Superficie con actividades realizadas',
  minuta: 'Minuta de verificación firmada', segunda_ministracion: 'Segunda ministración', reportes: 'Reportes entregados', vale: 'Vale de salida de planta', especie: 'Especie', piezas: 'Piezas', vivero: 'Vivero', limite_planta: 'Fecha límite para recogerla', pagado: 'Total pagado', causa: 'Causa', por_reintegrar: 'Por reintegrar' };
const DINERO = ['monto', 'segunda_ministracion', 'pagado', 'por_reintegrar'], FECHAS = ['recibida', 'fecha_limite', 'limite_firma', 'visitada', 'limite_planta'], HECTAREAS = ['superficie_factible', 'superficie'];
export function valorAcuse(k, v) {
  if (Array.isArray(v)) return v.length ? v.map((x) => (k === 'ministraciones' ? pesos(x) : k === 'documentos_faltantes' ? x % 100 : x)).join(k === 'conceptos' ? '; ' : ', ') : 'Ninguno';
  if (v === true) return 'Sí';
  if (k === 'piezas') return v.toLocaleString('es-MX');
  if (DINERO.includes(k)) return pesos(v);
  if (FECHAS.includes(k)) return fecha(v);
  if (HECTAREAS.includes(k)) return `${v} ha`;
  if (k === 'realizado_pct') return `${v}%`;
  return String(v);
}
export const DatosAcuse = ({ datos }) => (
  <dl className="datos">{Object.entries(datos || {}).filter(([k]) => ETIQUETAS[k]).map(([k, v]) => <div key={k}><dt>{ETIQUETAS[k]}</dt><dd>{valorAcuse(k, v)}</dd></div>)}</dl>
);
// Acuses de una solicitud, del más antiguo al más reciente. Cada uno lleva su código de verificación.
export function Acuses({ acuses, conEmisor }) {
  if (!acuses?.length) return <p className="nota">Todavía no hay acuses.</p>;
  return (
    <ol className="expediente">{acuses.map((a) => (
      <li key={a.codigo}>
        <div><b>{a.texto}</b><span className="gris"> · {fecha(a.fecha)}{conEmisor && a.emisor ? ` · ${a.emisor}` : ''}</span></div>
        <Link className="sello" to={`/verificar/${a.codigo}`} title="Comprobar este acuse">{a.codigo}</Link>
      </li>))}</ol>
  );
}
