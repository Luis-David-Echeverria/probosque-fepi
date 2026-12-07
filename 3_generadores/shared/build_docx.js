// Constructor genérico: recibe un modelo con bloques y genera el .docx.
const fs = require("fs");
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType, HeadingLevel,
  Footer, PageNumber, PageOrientation, BorderStyle, VerticalAlign, TableLayoutType, LevelFormat, TableOfContents, ImageRun, ExternalHyperlink } = require("docx");
const [modelPath, outPath] = process.argv.slice(2);
const M = JSON.parse(fs.readFileSync(modelPath, "utf8"));
const GREEN = "1F4D3A", LIGHT = "EEF4F0", GRID = "B9CBBE", FONT = "Arial";
const BODY = M.landscape ? 20 : 22;
const border = { style: BorderStyle.SINGLE, size: 4, color: GRID };
const borders = { top: border, bottom: border, left: border, right: border };
const tr = (t, o = {}) => new TextRun({ text: String(t ?? ""), font: FONT, size: o.size || 18, bold: o.bold, color: o.color, italics: o.italics });
function cell(spec, width, o = {}) {
  const s = (spec && typeof spec === "object") ? spec : { t: spec };
  const size = s.size || o.size || 17;
  const lines = s.lines || String(s.t ?? "").split("\n").map(t => ({ t }));
  return new TableCell({
    width: { size: width, type: WidthType.DXA }, borders,
    shading: (s.fill || o.fill) ? { type: ShadingType.CLEAR, color: "auto", fill: s.fill || o.fill } : undefined,
    margins: { top: 55, bottom: 55, left: 85, right: 85 }, verticalAlign: o.valign || VerticalAlign.TOP,
    children: lines.map(l => new Paragraph({ spacing: { before: 0, after: 30, line: 252 },
      alignment: (s.align === "center" || o.center) ? AlignmentType.CENTER : undefined,
      children: [tr(l.t, { size: l.size || size, bold: l.bold ?? s.bold ?? o.bold, color: l.color || s.color || o.color, italics: l.italics ?? s.italics })] })),
  });
}
function table(b) {
  const o = b.opts || {};
  const rows = [new TableRow({ tableHeader: true, cantSplit: true, children: b.header.map((h, i) => cell(h, b.widths[i], { fill: GREEN, bold: true, color: "FFFFFF", size: 16, valign: VerticalAlign.CENTER })) })];
  b.rows.forEach((r, k) => rows.push(new TableRow({ cantSplit: o.split ? false : true, children: r.map((c, j) => cell(c, b.widths[j], {
    fill: (o.zebra !== false && k % 2) ? LIGHT : undefined, center: (o.center || []).includes(j), bold: (o.bold || []).includes(j) ? true : undefined,
    size: (o.small || []).includes(j) ? 15 : 17, color: (o.small || []).includes(j) ? "333333" : undefined })) })));
  return new Table({ width: { size: b.widths.reduce((a, c) => a + c, 0), type: WidthType.DXA }, columnWidths: b.widths, layout: TableLayoutType.FIXED, rows });
}
const C = [];
C.push(new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: M.titulo })] }));
(M.portada || []).forEach((t, i) => C.push(new Paragraph({ spacing: { after: 120, line: 290 }, children: [tr(t, { size: BODY, color: i === 0 ? "555555" : undefined })] })));
M.blocks.forEach(b => {
  if (b.type === "h1") C.push(new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: !!b.brk, keepNext: true, children: [new TextRun({ text: b.t })] }));
  else if (b.type === "h2") C.push(new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, children: [new TextRun({ text: b.t })] }));
  else if (b.type === "h3") C.push(new Paragraph({ heading: HeadingLevel.HEADING_3, keepNext: true, children: [new TextRun({ text: b.t })] }));
  else if (b.type === "p") C.push(new Paragraph({ spacing: { after: 150, line: 295 }, keepNext: !!b.keep, children: [tr(b.t, { size: BODY, italics: b.italics, color: b.color })] }));
  else if (b.type === "bullets") b.items.forEach(t => C.push(new Paragraph({ numbering: { reference: "bul", level: 0 }, spacing: { after: 70, line: 285 }, children: [tr(t, { size: BODY })] })));
  else if (b.type === "table") { C.push(table(b)); C.push(new Paragraph({ spacing: { after: 60 }, children: [] })); }
  else if (b.type === "toc") C.push(new TableOfContents("Contenido", { hyperlink: true, headingStyleRange: "1-2" }));
  else if (b.type === "pagebreak") C.push(new Paragraph({ pageBreakBefore: true, children: [] }));
  else if (b.type === "image") {
    C.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 80, after: 40 }, keepNext: true, children: [
      new ImageRun({ type: "png", data: fs.readFileSync(b.path), transformation: { width: b.w, height: b.h }, altText: { title: b.caption || "Figura", description: b.caption || "Figura", name: "fig" } })] }));
    if (b.caption) C.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 160 }, children: [tr(b.caption, { size: 17, italics: true, color: "555555" })] }));
  }
  else if (b.type === "ref") {
    const kids = [tr(b.key ? `${b.key}. ` : "", { size: 18, bold: true }), tr(b.t + " ", { size: 18 })];
    if (b.url) kids.push(new ExternalHyperlink({ link: b.url, children: [new TextRun({ text: b.url, font: FONT, size: 16, color: "1F4D8A", underline: {} })] }));
    C.push(new Paragraph({ spacing: { after: 80, line: 262 }, indent: { left: 360, hanging: 360 }, children: kids }));
  }
});
const land = !!M.landscape;
const doc = new Document({
  creator: "Equipo FEPI", title: M.titulo,
  styles: { default: { document: { run: { font: FONT, size: BODY } } }, paragraphStyles: [
    { id: "Title", name: "Title", basedOn: "Normal", next: "Normal", run: { font: FONT, size: 42, bold: true, color: GREEN }, paragraph: { spacing: { after: 160 } } },
    { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 30, bold: true, color: GREEN }, paragraph: { spacing: { before: 220, after: 170 }, outlineLevel: 0, keepNext: true } },
    { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 24, bold: true, color: GREEN }, paragraph: { spacing: { before: 240, after: 120 }, outlineLevel: 1, keepNext: true } },
    { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 21, bold: true, color: GREEN }, paragraph: { spacing: { before: 180, after: 100 }, outlineLevel: 2, keepNext: true } },
  ] },
  numbering: { config: [{ reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] }] },
  features: { updateFields: !!M.toc },
  sections: [{ properties: { page: land
      ? { size: { width: 12240, height: 15840, orientation: PageOrientation.LANDSCAPE }, margin: { top: 1080, bottom: 1080, left: 1080, right: 1080 } }
      : { size: { width: 12240, height: 15840 }, margin: { top: 1440, bottom: 1300, left: 1440, right: 1440 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
      new TextRun({ text: (M.pie || M.titulo) + " · ", font: FONT, size: 15, color: "6B7A70" }),
      new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 15, color: "6B7A70" })] })] }) },
    children: C }],
});
Packer.toBuffer(doc).then(buf => { fs.writeFileSync(outPath, buf); console.log("ok", outPath); });
