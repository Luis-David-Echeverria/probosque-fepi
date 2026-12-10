import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fecha, pesos } from '../api.js';
import { Campo, Error } from './comunes.jsx';

// Seguimiento de los apoyos aprobados: contrato, firma, pagos, informe final, verificación y cierre (HU-39 a HU-46, HU-53).
// El sistema dice en qué etapa va cada apoyo y a quién le toca el siguiente paso; cada quien solo puede dar el suyo.
const QUIEN = { area: 'Área responsable', ventanilla: 'Delegación', finanzas: 'Administración y Finanzas', ejecutora: 'Instancia ejecutora' };
const TRAMOS = ['Contrato', 'Firma', 'Primer pago', 'Informe final', 'Verificación', 'Cierre'];
const AVANCE = { contrato: 0, notificar: 1, firmar: 1, firma_vencida: 1, solicitar: 2, dispersar: 2, recibido: 2, comprobar: 3, verificar: 4, incumplimiento: 4, cerrado: 6 };
const MEDIOS = ['Teléfono', 'Correo electrónico', 'Visita domiciliaria', 'En ventanilla'];
export default function Apoyos({ usuario }) {
  const [lista, setLista] = useState(null); const [error, setError] = useState(''); const [abierto, setAbierto] = useState(null); const [f, setF] = useState({});
  const cargar = () => api('/apoyos').then(setLista).catch((x) => setError(x.message));
  useEffect(() => { cargar(); }, []);
  if (!lista) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const mio = (a) => a.etapa.toca === usuario.perfil && !['firma_vencida', 'incumplimiento', 'reintegro'].includes(a.etapa.clave);
  const abrir = (a, modo) => { setError(''); setAbierto(abierto === `${a.id}${modo}` ? null : `${a.id}${modo}`); setF({ medio: a.etapa.clave === 'dispersar' ? 'transferencia' : MEDIOS[0], pct: '', minuta: false, documento_bancario: false, motivo: '', acuerdo: '' }); };
  const enviar = async (a, ruta, cuerpo) => { setError(''); try { await api(`/apoyos/${a.id}/${ruta}`, { metodo: 'POST', cuerpo }); setAbierto(null); await cargar(); } catch (x) { setError(x.message); } };
  const pon = (campo) => (e) => setF({ ...f, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const orden = [...lista].sort((a, b) => Number(mio(b)) - Number(mio(a)));
  const pendientes = lista.filter(mio).length;
  return (
    <section>
      <h1>Apoyos aprobados</h1>
      <p className="entrada">{lista.length} apoyo{lista.length === 1 ? '' : 's'} con seguimiento. {pendientes ? `${pendientes === 1 ? 'Hay 1 paso que te toca' : `Hay ${pendientes} pasos que te tocan`} dar.` : 'Ahora ningún paso te toca a ti.'}</p>
      <Error texto={!abierto ? error : ''} />
      {lista.length === 0 && <p className="tarjeta nota">Todavía no hay apoyos aprobados. Aparecen aquí cuando se publican los resultados de un programa.</p>}
      {orden.map((a) => {
        const e = a.etapa, n = a.baja_fecha ? -1 : AVANCE[e.clave] + (e.pago === 2 ? 3 : 0), pagado = a.pagos.filter((p) => p.dispersada).reduce((t, p) => t + p.monto, 0);
        return (
          <article className={`tarjeta apoyo ${mio(a) ? 'toca' : ''}`} key={a.id}>
            <header className="fila entre">
              <div><h2><Link className="mono" to={['ventanilla', 'ejecutora'].includes(usuario.perfil) ? `/solicitudes/${a.solicitud_id}` : `/verificar?folio=${a.folio}`}>{a.folio}</Link> · {a.concepto}</h2>
                <p className="sub">{a.persona} · {a.municipio}, Delegación {a.delegacion_nombre}{a.contrato ? ` · contrato ${a.contrato}` : ''}</p></div>
              <span className={`estado ${a.baja_fecha ? 'no_factible' : e.clave === 'cerrado' ? 'factible' : ['firma_vencida', 'incumplimiento'].includes(e.clave) ? 'no_factible' : 'espera'}`}>{e.texto}{e.pago ? ` ${e.pago}` : ''}</span>
            </header>
            {!a.baja_fecha && <ol className="tramos-apoyo" aria-label="Avance del apoyo">{TRAMOS.map((t, i) => <li key={t} className={i < n ? 'hecho' : i === n ? 'actual' : ''}>{t}</li>)}</ol>}
            <dl className="datos cifras chicas">
              <div><dt>Apoyo aprobado</dt><dd>{pesos(a.monto)}</dd></div><div><dt>Superficie</dt><dd>{a.sup_factible} ha</dd></div><div><dt>Pagado</dt><dd>{pesos(pagado)}</dd></div>
              {a.limite_firma && !a.firmada && !a.baja_fecha && <div><dt>Firma a más tardar</dt><dd>{fecha(a.limite_firma)}</dd></div>}
              {a.pct != null && <div><dt>Realizado en campo</dt><dd>{a.pct}%</dd></div>}
              {a.baja_fecha && <div><dt>Por reintegrar</dt><dd>{a.reintegro_fecha ? 'Reintegrado' : pesos(a.reintegro)}</dd></div>}
            </dl>
            {a.pagos.length > 0 && <table className="tabla"><thead><tr><th>Ministración</th><th className="der">Monto</th><th>Solicitada</th><th>Dispersada</th><th>Recibida</th></tr></thead>
              <tbody>{a.pagos.map((p) => <tr key={p.id}><td>{p.numero === 1 ? 'Primera' : 'Segunda'}{p.cancelada ? ' (no procede)' : ''}</td><td className="der">{pesos(p.monto)}</td><td>{fecha(p.solicitada) || '—'}</td>
                <td>{p.dispersada ? `${fecha(p.dispersada)} · ${p.medio}` : '—'}</td><td>{fecha(p.recibida) || '—'}</td></tr>)}</tbody></table>}
            {a.baja_fecha && <p className="error">Baja del {fecha(a.baja_fecha)}: {a.baja_motivo}. Acuerdo {a.baja_acuerdo}.</p>}
            {e.clave === 'firma_vencida' && <p className="error">El plazo para firmar venció el {fecha(a.limite_firma)}. Es causa de baja; la resuelve la instancia ejecutora con acuerdo del comité.</p>}
            {e.clave === 'incumplimiento' && <p className="error">Se verificó {a.pct}% de la superficie, menos del 70%. No hay segunda ministración y procede el reintegro; lo resuelve la instancia ejecutora.</p>}
            {e.toca && !mio(a) && !['firma_vencida', 'incumplimiento'].includes(e.clave) && <p className="nota">Siguiente paso: {e.texto.toLowerCase()}{e.pago ? ` ${e.pago}` : ''}. Le toca a: {QUIEN[e.toca]}.</p>}
            <div className="fila fin no-imprimir">
              {usuario.perfil === 'ejecutora' && e.clave === 'reintegro' && <button className="btn" onClick={() => enviar(a, 'reintegro')}>Registrar el depósito del reintegro</button>}
              {usuario.perfil === 'ejecutora' && !a.baja_fecha && !a.cerrada && <button className="btn fantasma" onClick={() => abrir(a, 'baja')}>Dar de baja</button>}
              {mio(a) && (['contrato', 'solicitar', 'recibido', 'comprobar'].includes(e.clave)
                ? <button className="btn" onClick={() => enviar(a, 'avanzar', {})}>{e.texto}{e.pago ? ` ${e.pago}` : ''}</button>
                : <button className="btn" onClick={() => abrir(a, 'paso')}>{e.texto}{e.pago ? ` ${e.pago}` : ''}</button>)}
            </div>
            {abierto === `${a.id}paso` && <div className="panel-apoyo">
              <Error texto={error} />
              {e.clave === 'notificar' && <Campo etiqueta="Medio por el que se notificó" ayuda="Desde hoy corren 10 días hábiles para firmar."><select value={f.medio} onChange={pon('medio')}>{MEDIOS.map((m) => <option key={m}>{m}</option>)}</select></Campo>}
              {e.clave === 'firmar' && <><p>La persona firma el Contrato de Adhesión {a.contrato} en la Delegación. Al registrarlo se calculan sus ministraciones.</p>
                {a.programa !== 'PSAHEM' && <label className="marca-linea"><input type="checkbox" checked={f.documento_bancario} onChange={pon('documento_bancario')} /> Entregó la copia del documento bancario</label>}</>}
              {e.clave === 'dispersar' && <Campo etiqueta="Medio de pago"><select value={f.medio} onChange={pon('medio')}><option value="transferencia">Transferencia</option><option value="cheque">Cheque</option></select></Campo>}
              {e.clave === 'verificar' && <><Campo etiqueta="Superficie con actividades realizadas (%)" ayuda="Con menos de 70% no hay segunda ministración y procede el reintegro."><input className="corto" type="number" min="0" max="100" value={f.pct} onChange={pon('pct')} /></Campo>
                <label className="marca-linea"><input type="checkbox" checked={f.minuta} onChange={pon('minuta')} /> Hay minuta de verificación firmada por la persona beneficiaria y el técnico</label></>}
              <div className="fila fin"><button className="btn" onClick={() => enviar(a, 'avanzar', f)}>Guardar</button></div>
            </div>}
            {abierto === `${a.id}baja` && <div className="panel-apoyo">
              <Error texto={error} />
              <div className="rejilla"><Campo etiqueta="Causa de la baja" ancho="doble"><input value={f.motivo} onChange={pon('motivo')} placeholder="No acudió a firmar el contrato en el plazo" /></Campo>
                <Campo etiqueta="Acuerdo del comité"><input value={f.acuerdo} onChange={pon('acuerdo')} placeholder="CT-05/2026" /></Campo></div>
              <p className="nota">Lo ya pagado ({pesos(pagado)}) queda por reintegrar. Lo que se libere se puede reasignar a la lista de espera en Asignación.</p>
              <div className="fila fin"><button className="btn" onClick={() => enviar(a, 'baja', f)}>Confirmar la baja</button></div>
            </div>}
          </article>);
      })}
    </section>
  );
}
