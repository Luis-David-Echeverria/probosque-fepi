import { Link } from 'react-router-dom';
import { api, ESTADOS, fecha, pesos } from '../api.js';
export const Estado = ({ valor }) => <span className={`estado ${valor}`}>{ESTADOS[valor] || valor}</span>;
export const Error = ({ texto }) => texto ? <p className="error" role="alert">{texto}</p> : null;
export const Campo = ({ etiqueta, ayuda, children, ancho }) => (
  <label className={`campo ${ancho || ''}`}><span>{etiqueta}</span>{children}{ayuda && <small>{ayuda}</small>}</label>
);
// Lista de documentos marcables. docs: [{numero, descripcion}], marcados: Set de números.
export function Documentos({ docs, marcados, alCambiar, bloqueado, verbo = 'entregados' }) {
  const n = docs.filter((d) => marcados.has(d.numero)).length;
  return (<>
    <div className="avance" aria-label={`${n} de ${docs.length} documentos ${verbo}`}>
      <div className="tramos">{docs.map((d) => <i key={d.numero} className={marcados.has(d.numero) ? 'si' : ''} />)}</div>
      <span><b>{n}</b> de {docs.length} {verbo}</span>
    </div>
    <ul className="docs">
      {docs.map((d) => (
        <li key={d.numero} className={marcados.has(d.numero) ? 'si' : ''}>
          <label>
            <input type="checkbox" disabled={bloqueado} checked={marcados.has(d.numero)} onChange={(e) => alCambiar(d.numero, e.target.checked)} />
            <span className="num">{d.numero % 100}</span><span>{d.descripcion}</span>
          </label>
        </li>
      ))}
    </ul>
  </>);
}
// Comprobante del pre-registro en línea: clave, oficina que le toca y documentos. Sin nombre, CURP ni datos del predio.
export function FichaPreregistro({ r }) {
  const faltan = r.documentos.filter((d) => !d.listo), d = r.delegacion;
  return (
    <div className="tarjeta">
      <p className="sub">Clave de pre-registro</p>
      <h2 className="folio clave-pre">{r.clave}</h2>
      {r.folio
        ? <p className="aviso ok">La Delegación ya recibió esta solicitud con el folio <b>{r.folio}</b>.</p>
        : <p>Preséntate con esta clave y tus documentos originales, a más tardar el <b>{fecha(r.cierre)}</b>, de lunes a viernes de 9:00 a 17:00.</p>}
      <dl className="datos">
        <div><dt>Delegación Regional Forestal</dt><dd><b>{d.nombre}</b></dd></div>
        <div><dt>Oficina</dt><dd>{d.direccion}{d.telefono ? <><br />Teléfono {d.telefono}</> : null}</dd></div>
      </dl>
      {!r.folio && <>
        <h3>{faltan.length ? `Documentos que te falta reunir (${faltan.length})` : 'Tienes todos los documentos'}</h3>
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
// Expediente: la línea de acuses de una solicitud, del más antiguo al más reciente. Cada uno lleva su código de verificación.
export function Expediente({ acuses, conEmisor }) {
  if (!acuses?.length) return <p className="nota">Todavía no hay acuses en este expediente.</p>;
  return (
    <ol className="expediente">{acuses.map((a) => (
      <li key={a.codigo}>
        <div><b>{a.texto}</b><span className="gris"> · {fecha(a.fecha)}{conEmisor && a.emisor ? ` · ${a.emisor}` : ''}</span></div>
        <Link className="sello" to={`/verificar/${a.codigo}`} title="Comprobar este acuse">{a.codigo}</Link>
      </li>))}</ol>
  );
}
