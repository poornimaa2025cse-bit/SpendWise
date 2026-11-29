// A small dependency-free PDF writer for tabular reports. It uses the built-in
// Helvetica fonts, which cover Latin-1 only: other characters print as "?",
// and amounts are labelled with the currency code (for example INR).
const PAGE = { width: 595, height: 842, margin: 48 }; // A4 in points
const EMERALD = '0.016 0.471 0.341';
const NAVY = '0.059 0.090 0.165';

const clean = (value) => String(value ?? '')
  .replace(/[\r\n\t]+/g, ' ')
  .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
const escape = (value) => clean(value).replace(/([\\()])/g, '\\$1');
const money = (n) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const truncate = (value, max) => {
  const s = clean(value);
  return s.length > max ? `${s.slice(0, max - 3)}...` : s;
};
// Helvetica widths for the characters found in formatted numbers.
const numberWidth = (s, size) => [...s].reduce((w, c) => w + (/[0-9]/.test(c) ? 0.556 : c === '-' ? 0.333 : 0.278), 0) * size;

function createDocument() {
  const pages = [];
  let ops;
  let y;
  const addPage = () => { ops = []; pages.push(ops); y = PAGE.height - PAGE.margin; };
  addPage();

  const text = (value, x, size = 10, bold = false, color = NAVY) => {
    ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${color} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${escape(value)}) Tj ET`);
  };
  const right = (value, edge, size = 9) => text(value, edge - numberWidth(value, size), size);
  const rule = () => ops.push(`${EMERALD} RG 0.8 w ${PAGE.margin} ${(y - 4).toFixed(2)} m ${PAGE.width - PAGE.margin} ${(y - 4).toFixed(2)} l S`);
  const move = (dy) => { y -= dy; };
  const ensure = (space, onBreak) => {
    if (y - space < PAGE.margin + 16) { addPage(); if (onBreak) onBreak(); }
  };

  const toBuffer = () => {
    pages.forEach((p, i) => {
      p.push(`BT /F1 8 Tf ${NAVY} rg ${PAGE.width - PAGE.margin - 50} 28 Td (Page ${i + 1} of ${pages.length}) Tj ET`);
    });
    const objects = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(' ')}] >>`,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    ];
    pages.forEach((p, i) => {
      const stream = p.join('\n');
      objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.width} ${PAGE.height}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`);
      objects.push(`<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`);
    });
    let out = '%PDF-1.4\n';
    const offsets = objects.map((body, i) => {
      const offset = Buffer.byteLength(out, 'latin1');
      out += `${i + 1} 0 obj\n${body}\nendobj\n`;
      return offset;
    });
    const xref = Buffer.byteLength(out, 'latin1');
    out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    out += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
    out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    return Buffer.from(out, 'latin1');
  };

  return { text, right, rule, move, ensure, toBuffer };
}

function buildPdf({ report, userName, currency, demoMode }) {
  const doc = createDocument();
  const left = PAGE.margin;
  const edge = PAGE.width - PAGE.margin;

  doc.text('SpendWise Financial Report', left, 18, true, EMERALD);
  doc.move(20);
  doc.text(`Prepared for ${truncate(userName, 50)}`, left);
  doc.move(14);
  doc.text(`Period: ${report.from} to ${report.to}    Currency: ${currency}`, left);
  if (demoMode) { doc.move(14); doc.text('DEMO MODE - this data is temporary and is not saved to a database.', left, 10, true); }
  doc.move(28);

  [['Total income', report.totals.income], ['Total expenses', report.totals.expense], ['Net savings', report.totals.net]]
    .forEach(([label, value]) => {
      doc.text(label, left, 11, true);
      doc.right(money(value), left + 260, 11);
      doc.move(17);
    });

  const section = (title, headers, columns, rows) => {
    const header = () => {
      headers.forEach((h, i) => {
        const c = columns[i];
        doc.text(h, c.right ? c.x - h.length * 5.6 : c.x, 9, true);
      });
      doc.rule();
      doc.move(18);
    };
    doc.ensure(70);
    doc.move(16);
    doc.text(title, left, 13, true, EMERALD);
    doc.move(20);
    if (!rows.length) { doc.text('No records in this period.', left); doc.move(14); return; }
    header();
    rows.forEach((row) => {
      doc.ensure(14, header);
      row.forEach((value, i) => {
        const c = columns[i];
        if (c.right) doc.right(value, c.x);
        else doc.text(truncate(value, c.max || 30), c.x, 9);
      });
      doc.move(14);
    });
  };

  section('Monthly summary', ['Month', 'Income', 'Expenses', 'Savings'],
    [{ x: left }, { x: 280, right: true }, { x: 410, right: true }, { x: edge, right: true }],
    report.monthly.map((m) => [m.month, money(m.income), money(m.expense), money(m.savings)]));

  section('Spending by category', ['Category', 'Transactions', 'Share %', 'Amount'],
    [{ x: left }, { x: 280, right: true }, { x: 410, right: true }, { x: edge, right: true }],
    report.expenseCategories.map((c) => [c.category, String(c.count), c.percent.toFixed(1), money(c.amount)]));

  section('Transactions', ['Date', 'Type', 'Category', 'Description', 'Amount'],
    [{ x: left }, { x: 110 }, { x: 165 }, { x: 255, max: 40 }, { x: edge, right: true }],
    report.transactions.map((t) => [t.date, t.type, t.category, t.description, money(t.amount)]));

  return doc.toBuffer();
}

module.exports = { buildPdf };
