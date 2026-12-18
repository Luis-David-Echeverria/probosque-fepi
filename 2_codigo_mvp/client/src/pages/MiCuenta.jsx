import { useEffect, useRef, useState } from 'react';
import { api, cantidad, fecha, pesos } from '../api.js';
import { Acuses, Adjuntar, Archivo, Documento, Error, Estado, Programa } from './comunes.jsx';

const ESTADO_PASO = { aprobado: 'Aprobado', rechazado: 'No aprobado', espera: 'Lista de espera' }, CLASE = { aprobado: 'factible', rechazado: 'no_factible', espera: 'espera' };
const ORDINAL = ['Primer', 'Segundo', 'Tercer', 'Cuarto'];
const camino = (t) => t.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');

// Muestra de la firma: se dibuja con el dedo o el ratón en una caja de 300 por 100 y se guarda como trazos.
function Firma({ valor, alGuardar }) {
  const [trazos, setTrazos] = useState(valor || []), [cambio, setCambio] = useState(false), caja = useRef(null), dibujando = useRef(false);
  const punto = (e) => { const r = caja.current.getBoundingClientRect(); return [Math.round(Math.min(300, Math.max(0, (e.clientX - r.left) / r.width * 300))), Math.round(Math.min(100, Math.max(0, (e.clientY - r.top) / r.height * 100)))]; };
  const empezar = (e) => { e.preventDefault(); caja.current.setPointerCapture(e.pointerId); dibujando.current = true; setCambio(true); setTrazos((t) => [...t.slice(0, 39), [punto(e)]]); };
  const mover = (e) => { if (!dibujando.current) return; const p = punto(e); setTrazos((t) => { const u = t.at(-1); return u.length >= 400 ? t : [...t.slice(0, -1), [...u, p]]; }); };
  const listos = trazos.filter((t) => t.length > 1);
  return (
    <div className="tarjeta">
      <h2>Mi firma de muestra</h2>
      <svg ref={caja} className="firma-caja" viewBox="0 0 300 100" role="img" aria-label="Recuadro para dibujar la firma" onPointerDown={empezar} onPointerMove={mover} onPointerUp={() => { dibujando.current = false; }} onPointerCancel={() => { dibujando.current = false; }}>
        <line x1="20" y1="82" x2="280" y2="82" />{trazos.map((t, i) => <path key={i} d={camino(t.length > 1 ? t : [t[0], t[0]])} />)}
      </svg>
      <div className="fila fin">
        <button type="button" className="btn fantasma" disabled={!trazos.length} onClick={() => { setTrazos([]); setCambio(true); }}>Borrar</button>
        <button type="button" className="btn" disabled={!cambio || !listos.length} onClick={async () => { if (await alGuardar(listos)) setCambio(false); }}>Guardar firma</button>
      </div>
    </div>);
}

export default function MiCuenta() {
  const [c, setC] = useState(null), [error, setError] = useState(''), [ok, setOk] = useState('');
  const cargar = () => api('/mi-cuenta').then(setC).catch((x) => setError(x.message));
  useEffect(() => { cargar(); }, []);
  if (!c) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const hacer = async (ruta, opciones, mensaje) => { setError(''); setOk(''); try { await api(ruta, opciones); await cargar(); setOk(mensaje); return true; } catch (x) { setError(x.message); return false; } };
  return (
    <section className="angosto">
      <h1>Mi cuenta</h1>
      <p className="sub">{c.nombre}</p>
      {ok && <p className="aviso ok" role="status">{ok}</p>}
      <Error texto={error} />
      {c.solicitudes.map((s) => (
        <div key={s.folio}>
          <Programa clave={s.programa} nombre={s.programa_nombre}><p>{s.convocatoria}</p></Programa>
          <div className={`tarjeta con-borde ${s.programa}`}>
            <h2 className="folio">{s.folio}</h2>
            <p className="sub">{s.predio}</p>
            <ol className="pasos">{s.pasos.map((p) => <li key={p.texto} className={p.estado}><div><b>{p.texto}</b><br /><span className="gris">{p.fecha ? fecha(p.fecha) : 'Pendiente'}</span></div>{p.fecha && ESTADO_PASO[p.estado] && <span className={`estado ${CLASE[p.estado]}`}>{ESTADO_PASO[p.estado]}</span>}</li>)}</ol>
            {s.resultado.length > 0 && <><h3>Resolución</h3><ul className="avisos">{s.resultado.map((x) => <li key={x.concepto}>{x.concepto}: <Estado valor={x.lista} />{x.lista === 'beneficiaria' && x.monto > 0 && <> · apoyo de <b>{pesos(x.monto)}</b></>}{x.motivo && <><br /><span className="gris">{x.motivo}</span></>}</li>)}</ul></>}
          </div>
          {s.apoyos.map((a) => (
            <div className="tarjeta" key={a.id}>
              <div className="fila entre"><h2>{a.concepto}</h2><span className={`estado ${a.baja ? 'no_factible' : a.cerrada ? 'factible' : 'espera'}`}>{a.etapa}</span></div>
              <dl className="datos cifras chicas">
                <div><dt>Apoyo aprobado</dt><dd>{a.monto === 0 ? 'Solo planta' : pesos(a.monto)}</dd></div>{a.programa !== 'PEG' && <div><dt>Superficie</dt><dd>{cantidad(a.superficie, a.programa)}</dd></div>}
                {a.limite_firma && !a.firmada && !a.baja && <div><dt>Firma a más tardar</dt><dd>{fecha(a.limite_firma)}</dd></div>}{a.firmada && <div><dt>Contrato firmado</dt><dd>{fecha(a.firmada)}</dd></div>}
              </dl>
              {a.contrato && <p><Documento ruta={`contrato/${a.id}`} texto={`Contrato de Adhesión ${a.contrato}`} /></p>}
              {a.pagos.length > 0 && <><h3>Pagos</h3><table className="tabla"><thead><tr><th>Pago</th><th className="der">Monto</th><th>Pagado</th><th>Recibido</th></tr></thead>
                <tbody>{a.pagos.map((p) => <tr key={p.numero}><td>{ORDINAL[p.numero - 1]} pago{p.cancelada ? ' (no procede)' : ''}</td><td className="der">{pesos(p.monto)}</td><td>{p.dispersada ? `${fecha(p.dispersada)} · ${p.medio}` : '—'}</td><td>{fecha(p.recibida) || '—'}</td></tr>)}</tbody></table></>}
              {a.firmada && !a.baja && <><h3>Informe final</h3>
                <div className="fila">{a.informe && <span><Archivo id={a.informe.id} nombre={a.informe.nombre} /> · enviado el {fecha(a.informe.fecha)}</span>}
                  {!a.comprobada && !a.cerrada && <Adjuntar ruta="/archivos/privado" para="informe final" texto={a.informe ? 'Cambiar' : 'Adjuntar informe'} alSubir={(x) => hacer(`/mi-cuenta/apoyos/${a.id}/informe`, { metodo: 'POST', cuerpo: { archivo: x.id } }, 'Informe enviado.')} />}
                  {a.comprobada && <span className="gris">Recibido por la Delegación el {fecha(a.comprobada)}.</span>}</div></>}
            </div>))}
          {s.avisos.length > 0 && <div className="tarjeta"><h2>Avisos</h2><ul className="avisos">{s.avisos.map((a, i) => <li key={i}><b>{fecha(a.fecha)}</b><br />{a.texto}</li>)}</ul></div>}
          <div className="tarjeta"><h2>Acuses</h2><Acuses acuses={s.acuses} /></div>
        </div>))}
      <Firma valor={c.firma} alGuardar={(trazos) => hacer('/mi-cuenta/firma', { metodo: 'PUT', cuerpo: { trazos } }, 'Firma guardada.')} />
    </section>);
}
