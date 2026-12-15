import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, cantidad, fecha } from '../api.js';
import { Campo, Documentos, Error, Estado, Expediente } from './comunes.jsx';
import { DatosVisita, FormularioVisita } from './Visita.jsx';
const MEDIOS = ['Teléfono', 'Correo electrónico', 'Visita domiciliaria', 'En ventanilla', 'Otro'];
export default function Solicitud({ usuario }) {
  const { id } = useParams(); const [params] = useSearchParams();
  const [s, setS] = useState(null); const [hoy, setHoy] = useState(''); const [visitando, setVisitando] = useState(false); const [error, setError] = useState(''); const [aviso, setAviso] = useState({ medio: MEDIOS[0], texto: '' });
  useEffect(() => { api('/yo').then((y) => setHoy(y.hoy)).catch(() => {}); api(`/solicitudes/${id}`).then(setS).catch((x) => setError(x.message)); }, [id]);
  const hacer = async (ruta, opciones) => { setError(''); try { setS(await api(`/solicitudes/${id}${ruta}`, opciones)); return true; } catch (x) { setError(x.message); return false; } };
  if (!s) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const faltan = s.documentos.filter((d) => !d.entregado);
  const puedeEditar = s.estado === 'pendiente';
  const marcados = new Set(s.documentos.filter((d) => d.entregado).map((d) => d.numero));
  const visitable = s.estado === 'turnada' && s.conceptos.some((k) => k.programa !== 'PEG'), dictaminada = s.conceptos.some((k) => k.tecnico), propuesta = s.formato?.propuesta;
  const recepcion = s.acuses.find((a) => a.tipo === 'recepcion');
  const marcar = (numero, entregado) => hacer('/documentos', { metodo: 'PUT', cuerpo: { documentos: [{ id: s.documentos.find((d) => d.numero === numero).id, entregado }] } });
  return (
    <section>
      <p className="no-imprimir"><Link to="/solicitudes">← Solicitudes</Link></p>
      {params.get('nuevo') && <p className="aviso ok no-imprimir">Solicitud recibida con el folio {s.folio}.</p>}
      <Error texto={error} />
      <article className="tarjeta comprobante">
        <header className="fila entre">
          <div><h1 className="folio">{s.folio}</h1>
            <p className="sub">{faltan.length ? 'Acuse de recepción con documentación faltante' : 'Comprobante de recepción'}, Solicitud Única {s.ejercicio}</p></div>
          <Estado valor={s.estado} />
        </header>
        <dl className="datos">
          <div><dt>Persona solicitante</dt><dd>{s.persona}</dd></div>
          {propuesta && <div><dt>Persona propuesta como Guardabosque</dt><dd>{propuesta}</dd></div>}
          <div><dt>Predio</dt><dd>{s.predio}</dd></div>
          <div><dt>Municipio</dt><dd>{s.municipio}{s.localidad ? `, ${s.localidad}` : ''}</dd></div>
          <div><dt>Delegación Regional Forestal</dt><dd>{s.delegacion_nombre}</dd></div>
          <div><dt>Fecha de recepción</dt><dd>{fecha(s.fecha_recepcion, true)}</dd></div>
          {s.refrendo_folio && <div><dt>Refrendo del folio</dt><dd className="mono">{s.refrendo_folio}</dd></div>}
        </dl>
        <h3>Programas solicitados</h3>
        <table><tbody>{s.conceptos.map((k) => <tr key={k.id}><td>{k.nombre}</td><td className="der">{cantidad(k.superficie, k.programa)}</td></tr>)}</tbody></table>
        <h3>Documentos</h3>
        <Documentos docs={s.documentos} marcados={marcados} alCambiar={marcar} bloqueado={!puedeEditar} />
        {faltan.length > 0 && s.estado === 'pendiente' && <p className="aviso">Faltan {faltan.length} documento{faltan.length > 1 ? 's' : ''}. Se pueden entregar a más tardar el <b>{fecha(s.fecha_limite, true)}</b>.</p>}
        {s.estado === 'desechada' && <p className="error">El plazo venció el {fecha(s.fecha_limite)} sin completar los documentos.</p>}
        {s.estado === 'turnada' && <p className="aviso ok">Expediente turnado al área responsable el {fecha(s.turnada_en)}.</p>}
        <div className="firmas"><div>Lugar y fecha de la visita técnica de campo</div><div>{recepcion ? `Recibió: ${recepcion.emisor}` : 'Nombre de quien recibe'}</div>
          <div className="sello-digital">{recepcion ? <><b>Sello digital {recepcion.codigo}</b></> : 'Sello de la Delegación'}</div></div>
      </article>
      <div className="fila fin no-imprimir">
        <Link className="btn fantasma" to={`/solicitudes/${id}/formato`}>Ver la Solicitud Única</Link>
        <button className="btn fantasma" onClick={() => window.print()}>Imprimir {faltan.length ? 'acuse' : 'comprobante'}</button>
        {usuario.perfil === 'ventanilla' && ['pendiente', 'completa'].includes(s.estado) && <Link className="btn fantasma" to={`/solicitudes/${id}/editar`}>Modificar</Link>}
        {usuario.perfil === 'ventanilla' && s.estado === 'completa' && <button className="btn" onClick={() => hacer('/turnar', { metodo: 'POST' })}>Turnar al área responsable</button>}
      </div>
      {visitable && <div className="tarjeta no-imprimir">
        <div className="fila entre"><h2>Visita en campo</h2>{usuario.perfil === 'ventanilla' && !dictaminada && <button className="btn fantasma chico" onClick={() => setVisitando(!visitando)}>{visitando ? 'Cancelar' : s.visita ? 'Corregir la visita' : 'Registrar la visita'}</button>}</div>
        {visitando ? <FormularioVisita s={s} hoy={hoy} guardar={async (cuerpo) => { if (await hacer('/visita', { metodo: 'POST', cuerpo })) setVisitando(false); else window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
          : s.visita ? <DatosVisita visita={s.visita} conceptos={s.conceptos} /> : <p className="nota">Pendiente.</p>}
      </div>}
      <div className="tarjeta no-imprimir">
        <h2>Expediente</h2>
        {s.apoyos.map((a) => <p className="aviso ok" key={a.id}>{a.concepto}: {a.etapa.texto.toLowerCase()}{a.etapa.pago ? ` ${a.etapa.pago}` : ''}. <Link to="/apoyos">Ver en Apoyos</Link></p>)}
        <Expediente acuses={s.acuses} conEmisor />
      </div>
      <div className="tarjeta no-imprimir">
        <h2>Avisos a la persona solicitante</h2>
        {s.estado !== 'desechada' && <form className="fila" onSubmit={async (e) => { e.preventDefault(); if (await hacer('/avisos', { metodo: 'POST', cuerpo: aviso })) setAviso({ ...aviso, texto: '' }); }}>
          <Campo etiqueta="Medio"><select value={aviso.medio} onChange={(e) => setAviso({ ...aviso, medio: e.target.value })}>{MEDIOS.map((m) => <option key={m}>{m}</option>)}</select></Campo>
          <Campo etiqueta="Qué se le avisó" ancho="crece"><input value={aviso.texto} onChange={(e) => setAviso({ ...aviso, texto: e.target.value })} placeholder="Se le informó que falta el acta de asamblea" /></Campo>
          <button className="btn" disabled={!aviso.texto.trim()}>Registrar aviso</button></form>}
        {s.avisos.length === 0 ? <p className="nota">Sin avisos registrados.</p> :
          <ul className="avisos">{s.avisos.map((a) => <li key={a.id}><b>{fecha(a.fecha)}</b> · {a.medio} · {a.usuario}<br />{a.texto}</li>)}</ul>}
      </div>
    </section>
  );
}
