// Generador de PDF propio, sin dependencias: texto, tablas, líneas y trazos en hojas tamaño carta con Helvetica.
// Alcanza para los documentos del expediente (dictámenes, contrato, nómina). No incrusta imágenes ni fuentes.
const ANCHOS = {};
const pon = (letras, w) => { for (const c of letras) ANCHOS[c] = w; };
pon(' .,;:!|\'ijlítfI/\\', 278); pon('r-()[]"*', 333); pon('abdeghnopquáéóúñ0123456789$#_?¿L«»', 556); pon('cksvxyzJ', 500); pon('m', 833); pon('wCDHNRUÚ', 722);
pon('ABEKPSVXYÁÉ', 667); pon('FTZ', 611); pon('GOQÓ', 778); pon('MÑ', 833); pon('W', 944); pon('%', 889); pon('·', 278); pon('°', 400);
const medir = (texto, tam, negrita) => [...texto].reduce((t, c) => t + (ANCHOS[c] ?? 556), 0) * tam / 1000 * (negrita ? 1.07 : 1);
// Lo que no existe en la codificación de la fuente se cambia por su equivalente simple.
const limpio = (s) => String(s ?? '').replace(/[–—]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/…/g, '...').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/[^\x20-\x7e\xa0-\xff]/g, ' ');
const escapar = (s) => limpio(s).replace(/([\\()])/g, '\\$1');
const n = (v) => Math.round(v * 100) / 100;

export function partir(texto, ancho, tam, negrita) {
  const lineas = [];
  for (const parrafo of limpio(texto).split('\n')) {
    let linea = '';
    for (const palabra of parrafo.split(' ')) {
      const prueba = linea ? `${linea} ${palabra}` : palabra;
      if (linea && medir(prueba, tam, negrita) > ancho) { lineas.push(linea); linea = palabra; } else linea = prueba;
    }
    lineas.push(linea);
  }
  return lineas;
}

const IZQ = 56, DER = 556, ARRIBA = 736, ABAJO = 64;
export class Pdf {
  constructor({ titulo, pie = '' }) { this.titulo = titulo; this.pie = pie; this.paginas = []; this.nueva(); }
  nueva() { this.ops = []; this.paginas.push(this.ops); this.y = ARRIBA; }
  cabe(alto) { if (this.y - alto < ABAJO) this.nueva(); }
  poner(s, x, y, tam = 10, negrita = false) { this.ops.push(`BT /${negrita ? 'F2' : 'F1'} ${tam} Tf ${n(x)} ${n(y)} Td (${escapar(s)}) Tj ET`); }
  raya(x1, y1, x2, y2, grosor = 0.5) { this.ops.push(`${grosor} w ${n(x1)} ${n(y1)} m ${n(x2)} ${n(y2)} l S`); }
  espacio(alto = 8) { this.y -= alto; }
  parrafo(texto, { tam = 10, negrita = false, x = IZQ, ancho = DER - x, centro = false, despues = 6 } = {}) {
    for (const l of partir(texto, ancho, tam, negrita)) {
      this.cabe(tam * 1.4); this.y -= tam * 1.4;
      this.poner(l, centro ? x + (ancho - medir(l, tam, negrita)) / 2 : x, this.y, tam, negrita);
    }
    this.y -= despues; return this;
  }
  encabezado(nombre, detalle) {
    this.parrafo('Protectora de Bosques del Estado de México (PROBOSQUE)', { tam: 9, centro: true, despues: 0 });
    this.parrafo(nombre, { tam: 15, negrita: true, centro: true, despues: 2 });
    if (detalle) this.parrafo(detalle, { tam: 10, centro: true, despues: 4 });
    this.raya(IZQ, this.y, DER, this.y, 1); this.y -= 8; return this;
  }
  seccion(texto) { this.cabe(40); this.y -= 6; return this.parrafo(texto, { tam: 11, negrita: true, despues: 4 }); }
  // pares: [[etiqueta, valor]]; los vacíos no se escriben
  datos(pares, anchoEtiqueta = 150) {
    for (const [k, v] of pares.filter(([, x]) => x != null && x !== '' && x !== false)) {
      const lineas = partir(String(v), DER - IZQ - anchoEtiqueta, 10);
      this.cabe(14 * lineas.length); this.poner(k, IZQ, this.y - 14, 10, true);
      for (const l of lineas) { this.y -= 14; this.poner(l, IZQ + anchoEtiqueta, this.y, 10); }
    }
    this.y -= 6; return this;
  }
  lista(renglones, numerada = false) {
    renglones.forEach((r, i) => {
      const lineas = partir(r, DER - IZQ - 18, 10); this.cabe(14 * lineas.length); this.poner(numerada ? `${i + 1}.` : '-', IZQ + 2, this.y - 14, 10);
      for (const l of lineas) { this.y -= 14; this.poner(l, IZQ + 18, this.y, 10); }
    });
    this.y -= 6; return this;
  }
  // columnas: [[título, ancho, 'der'?]]; filas: arreglos de texto
  tabla(columnas, filas) {
    const total = columnas.reduce((t, c) => t + c[1], 0), escala = (DER - IZQ) / total, cols = columnas.map(([t, w, a]) => [t, w * escala, a]);
    const fila = (celdas, negrita) => {
      const partes = celdas.map((c, i) => partir(String(c ?? ''), cols[i][1] - 8, 9, negrita)), alto = Math.max(...partes.map((p) => p.length)) * 12 + 6;
      this.cabe(alto); let x = IZQ;
      partes.forEach((p, i) => { p.forEach((l, j) => this.poner(l, cols[i][2] === 'der' ? x + cols[i][1] - 4 - medir(l, 9, negrita) : x + 4, this.y - 12 - j * 12, 9, negrita)); x += cols[i][1]; });
      this.y -= alto; this.raya(IZQ, this.y, DER, this.y, negrita ? 0.8 : 0.3);
    };
    this.raya(IZQ, this.y, DER, this.y, 0.8); fila(cols.map((c) => c[0]), true); filas.forEach((f) => fila(f, false));
    this.y -= 8; return this;
  }
  // firmas: [{nombre, cargo, trazos}]. trazos: líneas dibujadas en una caja de 300 x 100
  firmas(lista) {
    const ancho = (DER - IZQ) / lista.length; this.cabe(110); const base = this.y - 78;
    lista.forEach((f, i) => {
      const x = IZQ + i * ancho + 12, w = ancho - 24;
      for (const t of f.trazos || []) if (t.length > 1) this.ops.push(`0.9 w ${t.map(([a, b], j) => `${n(x + (w - 150) / 2 + a / 2)} ${n(base + 54 - b / 2)} ${j ? 'l' : 'm'}`).join(' ')} S`);
      this.raya(x, base, x + w, base, 0.6);
      partir(f.nombre, w, 9, true).forEach((l, j) => this.poner(l, x + (w - medir(l, 9, true)) / 2, base - 12 - j * 11, 9, true));
      if (f.cargo) this.poner(f.cargo, x + (w - medir(f.cargo, 8)) / 2, base - 12 - partir(f.nombre, w, 9, true).length * 11, 8);
    });
    this.y = base - 44; return this;
  }
  salida() {
    const objetos = ['<< /Type /Catalog /Pages 2 0 R >>', null, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
    const hijos = [];
    this.paginas.forEach((ops, i) => {
      const pie = `BT /F1 8 Tf ${IZQ} 40 Td (${escapar(this.pie)}) Tj ET BT /F1 8 Tf ${DER - 60} 40 Td (${escapar(`Página ${i + 1} de ${this.paginas.length}`)}) Tj ET`;
      const contenido = `${ops.join('\n')}\n${pie}`;
      objetos.push(`<< /Length ${Buffer.byteLength(contenido, 'latin1')} >>\nstream\n${contenido}\nendstream`);
      objetos.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${objetos.length} 0 R >>`);
      hijos.push(`${objetos.length} 0 R`);
    });
    objetos[1] = `<< /Type /Pages /Kids [${hijos.join(' ')}] /Count ${hijos.length} >>`;
    objetos.push(`<< /Title (${escapar(this.titulo)}) /Producer (Sistema de apoyos forestales) >>`);
    let cuerpo = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'; const posiciones = [];
    objetos.forEach((o, i) => { posiciones.push(Buffer.byteLength(cuerpo, 'latin1')); cuerpo += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const inicio = Buffer.byteLength(cuerpo, 'latin1');
    cuerpo += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${posiciones.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info ${objetos.length} 0 R >>\nstartxref\n${inicio}\n%%EOF\n`;
    return Buffer.from(cuerpo, 'latin1');
  }
}
