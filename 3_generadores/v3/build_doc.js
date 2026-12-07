const fs = require("fs");
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType, HeadingLevel,
  Footer, PageNumber, BorderStyle, VerticalAlign, TableLayoutType, LevelFormat } = require("docx");
const [modelPath, outPath] = process.argv.slice(2);
const M = JSON.parse(fs.readFileSync(modelPath, "utf8"));
const GREEN = "1F4D3A", LIGHT = "EEF4F0", GRID = "B9CBBE", FONT = "Arial";
const border = { style: BorderStyle.SINGLE, size: 4, color: GRID };
const borders = { top: border, bottom: border, left: border, right: border };
const tr = (t, o = {}) => new TextRun({ text: String(t ?? ""), font: FONT, size: o.size || 18, bold: o.bold, color: o.color, italics: o.italics });
function cell(spec, width, o = {}) {
  const s = (spec && typeof spec === "object") ? spec : { t: spec };
  const size = s.size || o.size || 18;
  return new TableCell({
    width: { size: width, type: WidthType.DXA }, borders,
    shading: (s.fill || o.fill) ? { type: ShadingType.CLEAR, color: "auto", fill: s.fill || o.fill } : undefined,
    margins: { top: 60, bottom: 60, left: 90, right: 90 }, verticalAlign: o.valign || VerticalAlign.TOP,
    children: String(s.t ?? "").split("\n").map(line => new Paragraph({ spacing: { before: 0, after: 40, line: 260 },
      alignment: (s.align === "center" || o.center) ? AlignmentType.CENTER : undefined,
      children: [tr(line, { size, bold: s.bold ?? o.bold, color: s.color || o.color, italics: s.italics })] })),
  });
}
function table(b) {
  const o = b.opts || {};
  const rows = [new TableRow({ tableHeader: true, cantSplit: true, children: b.header.map((h, i) => cell(h, b.widths[i], { fill: GREEN, bold: true, color: "FFFFFF", size: 17, valign: VerticalAlign.CENTER })) })];
  b.rows.forEach((r, k) => rows.push(new TableRow({ cantSplit: true, children: r.map((c, j) => cell(c, b.widths[j], {
    fill: (o.zebra !== false && k % 2) ? LIGHT : undefined, center: (o.center || []).includes(j),
    size: (o.small || []).includes(j) ? 16 : 18, color: (o.small || []).includes(j) ? "333333" : undefined })) })));
  return new Table({ width: { size: b.widths.reduce((a, c) => a + c, 0), type: WidthType.DXA }, columnWidths: b.widths, layout: TableLayoutType.FIXED, rows });
}
const C = [];
C.push(new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: M.titulo })] }));
C.push(new Paragraph({ spacing: { after: 60 }, children: [tr(M.subtitulo, { size: 22, color: "555555" })] }));
C.push(new Paragraph({ spacing: { after: 360 }, children: [tr(M.fecha, { size: 22, color: "555555" })] }));
M.blocks.forEach(b => {
  if (b.type === "h1") C.push(new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: b.brk, keepNext: true, children: [new TextRun({ text: b.t })] }));
  else if (b.type === "h2") C.push(new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, children: [new TextRun({ text: b.t })] }));
  else if (b.type === "p") C.push(new Paragraph({ spacing: { after: 160, line: 300 }, children: [tr(b.t, { size: 22 })] }));
  else if (b.type === "bullets") b.items.forEach(t => C.push(new Paragraph({ numbering: { reference: "bul", level: 0 }, spacing: { after: 80, line: 290 }, children: [tr(t, { size: 22 })] })));
  else if (b.type === "table") { C.push(table(b)); C.push(new Paragraph({ spacing: { after: 60 }, children: [] })); }
});
// Anexo
C.push(new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [new TextRun({ text: "Anexo. Evidencia citada" })] }));
C.push(new Paragraph({ spacing: { after: 160, line: 300 }, children: [tr("Aquí está cada clave citada en el documento con la frase tal como aparece en la fuente y dónde encontrarla. Las páginas son las de la Gaceta. Solo corregimos espacios que se descomponen al copiar del PDF.", { size: 22 })] }));
const groups = [];
M.anexo.forEach(e => { let g = groups.find(x => x.k === e.grupo); if (!g) { g = { k: e.grupo, rows: [] }; groups.push(g); } g.rows.push(e); });
groups.forEach(g => {
  C.push(new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, children: [new TextRun({ text: g.k })] }));
  C.push(table({ widths: [1200, 5460, 2700], header: ["Clave", g.rows[0].cita ? "Texto del documento" : "Dato", "Dónde está"],
    rows: g.rows.map(e => [{ t: e.id, bold: true }, e.cita ? { t: `«${e.texto}»`, italics: true, size: 17 } : { t: e.texto, size: 17 }, { t: e.ubic, size: 16, color: "333333" }]), opts: {} }));
});
const doc = new Document({
  creator: "Equipo FEPI", title: M.titulo,
  styles: { default: { document: { run: { font: FONT, size: 22 } } }, paragraphStyles: [
    { id: "Title", name: "Title", basedOn: "Normal", next: "Normal", run: { font: FONT, size: 44, bold: true, color: GREEN }, paragraph: { spacing: { after: 160 } } },
    { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 30, bold: true, color: GREEN }, paragraph: { spacing: { before: 200, after: 180 }, outlineLevel: 0, keepNext: true } },
    { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 24, bold: true, color: GREEN }, paragraph: { spacing: { before: 240, after: 120 }, outlineLevel: 1, keepNext: true } },
  ] },
  numbering: { config: [{ reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] }] },
  sections: [{ properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, bottom: 1300, left: 1440, right: 1440 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
      new TextRun({ text: "Ventanilla digital para la Solicitud Única · ", font: FONT, size: 15, color: "6B7A70" }),
      new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 15, color: "6B7A70" })] })] }) },
    children: C }],
});
Packer.toBuffer(doc).then(buf => { fs.writeFileSync(outPath, buf); console.log("ok", outPath); });
