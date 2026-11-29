const { totals } = require('./finance');

// Quote every text cell and neutralise spreadsheet formulas (CSV injection).
function cell(value) {
  if (typeof value === 'number') return String(value);
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function buildCsv({ transactions, from, to, currency }) {
  const t = totals(transactions);
  const rows = [
    ['SpendWise report'],
    ['From', from, 'To', to],
    ['Currency', currency],
    ['Total income', t.income],
    ['Total expenses', t.expense],
    ['Net savings', t.net],
    [],
    ['Date', 'Type', 'Category', 'Description', 'Amount'],
    ...transactions.map((x) => [x.date, x.type, x.category, x.description, x.amount]),
  ];
  // BOM lets Excel read UTF-8 text correctly.
  return `﻿${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
}

module.exports = { buildCsv, cell };
