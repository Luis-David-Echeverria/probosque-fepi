import { useState } from 'react';
import { fecha } from '../api.js';
import { Campo, Persona, nombreCompleto } from './comunes.jsx';

// Visita en campo: lo que la Delegación midió en el predio. De aquí salen la superficie y las medidas que usa el dictamen técnico.
const ZONAS = [['templada', 'Bosque templado'], ['tropical', 'Bosque tropical caducifolio'], ['semiarida', 'Zona semiárida']];
// Al corregir una visita ya guardada, los dos últimos nombres son los apellidos.
const enPartes = (t) => { const p = (t || '').split(' ').filter(Boolean); return p.length > 2 ? { nombre: p.slice(0, -2).join(' '), ap1: p.at(-2), ap2: p.at(-1) } : { nombre: p[0] || '', ap1: p[1] || '' }; };
const leerVertices = (texto) => texto.split('\n').map((l) => l.trim().split(/[\s,;]+/).map(Number)).filter((v) => v.length >= 2 && v.every((n) => !isNaN(n)));
const areaDe = (v) => (v.length < 3 ? null : Math.round(Math.abs(v.reduce((t, [x, y], i) => { const [a, b] = v[(i + 1) % v.length]; return t + x * b - a * y; }, 0)) / 2 / 100) / 100);

export function Croquis({ vertices }) {
  if (!vertices || vertices.length < 3) return null;
  const xs = vertices.map((v) => v[0]), ys = vertices.map((v) => v[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), lado = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0) || 1;
  const p = vertices.map(([x, y]) => [20 + ((x - x0) / lado) * 160, 180 - ((y - y0) / lado) * 160]);
  return (
    <svg className="croquis" viewBox="0 0 200 200" role="img" aria-label={`Croquis del predio con ${vertices.length} vértices`}>
      <polygon points={p.map((v) => v.join()).join(' ')} />{p.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="3" /><text x={x + (x > 100 ? 6 : -13)} y={y + (y > 100 ? 13 : -5)}>{i + 1}</text></g>)}
    </svg>);
}

export function FormularioVisita({ s, hoy, guardar }) {
  const v = s.visita;
  const [f, setF] = useState({ fecha: v?.fecha || hoy, tecnico: enPartes(v?.tecnico), observaciones: v?.observaciones || '', vertices: (v?.poligono || []).map((x) => x.join(', ')).join('\n'),
    conceptos: s.conceptos.map((k) => ({ id: k.id, superficie: k.superficie, zona: k.datos?.zona || 'templada', cobertura: '', arboles: '', ...v?.conceptos.find((x) => x.id === k.id) })) });
  const pon = (campo) => (e) => setF({ ...f, [campo]: e.target.value });
  const ponK = (id, campo) => (e) => setF({ ...f, conceptos: f.conceptos.map((k) => (k.id === id ? { ...k, [campo]: e.target.value } : k)) });
  const vertices = leerVertices(f.vertices), area = areaDe(vertices);
  return (
    <form onSubmit={(e) => { e.preventDefault(); guardar({ ...f, tecnico: nombreCompleto(f.tecnico), poligono: vertices }); }}>
      <div className="rejilla">
        <Campo etiqueta="Fecha de la visita"><input type="date" value={f.fecha} min={s.fecha_recepcion} max={hoy} onChange={pon('fecha')} required /></Campo>
      </div>
      <Persona etiqueta="Quién hizo la visita" valor={f.tecnico} alCambiar={(tecnico) => setF({ ...f, tecnico })} obligatorio />
      {s.conceptos.map((k) => {
        const d = f.conceptos.find((x) => x.id === k.id), metodo = k.params?.metodo;
        return (
          <fieldset key={k.id}><legend>{k.nombre}</legend>
            <div className="rejilla">
              <Campo etiqueta="Superficie medida (ha)" ayuda={`Solicitó ${k.superficie} ha.`}><input type="number" min="0.1" step="0.1" value={d.superficie} onChange={ponK(k.id, 'superficie')} required /></Campo>
              {metodo && <Campo etiqueta="Tipo de vegetación"><select value={d.zona} onChange={ponK(k.id, 'zona')}>{ZONAS.map(([x, n]) => <option key={x} value={x}>{n}</option>)}</select></Campo>}
              {metodo === 'cobertura' && <Campo etiqueta="Cobertura arbolada (%)"><input type="number" min="0" max="100" step="0.1" value={d.cobertura} onChange={ponK(k.id, 'cobertura')} required /></Campo>}
              {metodo === 'densidad' && <Campo etiqueta="Número de árboles"><input type="number" min="1" value={d.arboles} onChange={ponK(k.id, 'arboles')} required /></Campo>}
            </div>
          </fieldset>);
      })}
      <div className="dos">
        <Campo etiqueta="Vértices del polígono (X, Y en UTM)" ayuda="Un vértice por renglón."><textarea rows="6" value={f.vertices} onChange={pon('vertices')} placeholder={'430000, 2130000\n430350, 2130000\n430350, 2130200'} /></Campo>
        {area != null && <div className="croquis-caja"><Croquis vertices={vertices} /><p className="nota"><b>{area} ha</b> dentro del polígono.</p></div>}
      </div>
      <Campo etiqueta="Observaciones"><input value={f.observaciones} onChange={pon('observaciones')} /></Campo>
      <div className="fila fin"><button className="btn">Guardar la visita</button></div>
    </form>);
}

export const medidaTexto = (m) => [`${m.superficie} ha medidas`, m.zona && ZONAS.find(([x]) => x === m.zona)[1].toLowerCase(), m.cobertura != null && `cobertura de ${m.cobertura}%`, m.arboles != null && `${Number(m.arboles).toLocaleString('es-MX')} árboles`].filter(Boolean).join(', ');
export function DatosVisita({ visita, conceptos }) {
  return (
    <div className="visita">
      <div><p><b>{fecha(visita.fecha, true)}</b> · {visita.tecnico}</p>
        <ul className="avisos">{visita.conceptos.map((m) => <li key={m.id}>{conceptos.find((k) => k.id === m.id)?.nombre}: {medidaTexto(m)}</li>)}</ul>
        {visita.superficie_poligono && <p className="nota">Superficie del polígono: {visita.superficie_poligono} ha.</p>}
        {visita.observaciones && <p className="nota">{visita.observaciones}</p>}</div>
      <Croquis vertices={visita.poligono} />
    </div>);
}
