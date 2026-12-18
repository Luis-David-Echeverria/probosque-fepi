import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, cantidad, fecha } from '../api.js';
import { Acuses, Adjuntar, Archivo, Campo, Documento, Error, Estado, Programa } from './comunes.jsx';
import { DatosVisita, FormularioVisita } from './Visita.jsx';
const MEDIOS = ['Teléfono', 'Correo electrónico', 'Visita domiciliaria', 'En ventanilla', 'Otro'];
const EDITABLE = ['pendiente', 'por_validar', 'completa'];

// Lo que capturó la persona, solo para consulta.
export function DatosSolicitud({ s }) {
  const f = s.formato || {}, fila = (t, v) => v && <div key={t}><dt>{t}</dt><dd>{v}</dd></div>;
  return (
    <dl className="datos">
      {fila('Persona solicitante', s.persona)}{fila('CURP', s.curp)}{fila('Persona propuesta como Guardabosque', f.propuesta)}{fila('CURP de la persona propuesta', f.propuesta_curp)}
      {fila('Presidencia del comisariado', f.presidente)}{fila('Secretaría del comisariado', f.secretario)}{fila('Tesorería del comisariado', f.tesorero)}{fila('Segunda persona beneficiaria', f.segunda)}{fila('Representante legal', f.representante)}
      {fila('Grupos a los que pertenece', f.grupos?.join(', '))}{fila('Correo electrónico', f.correo)}{fila('Teléfono', f.telefono)}
      {fila('Predio', s.predio)}{fila('Municipio', `${s.municipio}${s.localidad ? `, ${s.localidad}` : ''}`)}{fila('Superficie a vigilar', f.superficie_vigilar && `${f.superficie_vigilar} ha`)}{fila('Certificado de manejo forestal', s.certificado && (f.certificado_tipo || 'Sí'))}{fila('Otro apoyo', f.otro_programa)}
      {fila('Delegación Regional Forestal', s.delegacion_nombre)}{fila('Fecha de recepción', fecha(s.fecha_recepcion, true))}{fila('Refrendo del folio', s.refrendo_folio)}
    </dl>);
}

// Validación: de cada documento se registra si se recibió, si es válido o inválido y el motivo.
function Validacion({ s, guardar }) {
  const inicial = () => Object.fromEntries(s.documentos.map((d) => [d.id, { entregado: d.entregado, estado: d.estado, motivo: d.estado === 'invalido' ? d.motivo : '', archivo: d.archivo, archivo_nombre: d.archivo_nombre }]));
  const [v, setV] = useState(inicial), [cambio, setCambio] = useState(false);
  useEffect(() => { setV(inicial()); setCambio(false); }, [s]);
  const pon = (id, x) => { setCambio(true); setV((a) => ({ ...a, [id]: { ...a[id], ...x } })); };
  return (
    <div className="tarjeta no-imprimir">
      <div className="fila entre"><h2>Validación de documentos</h2>{s.documentos.some((d) => !v[d.id]?.entregado) && <button type="button" className="btn fantasma chico" onClick={() => s.documentos.forEach((d) => !v[d.id].entregado && pon(d.id, { entregado: true, estado: null }))}>Marcar todos como recibidos</button>}</div>
      <table className="tabla validacion"><thead><tr><th>Documento</th><th>Recibido</th><th>Archivo</th><th>Estado del documento</th><th>Motivo</th></tr></thead>
        <tbody>{s.documentos.map((d) => { const x = v[d.id] || {}; return (
          <tr key={d.id}>
            <td>{d.numero % 100}. {d.descripcion}</td>
            <td><input type="checkbox" aria-label={`Recibido: ${d.descripcion}`} checked={!!x.entregado} onChange={(e) => pon(d.id, { entregado: e.target.checked, estado: null, motivo: '' })} /></td>
            <td className="columna-archivo"><Archivo id={x.archivo} nombre={x.archivo_nombre} texto="Ver documento" /><Adjuntar ruta="/archivos/privado" para={d.descripcion} texto={x.archivo ? 'Cambiar' : 'Adjuntar'} alSubir={(a) => pon(d.id, { entregado: true, estado: null, motivo: '', archivo: a.id, archivo_nombre: a.nombre })} /></td>
            <td><div className="opciones-v">{[['valido', 'Válido'], ['invalido', 'Inválido']].map(([k, n]) => <label key={k}><input type="radio" name={`estado-${d.id}`} aria-label={`${n}: ${d.descripcion}`} disabled={!x.entregado} checked={x.estado === k} onChange={() => pon(d.id, { estado: k })} /> {n}</label>)}</div></td>
            <td className="motivo">{x.estado === 'valido' ? 'Cumple' : x.estado === 'invalido' ? <input aria-label={`Motivo: ${d.descripcion}`} placeholder="La identificación no está vigente" value={x.motivo || ''} onChange={(e) => pon(d.id, { motivo: e.target.value })} /> : <span className="gris">—</span>}</td>
          </tr>); })}</tbody></table>
      <div className="fila fin"><button className="btn" disabled={!cambio} onClick={() => guardar(s.documentos.map((d) => ({ id: d.id, ...v[d.id] })))}>Guardar validación</button></div>
    </div>);
}
export const TablaDocumentos = ({ documentos }) => (
  <table className="tabla"><thead><tr><th>Documento</th><th>Archivo</th><th>Estado del documento</th><th>Motivo</th></tr></thead>
    <tbody>{documentos.map((d) => <tr key={d.id}><td>{d.numero % 100}. {d.descripcion}</td><td>{d.archivo ? <Archivo id={d.archivo} nombre={d.archivo_nombre} texto="Ver documento" /> : <span className="gris">{d.entregado ? 'En papel' : '—'}</span>}</td>
      <td>{d.estado ? <Estado valor={d.estado} /> : <span className="gris">{d.entregado ? 'Por validar' : 'No recibido'}</span>}</td><td>{d.motivo || '—'}</td></tr>)}</tbody></table>);

export default function Solicitud({ usuario }) {
  const { id } = useParams(); const [params] = useSearchParams();
  const [s, setS] = useState(null), [hoy, setHoy] = useState(''), [visitando, setVisitando] = useState(!!params.get('visita')), [error, setError] = useState(''), [ok, setOk] = useState(''), [aviso, setAviso] = useState({ medio: MEDIOS[0], texto: '' });
  useEffect(() => { api('/yo').then((y) => setHoy(y.hoy)).catch(() => {}); api(`/solicitudes/${id}`).then(setS).catch((x) => setError(x.message)); }, [id]);
  const arriba = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  const hacer = async (ruta, opciones) => { setError(''); setOk(''); try { const r = await api(`/solicitudes/${id}${ruta}`, opciones); setS(r); return r; } catch (x) { setError(x.message); arriba(); return null; } };
  if (!s) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const faltan = s.documentos.filter((d) => !d.entregado || d.estado === 'invalido'), ventanilla = usuario.perfil === 'ventanilla', tecnico = usuario.perfil === 'tecnico', dictamina = ['area', 'juridica'].includes(usuario.perfil), editable = ventanilla && EDITABLE.includes(s.estado);
  // La visita la registra el técnico asignado cuando le llega el turno; la ventanilla, solo si el expediente no tiene técnico.
  const visita = tecnico ? !!s.visita || s.asignacion?.turno === 1 : ventanilla && !s.asignacion;
  const visitable = s.estado === 'turnada' && s.programa !== 'PEG', dictaminada = s.conceptos.some((k) => k.tecnico), recepcion = s.acuses.find((a) => a.tipo === 'recepcion');
  const de = (k) => (s.conceptos.length > 1 ? `, ${k}` : '');
  const pdfs = [...s.conceptos.filter((k) => k.tecnico).map((k) => [`dictamen-tecnico/${s.id}/${k.id}`, `Dictamen técnico${de(k.nombre)}`]), ...(s.juridico ? [[`dictamen-juridico/${s.id}`, 'Dictamen jurídico']] : []),
    ...s.apoyos.filter((a) => a.contrato).map((a) => [`contrato/${a.id}`, `Contrato de Adhesión ${a.contrato}`])];
  const validar = async (documentos) => {
    const r = await hacer('/documentos', { metodo: 'PUT', cuerpo: { documentos } }); if (!r) return;
    setOk(r.estado === 'completa' ? 'Todos los documentos son válidos: ya puedes turnar el expediente.' : r.avisos.length > s.avisos.length ? 'Validación guardada y persona solicitante notificada.' : 'Validación guardada.'); arriba();
  };
  return (
    <section>
      <p className="no-imprimir"><Link to={dictamina ? '/dictamen' : tecnico ? '/visitas' : '/solicitudes'}>← {dictamina ? 'Dictaminación' : tecnico ? 'Visitas' : 'Solicitudes'}</Link></p>
      <Programa clave={s.programa} nombre={s.programa_nombre}><p>{s.convocatoria}</p></Programa>
      {params.get('nuevo') && !ok && <p className="aviso ok no-imprimir">Solicitud recibida con el folio {s.folio}.</p>}
      {ok && <p className="aviso ok no-imprimir" role="status">{ok}</p>}
      <Error texto={error} />
      <article className={`tarjeta comprobante con-borde ${s.programa}`}>
        <header className="fila entre">
          <div><h1 className="folio">{s.folio}</h1><p className="sub">Acuse de recepción, Solicitud Única {s.ejercicio}</p></div>
          <Estado valor={s.estado} />
        </header>
        <DatosSolicitud s={s} />
        <h3>Apoyo solicitado</h3>
        <table><tbody>{s.conceptos.map((k) => <tr key={k.id}><td>{k.nombre}</td><td className="der">{cantidad(k.superficie, k.programa)}</td></tr>)}</tbody></table>
        {EDITABLE.includes(s.estado) && faltan.length > 0 && <><h3>Documentos por entregar a más tardar el {fecha(s.fecha_limite, true)}</h3><ol className="lista-docs">{faltan.map((d) => <li key={d.id} value={d.numero % 100}>{d.descripcion}{d.motivo ? `: ${d.motivo}` : ''}</li>)}</ol></>}
        {s.estado === 'desechada' && <p className="error">El plazo venció el {fecha(s.fecha_limite)} sin completar los documentos.</p>}
        {s.estado === 'turnada' && <p className="aviso ok">Expediente turnado al área responsable el {fecha(s.turnada_en)}.</p>}
        <div className="firmas solo-imprimir"><div>Lugar y fecha de la visita técnica de campo</div><div>{recepcion ? `Recibió: ${recepcion.emisor}` : 'Nombre de quien recibe'}</div>
          <div className="sello-digital">{recepcion ? <b>Sello digital {recepcion.codigo}</b> : 'Sello de la Delegación'}</div></div>
      </article>
      <div className="fila fin no-imprimir">
        {!tecnico && <Link className="btn fantasma" to={`/solicitudes/${id}/formato`}>Ver la Solicitud Única</Link>}
        <button className="btn fantasma" onClick={() => window.print()}>Imprimir acuse</button>
        {editable && <Link className="btn fantasma" to={`/solicitudes/${id}/editar`}>Modificar</Link>}
        {ventanilla && s.estado === 'completa' && <button className="btn" onClick={async () => { if (await hacer('/turnar', { metodo: 'POST' })) arriba(); }}>Turnar al área responsable</button>}
      </div>
      {editable ? <Validacion s={s} guardar={validar} /> : <div className="tarjeta no-imprimir"><h2>Documentos</h2><TablaDocumentos documentos={s.documentos} /></div>}
      {visitable && <div className="tarjeta no-imprimir">
        <div className="fila entre"><h2>Visita en campo</h2>{visita && !dictaminada && <button className="btn fantasma chico" onClick={() => setVisitando(!visitando)}>{visitando ? 'Cancelar' : s.visita ? 'Corregir la visita' : 'Registrar la visita'}</button>}</div>
        {visitando && visita && !dictaminada && hoy ? <FormularioVisita s={s} hoy={hoy} sinNombre={tecnico} guardar={async (cuerpo) => { if (await hacer('/visita', { metodo: 'POST', cuerpo })) setVisitando(false); }} />
          : s.visita ? <DatosVisita visita={s.visita} conceptos={s.conceptos} /> : <p className="nota">{s.asignacion ? `Asignada a ${s.asignacion.tecnico}, turno ${s.asignacion.turno}.` : 'Pendiente.'}</p>}
      </div>}
      {pdfs.length > 0 && <div className="tarjeta no-imprimir">
        <h2>Documentos del expediente</h2>
        <ul className="avisos">{pdfs.map(([ruta, texto]) => <li key={ruta}><Documento ruta={ruta} texto={texto} /></li>)}</ul>
      </div>}
      <div className="tarjeta no-imprimir">
        <h2>Acuses</h2>
        {s.apoyos.map((a) => <p className="aviso ok" key={a.id}>{a.concepto}: {a.etapa.texto.toLowerCase()}{a.etapa.pago ? ` ${a.etapa.pago}` : ''}.{!['juridica', 'tecnico'].includes(usuario.perfil) && <> <Link to="/apoyos">Ver en Apoyos</Link></>}</p>)}
        <Acuses acuses={s.acuses} conEmisor />
      </div>
      <div className="tarjeta no-imprimir">
        <h2>Avisos a la persona solicitante</h2>
        {!dictamina && !tecnico && s.estado !== 'desechada' && <form className="fila" onSubmit={async (e) => { e.preventDefault(); if (await hacer('/avisos', { metodo: 'POST', cuerpo: aviso })) setAviso({ ...aviso, texto: '' }); }}>
          <Campo etiqueta="Medio"><select value={aviso.medio} onChange={(e) => setAviso({ ...aviso, medio: e.target.value })}>{MEDIOS.map((m) => <option key={m}>{m}</option>)}</select></Campo>
          <Campo etiqueta="Qué se le avisó" ancho="crece"><input value={aviso.texto} onChange={(e) => setAviso({ ...aviso, texto: e.target.value })} placeholder="Se le informó que falta el acta de asamblea" /></Campo>
          <button className="btn al-campo" disabled={!aviso.texto.trim()}>Registrar aviso</button></form>}
        {s.avisos.length === 0 ? <p className="nota">Sin avisos registrados.</p> :
          <ul className="avisos">{s.avisos.map((a) => <li key={a.id}><b>{fecha(a.fecha)}</b> · {a.medio}{a.usuario ? ` · ${a.usuario}` : ''}<br />{a.texto}</li>)}</ul>}
      </div>
    </section>
  );
}
