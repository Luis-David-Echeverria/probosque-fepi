import { useEffect, useState } from 'react';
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

// Cómo se lee cada dato de un acuse.
const ETIQUETAS = { concepto: 'Concepto', recibida: 'Fecha de recepción', conceptos: 'Conceptos solicitados', documentos_faltantes: 'Documentos faltantes', fecha_limite: 'Fecha límite para completar',
  preregistro: 'Pre-registro en línea', documentos: 'Documentos del expediente', resultado: 'Resultado', superficie_factible: 'Superficie factible', puntos: 'Puntos', motivo: 'Motivo',
  lista: 'Lista', acuerdo: 'Acuerdo del comité', monto: 'Monto', orden: 'Lugar en el orden', reasignacion: 'Reasignación desde la lista de espera', medio: 'Medio', limite_firma: 'Fecha límite para firmar',
  contrato: 'Contrato de Adhesión', superficie: 'Superficie', ministraciones: 'Ministraciones', ministracion: 'Ministración', realizado_pct: 'Superficie con actividades realizadas',
  minuta: 'Minuta de verificación firmada', segunda_ministracion: 'Segunda ministración', pagado: 'Total pagado', causa: 'Causa', por_reintegrar: 'Por reintegrar' };
const DINERO = ['monto', 'segunda_ministracion', 'pagado', 'por_reintegrar'], FECHAS = ['recibida', 'fecha_limite', 'limite_firma'], HECTAREAS = ['superficie_factible', 'superficie'];
export function valorAcuse(k, v) {
  if (Array.isArray(v)) return v.length ? v.map((x) => (k === 'ministraciones' ? pesos(x) : x)).join(k === 'conceptos' ? '; ' : ', ') : 'Ninguno';
  if (v === true) return 'Sí';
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

const ZONAS = [['templada', 'Bosque templado'], ['tropical', 'Bosque tropical caducifolio'], ['semiarida', 'Zona semiárida']];
// Sección III de la solicitud. Se adapta al programa: primero se elige el programa y solo entonces aparecen sus conceptos, lo que pide de dato técnico,
// cómo paga y cuánto se estima. La usan la solicitud en línea y la ventanilla.
export function ProgramasSolicitud({ conceptos, fichas = {}, sel, setSel, datos, setDatos }) {
  const [abiertos, setAbiertos] = useState(new Set()); const [est, setEst] = useState({});
  const programas = [...new Map(conceptos.map((k) => [k.programa, k.programa_nombre]))];
  const activos = new Set([...abiertos, ...conceptos.filter((k) => k.id in sel).map((k) => k.programa)]);
  const llave = JSON.stringify([sel, datos]);
  useEffect(() => {
    const lista = Object.entries(sel).filter(([, s]) => Number(s) > 0).map(([id, s]) => ({ id: Number(id), superficie: s, datos: datos[id] }));
    if (!lista.length) return setEst({});
    const t = setTimeout(() => api('/publico/estimacion', { metodo: 'POST', cuerpo: { conceptos: lista } }).then((r) => setEst(Object.fromEntries(r.map((x) => [x.id, x])))).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [llave]);
  const alternarPrograma = (p) => {
    const a = new Set(abiertos);
    if (activos.has(p)) { a.delete(p); const s = { ...sel }; conceptos.filter((k) => k.programa === p).forEach((k) => delete s[k.id]); setSel(s); } else a.add(p);
    setAbiertos(a);
  };
  const alternar = (k) => { const s = { ...sel }; if (k.id in s) delete s[k.id]; else s[k.id] = ''; setSel(s); };
  const dato = (k, campo) => (e) => setDatos({ ...datos, [k.id]: { zona: 'templada', ...datos[k.id], [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value } });
  const fuera = (k) => sel[k.id] !== '' && ((k.sup_min != null && Number(sel[k.id]) < k.sup_min) || (k.sup_max != null && Number(sel[k.id]) > k.sup_max));
  return (<>
    <p className="nota">Elige el programa. La solicitud pide solo lo que ese programa necesita.</p>
    <div className="programas" role="group" aria-label="Programas">
      {programas.map(([p, nombre]) => <button type="button" key={p} aria-pressed={activos.has(p)} className={activos.has(p) ? 'activo' : ''} onClick={() => alternarPrograma(p)}>{nombre}</button>)}
    </div>
    {programas.filter(([p]) => activos.has(p)).map(([p, nombre]) => (
      <fieldset key={p}><legend>{nombre}</legend>
        {fichas[p] && <p className="ficha"><b>Cómo se paga.</b> {fichas[p].pagos} {fichas[p].orden} <span className="fuente">{fichas[p].fuente}, {fichas[p].fuenteOrden}</span></p>}
        {conceptos.filter((k) => k.programa === p).map((k) => {
          const d = datos[k.id] || {}, e = est[k.id], metodo = k.params?.metodo;
          return (
            <div className={`concepto ${k.id in sel ? 'elegido' : ''}`} key={k.id}>
              <label className="marca-linea"><input type="checkbox" checked={k.id in sel} onChange={() => alternar(k)} /> {k.nombre}</label>
              {k.id in sel && <label className="sup">Superficie <input type="number" min="0.1" step="0.1" required value={sel[k.id]} onChange={(ev) => setSel({ ...sel, [k.id]: ev.target.value })} /> ha</label>}
              {k.id in sel && <div className="propios">
                <p className="nota">Este concepto apoya de {k.sup_min ?? 'sin mínimo'} a {k.sup_max ?? 'sin máximo'} hectáreas{k.monto ? `, con ${pesos(k.monto)} por hectárea` : ''}.</p>
                {fuera(k) && <p className="error">La superficie está fuera de los límites del concepto.</p>}
                {metodo && <div className="rejilla">
                  <Campo etiqueta="Tipo de vegetación"><select value={d.zona || 'templada'} onChange={dato(k, 'zona')}>{ZONAS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></Campo>
                  {metodo === 'cobertura' && <Campo etiqueta="Cobertura arbolada (%)" ayuda="Si la conoces. La confirma la visita técnica."><input type="number" min="0" max="100" value={d.cobertura ?? ''} onChange={dato(k, 'cobertura')} /></Campo>}
                  {metodo === 'densidad' && <Campo etiqueta="Número de árboles en esa superficie" ayuda="Si lo conoces. Lo confirma la visita técnica."><input type="number" min="0" value={d.arboles ?? ''} onChange={dato(k, 'arboles')} /></Campo>}
                  {k.params?.montoFsc && <label className="marca-linea"><input type="checkbox" checked={!!d.fsc} onChange={dato(k, 'fsc')} /> El predio tiene certificación FSC</label>}
                </div>}
                {e && e.densidad != null && !e.elegible && e.avisos.map((a) => <p className="aviso" key={a}>{a} Puedes enviar la solicitud, pero el dictamen técnico podría resultar no factible.</p>)}
                {e?.monto != null && <p className="estimado">Apoyo estimado: <b>{pesos(e.monto)}</b>{e.pagos.length > 1 ? <> · primer pago {pesos(e.pagos[0].monto)}, segundo {pesos(e.pagos[1].monto)}</> : e.pagos.length === 1 ? ' · en un solo pago' : ''}.
                  <small> Es una estimación sobre {e.superficiePagable} ha; la superficie factible la fija el dictamen técnico.</small></p>}
              </div>}
            </div>);
        })}
      </fieldset>))}
  </>);
}
// Arma la lista de conceptos que se envía al servidor.
export const conceptosDe = (sel, datos) => Object.keys(sel).map(Number).map((id) => ({ id, superficie: sel[id], ...(datos[id] && { datos: datos[id] }) }));
