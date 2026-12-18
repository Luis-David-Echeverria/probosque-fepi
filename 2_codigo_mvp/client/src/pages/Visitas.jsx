import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fecha } from '../api.js';
import { CORTOS, Error } from './comunes.jsx';

// Visitas en campo del técnico: las pendientes van en el orden en que se le turnaron y solo se registra la primera.
export default function Visitas() {
  const [v, setV] = useState(null), [error, setError] = useState('');
  useEffect(() => { api('/visitas').then(setV).catch((x) => setError(x.message)); }, []);
  if (!v) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const tabla = (filas, pendientes) => (
    <div className="tarjeta sin-relleno"><table className="tabla">
      <thead><tr><th>{pendientes ? 'Turno' : 'Visitada'}</th><th>Folio</th><th>Predio</th><th>Municipio</th><th>Programa</th><th>Apoyo solicitado</th><th>Turnada</th>{pendientes && <th />}</tr></thead>
      <tbody>{filas.map((f) => (
        <tr key={f.id}><td>{pendientes ? <b>{f.turno}</b> : fecha(f.visitada)}</td><td><Link className="mono" to={`/solicitudes/${f.id}`}>{f.folio}</Link></td><td>{f.predio}<br /><span className="gris">{f.persona}</span></td>
          <td>{f.municipio}{f.localidad ? `, ${f.localidad}` : ''}</td><td><span className={`etiqueta ${f.programa}`}>{CORTOS[f.programa]}</span></td><td>{f.conceptos}</td><td>{fecha(f.turnada_en)}</td>
          {pendientes && <td>{f.turno === 1 && <Link className="btn chico" to={`/solicitudes/${f.id}?visita=1`}>Registrar la visita</Link>}</td>}</tr>))}</tbody>
    </table></div>);
  return (
    <section>
      <h1>Visitas en campo</h1>
      <h2>Pendientes</h2>
      {v.pendientes.length ? tabla(v.pendientes, true) : <p className="tarjeta nota">No tienes visitas pendientes.</p>}
      {v.realizadas.length > 0 && <><h2>Realizadas</h2>{tabla(v.realizadas, false)}</>}
    </section>);
}
