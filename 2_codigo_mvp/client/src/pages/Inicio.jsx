import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fecha } from '../api.js';
import { Error } from './comunes.jsx';
import MapaDelegaciones from './MapaDelegaciones.jsx';
import Bosque from './Bosque.jsx';

// Entrada pública: los cuatro programas, cada uno con sus propias convocatorias. Se consulta sin iniciar sesión.
export default function Inicio() {
  const [c, setC] = useState(null), [error, setError] = useState('');
  useEffect(() => { api('/publico/convocatoria').then(setC).catch((x) => setError(x.message)); }, []);
  if (!c) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  return (<>
    <section className="portada">
      <Bosque />
      <h1>Programas de apoyo forestal</h1>
      <p>Elige un programa para ver sus convocatorias.</p>
    </section>
    <section className="cuatro-programas" aria-label="Programas">{c.programas.map((p) => {
      const vigente = c.convocatorias.find((x) => x.programa === p.clave && x.recepcion.abierta);
      return (
        <Link key={p.clave} to={`/programas/${p.clave}`} className={`tarjeta-programa ${p.clave}`}>
          <h2>{p.nombre}</h2><p>{p.semblanza}</p>
          <span className="situacion">{vigente ? `Recibe solicitudes hasta el ${fecha(vigente.cierre)}` : 'Sin convocatoria abierta'}</span>
        </Link>);
    })}</section>
    <section><h2>Delegaciones Regionales Forestales</h2><MapaDelegaciones delegaciones={c.delegaciones} /></section>
  </>);
}
