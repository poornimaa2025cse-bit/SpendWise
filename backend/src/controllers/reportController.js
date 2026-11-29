const schemas = require('../validators/schemas');
const asyncHandler = require('../utils/asyncHandler');
const finance = require('../services/finance');
const { buildCsv } = require('../services/csv');
const { buildPdf } = require('../services/pdf');
const { monthsBetween } = require('../utils/dates');

const strip = ({ userId, ...t }) => t;
const EARLIEST = '1970-01-01';
const LATEST = '2100-12-31';

module.exports = ({ repo, config }) => {
  async function buildReport(userId, from, to) {
    const transactions = (await repo.transactions.between(userId, from, to)).map(strip);
    return {
      from,
      to,
      totals: finance.totals(transactions),
      monthly: finance.monthlySeries(transactions, monthsBetween(from.slice(0, 7), to.slice(0, 7))),
      expenseCategories: finance.categoryBreakdown(transactions, 'expense'),
      incomeCategories: finance.categoryBreakdown(transactions, 'income'),
      transactions,
    };
  }

  return {
    dashboard: asyncHandler(async (req, res) => {
      const { month, today } = schemas.period(req.query);
      const [transactions, budgets, goals] = await Promise.all([
        repo.transactions.between(req.user.id, EARLIEST, LATEST),
        repo.budgets.list(req.user.id),
        repo.goals.list(req.user.id),
      ]);
      const data = finance.dashboard({ transactions: transactions.map(strip), budgets, goals, month, today });
      res.json(data);
    }),

    comparison: asyncHandler(async (req, res) => {
      const { month } = schemas.period(req.query);
      const transactions = await repo.transactions.between(req.user.id, EARLIEST, LATEST);
      res.json({
        ...finance.compareMonths(transactions, month),
        trend: finance.monthlySeries(transactions, finance.lastMonths(month, 6)),
      });
    }),

    report: asyncHandler(async (req, res) => {
      const { from, to } = schemas.reportQuery(req.query);
      res.json(await buildReport(req.user.id, from, to));
    }),

    exportReport: asyncHandler(async (req, res) => {
      const { from, to, format } = schemas.reportQuery(req.query);
      const report = await buildReport(req.user.id, from, to);
      const filename = `spendwise-report-${from}-to-${to}.${format}`;
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      if (format === 'pdf') {
        res.setHeader('Content-Type', 'application/pdf');
        return res.send(buildPdf({ report, userName: req.user.name, currency: req.user.currency, demoMode: config.demoMode }));
      }
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      return res.send(buildCsv({ transactions: report.transactions, from, to, currency: req.user.currency }));
    }),
  };
};
