import { Link } from 'react-router-dom';
import { ESTADOS, fecha } from '../api.js';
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
            <span className="num">{d.numero}</span><span>{d.descripcion}</span>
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
        ? <p className="aviso ok">La Delegación ya recibió esta solicitud con el folio <b>{r.folio}</b>. Consulta su avance con ese folio en <Link to="/consulta">Consultar folio</Link>.</p>
        : <p>Preséntate con esta clave y tus documentos originales, a más tardar el <b>{fecha(r.cierre)}</b>, de lunes a viernes de 9:00 a 17:00. En ventanilla ya no vuelven a capturar tu solicitud.</p>}
      <dl className="datos">
        <div><dt>Delegación Regional Forestal</dt><dd><b>{d.nombre}</b></dd></div>
        <div><dt>Oficina</dt><dd>{d.direccion}{d.telefono ? <><br />Teléfono {d.telefono}</> : null}</dd></div>
      </dl>
      {!r.folio && <>
        <h3>{faltan.length ? `Documentos que te falta reunir (${faltan.length})` : 'Tienes todos los documentos'}</h3>
        <ol className="lista-docs">{faltan.map((x) => <li key={x.numero} value={x.numero}>{x.descripcion}</li>)}</ol>
        {r.documentos.length > faltan.length && <p className="nota">Ya tienes: {r.documentos.filter((x) => x.listo).map((x) => x.numero).join(', ')}. Los números son los del formato FO-PB-501A.</p>}
      </>}
    </div>
  );
}
