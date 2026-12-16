import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, fecha } from '../api.js';
import { Adjuntar, Archivo, Campo, CORTOS, Error, Estado, Programa } from './comunes.jsx';
import { valorErrata } from './Convocatoria.jsx';

const DOCUMENTOS = [['convocatoria', 'Convocatoria'], ['reglas', 'Reglas de operación'], ['formatos', 'Formatos']];

// Las convocatorias de cada programa. Cada una es independiente: lo que se hace en una no toca a las demás.
export default function Configuracion() {
  const [lista, setLista] = useState(null), [programa, setPrograma] = useState(''), [error, setError] = useState('');
  useEffect(() => { api('/convocatorias').then(setLista).catch((x) => setError(x.message)); }, []);
  if (!lista) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const vista = lista.filter((c) => !programa || c.programa === programa), borradores = vista.filter((c) => c.estado === 'borrador'), vigentes = vista.filter((c) => c.estado !== 'borrador' && c.recepcion.abierta), anteriores = vista.filter((c) => c.estado !== 'borrador' && !c.recepcion.abierta);
  const Tabla = ({ filas }) => (
    <div className="tarjeta sin-relleno"><table className="tabla"><thead><tr><th>Convocatoria</th><th>Programa</th><th>Recepción</th><th className="der">Solicitudes</th><th>Estado</th></tr></thead>
      <tbody>{filas.map((c) => <tr key={c.id}><td><Link to={`/configuracion/${c.id}`}>{c.nombre}</Link></td><td><span className={`etiqueta ${c.programa}`}>{CORTOS[c.programa]}</span></td><td>{fecha(c.inicio)} al {fecha(c.cierre)}</td><td className="der">{c.solicitudes}</td><td><Estado valor={c.estado === 'publicada' && !c.recepcion.abierta ? 'cerrada' : c.estado} /></td></tr>)}</tbody></table></div>);
  return (
    <section>
      <div className="fila entre"><h1>Convocatorias</h1><Link className="btn" to="/configuracion/nueva">Crear convocatoria</Link></div>
      <div className="filtros"><button className={!programa ? 'on' : ''} onClick={() => setPrograma('')}>Todos <b>{lista.length}</b></button>{Object.entries(CORTOS).map(([k, n]) => <button key={k} className={programa === k ? 'on' : ''} onClick={() => setPrograma(k)}>{n} <b>{lista.filter((c) => c.programa === k).length}</b></button>)}</div>
      {borradores.length > 0 && <><h2>Borradores</h2><Tabla filas={borradores} /></>}
      <h2>Vigentes</h2>{vigentes.length ? <Tabla filas={vigentes} /> : <p className="tarjeta nota">No hay convocatorias que reciban solicitudes.</p>}
      {anteriores.length > 0 && <><h2>Anteriores</h2><Tabla filas={anteriores} /></>}
    </section>
  );
}

// Una convocatoria: nueva, en borrador o ya publicada.
export function EditarConvocatoria() {
  const { id } = useParams(), ir = useNavigate(), nueva = id === 'nueva';
  const [c, setC] = useState(null), [f, setF] = useState(null), [programas, setProgramas] = useState([]), [hoy, setHoy] = useState(''), [error, setError] = useState(''), [ok, setOk] = useState(''), [ocupado, setOcupado] = useState(false);
  const recibir = (r) => { setC(r); setF({ programa: r.programa, ejercicio: r.ejercicio, nombre: r.nombre, semblanza: r.semblanza, inicio: r.inicio, cierre: r.cierre, documentos: Object.fromEntries(r.documentos.map((d) => [d.tipo, d])), conceptos: r.conceptos }); };
  useEffect(() => {
    setC(null); setF(null); setError('');
    api('/catalogos').then((x) => { setHoy(x.hoy); setProgramas(x.programas.filter((p) => p.en_mvp)); if (nueva) setF({ programa: '', ejercicio: Number(x.hoy.slice(0, 4)), inicio: x.hoy, cierre: `${x.hoy.slice(0, 4)}-12-31`, documentos: {}, conceptos: [] }); }).catch((x) => setError(x.message));
    if (!nueva) api(`/convocatorias/${id}`).then(recibir).catch((x) => setError(x.message));
  }, [id]);
  if (!f || !hoy) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;

  const arriba = () => window.scrollTo({ top: 0, behavior: 'smooth' }), intentar = async (accion) => { setError(''); setOk(''); setOcupado(true); try { await accion(); } catch (x) { setError(x.message); } finally { setOcupado(false); arriba(); } };
  const pon = (campo) => (e) => setF({ ...f, [campo]: e.target.value }), ponDoc = (tipo, v) => setF((x) => ({ ...x, documentos: { ...x.documentos, [tipo]: { ...x.documentos[tipo], tipo, ...v } } }));
  const plantilla = async (programa, ejercicio) => {   // al elegir el programa se propone el nombre, qué apoya, los conceptos y los documentos vigentes
    setError('');
    try { const p = await api(`/convocatorias/plantilla/${programa}?ejercicio=${ejercicio}`), otro = ejercicio !== Number(hoy.slice(0, 4));
      setF((x) => ({ ...x, programa, ejercicio, nombre: p.nombre, semblanza: p.semblanza, inicio: otro ? `${ejercicio}-01-01` : hoy, cierre: `${ejercicio}-12-31`, documentos: Object.fromEntries(p.documentos.map((d) => [d.tipo, d])), conceptos: p.conceptos.map((k) => ({ ...k, abierto: true })) }));
    } catch (x) { setError(x.message); }
  };
  const cuerpo = () => ({ ...f, documentos: Object.values(f.documentos), ...(nueva && { cerrados: f.conceptos.filter((k) => !k.abierto).map((k) => k.clave) }) });
  const guardar = () => api(nueva ? '/convocatorias' : `/convocatorias/${c.id}`, { metodo: nueva ? 'POST' : 'PUT', cuerpo: cuerpo() });
  const borrador = (e) => { e.preventDefault(); intentar(async () => { const r = await guardar(); if (nueva) ir(`/configuracion/${r.id}`, { replace: true }); else { recibir(r); setOk('Borrador guardado.'); } }); };
  const publicar = () => intentar(async () => {
    const r = await guardar();   // primero se guarda lo capturado; si falta algo para publicar, queda el borrador
    try { const p = await api(`/convocatorias/${r.id}/publicar`, { metodo: 'POST' }); if (nueva) ir(`/configuracion/${r.id}`, { replace: true }); else recibir(p); setOk('La convocatoria quedó publicada.'); }
    catch (x) { if (nueva) ir(`/configuracion/${r.id}`, { replace: true }); else recibir(r); throw x; }
  });
  const nombrePrograma = programas.find((p) => p.clave === f.programa)?.nombre;

  if (c && c.estado !== 'borrador') return <Publicada {...{ c, recibir, error, ok, intentar, setOk, hoy, ocupado }} />;
  return (
    <form onSubmit={borrador}>
      <p><Link to="/configuracion">← Convocatorias</Link></p>
      {f.programa && <Programa clave={f.programa} nombre={nombrePrograma} />}
      <h1>{nueva ? 'Nueva convocatoria' : c.nombre}</h1>
      <Error texto={error} />{ok && <p className="aviso ok" role="status">{ok}</p>}
      {nueva && <div className="tarjeta elegir"><h2 id="programa-c">Programa</h2>
        <div role="radiogroup" aria-labelledby="programa-c">{programas.map((p) => <label key={p.clave} className={`opcion ${p.clave} ${f.programa === p.clave ? 'elegida' : ''}`}><input type="radio" name="programa" checked={f.programa === p.clave} onChange={() => plantilla(p.clave, f.ejercicio)} /><span><b>{p.nombre}</b></span></label>)}</div></div>}
      {f.programa && <>
        <div className="tarjeta"><h2>Datos de la convocatoria</h2>
          <div className="rejilla">
            <Campo etiqueta="Ejercicio">{nueva ? <select value={f.ejercicio} onChange={(e) => plantilla(f.programa, Number(e.target.value))}>{[0, 1].map((n) => Number(hoy.slice(0, 4)) + n).map((a) => <option key={a}>{a}</option>)}</select> : <input readOnly value={f.ejercicio} />}</Campo>
            <Campo etiqueta="Título" ancho="doble"><input value={f.nombre} onChange={pon('nombre')} required /></Campo>
            <Campo etiqueta="Inicio de recepción"><input type="date" min={hoy} max={`${f.ejercicio}-12-31`} value={f.inicio} onChange={pon('inicio')} required /></Campo>
            <Campo etiqueta="Cierre de recepción"><input type="date" min={f.inicio > hoy ? f.inicio : hoy} max={`${f.ejercicio}-12-31`} value={f.cierre} onChange={pon('cierre')} required /></Campo>
          </div>
          <Campo etiqueta="Semblanza"><textarea rows="3" value={f.semblanza} onChange={pon('semblanza')} required /></Campo>
        </div>
        <div className="tarjeta"><h2>Documentos</h2>
          {DOCUMENTOS.map(([tipo, texto]) => { const d = f.documentos[tipo]; return (
            <div className="documento-c" key={tipo}>
              <Campo etiqueta={`${texto}: nombre`} ancho="crece"><input value={d?.nombre || ''} onChange={(e) => ponDoc(tipo, { nombre: e.target.value })} /></Campo>
              <div className="doc-archivo">{d?.archivo ? <Archivo publico id={d.archivo} texto="Ver archivo" /> : <span className="gris">Sin archivo</span>}<Adjuntar ruta="/archivos" para={texto} texto={d?.archivo ? 'Cambiar' : 'Adjuntar'} alSubir={(a) => ponDoc(tipo, { archivo: a.id, ...(!d?.nombre && { nombre: a.nombre }) })} /></div>
            </div>); })}
        </div>
        {f.conceptos.length > 1 && <div className="tarjeta"><h2>Conceptos que se abren</h2>{f.conceptos.map((k) => <label className="marca-linea" key={k.clave}><input type="checkbox" checked={k.abierto} onChange={(e) => setF({ ...f, conceptos: f.conceptos.map((x) => (x.clave === k.clave ? { ...x, abierto: e.target.checked } : x)) })} /> {k.nombre}</label>)}</div>}
        <div className="fila fin">
          {!nueva && <button type="button" className="btn fantasma" disabled={ocupado} onClick={() => window.confirm('¿Eliminar este borrador?') && intentar(async () => { await api(`/convocatorias/${c.id}`, { metodo: 'DELETE' }); ir('/configuracion'); })}>Eliminar borrador</button>}
          <button className="btn fantasma" disabled={ocupado}>Guardar borrador</button><button type="button" className="btn" disabled={ocupado} onClick={publicar}>Publicar convocatoria</button>
        </div></>}
    </form>
  );
}

// Publicada ya no se modifica: se consulta, se corrige con fe de erratas o se cierra su recepción.
const CAMPOS = [['nombre', 'Título'], ['semblanza', 'Semblanza'], ['cierre', 'Fecha de cierre'], ...DOCUMENTOS.map(([k, t]) => [`doc_${k}`, t])];
function Publicada({ c, recibir, error, ok, intentar, setOk, hoy, ocupado }) {
  const [abierto, setAbierto] = useState(''), [e, setE] = useState({ campo: 'cierre', debe_decir: '', motivo: '', oficio: '' }), [motivo, setMotivo] = useState(''), esDoc = e.campo.startsWith('doc_');
  const pon = (campo) => (x) => setE({ ...e, [campo]: x.target.value });
  const errata = (x) => { x.preventDefault(); intentar(async () => { recibir(await api(`/convocatorias/${c.id}/erratas`, { metodo: 'POST', cuerpo: e })); setAbierto(''); setE({ campo: 'cierre', debe_decir: '', motivo: '', oficio: '' }); setOk('La fe de erratas quedó publicada.'); }); };
  const cerrar = (x) => { x.preventDefault(); intentar(async () => { recibir(await api(`/convocatorias/${c.id}/cerrar`, { metodo: 'POST', cuerpo: { motivo } })); setAbierto(''); setOk('La recepción quedó cerrada.'); }); };
  return (
    <section>
      <p><Link to="/configuracion">← Convocatorias</Link></p>
      <Programa clave={c.programa} nombre={c.programa_nombre} />
      <div className="fila entre"><h1>{c.nombre}</h1><Estado valor={c.recepcion.abierta ? 'publicada' : 'cerrada'} /></div>
      <Error texto={error} />{ok && <p className="aviso ok" role="status">{ok}</p>}
      <div className={`tarjeta con-borde ${c.programa}`}>
        <p>{c.semblanza}</p>
        <dl className="datos"><div><dt>Ejercicio</dt><dd>{c.ejercicio}</dd></div><div><dt>Inicio de recepción</dt><dd>{fecha(c.inicio)}</dd></div><div><dt>Cierre de recepción</dt><dd>{fecha(c.cierre)}</dd></div><div><dt>Publicada</dt><dd>{fecha(c.publicada_en)}</dd></div>{c.cerrada_en && <div><dt>Recepción cerrada</dt><dd>{fecha(c.cerrada_en)}: {c.motivo_cierre}</dd></div>}</dl>
        <h3>Documentos</h3><ul className="avisos">{DOCUMENTOS.map(([tipo, texto]) => { const d = c.documentos.find((x) => x.tipo === tipo); return d && <li key={tipo}><span className="gris">{texto}</span><br />{d.archivo ? <Archivo publico id={d.archivo} nombre={d.nombre} /> : d.nombre}</li>; })}</ul>
        <h3>Conceptos que se abren</h3><ul className="avisos">{c.conceptos.filter((k) => k.abierto).map((k) => <li key={k.id}>{k.nombre}</li>)}</ul>
        <div className="fila fin"><Link className="btn fantasma" to={`/convocatorias/${c.id}`}>Ver como público</Link>
          {c.estado === 'publicada' && <button className="btn fantasma" onClick={() => setAbierto(abierto === 'errata' ? '' : 'errata')}>Registrar fe de erratas</button>}{c.recepcion.abierta && <button className="btn" onClick={() => setAbierto(abierto === 'cerrar' ? '' : 'cerrar')}>Cerrar la recepción</button>}</div>
        {abierto === 'errata' && <form className="panel-apoyo" onSubmit={errata}><h3>Fe de erratas</h3>
          <div className="rejilla"><Campo etiqueta="Dato que se corrige"><select value={e.campo} onChange={(x) => setE({ ...e, campo: x.target.value, debe_decir: '', archivo: null, archivo_nombre: '' })}>{CAMPOS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Campo>
            <Campo etiqueta="Dice" ancho="doble"><input readOnly value={esDoc ? c.documentos.find((d) => `doc_${d.tipo}` === e.campo)?.nombre || 'Sin documento' : valorErrata(c[e.campo])} /></Campo>
            <Campo etiqueta={esDoc ? 'Nombre del documento corregido' : 'Debe decir'} ancho="doble"><input type={e.campo === 'cierre' ? 'date' : 'text'} min={hoy} max={`${c.ejercicio}-12-31`} value={e.debe_decir} onChange={pon('debe_decir')} required={!esDoc} /></Campo>
            {esDoc && <div className="doc-archivo"><span>{e.archivo_nombre || 'Sin archivo'}</span><Adjuntar ruta="/archivos" alSubir={(a) => setE((x) => ({ ...x, archivo: a.id, archivo_nombre: a.nombre }))} /></div>}
            <Campo etiqueta="Motivo" ancho="doble"><input value={e.motivo} onChange={pon('motivo')} required /></Campo><Campo etiqueta="Número de oficio"><input value={e.oficio} onChange={pon('oficio')} required /></Campo></div>
          <div className="fila fin"><button className="btn" disabled={ocupado}>Publicar fe de erratas</button></div></form>}
        {abierto === 'cerrar' && <form className="panel-apoyo" onSubmit={cerrar}><h3>Cerrar la recepción</h3><Campo etiqueta="Motivo"><input value={motivo} onChange={(x) => setMotivo(x.target.value)} required /></Campo>
          <div className="fila fin"><button className="btn" disabled={ocupado}>Confirmar el cierre</button></div></form>}
      </div>
      {c.erratas.length > 0 && <div className="tarjeta"><h2>Fe de erratas</h2>
        <table className="tabla"><thead><tr><th>Fecha</th><th>Dato</th><th>Dice</th><th>Debe decir</th><th>Motivo</th><th>Oficio</th><th>Registró</th></tr></thead>
          <tbody>{c.erratas.map((x) => <tr key={x.numero}><td>{fecha(x.fecha)}</td><td>{x.campo}</td><td>{valorErrata(x.dice)}</td><td>{valorErrata(x.debe_decir)}</td><td>{x.motivo}</td><td>{x.oficio}</td><td>{x.usuario}</td></tr>)}</tbody></table></div>}
      <div className="tarjeta"><h2>Documentos que se piden</h2><ol className="lista-docs">{c.requisitos.map((r) => <li key={r.id} value={r.numero % 100}>{r.descripcion}</li>)}</ol></div>
    </section>
  );
}
