import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, fecha } from '../api.js';
import { Archivo, Error, Programa } from './comunes.jsx';

const Situacion = ({ c }) => <span className={`estado ${c.recepcion.abierta ? 'completa' : 'cerrada'}`}>{c.recepcion.abierta ? 'Recibe solicitudes' : 'No recibe solicitudes'}</span>;

// Un programa con sus convocatorias vigentes y anteriores.
export function ProgramaPublico() {
  const { clave } = useParams(), [c, setC] = useState(null), [error, setError] = useState('');
  useEffect(() => { api('/publico/convocatoria').then(setC).catch((x) => setError(x.message)); }, []);
  const p = c?.programas.find((x) => x.clave === clave);
  if (!p) return error || c ? <Error texto={error || 'Ese programa no existe.'} /> : <p className="nota">Cargando…</p>;
  const suyas = c.convocatorias.filter((x) => x.programa === clave), vigente = (x) => x.recepcion.abierta || (x.estado === 'publicada' && x.inicio > c.hoy), vigentes = suyas.filter(vigente), anteriores = suyas.filter((x) => !vigente(x));
  const Lista = ({ filas }) => filas.map((x) => (
    <article className={`tarjeta con-borde ${clave}`} key={x.id}>
      <div className="fila entre"><h3><Link to={`/convocatorias/${x.id}`}>{x.nombre}</Link></h3><Situacion c={x} /></div>
      <p>Recepción del {fecha(x.inicio)} al {fecha(x.cierre)}.</p>
      <div className="fila"><Link className="btn fantasma chico" to={`/convocatorias/${x.id}`}>Ver convocatoria</Link>{x.recepcion.abierta && <Link className="btn chico" to={`/solicitud-en-linea?convocatoria=${x.id}`}>Llenar mi solicitud</Link>}</div>
    </article>));
  return (
    <section>
      <p><Link to="/">← Programas</Link></p>
      <Programa clave={clave} nombre={p.nombre}><p>{p.semblanza}</p></Programa>
      <h2>Convocatorias vigentes</h2>{vigentes.length ? <Lista filas={vigentes} /> : <p className="tarjeta nota">Por ahora no hay una convocatoria abierta de este programa.</p>}
      {anteriores.length > 0 && <><h2>Convocatorias anteriores</h2><Lista filas={anteriores} /></>}
    </section>
  );
}

// Una convocatoria publicada: fechas, documentos descargables, conceptos y requisitos.
export default function Convocatoria() {
  const { id } = useParams(), [c, setC] = useState(null), [error, setError] = useState('');
  useEffect(() => { setC(null); api(`/publico/convocatorias/${id}`).then(setC).catch((x) => setError(x.message)); }, [id]);
  if (!c) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  return (
    <section>
      <p><Link to={`/programas/${c.programa}`}>← {c.programa_nombre}</Link></p>
      <Programa clave={c.programa} nombre={c.programa_nombre} />
      <div className="fila entre"><h1>{c.nombre}</h1><Situacion c={c} /></div>
      <div className={`tarjeta con-borde ${c.programa}`}>
        <p>{c.semblanza}</p>
        <dl className="datos"><div><dt>Inicio de recepción</dt><dd>{fecha(c.inicio)}</dd></div><div><dt>Cierre de recepción</dt><dd>{fecha(c.cierre)}</dd></div>{c.publicada_en && <div><dt>Publicada</dt><dd>{fecha(c.publicada_en)}</dd></div>}</dl>
        {c.recepcion.abierta ? <Link className="btn" to={`/solicitud-en-linea?convocatoria=${c.id}`}>Llenar mi solicitud</Link> : <p className="aviso">{c.recepcion.motivo}</p>}
      </div>
      <div className="dos">
        <div>
          {c.documentos.length > 0 && <div className="tarjeta"><h2>Documentos de la convocatoria</h2>
            <ul className="avisos">{c.documentos.map((d) => <li key={d.tipo}><span className="gris">{{ convocatoria: 'Convocatoria', reglas: 'Reglas de operación', formatos: 'Formatos' }[d.tipo]}</span><br />{d.archivo ? <Archivo publico id={d.archivo} nombre={d.nombre} /> : d.nombre}</li>)}</ul></div>}
          <div className="tarjeta"><h2>Conceptos de apoyo</h2><ul className="avisos">{c.conceptos.map((k) => <li key={k.id}>{k.nombre}</li>)}</ul></div>
          {c.erratas.length > 0 && <div className="tarjeta"><h2>Fe de erratas</h2>
            <ul className="avisos">{c.erratas.map((e) => <li key={e.numero}><b>{e.campo}</b>, {fecha(e.fecha)}, oficio {e.oficio}<br />Dice: {valorErrata(e.dice)}<br />Debe decir: <b>{valorErrata(e.debe_decir)}</b><br /><span className="gris">{e.motivo}</span></li>)}</ul></div>}
        </div>
        <div className="tarjeta"><h2>Documentos que se piden</h2><ol className="lista-docs">{c.requisitos.map((r) => <li key={r.numero} value={r.numero % 100}>{r.descripcion}</li>)}</ol></div>
      </div>
    </section>
  );
}
export const valorErrata = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? fecha(v) : v);
