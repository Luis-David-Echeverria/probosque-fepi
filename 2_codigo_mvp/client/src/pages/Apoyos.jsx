import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, cantidad, fecha, pesos } from '../api.js';
import { Archivo, Campo, CORTOS, Documento, Error } from './comunes.jsx';

// Seguimiento de los apoyos aprobados: contrato, firma, pagos, informe final, verificación y cierre (HU-14, HU-15, HU-16, HU-17 y HU-19).
// El sistema dice en qué etapa va cada apoyo y a quién le toca el siguiente paso; cada quien solo puede dar el suyo.
const QUIEN = { area: 'Área responsable', ventanilla: 'Delegación', finanzas: 'Administración y Finanzas', ejecutora: 'Instancia ejecutora' };
const TRAMOS = ['Contrato', 'Firma', 'Primer pago', 'Informe final', 'Verificación', 'Cierre'], TRAMOS_PEG = ['Contrato', 'Firma', 'Primer periodo', 'Segundo periodo', 'Tercer periodo', 'Cuarto periodo', 'Cierre'];
const ORDINAL = ['Primera', 'Segunda', 'Tercera', 'Cuarta'];
const AVANCE = { contrato: 0, notificar: 1, firmar: 1, firma_vencida: 1, solicitar: 2, dispersar: 2, recibido: 2, comprobar: 3, verificar: 4, incumplimiento: 4, cerrado: 6 };
const avanceDe = (a) => { const e = a.etapa; if (a.baja_fecha) return -1; if (a.programa !== 'PEG') return AVANCE[e.clave] + (e.pago === 2 ? 3 : 0); return e.clave === 'cerrado' ? 7 : e.clave === 'informar' ? 6 : e.pago ? e.pago + 1 : AVANCE[e.clave] ?? 1; };
const MEDIOS = ['Teléfono', 'Correo electrónico', 'Visita domiciliaria', 'En ventanilla'];
export default function Apoyos({ usuario }) {
  const [todos, setLista] = useState(null); const [error, setError] = useState(''); const [abierto, setAbierto] = useState(null); const [f, setF] = useState({}); const [vista, setVista] = useState(null), [programa, setPrograma] = useState('');
  const cargar = () => api('/apoyos').then(setLista).catch((x) => setError(x.message));
  useEffect(() => { cargar(); }, []);
  if (!todos) return error ? <Error texto={error} /> : <p className="nota">Cargando…</p>;
  const lista = todos.filter((a) => !programa || a.programa === programa);
  const plantaMia = (a) => a.programa === 'PLAN' && !a.baja_fecha && !a.cerrada && ((usuario.perfil === 'area' && !a.planta) || (usuario.perfil === 'ventanilla' && a.planta && !a.planta.entregada));
  const mio = (a) => a.etapa.toca === usuario.perfil && (usuario.perfil === 'ejecutora' || !['firma_vencida', 'incumplimiento', 'reintegro'].includes(a.etapa.clave));
  const abrir = (a, modo) => { setError(''); setAbierto(abierto === `${a.id}${modo}` ? null : `${a.id}${modo}`); setF({ medio: a.etapa.clave !== 'dispersar' ? MEDIOS[0] : a.programa === 'PSAHEM' ? 'cheque' : 'transferencia', justificacion: '', pct: '', minuta: false, documento_bancario: false, motivo: '', acuerdo: '', esperados: 3, entregados: 3, especie: '', piezas: '', vivero: '' }); };
  const enviar = async (a, ruta, cuerpo) => { setError(''); try { await api(`/apoyos/${a.id}/${ruta}`, { metodo: 'POST', cuerpo }); setAbierto(null); await cargar(); } catch (x) { setError(x.message); } };
  const pon = (campo) => (e) => setF({ ...f, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const toca = (a) => mio(a) || plantaMia(a), VISTAS = [['mios', 'Te tocan', toca], ['curso', 'En curso', (a) => !a.cerrada && !a.baja_fecha], ['cerrados', 'Cerrados', (a) => !!a.cerrada], ['bajas', 'Bajas', (a) => !!a.baja_fecha], ['todos', 'Todos', () => true]];
  const actual = vista || (lista.some(toca) ? 'mios' : 'todos'), orden = lista.filter(VISTAS.find(([k]) => k === actual)[2]);
  return (
    <section>
      <div className="fila entre"><h1>Apoyos aprobados</h1><label className="campo en-linea"><span>Programa</span><select value={programa} onChange={(e) => { setPrograma(e.target.value); setAbierto(null); }}><option value="">Todos</option>{Object.entries(CORTOS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label></div>
      <div className="filtros">{VISTAS.map(([k, n, cond]) => <button key={k} className={actual === k ? 'on' : ''} onClick={() => { setVista(k); setAbierto(null); }}>{n} <b>{lista.filter(cond).length}</b></button>)}</div>
      <Error texto={!abierto ? error : ''} />
      {orden.length === 0 && <p className="tarjeta nota">No hay apoyos en esta vista.</p>}
      {orden.map((a) => {
        const e = a.etapa, peg = a.programa === 'PEG', n = avanceDe(a), tramos = peg ? TRAMOS_PEG : TRAMOS, pagado = a.pagos.filter((p) => p.dispersada).reduce((t, p) => t + p.monto, 0);
        return (
          <article className={`tarjeta apoyo con-borde ${a.programa}`} key={a.id}>
            <header className="fila entre">
              <div><span className={`etiqueta ${a.programa}`}>{CORTOS[a.programa]}</span><h2><Link className="mono" to={usuario.perfil !== 'finanzas' ? `/solicitudes/${a.solicitud_id}` : `/verificar?folio=${a.folio}`}>{a.folio}</Link> · {a.concepto}</h2>
                <p className="sub">{a.propuesta ? `${a.propuesta}, por ${a.persona}` : a.persona} · {a.municipio}, Delegación {a.delegacion_nombre}{a.contrato ? ` · contrato ${a.contrato}` : ''}</p></div>
              <span className={`estado ${a.baja_fecha ? 'no_factible' : e.clave === 'cerrado' ? 'factible' : ['firma_vencida', 'incumplimiento'].includes(e.clave) ? 'no_factible' : 'espera'}`}>{e.texto}{e.pago ? ` ${e.pago}` : ''}</span>
            </header>
            {!a.baja_fecha && <ol className={`tramos-apoyo ${peg ? 'siete' : ''}`} aria-label="Avance del apoyo">{tramos.map((t, i) => <li key={t} className={i < n ? 'hecho' : i === n ? 'actual' : ''}>{t}</li>)}</ol>}
            <dl className="datos cifras chicas">
              <div><dt>Apoyo aprobado</dt><dd>{a.monto === 0 ? 'Solo planta' : pesos(a.monto)}</dd></div>{!peg && <div><dt>Superficie</dt><dd>{cantidad(a.sup_factible, a.programa)}</dd></div>}<div><dt>Pagado</dt><dd>{pesos(pagado)}</dd></div>
              {a.limite_firma && !a.firmada && !a.baja_fecha && <div><dt>Firma a más tardar</dt><dd>{fecha(a.limite_firma)}</dd></div>}
              {a.pct != null && <div><dt>Realizado en campo</dt><dd>{a.pct}%</dd></div>}
              {a.baja_fecha && <div><dt>Por reintegrar</dt><dd>{a.reintegro_fecha ? 'Reintegrado' : pesos(a.reintegro)}</dd></div>}
            </dl>
            {a.pagos.length > 0 && <table className="tabla"><thead><tr><th>Ministración</th><th className="der">Monto</th><th>Solicitada</th><th>Dispersada</th><th>Recibida</th></tr></thead>
              <tbody>{a.pagos.map((p) => <tr key={p.id}><td>{ORDINAL[p.numero - 1]}{p.cancelada ? ' (no procede)' : ''}{p.reportes_entregados != null && <><br /><span className="gris">{p.reportes_entregados} de {p.reportes_esperados} reportes</span></>}</td><td className="der">{pesos(p.monto)}</td><td>{fecha(p.solicitada) || '—'}</td>
                <td>{p.dispersada ? `${fecha(p.dispersada)} · ${p.medio}` : '—'}</td><td>{fecha(p.recibida) || '—'}</td></tr>)}</tbody></table>}
            {a.baja_fecha && <p className="error">Baja del {fecha(a.baja_fecha)}: {a.baja_motivo}. Acuerdo {a.baja_acuerdo}.</p>}
            {e.clave === 'firma_vencida' && <p className="error">El plazo para firmar venció el {fecha(a.limite_firma)}.</p>}
            {e.clave === 'incumplimiento' && <p className="error">{peg ? 'Acumuló tres reportes mensuales sin entregar.' : `Se verificó ${a.pct}% de la superficie, menos del 70%.`}</p>}
            {a.planta && <p className="nota">Vale {a.planta.vale}: {a.planta.piezas.toLocaleString('es-MX')} piezas de {a.planta.especie} en {a.planta.vivero}, {a.planta.entregada ? `entregadas el ${fecha(a.planta.entregada)}` : `por recoger a más tardar el ${fecha(a.planta.limite)}`}.</p>}
            {e.toca && !mio(a) && !['firma_vencida', 'incumplimiento'].includes(e.clave) && <p className="nota">Siguiente paso: {e.texto.toLowerCase()}{e.pago ? ` ${e.pago}` : ''}. Le toca a: {QUIEN[e.toca]}.</p>}
            <div className="fila fin no-imprimir">
              {a.contrato && <Documento ruta={`contrato/${a.id}`} texto="Contrato de Adhesión" />}
              {a.informe_archivo && usuario.perfil !== 'finanzas' && <Archivo id={a.informe_archivo} nombre={a.informe_nombre} texto="Informe final enviado en línea" />}
              {usuario.perfil === 'ejecutora' && e.clave === 'reintegro' && <button className="btn" onClick={() => enviar(a, 'reintegro')}>Registrar el depósito del reintegro</button>}
              {usuario.perfil === 'ejecutora' && !a.baja_fecha && !a.cerrada && <button className="btn fantasma" onClick={() => abrir(a, 'baja')}>Dar de baja</button>}
              {usuario.perfil === 'area' && plantaMia(a) && <button className="btn fantasma" onClick={() => abrir(a, 'planta')}>Emitir el vale de planta</button>}
              {usuario.perfil === 'ventanilla' && plantaMia(a) && <button className="btn fantasma" onClick={() => enviar(a, 'planta/entregar')}>Registrar la entrega de planta</button>}
              {mio(a) && usuario.perfil !== 'ejecutora' && (['contrato', 'solicitar', 'recibido', 'comprobar', 'informar'].includes(e.clave)
                ? <button className="btn" onClick={() => enviar(a, 'avanzar', {})}>{e.texto}{e.pago ? ` ${e.pago}` : ''}</button>
                : <button className="btn" onClick={() => abrir(a, 'paso')}>{e.texto}{e.pago ? ` ${e.pago}` : ''}</button>)}
            </div>
            {abierto === `${a.id}paso` && <div className="panel-apoyo">
              <Error texto={error} />
              {e.clave === 'notificar' && <Campo etiqueta="Medio por el que se notificó" ayuda="Tiene 10 días hábiles para firmar."><select value={f.medio} onChange={pon('medio')}>{MEDIOS.map((m) => <option key={m}>{m}</option>)}</select></Campo>}
              {e.clave === 'firmar' && <><p>Contrato de Adhesión <b>{a.contrato}</b></p>
                {a.programa !== 'PSAHEM' && <label className="marca-linea"><input type="checkbox" checked={f.documento_bancario} onChange={pon('documento_bancario')} /> Entregó la copia del documento bancario</label>}</>}
              {e.clave === 'dispersar' && <div className="rejilla"><Campo etiqueta="Medio de pago"><select value={f.medio} onChange={pon('medio')}>{a.programa !== 'PSAHEM' && <option value="transferencia">Transferencia</option>}<option value="cheque">Cheque</option></select></Campo>
                {a.programa !== 'PSAHEM' && f.medio === 'cheque' && <Campo etiqueta="Causa justificada del cheque" ancho="doble"><input value={f.justificacion} onChange={pon('justificacion')} /></Campo>}</div>}
              {e.clave === 'reportes' && <div className="rejilla"><Campo etiqueta="Reportes que tocaban en el periodo"><input type="number" min="1" max="6" value={f.esperados} onChange={pon('esperados')} /></Campo><Campo etiqueta="Reportes entregados"><input type="number" min="0" max="6" value={f.entregados} onChange={pon('entregados')} /></Campo></div>}
              {e.clave === 'verificar' && <><Campo etiqueta="Superficie con actividades realizadas (%)" ayuda="El mínimo es 70%."><input className="corto" type="number" min="0" max="100" value={f.pct} onChange={pon('pct')} /></Campo>
                <label className="marca-linea"><input type="checkbox" checked={f.minuta} onChange={pon('minuta')} /> Hay minuta de verificación firmada por la persona beneficiaria y el técnico</label></>}
              <div className="fila fin"><button className="btn" onClick={() => enviar(a, 'avanzar', f)}>Guardar</button></div>
            </div>}
            {abierto === `${a.id}planta` && <div className="panel-apoyo">
              <Error texto={error} />
              <div className="rejilla"><Campo etiqueta="Especie"><input value={f.especie} onChange={pon('especie')} /></Campo><Campo etiqueta="Piezas" ayuda={`Hasta ${Math.floor(a.sup_factible * (a.params?.plantaMax || 2500)).toLocaleString('es-MX')}.`}><input type="number" min="1" value={f.piezas} onChange={pon('piezas')} /></Campo><Campo etiqueta="Vivero"><input value={f.vivero} onChange={pon('vivero')} /></Campo></div>
              <div className="fila fin"><button className="btn" onClick={() => enviar(a, 'planta', f)}>Emitir el vale</button></div>
            </div>}
            {abierto === `${a.id}baja` && <div className="panel-apoyo">
              <Error texto={error} />
              <div className="rejilla"><Campo etiqueta="Causa de la baja" ancho="doble"><input value={f.motivo} onChange={pon('motivo')} placeholder="No acudió a firmar el contrato en el plazo" /></Campo>
                <Campo etiqueta="Acuerdo del comité"><input value={f.acuerdo} onChange={pon('acuerdo')} placeholder="CT-05/2026" /></Campo></div>
              <p>Por reintegrar: <b>{pesos(pagado)}</b></p>
              <div className="fila fin"><button className="btn" onClick={() => enviar(a, 'baja', f)}>Confirmar la baja</button></div>
            </div>}
          </article>);
      })}
    </section>
  );
}
