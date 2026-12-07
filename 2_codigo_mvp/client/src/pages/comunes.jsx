import { ESTADOS } from '../api.js';
export const Estado = ({ valor }) => <span className={`estado ${valor}`}>{ESTADOS[valor] || valor}</span>;
export const Error = ({ texto }) => texto ? <p className="error" role="alert">{texto}</p> : null;
export const Campo = ({ etiqueta, ayuda, children, ancho }) => (
  <label className={`campo ${ancho || ''}`}><span>{etiqueta}</span>{children}{ayuda && <small>{ayuda}</small>}</label>
);
// Lista de documentos marcables. docs: [{numero, descripcion}], marcados: Set de números.
export function Documentos({ docs, marcados, alCambiar, bloqueado }) {
  const n = docs.filter((d) => marcados.has(d.numero)).length;
  return (<>
    <div className="avance" aria-label={`${n} de ${docs.length} documentos entregados`}>
      <div className="tramos">{docs.map((d) => <i key={d.numero} className={marcados.has(d.numero) ? 'si' : ''} />)}</div>
      <span><b>{n}</b> de {docs.length} entregados</span>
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
