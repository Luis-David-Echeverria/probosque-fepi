import { useEffect, useState } from 'react';
import { api, pesos } from '../api.js';
import { Campo } from './comunes.jsx';
const ZONAS = [['templada', 'Bosque templado'], ['tropical', 'Bosque tropical caducifolio'], ['semiarida', 'Zona semiárida']];
export default function Calculadora() {
  const [conceptos, setConceptos] = useState([]);
  const [f, setF] = useState({ concepto: '', superficie: '', zona: 'templada', arboles: '', cobertura: '', fsc: false });
  const [r, setR] = useState(null);
  useEffect(() => { api('/publico/convocatoria').then((c) => setConceptos(c.conceptos || [])).catch(() => {}); }, []);
  const k = conceptos.find((x) => String(x.id) === f.concepto); const metodo = k?.params?.metodo;
  useEffect(() => {
    if (!k || !f.superficie) return setR(null);
    const t = setTimeout(() => api('/publico/calculadora', { metodo: 'POST', cuerpo: { ...f, concepto: k.id } }).then(setR).catch(() => setR(null)), 200);
    return () => clearTimeout(t);
  }, [f, k]);
  const pon = (campo) => (e) => setF({ ...f, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return (
    <section>
      <h1>Calculadora de masa forestal</h1>
      <p className="aviso">Versión provisional. Con lo que dicen la convocatoria y las reglas, calcula la densidad o cobertura arbolada del predio, revisa los límites del concepto y estima el apoyo. El resultado es orientativo: la superficie factible la determina el dictamen técnico.</p>
      <div className="dos">
        <div className="tarjeta">
          <Campo etiqueta="Concepto"><select value={f.concepto} onChange={pon('concepto')}><option value="">Elige un concepto</option>{conceptos.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></Campo>
          <Campo etiqueta="Superficie del predio a apoyar (hectáreas)"><input type="number" min="0" step="0.1" value={f.superficie} onChange={pon('superficie')} /></Campo>
          {metodo && <Campo etiqueta="Tipo de vegetación"><select value={f.zona} onChange={pon('zona')}>{ZONAS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></Campo>}
          {metodo === 'densidad' && <Campo etiqueta="Número de árboles en esa superficie" ayuda={`El 100% de densidad son ${k.params.arbolesPorHa100.toLocaleString('es-MX')} árboles por hectárea.`}><input type="number" min="0" value={f.arboles} onChange={pon('arboles')} /></Campo>}
          {metodo === 'cobertura' && <Campo etiqueta="Cobertura arbolada (%)" ayuda="Porcentaje del terreno cubierto por la copa de los árboles."><input type="number" min="0" max="100" value={f.cobertura} onChange={pon('cobertura')} /></Campo>}
          {k?.params?.montoFsc && <label className="marca-linea"><input type="checkbox" checked={f.fsc} onChange={pon('fsc')} /> El predio tiene certificación FSC</label>}
        </div>
        <div className="tarjeta resultado" aria-live="polite">
          {!r ? <p className="nota">Elige un concepto y captura los datos del predio.</p> : <>
            <p className={`veredicto ${r.elegible ? 'si' : 'no'}`}>{r.elegible ? 'Cumple con los criterios' : 'No cumple con los criterios'}</p>
            {r.densidad != null && <div className="medidor"><div className="fila entre"><span>{metodo === 'densidad' ? 'Densidad arbolada' : 'Cobertura arbolada'}</span><b>{r.densidad.toFixed(1)}%</b></div>
              <div className="riel"><i style={{ width: `${Math.min(100, r.densidad)}%` }} className={r.densidad >= r.minimo ? 'ok' : 'mal'} /><em style={{ left: `${r.minimo}%` }} /></div>
              <small>Mínimo para este tipo de vegetación: {r.minimo}%</small></div>}
            {r.monto != null && <div className="monto"><span>Apoyo estimado</span><b>{pesos(r.monto)}</b><small>{r.superficiePagable} ha × {pesos(r.cuota)} por hectárea</small></div>}
            {r.avisos?.map((a) => <p className="nota" key={a}>{a}</p>)}
            {k?.params?.fuente && <p className="fuente">Fuente de los parámetros: {k.params.fuente}</p>}
          </>}
        </div>
      </div>
    </section>
  );
}
