// Silueta de bosque de coníferas para la portada: dos hileras de árboles sobre una loma. Es decorativa.
function hilera(semilla, base, alto, paso) {
  let s = semilla; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let d = `M0,120 L0,${base}`;
  for (let x = 0; x < 1200; x += paso) {
    const loma = base + Math.sin(x / 190 + semilla) * 9, h = alto * (0.55 + azar() * 0.6), w = paso * (0.75 + azar() * 0.4);
    d += ` L${x},${loma.toFixed(1)} L${(x + w / 2).toFixed(1)},${(loma - h).toFixed(1)} L${(x + w).toFixed(1)},${loma.toFixed(1)}`;
  }
  return d + ' L1200,120 Z';
}
export default function Bosque() {
  return (
    <svg className="bosque" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={hilera(7, 58, 46, 30)} fill="#2f7350" />
      <path d={hilera(23, 82, 60, 40)} fill="#174630" />
    </svg>
  );
}
