import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fecha, pesos } from '../api.js';
import MapaDelegaciones from './MapaDelegaciones.jsx';
import Bosque from './Bosque.jsx';
export default function Inicio() {
  const [c, setC] = useState(null);
  const [f, setF] = useState({ concepto: '', tipo: 'propietario', representante: false, certificado: false });
  const [docs, setDocs] = useState([]);
  useEffect(() => { api('/publico/convocatoria').then(setC).catch(() => setC({ publicada: false })); }, []);
  useEffect(() => {
    if (!f.concepto) return setDocs([]);
    api('/publico/requisitos', { metodo: 'POST', cuerpo: { ...f, conceptos: [Number(f.concepto)] } }).then(setDocs).catch(() => setDocs([]));
  }, [f]);
  if (!c) return <p className="nota">Cargando…</p>;
  if (!c.publicada) return <section className="angosto"><h1>Convocatoria</h1><p className="tarjeta">Por ahora no hay una convocatoria publicada.</p></section>;
  const dias = (x) => Date.parse(x) / 86400000;
  const abierta = c.hoy >= c.inicio && c.hoy <= c.cierre;
  const avance = Math.max(0, Math.min(100, ((dias(c.hoy) - dias(c.inicio)) / (dias(c.cierre) - dias(c.inicio))) * 100));
  const porPrograma = c.conceptos.reduce((a, k) => ({ ...a, [k.programa_nombre]: [...(a[k.programa_nombre] || []), k] }), {});
  return (
    <>
      <section className="portada">
        <Bosque />
        <h1>{abierta ? <>Recibimos solicitudes hasta el {fecha(c.cierre)}</> : c.hoy < c.inicio ? <>La recepción abre el {fecha(c.inicio)}</> : <>La convocatoria {c.ejercicio} cerró el {fecha(c.cierre)}</>}</h1>
        <p>Llena tu Solicitud Única en línea y preséntala con tus documentos en la Delegación Regional Forestal del municipio donde está tu predio, de lunes a viernes de 9:00 a 17:00. Si te falta un documento tienes {c.plazo_dias} días hábiles para llevarlo.</p>
        <div className="ventana" role="img" aria-label={`Recepción del ${fecha(c.inicio)} al ${fecha(c.cierre)}`}>
          <div className="riel"><i style={{ width: `${avance}%` }} />{abierta && <em style={{ left: `${avance}%` }}><span>Hoy</span></em>}</div>
          <div className="extremos"><span>Abre<b>{fecha(c.inicio)}</b></span><span>Cierra<b>{fecha(c.cierre)}</b></span></div>
        </div>
        {abierta && <div className="fila llamada"><Link className="btn" to="/solicitud-en-linea">Llenar mi solicitud en línea</Link><span>Llegas a la Delegación con todo capturado y sabiendo qué documentos llevar.</span></div>}
      </section>
      <div className="dos">
        <section>
          <h2>Programas y conceptos abiertos</h2>
          {Object.entries(porPrograma).map(([prog, ks]) => (
            <div className="tarjeta" key={prog}>
              <h3>{prog}</h3>
              <table><tbody>{ks.map((k) => (
                <tr key={k.id}><td>{k.nombre}</td><td className="der">{k.monto == null ? 'Sin monto' : `${pesos(k.monto)} por ha`}</td>
                  <td className="der gris">{k.sup_min ?? '—'} a {k.sup_max ?? '—'} ha</td></tr>))}</tbody></table>
            </div>
          ))}
          <p className="nota">¿Quieres saber si tu predio cumple y cuánto sería el apoyo? Usa la <Link to="/calculadora">calculadora</Link>.</p>
        </section>
        <section>
          <h2>¿Qué documentos necesito?</h2>
          <div className="tarjeta">
            <label className="campo"><span>Concepto que voy a solicitar</span>
              <select value={f.concepto} onChange={(e) => setF({ ...f, concepto: e.target.value })}>
                <option value="">Elige un concepto</option>{c.conceptos.map((k) => <option key={k.id} value={k.id}>{k.nombre}</option>)}</select></label>
            <label className="campo"><span>Soy</span>
              <select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}>{c.tipos.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
            <label className="marca-linea"><input type="checkbox" checked={f.representante} onChange={(e) => setF({ ...f, representante: e.target.checked })} /> Gestiona un representante legal</label>
            <label className="marca-linea"><input type="checkbox" checked={f.certificado} onChange={(e) => setF({ ...f, certificado: e.target.checked })} /> El predio tiene certificado de manejo forestal</label>
            {docs.length > 0 && <ol className="lista-docs">{docs.map((d) => <li key={d.numero} value={d.numero}>{d.descripcion}</li>)}</ol>}
            {docs.length > 0 && <p className="nota">Además de la Solicitud Única (formato FO-PB-501A). Los números son los del formato.</p>}
          </div>
        </section>
      </div>
      <section>
        <h2>Delegaciones Regionales Forestales</h2>
        <MapaDelegaciones delegaciones={c.delegaciones} />
      </section>
    </>
  );
}
