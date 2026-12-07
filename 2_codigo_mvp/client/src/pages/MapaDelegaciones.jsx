import { useState } from 'react';
import mapa from '../datos/mapaMunicipios.json';

// Un color por Delegación, en el orden de sus claves (01 a 09).
const COLORES = { '01': '#178a5a', '02': '#4a5fc4', '03': '#e0823a', '04': '#a2569b', '05': '#d4b22a', '06': '#d2584f', '07': '#2a9fc0', '08': '#8a6a4a', '09': '#7c8f2c' };

// Mapa del Estado de México por Delegación Regional Forestal. Al pasar o tocar un municipio se muestra su Delegación.
export default function MapaDelegaciones({ delegaciones }) {
  const [fija, setFija] = useState(null);        // Delegación elegida con clic
  const [sobre, setSobre] = useState(null);      // municipio bajo el cursor
  const deMunicipio = {};
  for (const d of delegaciones) for (const m of d.municipios.split(', ')) deMunicipio[m] = d.clave;
  const activa = (sobre && deMunicipio[sobre]) || fija;
  const d = delegaciones.find((x) => x.clave === activa);
  return (
    <div className="tarjeta mapa">
      <div className="mapa-dibujo">
        <svg viewBox={`0 0 ${mapa.ancho} ${mapa.alto}`} role="img" aria-label="Mapa del Estado de México dividido por Delegación Regional Forestal" onMouseLeave={() => setSobre(null)}>
          {mapa.municipios.map((m) => {
            const clave = deMunicipio[m.nombre];
            return (
              <path key={m.nombre} d={m.d} fill={COLORES[clave] || '#c9d2cc'} className={activa && clave !== activa ? 'tenue' : sobre === m.nombre ? 'sobre' : ''}
                onMouseEnter={() => setSobre(m.nombre)} onClick={() => setFija(clave === fija ? null : clave)}><title>{m.nombre}</title></path>
            );
          })}
        </svg>
      </div>
      <div className="mapa-lado">
        <div className="mapa-claves">
          {delegaciones.map((x) => (
            <button type="button" key={x.clave} className={x.clave === activa ? 'activa' : ''} aria-pressed={x.clave === fija} onClick={() => setFija(x.clave === fija ? null : x.clave)}>
              <i style={{ background: COLORES[x.clave] }} />{x.nombre}
            </button>
          ))}
        </div>
        <div className="mapa-ficha" aria-live="polite">
          {d ? (
            <>
              <h3>Delegación Regional Forestal {d.nombre}</h3>
              {sobre && <p className="mapa-municipio">{sobre}</p>}
              <p>{d.direccion}</p>
              <p>{d.telefono ? <>Teléfono <b>{d.telefono}</b></> : 'La convocatoria no publica teléfono de esta oficina.'}</p>
              <p className="nota">Atiende {d.municipios.split(', ').length} municipios: {d.municipios}.</p>
            </>
          ) : <p className="nota">Pasa el cursor por el mapa o elige una Delegación para ver su oficina y los municipios que atiende.</p>}
        </div>
      </div>
    </div>
  );
}
