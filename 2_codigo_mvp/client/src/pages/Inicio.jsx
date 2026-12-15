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
  const abierta = c.estado === 'publicada' && c.hoy >= c.inicio && c.hoy <= c.cierre;
  const avance = Math.max(0, Math.min(100, ((dias(c.hoy) - dias(c.inicio)) / (dias(c.cierre) - dias(c.inicio))) * 100));
  const porPrograma = c.conceptos.reduce((a, k) => ({ ...a, [k.programa_nombre]: [...(a[k.programa_nombre] || []), k] }), {});
  return (
    <>
      <section className="portada">
        <Bosque />
        <h1>{abierta ? <>Recibimos solicitudes hasta el {fecha(c.cierre)}</> : c.hoy < c.inicio ? <>La recepción abre el {fecha(c.inicio)}</> : c.estado === 'cerrada' ? <>La recepción {c.ejercicio} está cerrada</> : <>La recepción {c.ejercicio} cerró el {fecha(c.cierre)}</>}</h1>
        <p>Llena tu Solicitud Única en línea y preséntala con tus documentos en la Delegación Regional Forestal del municipio de tu predio.</p>
        <div className="ventana" role="img" aria-label={`Recepción del ${fecha(c.inicio)} al ${fecha(c.cierre)}`}>
          <div className="riel"><i style={{ width: `${avance}%` }} />{abierta && <em style={{ left: `${avance}%` }}><span>Hoy</span></em>}</div>
          <div className="extremos"><span>Abre<b>{fecha(c.inicio)}</b></span><span>Cierra<b>{fecha(c.cierre)}</b></span></div>
        </div>
        {c.recibe && <div className="fila llamada"><Link className="btn" to="/solicitud-en-linea">Llenar mi solicitud en línea</Link></div>}
      </section>
      <div className="dos">
        <section>
          <h2>Programas y conceptos</h2>
          {Object.entries(porPrograma).map(([prog, ks]) => (
            <div className="tarjeta" key={prog}>
              <div className="fila entre"><h3>{prog}</h3><span className={`estado ${ks[0].recepcion.abierta ? 'completa' : 'desechada'}`}>{ks[0].recepcion.abierta ? `Recibe hasta el ${fecha(ks[0].recepcion.cierre)}` : 'No recibe solicitudes'}</span></div>
              <table><tbody>{ks.map((k) => (
                <tr key={k.id}><td>{k.nombre}</td><td className="der">{k.monto == null ? 'Sin monto' : `${pesos(k.monto)} ${k.params?.unidad ? 'al año' : 'por ha'}`}</td>
                  <td className="der gris">{k.params?.unidad ? 'Por persona' : k.sup_max == null ? `Desde ${k.sup_min} ha` : `${k.sup_min ?? 0} a ${k.sup_max} ha`}</td></tr>))}</tbody></table>
            </div>
          ))}
          {c.documentos?.length > 0 && <div className="tarjeta"><h3>Documentos de la convocatoria</h3><ul className="avisos">{c.documentos.map((d) => <li key={d}>{d}</li>)}</ul></div>}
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
            {docs.length > 0 && <ol className="lista-docs">{docs.map((d) => <li key={d.numero} value={d.numero % 100}>{d.descripcion}</li>)}</ol>}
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
