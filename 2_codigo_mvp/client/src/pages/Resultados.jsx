import { useEffect, useState } from 'react';
import { api, fecha, pesos } from '../api.js';
import { Error } from './comunes.jsx';

// Resultados publicados de cada programa. Los totales se calculan de los mismos registros (HU-36). Sin nombres.
export default function Resultados() {
  const [rs, setRs] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api('/publico/resultados').then(setRs).catch((x) => setError(x.message)); }, []);
  if (!rs) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const Tabla = ({ filas, espera }) => (
    <table className="tabla"><thead><tr><th>Folio</th><th>Municipio</th><th>Concepto</th><th className="der">Puntos</th><th className="der">Superficie</th><th className="der">{espera ? 'Apoyo que le correspondería' : 'Apoyo'}</th></tr></thead>
      <tbody>{filas.map((f) => <tr key={f.folio + f.concepto}><td className="mono">{f.folio}</td><td>{f.municipio}</td><td>{f.concepto}</td><td className="der">{f.puntos ?? '—'}</td><td className="der">{f.superficie} ha</td><td className="der">{pesos(f.monto)}</td></tr>)}</tbody></table>);
  return (
    <section>
      <h1>Resultados</h1>
      {rs.length === 0 && <p className="tarjeta">Todavía no se publican resultados de esta convocatoria.</p>}
      {rs.map((r) => (
        <div className="tarjeta" key={r.programa}>
          <h2>{r.nombre}</h2>
          <p className="nota">Aprobados con el acuerdo {r.acuerdo} y publicados el {fecha(r.fecha)}. Consulta tu solicitud con tu folio.</p>
          <dl className="datos cifras">
            <div><dt>Solicitudes beneficiarias</dt><dd>{r.totales.beneficiarias}</dd></div><div><dt>Superficie apoyada</dt><dd>{r.totales.superficie.toLocaleString('es-MX')} ha</dd></div>
            <div><dt>Monto asignado</dt><dd>{pesos(r.totales.monto)}</dd></div><div><dt>En lista de espera</dt><dd>{r.totales.espera}</dd></div>
          </dl>
          <h3>Solicitudes beneficiarias</h3><Tabla filas={r.beneficiarias} />
          {r.espera.length > 0 && <><h3>Lista de espera, por insuficiencia presupuestal</h3><Tabla filas={r.espera} espera /></>}
          {r.no_factibles.length > 0 && <><h3>Solicitudes no factibles</h3>
            <table className="tabla"><thead><tr><th>Folio</th><th>Municipio</th><th>Motivo</th></tr></thead><tbody>{r.no_factibles.map((f) => <tr key={f.folio}><td className="mono">{f.folio}</td><td>{f.municipio}</td><td>{f.motivo}</td></tr>)}</tbody></table></>}
        </div>))}
    </section>
  );
}
