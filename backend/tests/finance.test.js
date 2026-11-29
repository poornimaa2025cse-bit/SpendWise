const test = require('node:test');
const assert = require('node:assert/strict');
const f = require('../src/services/finance');
const { cell, buildCsv } = require('../src/services/csv');
const { buildPdf } = require('../src/services/pdf');

const tx = (type, category, amount, date) => ({ type, category, amount, date, description: category, createdAt: date });
const data = [
  tx('income', 'Salary', 50000, '2026-11-01'),
  tx('expense', 'Food', 800.1, '2026-11-02'),
  tx('expense', 'Food', 0.2, '2026-11-03'),
  tx('expense', 'Bills', 1200, '2026-11-20'),
  tx('expense', 'Food', 500, '2026-10-15'),
];

test('totals avoid floating point drift', () => {
  assert.deepEqual(f.totals(data), { income: 50000, expense: 2500.3, net: 47499.7 });
});

test('budget status thresholds', () => {
  assert.equal(f.budgetStatus(79.99, 100), 'ok');
  assert.equal(f.budgetStatus(80, 100), 'warning');
  assert.equal(f.budgetStatus(100, 100), 'warning');
  assert.equal(f.budgetStatus(100.01, 100), 'exceeded');
});

test('overall budget counts all expenses', () => {
  const s = f.budgetSummary([
    { id: '1', month: '2026-11', category: 'Overall', limit: 2000 },
    { id: '2', month: '2026-11', category: 'Food', limit: 1000 },
  ], data, '2026-11');
  assert.equal(s.total.spent, 2000.3);
  assert.equal(s.total.remaining, -0.3);
  assert.equal(s.total.status, 'exceeded');
  assert.deepEqual(s.alerts.map((a) => [a.category, a.status]), [['Overall', 'exceeded'], ['Food', 'warning']]);
});

test('category-only budgets compare spending in those categories', () => {
  const s = f.budgetSummary([{ id: '2', month: '2026-11', category: 'Food', limit: 1000 }], data, '2026-11');
  assert.equal(s.total.basis, 'categories');
  assert.equal(s.total.spent, 800.3);
});

test('daily limit uses money left at the start of today', () => {
  const budgets = [{ id: '1', month: '2026-11', category: 'Overall', limit: 3000 }];
  const d = f.dailyLimit({ budgets, transactions: data, month: '2026-11', today: '2026-11-20' });
  assert.equal(d.daysLeft, 11);
  assert.equal(d.spentToday, 1200);
  assert.equal(d.limit, 199.97); // (3000 - 800.30) / 11, rounded down
  assert.equal(d.leftToday, -1000.03);
});

test('daily limit handles past, future, missing and overspent budgets', () => {
  const budgets = [{ id: '1', month: '2026-12', category: 'Overall', limit: 3100 }];
  assert.equal(f.dailyLimit({ budgets, transactions: [], month: '2026-12', today: '2026-11-29' }).limit, 100);
  assert.equal(f.dailyLimit({ budgets, transactions: data, month: '2026-10', today: '2026-11-29' }).state, 'past');
  assert.equal(f.dailyLimit({ budgets: [], transactions: data, month: '2026-11', today: '2026-11-29' }).state, 'no-budget');
  const over = f.dailyLimit({
    budgets: [{ id: '1', month: '2026-11', category: 'Overall', limit: 100 }], transactions: data, month: '2026-11', today: '2026-11-30',
  });
  assert.equal(over.limit, 0);
  assert.equal(over.daysLeft, 1);
});

test('month comparison, including January and an empty baseline', () => {
  const c = f.compareMonths(data, '2026-11');
  assert.equal(c.previousMonth, '2026-10');
  assert.equal(c.expenseChange, 300.1);
  assert.equal(c.categories.find((x) => x.category === 'Bills').percentChange, null);
  assert.equal(c.daily.at(-1).current, null); // November has no 31st
  assert.equal(f.compareMonths([], '2027-01').previousMonth, '2026-12');
  assert.equal(f.percentChange(0, 0), 0);
  assert.equal(f.percentChange(50, 100), -50);
});

test('goal progress and status', () => {
  const goal = { id: 'g', targetAmount: 1000, targetDate: '2027-01-01', contributions: [{ amount: 250, date: '2026-11-01' }] };
  const p = f.goalProgress(goal, '2026-11-29');
  assert.equal(p.percent, 25);
  assert.equal(p.remaining, 750);
  assert.equal(p.status, 'in-progress');
  assert.equal(f.goalProgress(goal, '2027-02-01').status, 'overdue');
  assert.equal(f.goalProgress({ ...goal, contributions: [{ amount: 1200, date: '2026-11-01' }] }, '2026-11-29').status, 'completed');
});

test('CSV escapes quotes and blocks formulas', () => {
  assert.equal(cell('=HYPERLINK("x")'), `"'=HYPERLINK(""x"")"`);
  assert.equal(cell(-5), '-5');
  const csv = buildCsv({ transactions: [tx('expense', 'Food', 5, '2026-11-01')], from: '2026-11-01', to: '2026-11-30', currency: 'INR' });
  assert.match(csv, /"2026-11-01","expense","Food","Food",5\r\n/);
});

test('PDF has a valid cross-reference table and paginates', () => {
  const transactions = Array.from({ length: 120 }, () => ({ ...data[1], description: 'Tea (large) \\ ₹ snack' }));
  const pdf = buildPdf({
    report: { from: '2026-11-01', to: '2026-11-30', totals: f.totals(transactions), monthly: f.monthlySeries(transactions, ['2026-11']), expenseCategories: f.categoryBreakdown(transactions), transactions },
    userName: 'Test', currency: 'INR', demoMode: true,
  }).toString('latin1');
  assert.ok(pdf.startsWith('%PDF-1.4'));
  assert.ok(Number(/\/Count (\d+)/.exec(pdf)[1]) > 1);
  const start = Number(/startxref\n(\d+)/.exec(pdf)[1]);
  assert.ok(pdf.slice(start).startsWith('xref'));
  const offsets = [...pdf.slice(start).matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
  offsets.forEach((offset, i) => assert.ok(pdf.slice(offset).startsWith(`${i + 1} 0 obj`)));
});
