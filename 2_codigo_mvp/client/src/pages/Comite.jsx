import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, cantidad, fecha, pesos } from '../api.js';
import { Campo, Error, Estado } from './comunes.jsx';

// Del listado preliminar a los resultados publicados: el comité sesiona, vota y reparte el presupuesto de cada programa.
export default function Comite({ usuario }) {
  const [d, setD] = useState(null), [clave, setClave] = useState(''), [pres, setPres] = useState(''), [error, setError] = useState('');
  const cargar = (c, p, monto) => api('/comite?' + new URLSearchParams({ ...(c && { convocatoria: c }), ...(p && monto && { [p]: monto }) }))
    .then((r) => { setD(r); if (!p) setClave((r.programas.find((x) => x.sesiones.some((s) => s.estado === 'convocada')) || r.programas.find((x) => x.recibidas) || r.programas[0]).clave); return true; }).catch((x) => setError(x.message));
  useEffect(() => { cargar(); }, []);
  if (!d || !clave) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const p = d.programas.find((x) => x.clave === clave), ejecutora = usuario.perfil === 'ejecutora', cid = d.convocatoria.id;
  const hacer = async (ruta, cuerpo = {}) => {
    setError('');
    try { await api(ruta, { metodo: 'POST', cuerpo: { ...cuerpo, convocatoria: cid } }); setPres(''); await cargar(cid, clave, ''); } catch (x) { setError(x.message); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  };
  const abierta = p.sesiones.find((s) => s.estado === 'convocada' || (s.estado === 'celebrada' && !s.publicada)), pasadas = p.sesiones.filter((s) => s !== abierta);
  const listo = p.listado?.vigente, bloqueado = p.comite.alCierre && p.recepcion_abierta;
  const paso = abierta?.estado === 'celebrada' ? 3 : abierta ? 2 : listo ? 1 : p.recibidas || !pasadas.length ? 0 : 4;
  return (
    <section>
      <div className="fila entre"><h1>Comité</h1>
        <label className="campo en-linea"><span>Ejercicio</span><select value={cid} onChange={(e) => { setPres(''); setError(''); cargar(e.target.value, clave, ''); }}>{d.convocatorias.map((c) => <option key={c.id} value={c.id}>{c.ejercicio}</option>)}</select></label></div>
      <div className="filtros">{d.programas.map((x) => <button key={x.clave} className={x.clave === clave ? 'on' : ''} onClick={() => { setClave(x.clave); setPres(''); setError(''); }}>{x.nombre}</button>)}</div>
      <Error texto={error} />
      <div className="tarjeta">
        <p className="sub">{p.comite.nombre}</p>
        <ol className="tramos-apoyo cuatro" aria-label="Avance">{['Listado preliminar', 'Convocar la sesión', 'Sesionar', 'Publicar resultados'].map((t, i) => <li key={t} className={i < paso ? 'hecho' : i === paso ? 'actual' : ''}>{t}</li>)}</ol>
        {!abierta && (p.recibidas === 0 ? <p className="nota">No hay expedientes por resolver.</p> : <>
          <dl className="datos cifras">
            <div><dt>Por resolver</dt><dd>{p.recibidas}</dd></div><div><dt>Sin dictamen</dt><dd>{p.sinDictamen}</dd></div><div><dt>Factibles</dt><dd>{p.preliminar.factibles.length}</dd></div><div><dt>No factibles</dt><dd>{p.preliminar.no_factibles.length}</dd></div>
          </dl>
          <Listado {...p.preliminar} programa={p.clave} />
          {bloqueado ? <p className="aviso">El listado se emite cuando cierre la recepción, el {fecha(d.convocatoria.cierre)}.</p>
            : p.sinDictamen > 0 ? <p className="aviso">Faltan dictámenes en {p.sinDictamen} {p.sinDictamen === 1 ? 'solicitud' : 'solicitudes'}.</p>
            : listo ? <p className="aviso ok">Listado emitido el {fecha(p.listado.fecha)}.</p>
            : <div className="fila fin"><button className="btn" onClick={() => hacer(`/comite/${p.clave}/listado`)}>Emitir el listado preliminar</button></div>}
          {listo && ejecutora && <Convocar key={p.clave} p={p} orden={d.orden_dia} hacer={hacer} />}
        </>)}
        {abierta?.estado === 'convocada' && <Sesion key={abierta.id} {...{ s: abierta, p, hoy: d.hoy, pres, setPres, generar: () => cargar(cid, clave, pres), hacer, ejecutora }} />}
        {abierta?.estado === 'celebrada' && <>
          <h2>Listas aprobadas en la sesión {abierta.numero}</h2>
          <Listas s={abierta} programa={p.clave} />
          <div className="fila fin"><Link className="btn fantasma" to={`/comite/sesiones/${abierta.id}`}>Ver el acta</Link>{ejecutora && <button className="btn" onClick={() => hacer(`/comite/sesiones/${abierta.id}/publicar`)}>Publicar resultados</button>}</div>
        </>}
      </div>
      {p.liberado && <Reasignar key={p.clave} l={p.liberado} programa={p.clave} ejecutora={ejecutora} hacer={hacer} />}
      {pasadas.length > 0 && <div className="tarjeta"><h2>Sesiones anteriores</h2>
        <table className="tabla"><thead><tr><th>Sesión</th><th>Fecha</th><th>Acuerdo</th><th className="der">Presupuesto</th><th className="der">Beneficiarias</th><th className="der">Espera</th><th className="der">No factibles</th><th /></tr></thead>
          <tbody>{pasadas.map((s) => <tr key={s.id}><td>{s.numero} · {s.tipo}</td><td>{fecha(s.fecha)}</td><td>{s.estado === 'no_aprobada' ? 'No aprobada' : s.acuerdo}</td><td className="der">{s.presupuesto ? pesos(s.presupuesto) : '—'}</td><td className="der">{s.beneficiarias.length}</td><td className="der">{s.espera.length}</td><td className="der">{s.no_factibles.length}</td>
            <td className="der"><Link to={`/comite/sesiones/${s.id}`}>Ver el acta</Link></td></tr>)}</tbody></table></div>}
    </section>
  );
}

const Vacia = ({ n }) => <tr><td colSpan={n} className="gris">Ninguna</td></tr>;
function Listado({ factibles, no_factibles, programa }) {
  return (<>
    <h3>Solicitudes factibles</h3>
    <table className="tabla"><thead><tr><th>Folio</th><th>Municipio</th><th>Concepto</th><th className="der">Puntos</th><th className="der">Factible</th><th className="der">Apoyo</th></tr></thead>
      <tbody>{factibles.length === 0 ? <Vacia n={6} /> : factibles.map((f) => <tr key={f.clave}><td className="mono">{f.folio}</td><td>{f.municipio}</td><td>{f.concepto}</td><td className="der">{f.puntos ?? '—'}</td><td className="der">{cantidad(f.superficie, programa)}</td><td className="der">{pesos(f.monto)}</td></tr>)}</tbody></table>
    {no_factibles.length > 0 && <><h3>Solicitudes no factibles</h3>
      <table className="tabla"><thead><tr><th>Folio</th><th>Municipio</th><th>Motivo</th></tr></thead><tbody>{no_factibles.map((f) => <tr key={f.clave}><td className="mono">{f.folio}</td><td>{f.municipio}</td><td>{f.motivo}</td></tr>)}</tbody></table></>}
  </>);
}

function Convocar({ p, orden, hacer }) {
  const [f, setF] = useState({ tipo: 'ordinaria', fecha: p.minimas.ordinaria, hora: '11:00', lugar: '', orden: orden.join('\n') });
  const pon = (campo) => (e) => setF({ ...f, [campo]: e.target.value });
  return (
    <form className="panel-apoyo" onSubmit={(e) => { e.preventDefault(); hacer(`/comite/${p.clave}/sesiones`, { ...f, orden_dia: f.orden.split('\n') }); }}>
      <h3>Convocar la sesión</h3>
      <div className="rejilla">
        <Campo etiqueta="Tipo de sesión"><select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value, fecha: p.minimas[e.target.value] })}><option value="ordinaria">Ordinaria</option><option value="extraordinaria">Extraordinaria</option></select></Campo>
        <Campo etiqueta="Fecha" ayuda={`A partir del ${fecha(p.minimas[f.tipo])}.`}><input type="date" min={p.minimas[f.tipo]} value={f.fecha} onChange={pon('fecha')} required /></Campo>
        <Campo etiqueta="Hora"><input type="time" value={f.hora} onChange={pon('hora')} required /></Campo>
        <Campo etiqueta="Lugar o plataforma"><input value={f.lugar} onChange={pon('lugar')} required /></Campo>
      </div>
      <Campo etiqueta="Orden del día"><textarea rows="5" value={f.orden} onChange={pon('orden')} required /></Campo>
      <div className="fila fin"><button className="btn">Convocar</button></div>
    </form>);
}

function Sesion({ s, p, hoy, pres, setPres, generar, hacer, ejecutora }) {
  const c = s.comite, [asisten, setAsisten] = useState(new Set()), [f, setF] = useState({ total: '', presentes: '', favor: '', contra: '0', calidad: false, acuerdo: '' }), [generado, setGenerado] = useState('');
  const pon = (campo) => (e) => setF({ ...f, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const marcar = (k) => { const n = new Set(asisten); if (n.has(k)) n.delete(k); else n.add(k); setAsisten(n); };
  const empate = Number(f.favor) > 0 && Number(f.favor) === Number(f.contra), sim = pres && generado === pres && p.simulada;   // si cambia el monto, hay que generar de nuevo
  return (<>
    <h2>Sesión {s.tipo} {s.numero}: {fecha(s.fecha, true)}, {s.hora}</h2>
    <p className="sub">{s.lugar}</p>
    <ol className="lista-docs">{s.orden_dia.map((x) => <li key={x}>{x}</li>)}</ol>
    {hoy < s.fecha || !ejecutora ? <Listado {...s.listado} programa={p.clave} /> : <>
      <h3>Asistentes</h3>
      <div className="asistentes">{[...c.integrantes, ...c.invitados].map(([k, n]) => <label className="marca-linea" key={k}><input type="checkbox" checked={asisten.has(k)} onChange={() => marcar(k)} /> {n}</label>)}</div>
      {c.vocalesPorNumero && <div className="rejilla"><Campo etiqueta="Vocales del comité"><input type="number" min="0" value={f.total} onChange={pon('total')} /></Campo><Campo etiqueta="Vocales presentes"><input type="number" min="0" value={f.presentes} onChange={pon('presentes')} /></Campo></div>}
      <h3>Asignación según el presupuesto</h3>
      <div className="fila"><Campo etiqueta="Presupuesto disponible (pesos)"><input type="number" min="0" step="1000" value={pres} onChange={(e) => setPres(e.target.value)} /></Campo>
        <button type="button" className="btn fantasma al-campo" disabled={!(pres > 0)} onClick={async () => { if (await generar()) setGenerado(pres); }}>Generar las listas</button></div>
      {sim ? <><table className="tabla">
        <thead><tr><th>Orden</th><th>Folio</th><th>Municipio</th><th className="der">Puntos</th><th>Recibida</th><th className="der">Factible</th><th className="der">Apoyo</th><th>Lista</th></tr></thead>
        <tbody>{sim.lista.map((x) => <tr key={x.clave}><td>{x.orden}</td><td className="mono">{x.folio}</td><td>{x.municipio}</td><td className="der">{x.puntos ?? '—'}</td><td>{fecha(x.fecha_recepcion)}</td><td className="der">{cantidad(x.superficie, p.clave)}</td><td className="der">{pesos(x.monto)}</td><td><Estado valor={x.lista} /></td></tr>)}</tbody>
        <tfoot><tr><td colSpan={6}>Asignado</td><td className="der"><b>{pesos(sim.asignado)}</b></td><td /></tr><tr><td colSpan={6}>Sin asignar</td><td className="der">{pesos(sim.disponible)}</td><td /></tr></tfoot></table>
        {s.listado.no_factibles.length > 0 && <p className="nota">No factibles: {s.listado.no_factibles.map((x) => x.folio).join(', ')}.</p>}</>
        : <Listado {...s.listado} programa={p.clave} />}
      <h3>Votación y acuerdo</h3>
      <div className="rejilla"><Campo etiqueta="Votos a favor"><input type="number" min="0" value={f.favor} onChange={pon('favor')} /></Campo><Campo etiqueta="Votos en contra"><input type="number" min="0" value={f.contra} onChange={pon('contra')} /></Campo>
        <Campo etiqueta="Número de acuerdo"><input value={f.acuerdo} onChange={pon('acuerdo')} placeholder={`${p.comite.sigla}-01/${s.ejercicio}`} /></Campo></div>
      {empate && <label className="marca-linea"><input type="checkbox" checked={f.calidad} onChange={pon('calidad')} /> El voto de calidad de la Presidencia es a favor</label>}
      <div className="fila fin"><button className="btn" disabled={!asisten.size || f.favor === '' || (pres && !sim)} onClick={() => hacer(`/comite/sesiones/${s.id}/celebrar`, { asistentes: [...asisten], vocales: { total: f.total, presentes: f.presentes }, votos: { favor: f.favor, contra: f.contra, calidad: f.calidad }, presupuesto: pres, acuerdo: f.acuerdo })}>Registrar la sesión</button></div>
    </>}
  </>);
}

const TablaLista = ({ filas, programa }) => (
  <table className="tabla"><thead><tr><th>Orden</th><th>Folio</th><th>Solicitante</th><th>Municipio</th><th className="der">Puntos</th><th className="der">Factible</th><th className="der">Apoyo</th></tr></thead>
    <tbody>{filas.length === 0 ? <Vacia n={7} /> : filas.map((f) => <tr key={f.clave}><td>{f.orden}</td><td className="mono">{f.folio}</td><td>{f.persona}</td><td>{f.municipio}</td><td className="der">{f.puntos ?? '—'}</td><td className="der">{cantidad(f.superficie, programa)}</td><td className="der">{pesos(f.monto)}</td></tr>)}</tbody></table>);
function Listas({ s, programa }) {
  return (<>
    <h3>Beneficiarias ({s.beneficiarias.length}), {pesos(s.asignado)}</h3><TablaLista filas={s.beneficiarias} programa={programa} />
    <h3>Lista de espera ({s.espera.length}), {pesos(s.en_espera)}</h3><TablaLista filas={s.espera} programa={programa} />
    <h3>Rechazadas por no ser factibles ({s.no_factibles.length})</h3>
    <table className="tabla"><thead><tr><th>Folio</th><th>Solicitante</th><th>Municipio</th><th>Motivo</th></tr></thead><tbody>{s.no_factibles.length === 0 ? <Vacia n={4} /> : s.no_factibles.map((f) => <tr key={f.clave}><td className="mono">{f.folio}</td><td>{f.persona}</td><td>{f.municipio}</td><td>{f.motivo}</td></tr>)}</tbody></table>
  </>);
}

function Reasignar({ l, programa, ejecutora, hacer }) {
  const [acuerdo, setAcuerdo] = useState('');
  if (!l.siguiente) return null;
  return (
    <div className="tarjeta"><h2>Reasignar presupuesto liberado</h2>
      <p>Hay <b>{pesos(l.disponible)}</b> disponibles y sigue en la lista de espera el folio <b className="mono">{l.siguiente.folio}</b>, con {pesos(l.siguiente.monto)}.</p>
      {ejecutora && l.siguiente.monto <= l.disponible && <div className="fila"><Campo etiqueta="Acuerdo del comité que autoriza"><input value={acuerdo} onChange={(e) => setAcuerdo(e.target.value)} /></Campo>
        <button className="btn al-campo" disabled={!acuerdo.trim()} onClick={() => hacer(`/comite/${programa}/reasignar`, { acuerdo })}>Reasignar al siguiente</button></div>}
    </div>);
}

// Acta de la sesión, lista para imprimir y firmar.
export function Acta() {
  const { id } = useParams(), [s, setS] = useState(null), [error, setError] = useState('');
  useEffect(() => { api(`/comite/sesiones/${id}`).then(setS).catch((x) => setError(x.message)); }, [id]);
  if (!s) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const presentes = [...s.comite.integrantes, ...s.comite.invitados].filter(([k]) => s.asistentes?.includes(k));
  return (<>
    <div className="fila entre no-imprimir"><Link to="/comite">← Comité</Link><button className="btn" onClick={() => window.print()}>Imprimir</button></div>
    <article className="tarjeta acta">
      <h1>Acta de la sesión {s.tipo} {s.numero}</h1>
      <p className="sub">{s.comite.nombre}, ejercicio {s.ejercicio}</p>
      <dl className="datos"><div><dt>Fecha y hora</dt><dd>{fecha(s.fecha, true)}, {s.hora}</dd></div><div><dt>Lugar</dt><dd>{s.lugar}</dd></div>
        {s.quorum && <div><dt>Quórum</dt><dd>{s.quorum.presentes} de {s.quorum.total} integrantes</dd></div>}
        {s.votos && <div><dt>Votación</dt><dd>{s.votos.favor} a favor, {s.votos.contra} en contra{s.votos.calidad ? ', con voto de calidad' : ''}</dd></div>}
        {s.acuerdo && <div><dt>Acuerdo</dt><dd>{s.acuerdo}</dd></div>}{s.presupuesto && <div><dt>Presupuesto</dt><dd>{pesos(s.presupuesto)}</dd></div>}</dl>
      <h3>Orden del día</h3><ol className="lista-docs">{s.orden_dia.map((x) => <li key={x}>{x}</li>)}</ol>
      {s.estado === 'celebrada' && <Listas s={s} programa={s.programa} />}
      {s.estado === 'no_aprobada' && <p className="aviso">El comité no aprobó las listas.</p>}
      {presentes.length > 0 && <><h3>Asistentes</h3><div className="firmas">{presentes.map(([k, n]) => <div key={k}>{n}</div>)}</div></>}
    </article>
  </>);
}
