// Constructor con diseño: portada, títulos con acento, cuadros de resumen, cifras y tarjetas. Todo editable en Word.
const fs = require("fs");
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType, HeadingLevel,
  Header, Footer, PageNumber, PageOrientation, BorderStyle, VerticalAlign, TableLayoutType, LevelFormat, TableOfContents, ImageRun,
  ExternalHyperlink, HeightRule } = require("docx");
const [modelPath, outPath] = process.argv.slice(2);
const M = JSON.parse(fs.readFileSync(modelPath, "utf8"));
const GREEN = "1F4D3A", MID = "2E6B4F", LIGHT = "EEF4F0", ZEBRA = "F6F9F7", GRID = "C9D6CC", ACC = "B5651D", INK = "26302A", MUTED = "5B6B61", FONT = "Arial";
const land = !!M.landscape;
const CW = land ? 13680 : 9360;
const BODY = land ? 20 : 21;
const line = (c = GRID, s = 4) => ({ style: BorderStyle.SINGLE, size: s, color: c });
const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const NOB = { top: none, bottom: none, left: none, right: none };
const tr = (t, o = {}) => new TextRun({ text: String(t ?? ""), font: FONT, size: o.size || 18, bold: o.bold, color: o.color || INK, italics: o.italics,
  shading: o.chip ? { type: ShadingType.CLEAR, color: "auto", fill: o.chip } : undefined, allCaps: o.caps, characterSpacing: o.spacing });
const para = (runs, o = {}) => new Paragraph({ spacing: { before: o.before || 0, after: o.after ?? 60, line: o.line || 264 }, alignment: o.align, keepNext: o.keepNext, children: runs });

function cell(spec, width, o = {}) {
  const s = (spec && typeof spec === "object") ? spec : { t: spec };
  const size = s.size || o.size || 17;
  const lines = s.lines || String(s.t ?? "").split("\n").map(t => ({ t }));
  return new TableCell({
    width: { size: width, type: WidthType.DXA }, borders: o.borders || { top: line(), bottom: line(), left: line(), right: line() },
    shading: (s.fill || o.fill) ? { type: ShadingType.CLEAR, color: "auto", fill: s.fill || o.fill } : undefined,
    margins: { top: 70, bottom: 70, left: 100, right: 100 }, verticalAlign: o.valign || VerticalAlign.TOP,
    children: lines.map(l => new Paragraph({ spacing: { before: 0, after: 40, line: 256 },
      alignment: (s.align === "center" || o.center) ? AlignmentType.CENTER : undefined,
      children: [tr(l.t, { size: l.size || size, bold: l.bold ?? s.bold ?? o.bold, color: l.color || s.color || o.color, italics: l.italics ?? s.italics })] })),
  });
}
function table(b) {
  const o = b.opts || {};
  const hb = { top: line(GREEN), bottom: line(GREEN), left: line(GREEN), right: line(GREEN) };
  const rows = [new TableRow({ tableHeader: true, cantSplit: true, children: b.header.map((h, i) => cell(h, b.widths[i], { fill: GREEN, bold: true, color: "FFFFFF", size: 16, valign: VerticalAlign.CENTER, borders: hb })) })];
  b.rows.forEach((r, k) => rows.push(new TableRow({ cantSplit: o.split ? false : true, children: r.map((c, j) => cell(c, b.widths[j], {
    fill: (o.zebra !== false && k % 2) ? ZEBRA : undefined, center: (o.center || []).includes(j), bold: (o.bold || []).includes(j) ? true : undefined,
    size: (o.small || []).includes(j) ? 15 : 17, color: (o.small || []).includes(j) ? "3A453E" : undefined })) })));
  return new Table({ width: { size: b.widths.reduce((a, c) => a + c, 0), type: WidthType.DXA }, columnWidths: b.widths, layout: TableLayoutType.FIXED, rows });
}
// cuadro de resumen con barra de color a la izquierda
function callout(b) {
  const kids = [];
  if (b.title) kids.push(para([tr(b.title, { size: 17, bold: true, color: b.color || ACC, caps: true, spacing: 20 })], { after: 70 }));
  (b.text ? [].concat(b.text) : []).forEach(t => kids.push(para([tr(t, { size: BODY, color: INK })], { after: 80, line: 290 })));
  (b.items || []).forEach(t => kids.push(new Paragraph({ numbering: { reference: "bul", level: 0 }, spacing: { after: 50, line: 280 }, children: [tr(t, { size: BODY })] })));
  return new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: [CW], layout: TableLayoutType.FIXED, rows: [new TableRow({ cantSplit: true, children: [
    new TableCell({ width: { size: CW, type: WidthType.DXA }, shading: { type: ShadingType.CLEAR, color: "auto", fill: b.fill || LIGHT },
      borders: { top: none, bottom: none, right: none, left: { style: BorderStyle.SINGLE, size: 36, color: b.color || GREEN } },
      margins: { top: 160, bottom: 120, left: 260, right: 220 }, children: kids })] })] });
}
// fila de cifras grandes
function stats(b, dark) {
  const n = b.items.length, gap = 120, w = Math.floor((CW - gap * (n - 1)) / n);
  const widths = []; b.items.forEach((_, i) => { widths.push(w); if (i < n - 1) widths.push(gap); });
  const cells = [];
  b.items.forEach((it, i) => {
    cells.push(new TableCell({ width: { size: w, type: WidthType.DXA }, borders: { ...NOB, top: { style: BorderStyle.SINGLE, size: 24, color: dark ? ACC : GREEN } },
      shading: { type: ShadingType.CLEAR, color: "auto", fill: dark ? "285E48" : LIGHT }, margins: { top: 120, bottom: 120, left: 140, right: 100 },
      children: [para([tr(it[0], { size: land ? 40 : 34, bold: true, color: dark ? "FFFFFF" : GREEN })], { after: 20, line: 240 }),
                 para([tr(it[1], { size: 15, color: dark ? "DCE8DF" : MUTED })], { after: 0, line: 240 })] }));
    if (i < n - 1) cells.push(new TableCell({ width: { size: gap, type: WidthType.DXA }, borders: NOB, children: [new Paragraph({ children: [] })] }));
  });
  return new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: widths, layout: TableLayoutType.FIXED, rows: [new TableRow({ cantSplit: true, children: cells })] });
}
// tarjetas en rejilla
function cards(b) {
  const cols = b.cols || 2, gap = 160, w = Math.floor((CW - gap * (cols - 1)) / cols);
  const widths = []; for (let i = 0; i < cols; i++) { widths.push(w); if (i < cols - 1) widths.push(gap); }
  const rows = [];
  for (let k = 0; k < b.items.length; k += cols) {
    const cells = [];
    for (let i = 0; i < cols; i++) {
      const it = b.items[k + i];
      if (!it) { cells.push(new TableCell({ width: { size: w, type: WidthType.DXA }, borders: NOB, children: [new Paragraph({ children: [] })] })); }
      else {
        const kids = [];
        if (it.kicker) kids.push(para([tr(it.kicker, { size: 15, bold: true, color: it.color || ACC, caps: true, spacing: 20 })], { after: 30 }));
        kids.push(para([tr(it.title, { size: it.tsize || 21, bold: true, color: GREEN })], { after: 60, line: 250 }));
        if (it.chips && it.chips.length) {
          const runs = []; it.chips.forEach((c, j) => { if (j) runs.push(tr("  ", { size: 15 })); runs.push(tr(` ${c[0]} `, { size: 15, bold: true, color: c[2] || INK, chip: c[1] })); });
          kids.push(para(runs, { after: 90 }));
        }
        (it.body || []).forEach(t => kids.push(para([tr(t, { size: it.bsize || 18 })], { after: 70, line: 270 })));
        if (it.listTitle) kids.push(para([tr(it.listTitle, { size: 15, bold: true, color: MUTED, caps: true, spacing: 10 })], { before: 40, after: 40 }));
        (it.list || []).forEach(t => kids.push(new Paragraph({ numbering: { reference: "bul2", level: 0 }, spacing: { after: 40, line: 256 }, children: [tr(t, { size: 16 })] })));
        if (it.foot) kids.push(para([tr(it.foot, { size: 15, color: MUTED })], { before: 60, after: 0 }));
        cells.push(new TableCell({ width: { size: w, type: WidthType.DXA }, margins: { top: 140, bottom: 120, left: 170, right: 150 },
          shading: { type: ShadingType.CLEAR, color: "auto", fill: it.fill || "FFFFFF" },
          borders: { top: { style: BorderStyle.SINGLE, size: 24, color: it.color || GREEN }, bottom: line(), left: line(), right: line() }, children: kids }));
      }
      if (i < cols - 1) cells.push(new TableCell({ width: { size: gap, type: WidthType.DXA }, borders: NOB, children: [new Paragraph({ children: [] })] }));
    }
    rows.push(new TableRow({ cantSplit: true, children: cells }));
    if (k + cols < b.items.length) rows.push(new TableRow({ cantSplit: true, height: { value: 160, rule: HeightRule.EXACT },
      children: widths.map(x => new TableCell({ width: { size: x, type: WidthType.DXA }, borders: NOB, children: [new Paragraph({ children: [] })] })) }));
  }
  return new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: widths, layout: TableLayoutType.FIXED, rows });
}
function cover(c) {
  const out = [];
  const band = [para([tr(c.eyebrow || "", { size: 18, bold: true, color: "E8B36A", caps: true, spacing: 40 })], { after: 360, line: 280 }),
    para([tr(c.title, { size: land ? 60 : 52, bold: true, color: "FFFFFF" })], { after: 240, line: 300 }),
    para([tr(c.subtitle || "", { size: 24, color: "DCE8DF" })], { after: 300, line: 300 }),
    para([tr(c.doc || "", { size: 18, bold: true, color: "E8B36A" })], { after: 0 })];
  out.push(new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: [CW], layout: TableLayoutType.FIXED, rows: [new TableRow({
    height: { value: land ? 2900 : 5200, rule: HeightRule.ATLEAST }, children: [new TableCell({ width: { size: CW, type: WidthType.DXA }, borders: NOB,
      shading: { type: ShadingType.CLEAR, color: "auto", fill: GREEN }, margins: { top: land ? 360 : 600, bottom: land ? 360 : 500, left: 600, right: 600 }, verticalAlign: VerticalAlign.BOTTOM, children: band })] })] }));
  out.push(new Paragraph({ spacing: { after: 240 }, children: [] }));
  if (c.series) {
    const runs = []; c.series.forEach((s, i) => { if (i) runs.push(tr("   ", { size: 17 })); runs.push(tr(` ${i + 1}  ${s} `, { size: 17, bold: true, color: i === c.current ? "FFFFFF" : MUTED, chip: i === c.current ? ACC : "EDEFEC" })); });
    out.push(para(runs, { after: 300 }));
  }
  if (c.stats) { out.push(stats({ items: c.stats })); out.push(new Paragraph({ spacing: { after: land ? 100 : 300 }, children: [] })); }
  if (c.meta) {
    const w1 = land ? 2600 : 2400;
    out.push(new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: [w1, CW - w1], layout: TableLayoutType.FIXED,
      rows: c.meta.map(m => new TableRow({ children: [
        new TableCell({ width: { size: w1, type: WidthType.DXA }, borders: { ...NOB, bottom: line() }, margins: { top: 70, bottom: 70, left: 0, right: 100 }, children: [para([tr(m[0], { size: 17, bold: true, color: MUTED })], { after: 0 })] }),
        new TableCell({ width: { size: CW - w1, type: WidthType.DXA }, borders: { ...NOB, bottom: line() }, margins: { top: 70, bottom: 70, left: 100, right: 0 }, children: [].concat(m[1]).map(t => para([tr(t, { size: 19 })], { after: 0 })) })] })) }));
  }
  out.push(new Paragraph({ pageBreakBefore: true, children: [] }));
  return out;
}

const C = [];
if (M.cover) cover(M.cover).forEach(x => C.push(x));
else {
  C.push(new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: M.titulo })] }));
  (M.portada || []).forEach((t, i) => C.push(new Paragraph({ spacing: { after: 120, line: 290 }, children: [tr(t, { size: BODY, color: i === 0 ? MUTED : undefined })] })));
}
const gapP = (a = 140) => new Paragraph({ spacing: { after: a }, children: [] });
// el último espacio va mínimo para que no abra una hoja en blanco
const finP = () => new Paragraph({ spacing: { after: 0, line: 20, lineRule: "exact" }, children: [tr("", { size: 2 })] });
M.blocks.forEach((b, n) => {
  if (b.type === "h1") C.push(new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: !!b.brk, keepNext: true, children: [new TextRun({ text: b.t })] }));
  else if (b.type === "h2") C.push(new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, children: [new TextRun({ text: b.t })] }));
  else if (b.type === "h3") C.push(new Paragraph({ heading: HeadingLevel.HEADING_3, keepNext: true, children: [new TextRun({ text: b.t })] }));
  else if (b.type === "p") C.push(new Paragraph({ spacing: { after: 160, line: 300 }, keepNext: !!b.keep, children: [tr(b.t, { size: BODY, italics: b.italics, color: b.color })] }));
  else if (b.type === "bullets") b.items.forEach(t => C.push(new Paragraph({ numbering: { reference: "bul", level: 0 }, spacing: { after: 80, line: 290 }, children: [tr(t, { size: BODY })] })));
  else if (b.type === "table") { C.push(table(b)); C.push(n === M.blocks.length - 1 ? finP() : gapP(120)); }
  else if (b.type === "callout") { C.push(callout(b)); C.push(gapP(200)); }
  else if (b.type === "stats") { C.push(stats(b)); C.push(gapP(220)); }
  else if (b.type === "cards") { C.push(cards(b)); C.push(gapP(200)); }
  else if (b.type === "toc") {
    C.push(new Paragraph({ spacing: { after: 240 }, border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: ACC, space: 6 } }, children: [tr("Contenido", { size: 34, bold: true, color: GREEN })] }));
    C.push(new TableOfContents("Contenido", { hyperlink: true, headingStyleRange: "1-2" }));
  }
  else if (b.type === "pagebreak") C.push(new Paragraph({ pageBreakBefore: true, children: [] }));
  else if (b.type === "image") {
    C.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 }, keepNext: true, children: [
      new ImageRun({ type: "png", data: fs.readFileSync(b.path), transformation: { width: b.w, height: b.h }, altText: { title: b.caption || "Figura", description: b.caption || "Figura", name: "fig" } })] }));
    if (b.caption) C.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [tr(b.caption, { size: 16, italics: true, color: MUTED })] }));
  }
  else if (b.type === "ref") {
    const kids = [tr(b.key ? `${b.key}. ` : "", { size: 18, bold: true }), tr(b.t + " ", { size: 18 })];
    if (b.url) kids.push(new ExternalHyperlink({ link: b.url, children: [new TextRun({ text: b.url, font: FONT, size: 16, color: "1F4D8A", underline: {} })] }));
    C.push(new Paragraph({ spacing: { after: 90, line: 270 }, indent: { left: 360, hanging: 360 }, children: kids }));
  }
});
const pie = M.pie || M.titulo;
const doc = new Document({
  creator: "Equipo FEPI", title: M.titulo,
  styles: { default: { document: { run: { font: FONT, size: BODY, color: INK } } }, paragraphStyles: [
    { id: "Title", name: "Title", basedOn: "Normal", next: "Normal", run: { font: FONT, size: 44, bold: true, color: GREEN }, paragraph: { spacing: { after: 160 } } },
    { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 34, bold: true, color: GREEN },
      paragraph: { spacing: { before: 120, after: 260 }, outlineLevel: 0, keepNext: true, border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: ACC, space: 6 } } } },
    { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 25, bold: true, color: GREEN },
      paragraph: { spacing: { before: 320, after: 140 }, outlineLevel: 1, keepNext: true, indent: { left: 180 }, border: { left: { style: BorderStyle.SINGLE, size: 30, color: GREEN, space: 8 } } } },
    { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 20, bold: true, color: ACC, allCaps: true },
      paragraph: { spacing: { before: 240, after: 110 }, outlineLevel: 2, keepNext: true } },
  ] },
  numbering: { config: [
    { reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { run: { color: ACC }, paragraph: { indent: { left: 540, hanging: 270 } } } }] },
    { reference: "bul2", levels: [{ level: 0, format: LevelFormat.BULLET, text: "✓", alignment: AlignmentType.LEFT, style: { run: { color: MID }, paragraph: { indent: { left: 300, hanging: 240 } } } }] }] },
  features: { updateFields: !!M.toc },
  sections: [{ properties: { titlePage: !!M.cover, page: land
      ? { size: { width: 12240, height: 15840, orientation: PageOrientation.LANDSCAPE }, margin: { top: 1080, bottom: 1080, left: 1080, right: 1080 } }
      : { size: { width: 12240, height: 15840 }, margin: { top: 1440, bottom: 1300, left: 1440, right: 1440 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, border: { bottom: line(GRID, 4) }, spacing: { after: 120 },
      children: [tr(pie, { size: 15, color: MUTED })] })] }), first: new Header({ children: [new Paragraph({ children: [] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
      new TextRun({ text: "Página ", font: FONT, size: 15, color: MUTED }), new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 15, color: GREEN, bold: true }),
      new TextRun({ text: " de ", font: FONT, size: 15, color: MUTED }), new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 15, color: MUTED })] })] }),
      first: new Footer({ children: [new Paragraph({ children: [] })] }) },
    children: C }],
});
Packer.toBuffer(doc).then(buf => { fs.writeFileSync(outPath, buf); console.log("ok", outPath); });
