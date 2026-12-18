// Reads the text out of a PDF in the browser (nothing is uploaded anywhere).
import * as pdfjs from '../vendor/pdfjs/pdf.min.mjs';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;

/** True when `b` starts right where `a` ends on the same line, so they are one word. */
const touches = (a, b) => {
  const gap = b.x - (a.x + a.w);
  return a.w > 0 && gap > -0.5 && gap < 0.15 * Math.min(a.h, b.h);
};

/** Joins the items of one row, with a space only where there is a gap between them. */
function joinRow(row) {
  let out = '';
  row.forEach((it, i) => {
    if (i && !touches(row[i - 1], it)) out += ' ';
    out += it.s;
  });
  return out;
}

/**
 * Returns the PDF's text in two orders, because PDFs differ:
 *  - `stream`: the order things were drawn. Keeps each card together on
 *    multi-column sheets.
 *  - `lines`: top-to-bottom, left-to-right. Needed for PDFs (like FortiGate's
 *    browser printout) that draw all the labels first and all the values after.
 * The caller parses both and keeps whichever finds more vouchers.
 */
export async function pdfToText(data) {
  const doc = await pdfjs.getDocument({ data, isEvalSupported: false }).promise;
  let stream = '';
  let lines = '';
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    // Whitespace-only items are dropped: pdf.js also inserts them between glyph runs that touch
    // (FortiGate draws some passwords one letter at a time), so spacing comes from positions instead.
    const items = content.items
      .filter((it) => 'str' in it && it.str.trim())
      .map((it) => ({ x: it.transform[4], y: it.transform[5], w: it.width || 0, h: Math.abs(it.transform[3]) || it.height || 10, s: it.str.trim() }));

    // Drawing order
    let prev = null;
    for (const it of items) {
      if (prev && Math.abs(it.y - prev.y) > 1.5) stream += '\n';
      else if (prev && !touches(prev, it)) stream += ' ';
      stream += it.s;
      prev = it;
    }
    stream += '\n';

    // Reading order: group items into rows by their baseline.
    const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
    const rows = [];
    for (const it of sorted) {
      const row = rows[rows.length - 1];
      if (row && Math.abs(row.y - it.y) <= Math.max(2, 0.35 * Math.min(row.h, it.h))) row.items.push(it);
      else rows.push({ y: it.y, h: it.h, items: [it] });
    }
    for (const row of rows) lines += joinRow(row.items.sort((a, b) => a.x - b.x)) + '\n';
    lines += '\n';
  }
  await doc.destroy();
  return { stream, lines };
}
