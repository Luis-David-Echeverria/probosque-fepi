import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { utmALatLon } from '../../../server/src/geo.js';

// Polígono del predio sobre la imagen de satélite. vertices: [[X, Y]] en UTM zona 14 norte.
export default function MapaPredio({ vertices }) {
  const caja = useRef(null), m = useRef(null);
  useEffect(() => {
    const mapa = L.map(caja.current, { scrollWheelZoom: false });
    const satelite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 18, attribution: 'Imagen: Esri, Maxar, Earthstar Geographics' }).addTo(mapa);
    const calles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' });
    L.control.layers({ Satélite: satelite, Mapa: calles }, null, { collapsed: false }).addTo(mapa);
    mapa.attributionControl.setPrefix(false);
    m.current = { mapa, capa: L.layerGroup().addTo(mapa) };
    return () => mapa.remove();
  }, []);
  useEffect(() => {
    const { mapa, capa } = m.current, puntos = vertices.map(([x, y]) => utmALatLon(x, y));
    capa.clearLayers();
    const poligono = L.polygon(puntos, { color: '#ffd166', weight: 3, fillColor: '#ffd166', fillOpacity: 0.18 }).addTo(capa);
    puntos.forEach((p, i) => L.circleMarker(p, { radius: 5, color: '#17261d', weight: 1, fillColor: '#ffd166', fillOpacity: 1 }).bindTooltip(String(i + 1), { permanent: true, direction: 'top', className: 'mp-vertice' }).addTo(capa));
    mapa.fitBounds(poligono.getBounds(), { padding: [30, 30], maxZoom: 17 });
  }, [JSON.stringify(vertices)]);
  return <div className="mp-mapa" ref={caja} role="img" aria-label={`Polígono del predio con ${vertices.length} vértices sobre la imagen de satélite`} />;
}
