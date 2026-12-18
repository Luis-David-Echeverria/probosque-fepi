import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import limites from '../datos/municipiosGeo.json';
import { api } from '../api.js';
import { Campo, Error } from './comunes.jsx';

const ESTADO = '15';
const ha = (n) => `${Math.round(n).toLocaleString('es-MX')} ha`;
const signo = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toLocaleString('es-MX', { maximumFractionDigits: 1 });
// Qué se colorea en el mapa: cada vista da el valor de un municipio, los cortes de sus rangos y un color por rango.
const VISTAS = {
  bosque: { nombre: 'Bosque', unidad: '% del municipio con bosque', valor: (m) => m.pctBosque, cortes: [5, 15, 30, 45, 60], colores: ['#eef3df', '#cfe3ae', '#9fcb85', '#5fa862', '#2d7f48', '#12502f'] },
  perdida: { nombre: 'Pérdida de bosque', unidad: '% del bosque inicial que se perdió', valor: (m) => m.perdidaPct, cortes: [5, 10, 20, 35, 50], colores: ['#fbf0d9', '#f6d39a', '#eda865', '#dc7746', '#b9472f', '#7f2018'] },
  cambio: { nombre: 'Cambio neto', unidad: '% de cambio del bosque', valor: (m) => m.cambioPct, cortes: [-10, -3, 3, 10], colores: ['#b9472f', '#eda865', '#efeadb', '#9fcb85', '#2d7f48'] },
};
const colorDe = (vista, v) => (v == null ? '#cfcabb' : vista.colores[vista.cortes.findIndex((c) => v < c) < 0 ? vista.cortes.length : vista.cortes.findIndex((c) => v < c)]);
const rangos = ({ cortes }) => [`menos de ${cortes[0]}`, ...cortes.slice(1).map((c, i) => `${cortes[i]} a ${c}`), `${cortes.at(-1)} o más`];

// Mapa del estado con Leaflet: municipios coloreados según la vista y, si se pide, el bosque que dibuja MapBiomas para el año final.
function Mapa({ municipios, vista, elegido, alElegir, capa }) {
  const caja = useRef(null), m = useRef(null);
  useEffect(() => {
    const mapa = L.map(caja.current, { scrollWheelZoom: false, zoomSnap: 0.25 });
    const calles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 16, attribution: '© OpenStreetMap' }).addTo(mapa);
    const satelite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16, attribution: 'Imagen: Esri, Maxar, Earthstar Geographics' });
    L.control.layers({ Mapa: calles, Satélite: satelite }, null, { collapsed: false }).addTo(mapa);
    mapa.attributionControl.setPrefix(false).addAttribution('Bosque: MapBiomas México (CC-BY)');
    const poligonos = L.geoJSON(limites).addTo(mapa);
    mapa.fitBounds(poligonos.getBounds());
    m.current = { mapa, poligonos };
    return () => mapa.remove();
  }, []);
  useEffect(() => {
    const { poligonos } = m.current, por = Object.fromEntries(municipios.map((x) => [x.clave, x]));
    poligonos.eachLayer((p) => {
      const { clave, nombre } = p.feature.properties, d = por[clave], v = d && vista.valor(d), mio = clave === elegido;
      p.setStyle({ fillColor: colorDe(vista, v), fillOpacity: capa ? 0 : 0.82, color: mio ? '#17261d' : capa ? '#17261d' : '#fff', weight: mio ? 3 : capa ? 0.6 : 0.8 });
      if (mio) p.bringToFront();
      p.off('click').on('click', () => alElegir(clave));
      p.unbindTooltip().bindTooltip(`<b>${nombre}</b>${v == null ? '' : `<br>${v.toLocaleString('es-MX')} ${vista.unidad}`}`, { sticky: true });
    });
  }, [municipios, vista, elegido, capa, alElegir]);
  useEffect(() => {
    if (!capa) return undefined;
    const bosque = L.tileLayer(capa, { maxZoom: 16, opacity: 0.85 }).addTo(m.current.mapa);
    return () => bosque.remove();
  }, [capa]);
  return <div ref={caja} className="mf-mapa" role="application" aria-label="Mapa del Estado de México por municipio" />;
}

// Bosque de cada año, con el periodo elegido resaltado.
function LineaBosque({ serie, desde, hasta }) {
  const W = 640, H = 230, izq = 64, der = 12, arr = 14, aba = 28, v = serie.map((s) => s.bosque);
  const min = Math.min(...v), max = Math.max(...v), holgura = (max - min || max || 1) * 0.15, y0 = Math.max(0, min - holgura), y1 = max + holgura;
  const x = (i) => izq + (i * (W - izq - der)) / (serie.length - 1), y = (n) => arr + ((y1 - n) * (H - arr - aba)) / (y1 - y0);
  const ia = serie.findIndex((s) => s.anio === desde), ib = serie.findIndex((s) => s.anio === hasta);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mf-grafica" role="img" aria-label={`Superficie de bosque por año, de ${serie[0].anio} a ${serie.at(-1).anio}`}>
      <rect x={x(ia)} y={arr} width={x(ib) - x(ia)} height={H - arr - aba} className="periodo" />
      {[y0, (y0 + y1) / 2, y1].map((n) => <g key={n}><line x1={izq} x2={W - der} y1={y(n)} y2={y(n)} className="guia" /><text x={izq - 8} y={y(n) + 4} textAnchor="end">{Math.round(n).toLocaleString('es-MX')}</text></g>)}
      {serie.map((s, i) => s.anio % 5 === 0 && <text key={s.anio} x={x(i)} y={H - 8} textAnchor="middle">{s.anio}</text>)}
      <polyline points={serie.map((s, i) => `${x(i)},${y(s.bosque)}`).join(' ')} className="linea" />
      {serie.map((s, i) => <circle key={s.anio} cx={x(i)} cy={y(s.bosque)} r={i === ia || i === ib ? 5 : 2.5} className={i === ia || i === ib ? 'punto fuerte' : 'punto'}><title>{`${s.anio}: ${ha(s.bosque)}`}</title></circle>)}
    </svg>
  );
}

// Pérdida (hacia abajo) y ganancia (hacia arriba) de bosque de cada año respecto del anterior.
function BarrasCambio({ serie, desde, hasta }) {
  const W = 640, H = 230, izq = 64, der = 12, arr = 14, aba = 28, datos = serie.slice(1), tope = Math.max(1, ...datos.flatMap((s) => [s.perdida, s.ganancia]));
  const paso = (W - izq - der) / datos.length, medio = arr + (H - arr - aba) / 2, alto = (n) => (n * (H - arr - aba)) / 2 / tope;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mf-grafica" role="img" aria-label="Pérdida y ganancia de bosque de cada año">
      {[tope, 0, -tope].map((n) => <g key={n}><line x1={izq} x2={W - der} y1={medio - alto(n)} y2={medio - alto(n)} className="guia" /><text x={izq - 8} y={medio - alto(n) + 4} textAnchor="end">{Math.abs(Math.round(n)).toLocaleString('es-MX')}</text></g>)}
      {datos.map((s, i) => {
        const fuera = s.anio <= desde || s.anio > hasta ? ' fuera' : '', cx = izq + i * paso + paso * 0.15, ancho = paso * 0.7;
        return (
          <g key={s.anio}>
            <rect x={cx} y={medio - alto(s.ganancia)} width={ancho} height={alto(s.ganancia)} className={`gana${fuera}`}><title>{`${s.anio}: se ganaron ${ha(s.ganancia)}`}</title></rect>
            <rect x={cx} y={medio} width={ancho} height={alto(s.perdida)} className={`pierde${fuera}`}><title>{`${s.anio}: se perdieron ${ha(s.perdida)}`}</title></rect>
            {s.anio % 5 === 0 && <text x={cx + ancho / 2} y={H - 8} textAnchor="middle">{s.anio}</text>}
          </g>
        );
      })}
    </svg>
  );
}

export default function MasaForestal() {
  const [base, setBase] = useState(null), [municipios, setMunicipios] = useState([]), [d, setD] = useState(null), [error, setError] = useState('');
  const [f, setF] = useState({ clave: ESTADO, desde: 2000, hasta: 2025, vista: 'bosque' }), [verCapa, setVerCapa] = useState(false), [capa, setCapa] = useState(null);
  const valido = f.desde < f.hasta, periodo = `desde=${f.desde}&hasta=${f.hasta}`;
  useEffect(() => { api('/publico/masa-forestal').then((b) => { setBase(b); setF((x) => ({ ...x, hasta: b.anios.at(-1) })); }).catch((e) => setError(e.message)); }, []);
  useEffect(() => { if (valido) api(`/publico/masa-forestal/mapa?${periodo}`).then(setMunicipios).catch((e) => setError(e.message)); }, [periodo, valido]);
  useEffect(() => { if (valido) api(`/publico/masa-forestal/territorios/${f.clave}?${periodo}`).then((r) => { setD(r); setError(''); }).catch((e) => setError(e.message)); }, [f.clave, periodo, valido]);
  useEffect(() => {
    if (!verCapa) return setCapa(null);
    let vigente = true;
    api(`/publico/masa-forestal/capa?anio=${f.hasta}`).then((r) => { if (!vigente) return; setCapa(r.url); if (!r.url) { setVerCapa(false); setError('El mapa de bosque de MapBiomas no está disponible en este momento.'); } }).catch(() => setVerCapa(false));
    return () => { vigente = false; };
  }, [verCapa, f.hasta]);
  const elegir = useRef((clave) => setF((x) => ({ ...x, clave: x.clave === clave ? ESTADO : clave }))).current;
  const pon = (campo) => (e) => setF({ ...f, [campo]: /desde|hasta/.test(campo) ? Number(e.target.value) : e.target.value });
  if (!base) return <section><h1>Masa forestal</h1><Error texto={error} /></section>;
  const vista = VISTAS[f.vista], c = d?.comparacion;
  return (
    <section>
      <h1>Masa forestal</h1>
      <div className="tarjeta mf-filtros">
        <Campo etiqueta="Territorio"><select value={f.clave} onChange={pon('clave')}>{base.territorios.map((t) => <option key={t.clave} value={t.clave}>{t.nombre}</option>)}</select></Campo>
        <Campo etiqueta="Año inicial"><select value={f.desde} onChange={pon('desde')}>{base.anios.slice(0, -1).map((a) => <option key={a}>{a}</option>)}</select></Campo>
        <Campo etiqueta="Año final"><select value={f.hasta} onChange={pon('hasta')}>{base.anios.slice(1).map((a) => <option key={a}>{a}</option>)}</select></Campo>
        <Campo etiqueta="Colorear el mapa por"><select value={f.vista} onChange={pon('vista')}>{Object.entries(VISTAS).map(([k, v]) => <option key={k} value={k}>{v.nombre}</option>)}</select></Campo>
      </div>
      <Error texto={valido ? error : 'El año inicial debe ser anterior al final.'} />
      <div className="tarjeta">
        <Mapa municipios={municipios} vista={vista} elegido={f.clave} alElegir={elegir} capa={capa} />
        <div className="mf-pie">
          {capa ? <span className="mf-leyenda"><span><i style={{ background: '#329c5a' }} />Bosque en {f.hasta}</span></span>
            : <span className="mf-leyenda"><b>{vista.unidad}</b>{rangos(vista).map((r, i) => <span key={r}><i style={{ background: vista.colores[i] }} />{r}</span>)}</span>}
          <label className="marca-linea"><input type="checkbox" checked={verCapa} onChange={(e) => setVerCapa(e.target.checked)} /> Ver el bosque de {f.hasta} sobre el mapa</label>
        </div>
      </div>
      {c && valido && <>
        <h2>{c.nombre}</h2>
        <div className="mf-cifras">
          <div><span>Bosque en {c.hasta}</span><b>{ha(c.bosqueHasta)}</b><small>{c.pctBosque.toLocaleString('es-MX')}% del territorio</small></div>
          <div className="pierde"><span>Pérdida de {c.desde} a {c.hasta}</span><b>{ha(c.perdida)}</b>{c.perdidaPct != null && <small>{c.perdidaPct.toLocaleString('es-MX')}% del bosque de {c.desde}</small>}</div>
          <div className="gana"><span>Ganancia de {c.desde} a {c.hasta}</span><b>{ha(c.ganancia)}</b></div>
          <div><span>Cambio neto</span><b>{signo(Math.round(c.cambio))} ha</b>{c.cambioPct != null && <small>{signo(c.cambioPct)}% respecto de {c.desde}</small>}</div>
        </div>
        <div className="dos">
          <div className="tarjeta"><h3>Bosque por año (hectáreas)</h3><LineaBosque serie={d.serie} desde={c.desde} hasta={c.hasta} /></div>
          <div className="tarjeta"><h3>Ganancia y pérdida de cada año (hectáreas)</h3><BarrasCambio serie={d.serie} desde={c.desde} hasta={c.hasta} />
            <span className="mf-leyenda"><span><i className="gana" />Ganancia</span><span><i className="pierde" />Pérdida</span></span></div>
        </div>
        <div className="tarjeta">
          <h3>Cobertura y uso del suelo</h3>
          <table>
            <thead><tr><th>Clase</th><th className="der">{c.desde}</th><th className="der">{c.hasta}</th><th className="der">Cambio</th></tr></thead>
            <tbody>{c.usos.map((u) => (
              <tr key={u.clase}><td><i className="mf-clase" style={{ background: u.color }} />{u.nombre}</td><td className="der">{ha(u.desde)}</td><td className="der">{ha(u.hasta)}</td><td className="der">{signo(Math.round(u.cambio))} ha</td></tr>))}</tbody>
          </table>
        </div>
      </>}
    </section>
  );
}
