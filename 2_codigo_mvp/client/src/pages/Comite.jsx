import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, cantidad, fecha, pesos } from '../api.js';
import { Adjuntar, Archivo, Campo, CORTOS, Error, Estado, Programa } from './comunes.jsx';

// Del listado preliminar a los resultados publicados. Cada convocatoria tiene su propio comité, sus sesiones y su presupuesto.
export default function Comite({ usuario }) {
  const [d, setD] = useState(null), [pres, setPres] = useState(''), [error, setError] = useState('');
  const cargar = (c, monto) => api('/comite?' + new URLSearchParams({ ...(c && { convocatoria: c }), ...(monto && { presupuesto: monto }) })).then((r) => { setD(r); return true; }).catch((x) => setError(x.message));
  useEffect(() => { cargar(); }, []);
  if (!d) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const c = d.convocatoria, ejecutora = usuario.perfil === 'ejecutora', elegir = (id) => { setPres(''); setError(''); cargar(id); };
  const hacer = async (ruta, cuerpo = {}) => { setError(''); try { await api(ruta, { metodo: 'POST', cuerpo }); setPres(''); await cargar(c.id); } catch (x) { setError(x.message); window.scrollTo({ top: 0, behavior: 'smooth' }); } };
  const abierta = d.sesiones.find((s) => s.estado === 'convocada' || (s.estado === 'celebrada' && !s.publicada)), pasadas = d.sesiones.filter((s) => s !== abierta), suyas = d.convocatorias.filter((x) => x.programa === c.programa);
  const listo = d.listado?.vigente, bloqueado = d.comite.alCierre && c.recepcion.abierta, hayListas = d.recibidas > d.sinDictamen;
  const paso = abierta?.estado === 'celebrada' ? 3 : abierta ? 2 : listo ? 1 : d.recibidas || !pasadas.length ? 0 : 4;
  return (
    <section>
      <div className="fila entre"><h1>Comité</h1>
        <label className="campo en-linea"><span>Convocatoria</span><select value={c.id} onChange={(e) => elegir(e.target.value)}>{suyas.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label></div>
      <div className="filtros">{Object.entries(CORTOS).map(([k, n]) => { const l = d.convocatorias.filter((x) => x.programa === k); return <button key={k} className={c.programa === k ? 'on' : ''} onClick={() => elegir((l.find((x) => x.por_resolver) || l[0]).id)}>{n} <b>{l.reduce((t, x) => t + x.por_resolver, 0)}</b></button>; })}</div>
      <Programa clave={c.programa} nombre={c.programa_nombre}><p>{c.nombre}</p></Programa>
      <Error texto={error} />
      <div className="tarjeta">
        <p className="sub">{d.comite.nombre}</p>
        <ol className="tramos-apoyo cuatro" aria-label="Avance">{['Listado preliminar', 'Convocar la sesión', 'Sesionar', 'Publicar resultados'].map((t, i) => <li key={t} className={i < paso ? 'hecho' : i === paso ? 'actual' : ''}>{t}</li>)}</ol>
        {!abierta && (d.recibidas === 0 ? <p className="nota">No hay expedientes por resolver.</p> : <>
          <dl className="datos cifras">
            <div><dt>Por resolver</dt><dd>{d.recibidas}</dd></div><div><dt>Sin dictamen</dt><dd>{d.sinDictamen}</dd></div><div><dt>Factibles</dt><dd>{d.preliminar.factibles.length}</dd></div><div><dt>No factibles</dt><dd>{d.preliminar.no_factibles.length}</dd></div>
          </dl>
          <Listado {...d.preliminar} razones={d.razones} programa={c.programa} />
          {d.pendientes.length > 0 && <><h3>Sin dictamen</h3><table className="tabla"><thead><tr><th>Folio</th><th>Concepto</th><th>Dictamen técnico</th><th>Dictamen jurídico</th></tr></thead><tbody>{d.pendientes.map((x) => <tr key={x.folio + x.concepto}><td className="mono">{x.folio}</td><td>{x.concepto}</td><td>{x.tecnico ? 'Emitido' : 'Pendiente'}</td><td>{x.juridico ? 'Emitido' : 'Pendiente'}</td></tr>)}</tbody></table></>}
          {bloqueado ? <div className="aviso fila entre"><span>El listado se emite cuando cierre la recepción, el {fecha(c.cierre)}.</span>{ejecutora && <Link className="btn fantasma chico" to={`/configuracion/${c.id}`}>Cerrar la recepción</Link>}</div>
            : !hayListas ? <p className="aviso">Todavía no hay solicitudes con sus dos dictámenes.</p>
            : listo ? <p className="aviso ok">Listado emitido el {fecha(d.listado.fecha)}.</p>
            : <div className="fila fin"><button className="btn" onClick={() => hacer(`/comite/${c.id}/listado`)}>Emitir el listado preliminar</button></div>}
          {listo && ejecutora && <Convocar key={c.id} d={d} hacer={hacer} />}
        </>)}
        {abierta?.estado === 'convocada' && <Sesion key={abierta.id} {...{ s: abierta, d, pres, setPres, generar: () => cargar(c.id, pres), hacer, ejecutora }} />}
        {abierta?.estado === 'celebrada' && <>
          <h2>Listas aprobadas en la sesión {abierta.numero}</h2>
          <Listas s={abierta} programa={c.programa} />
          <div className="fila fin"><Link className="btn fantasma" to={`/comite/sesiones/${abierta.id}`}>{abierta.acta ? 'Ver el acta' : 'Imprimir y adjuntar el acta'}</Link>{ejecutora && <button className="btn" onClick={() => hacer(`/comite/sesiones/${abierta.id}/publicar`)}>Publicar resultados</button>}</div>
        </>}
      </div>
      {d.liberado && <Reasignar key={`r${c.id}`} l={d.liberado} convocatoria={c.id} ejecutora={ejecutora} hacer={hacer} />}
      {pasadas.length > 0 && <div className="tarjeta"><h2>Sesiones anteriores</h2>
        <table className="tabla"><thead><tr><th>Sesión</th><th>Fecha</th><th>Acuerdo</th><th className="der">Presupuesto</th><th className="der">Beneficiarias</th><th className="der">Espera</th><th className="der">No factibles</th><th /></tr></thead>
          <tbody>{pasadas.map((s) => <tr key={s.id}><td>{s.numero} · {s.tipo}</td><td>{fecha(s.fecha)}</td><td>{s.estado === 'no_aprobada' ? 'No aprobada' : s.acuerdo}</td><td className="der">{s.presupuesto ? pesos(s.presupuesto) : '—'}</td><td className="der">{s.beneficiarias.length}</td><td className="der">{s.espera.length}</td><td className="der">{s.no_factibles.length}</td>
            <td className="der"><Link to={`/comite/sesiones/${s.id}`}>Ver el acta</Link></td></tr>)}</tbody></table></div>}
    </section>
  );
}

const Vacia = ({ n }) => <tr><td colSpan={n} className="gris">Ninguna</td></tr>;
// De mayor a menor puntaje. Los criterios que sumaron puntos se abren en la misma fila.
const Puntos = ({ f, razones }) => (razones?.[f.clave]?.length ? <details className="razones"><summary>{f.puntos}</summary><ul>{razones[f.clave].map((x) => <li key={x}>{x}</li>)}</ul></details> : f.puntos ?? '—');
function Listado({ factibles, no_factibles, razones, programa }) {
  const orden = [...factibles].sort((a, b) => (b.puntos ?? 0) - (a.puntos ?? 0));
  return (<>
    <h3>Solicitudes factibles por prioridad</h3>
    <table className="tabla"><thead><tr><th>Folio</th><th>Municipio</th><th>Concepto</th><th>Puntos</th><th className="der">Factible</th><th className="der">Apoyo</th></tr></thead>
      <tbody>{orden.length === 0 ? <Vacia n={6} /> : orden.map((f) => <tr key={f.clave}><td className="mono">{f.folio}</td><td>{f.municipio}</td><td>{f.concepto}</td><td><Puntos {...{ f, razones }} /></td><td className="der">{cantidad(f.superficie, programa)}</td><td className="der">{f.monto === 0 ? 'Solo planta' : pesos(f.monto)}</td></tr>)}</tbody></table>
    {no_factibles.length > 0 && <><h3>Solicitudes no factibles</h3>
      <table className="tabla"><thead><tr><th>Folio</th><th>Municipio</th><th>Motivo</th></tr></thead><tbody>{no_factibles.map((f) => <tr key={f.clave}><td className="mono">{f.folio}</td><td>{f.municipio}</td><td>{f.motivo}</td></tr>)}</tbody></table></>}
  </>);
}

function Convocar({ d, hacer }) {
  const [f, setF] = useState({ tipo: 'ordinaria', invitacion: d.invitacion.ordinaria, fecha: d.hoy, hora: '11:00', lugar: '', orden: d.orden_dia.join('\n') });
  const pon = (campo) => (e) => setF({ ...f, [campo]: e.target.value });
  return (
    <form className="panel-apoyo" onSubmit={(e) => { e.preventDefault(); hacer(`/comite/${d.convocatoria.id}/sesiones`, { ...f, orden_dia: f.orden.split('\n') }); }}>
      <h3>Convocar la sesión</h3>
      <div className="rejilla">
        <Campo etiqueta="Tipo de sesión"><select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value, invitacion: d.invitacion[e.target.value] })}><option value="ordinaria">Ordinaria</option><option value="extraordinaria">Extraordinaria</option></select></Campo>
        <Campo etiqueta="Fecha en que se envió la invitación"><input type="date" max={d.hoy} value={f.invitacion} onChange={pon('invitacion')} required /></Campo>
        <Campo etiqueta="Fecha de la sesión"><input type="date" min={d.hoy} value={f.fecha} onChange={pon('fecha')} required /></Campo>
        <Campo etiqueta="Hora"><input type="time" value={f.hora} onChange={pon('hora')} required /></Campo>
        <Campo etiqueta="Lugar o plataforma" ancho="doble"><input value={f.lugar} onChange={pon('lugar')} required /></Campo>
      </div>
      <Campo etiqueta="Orden del día"><textarea rows="5" value={f.orden} onChange={pon('orden')} required /></Campo>
      <div className="fila fin"><button className="btn">Convocar</button></div>
    </form>);
}

function Sesion({ s, d, pres, setPres, generar, hacer, ejecutora }) {
  const c = s.comite, programa = d.convocatoria.programa, [asisten, setAsisten] = useState(new Set()), [f, setF] = useState({ total: '', presentes: '', contra: 0, abstencion: 0, calidad: false, acuerdo: '' }), [generado, setGenerado] = useState('');
  const pon = (campo) => (e) => setF({ ...f, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const marcar = (k) => { const n = new Set(asisten); if (n.has(k)) n.delete(k); else n.add(k); setAsisten(n); }, todos = (lista) => { const n = new Set(asisten), ya = lista.every(([k]) => n.has(k)); lista.forEach(([k]) => (ya ? n.delete(k) : n.add(k))); setAsisten(n); };
  // los participantes con voto salen de la asistencia, y ese es el máximo de votos: los que no son en contra ni abstención son a favor
  const total = c.integrantes.length + (c.vocalesPorNumero ? Number(f.total) || 0 : 0), presentes = c.integrantes.filter(([k]) => asisten.has(k)).length + (c.vocalesPorNumero ? Math.min(Number(f.presentes) || 0, Number(f.total) || 0) : 0), minimo = Math.floor(total / 2) + 1;
  const contra = Number(f.contra) || 0, abstencion = Number(f.abstencion) || 0, favor = presentes - contra - abstencion, empate = favor > 0 && favor === contra, sim = pres && generado === pres && d.simulada;   // si cambia el monto, hay que generar de nuevo
  const libre = s.listado.factibles.every((x) => x.monto === 0), Lista = ({ titulo, lista }) => <><div className="fila entre"><h3>{titulo}</h3><button type="button" className="btn fantasma chico" onClick={() => todos(lista)}>{lista.every(([k]) => asisten.has(k)) ? 'Quitar todos' : 'Marcar todos'}</button></div><div className="asistentes">{lista.map(([k, n]) => <label className="marca-linea" key={k}><input type="checkbox" checked={asisten.has(k)} onChange={() => marcar(k)} /> {n}</label>)}</div></>;
  return (<>
    <h2>Sesión {s.tipo} {s.numero}: {fecha(s.fecha, true)}, {s.hora}</h2>
    <p className="sub">{s.lugar}</p>
    <ol className="lista-docs">{s.orden_dia.map((x) => <li key={x}>{x}</li>)}</ol>
    {d.hoy < s.fecha || !ejecutora ? <Listado {...s.listado} razones={d.razones} programa={programa} /> : <>
      {Lista({ titulo: 'Asistentes con derecho a voto', lista: c.integrantes })}
      {c.vocalesPorNumero && <div className="rejilla"><Campo etiqueta="Vocales del comité"><input type="number" min="0" value={f.total} onChange={pon('total')} /></Campo><Campo etiqueta="Vocales presentes"><input type="number" min="0" max={f.total} value={f.presentes} onChange={pon('presentes')} /></Campo></div>}
      {Lista({ titulo: 'Asistentes sin derecho a voto', lista: c.invitados })}
      <p className={presentes >= minimo ? 'aviso ok' : 'aviso'}>Participantes con voto: <b>{presentes}</b> de {total}. {presentes >= minimo ? 'Hay quórum.' : `Se necesitan ${minimo}.`}</p>
      <h3>Asignación según el presupuesto</h3>
      {!libre && <div className="fila"><Campo etiqueta="Presupuesto disponible (pesos)"><input type="number" min="0" step="any" value={pres} onChange={(e) => setPres(e.target.value)} /></Campo>
        <button type="button" className="btn fantasma al-campo" disabled={!(pres > 0)} onClick={async () => { if (await generar()) setGenerado(pres); }}>Generar las listas</button></div>}
      {sim ? <><table className="tabla">
        <thead><tr><th>Orden</th><th>Folio</th><th>Municipio</th><th>Puntos</th><th>Recibida</th><th className="der">Factible</th><th className="der">Apoyo</th><th>Lista</th></tr></thead>
        <tbody>{sim.lista.map((x) => <tr key={x.clave}><td>{x.orden}</td><td className="mono">{x.folio}</td><td>{x.municipio}</td><td><Puntos f={x} razones={d.razones} /></td><td>{fecha(x.fecha_recepcion)}</td><td className="der">{cantidad(x.superficie, programa)}</td><td className="der">{x.monto === 0 ? 'Solo planta' : pesos(x.monto)}</td><td><Estado valor={x.lista} /></td></tr>)}</tbody>
        <tfoot><tr><td colSpan={6}>Asignado</td><td className="der"><b>{pesos(sim.asignado)}</b></td><td /></tr><tr><td colSpan={6}>Sin asignar</td><td className="der">{pesos(sim.disponible)}</td><td /></tr></tfoot></table>
        {s.listado.no_factibles.length > 0 && <p className="nota">No factibles: {s.listado.no_factibles.map((x) => x.folio).join(', ')}.</p>}</>
        : <Listado {...s.listado} razones={d.razones} programa={programa} />}
      <h3>Votación y acuerdo</h3>
      <div className="rejilla"><Campo etiqueta="Votos a favor"><input readOnly value={Math.max(0, favor)} /></Campo><Campo etiqueta="Votos en contra"><input type="number" min="0" max={presentes} value={f.contra} onChange={pon('contra')} /></Campo><Campo etiqueta="Abstenciones"><input type="number" min="0" max={presentes} value={f.abstencion} onChange={pon('abstencion')} /></Campo>
        <Campo etiqueta="Número de acuerdo"><input value={f.acuerdo} onChange={pon('acuerdo')} placeholder={`${d.comite.sigla}-01/${s.ejercicio}`} /></Campo></div>
      {favor < 0 && <p className="error">Los votos no pueden ser más que los {presentes} participantes.</p>}
      {empate && <label className="marca-linea"><input type="checkbox" checked={f.calidad} onChange={pon('calidad')} /> El voto de calidad de la Presidencia es a favor</label>}
      <div className="fila fin"><button className="btn" disabled={!asisten.size || favor < 0 || (!libre && !sim)} onClick={() => hacer(`/comite/sesiones/${s.id}/celebrar`, { asistentes: [...asisten], vocales: { total: f.total, presentes: f.presentes }, votos: { favor, contra, abstencion, calidad: f.calidad }, presupuesto: pres, acuerdo: f.acuerdo })}>Registrar la sesión</button></div>
    </>}
  </>);
}

const TablaLista = ({ filas, programa }) => (
  <table className="tabla"><thead><tr><th>Orden</th><th>Folio</th><th>Solicitante</th><th>Municipio</th><th className="der">Puntos</th><th className="der">Factible</th><th className="der">Apoyo</th></tr></thead>
    <tbody>{filas.length === 0 ? <Vacia n={7} /> : filas.map((f) => <tr key={f.clave}><td>{f.orden}</td><td className="mono">{f.folio}</td><td>{f.persona}</td><td>{f.municipio}</td><td className="der">{f.puntos ?? '—'}</td><td className="der">{cantidad(f.superficie, programa)}</td><td className="der">{f.monto === 0 ? 'Solo planta' : pesos(f.monto)}</td></tr>)}</tbody></table>);
function Listas({ s, programa }) {
  return (<>
    <h3>Beneficiarias ({s.beneficiarias.length}), {pesos(s.asignado)}</h3><TablaLista filas={s.beneficiarias} programa={programa} />
    <h3>Lista de espera ({s.espera.length}), {pesos(s.en_espera)}</h3><TablaLista filas={s.espera} programa={programa} />
    <h3>Rechazadas por no ser factibles ({s.no_factibles.length})</h3>
    <table className="tabla"><thead><tr><th>Folio</th><th>Solicitante</th><th>Municipio</th><th>Motivo</th></tr></thead><tbody>{s.no_factibles.length === 0 ? <Vacia n={4} /> : s.no_factibles.map((f) => <tr key={f.clave}><td className="mono">{f.folio}</td><td>{f.persona}</td><td>{f.municipio}</td><td>{f.motivo}</td></tr>)}</tbody></table>
  </>);
}

function Reasignar({ l, convocatoria, ejecutora, hacer }) {
  const [acuerdo, setAcuerdo] = useState('');
  if (!l.siguiente) return null;
  return (
    <div className="tarjeta"><h2>Reasignar presupuesto liberado</h2>
      <p>Hay <b>{pesos(l.disponible)}</b> disponibles y sigue en la lista de espera el folio <b className="mono">{l.siguiente.folio}</b>, con {pesos(l.siguiente.monto)}.</p>
      {ejecutora && l.siguiente.monto <= l.disponible && <div className="fila"><Campo etiqueta="Acuerdo del comité que autoriza"><input value={acuerdo} onChange={(e) => setAcuerdo(e.target.value)} /></Campo>
        <button className="btn al-campo" disabled={!acuerdo.trim()} onClick={() => hacer(`/comite/${convocatoria}/reasignar`, { acuerdo })}>Reasignar al siguiente</button></div>}
    </div>);
}

// Acta de la sesión: se imprime, se firma y se adjunta escaneada.
export function Acta({ usuario }) {
  const { id } = useParams(), [s, setS] = useState(null), [error, setError] = useState('');
  useEffect(() => { api(`/comite/sesiones/${id}`).then(setS).catch((x) => setError(x.message)); }, [id]);
  if (!s) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const de = (lista) => lista.filter(([k]) => s.asistentes?.includes(k)), conVoto = de(s.comite.integrantes), sinVoto = de(s.comite.invitados), celebrada = s.estado !== 'convocada';
  return (<>
    <div className="fila entre no-imprimir"><Link to="/comite">← Comité</Link><button className="btn" onClick={() => window.print()}>Imprimir</button></div>
    {celebrada && <div className="tarjeta no-imprimir fila entre"><span><b>Acta firmada: </b>{s.acta ? <Archivo id={s.acta.id} nombre={s.acta.nombre} /> : 'sin adjuntar'}</span>
      {usuario.perfil === 'ejecutora' && <span><Adjuntar ruta="/archivos/privado" texto={s.acta ? 'Cambiar' : 'Adjuntar acta firmada'} alSubir={async (a) => setS(await api(`/comite/sesiones/${id}/acta`, { metodo: 'POST', cuerpo: { archivo: a.id } }))} /></span>}</div>}
    <article className={`tarjeta acta con-borde ${s.programa}`}>
      <Programa clave={s.programa} nombre={s.programa_nombre}><p>{s.convocatoria}</p></Programa>
      <h1>Acta de la sesión {s.tipo} {s.numero}</h1>
      <p className="sub">{s.comite.nombre}, ejercicio {s.ejercicio}</p>
      <dl className="datos"><div><dt>Fecha y hora</dt><dd>{fecha(s.fecha, true)}, {s.hora}</dd></div><div><dt>Lugar</dt><dd>{s.lugar}</dd></div><div><dt>Invitación</dt><dd>{fecha(s.convocada_en)}</dd></div>
        {s.quorum && <div><dt>Quórum</dt><dd>{s.quorum.presentes} de {s.quorum.total} integrantes</dd></div>}
        {s.votos && <div><dt>Votación</dt><dd>{s.votos.favor} a favor, {s.votos.contra} en contra, {s.votos.abstencion ?? 0} abstenciones{s.votos.calidad ? ', con voto de calidad' : ''}</dd></div>}
        {s.acuerdo && <div><dt>Acuerdo</dt><dd>{s.acuerdo}</dd></div>}{s.presupuesto > 0 && <div><dt>Presupuesto</dt><dd>{pesos(s.presupuesto)}</dd></div>}</dl>
      <h3>Orden del día</h3><ol className="lista-docs">{s.orden_dia.map((x) => <li key={x}>{x}</li>)}</ol>
      {s.estado === 'celebrada' && <Listas s={s} programa={s.programa} />}
      {s.estado === 'no_aprobada' && <p className="aviso">El comité no aprobó las listas.</p>}
      {conVoto.length > 0 && <><h3>Asistentes con derecho a voto</h3><div className="firmas">{conVoto.map(([k, n]) => <div key={k}>{n}</div>)}</div></>}
      {s.vocales?.presentes > 0 && <p>Vocales presentes: {s.vocales.presentes} de {s.vocales.total}.</p>}
      {sinVoto.length > 0 && <><h3>Asistentes sin derecho a voto</h3><div className="firmas">{sinVoto.map(([k, n]) => <div key={k}>{n}</div>)}</div></>}
    </article>
  </>);
}
