const schemas = require('../validators/schemas');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { budgetSummary, dailyLimit } = require('../services/finance');
const { monthRange } = require('../utils/dates');

const present = ({ userId, ...b }) => b;
const found = (record) => {
  if (!record) throw new ApiError(404, 'Budget not found');
  return record;
};

module.exports = ({ repo }) => ({
  // Budgets for a month, with actual spending calculated from transactions.
  list: asyncHandler(async (req, res) => {
    const { month, today } = schemas.period(req.query);
    const { from, to } = monthRange(month);
    const [budgets, transactions] = await Promise.all([
      repo.budgets.list(req.user.id),
      repo.transactions.between(req.user.id, from, to),
    ]);
    res.json({
      ...budgetSummary(budgets, transactions, month),
      daily: dailyLimit({ budgets, transactions, month, today }),
    });
  }),
  get: asyncHandler(async (req, res) => {
    res.json({ budget: present(found(await repo.budgets.get(req.user.id, req.params.id))) });
  }),
  create: asyncHandler(async (req, res) => {
    const record = await repo.budgets.create(req.user.id, schemas.budget(req.body));
    res.status(201).json({ budget: present(record) });
  }),
  update: asyncHandler(async (req, res) => {
    const record = await repo.budgets.update(req.user.id, req.params.id, schemas.budget(req.body));
    res.json({ budget: present(found(record)) });
  }),
  remove: asyncHandler(async (req, res) => {
    found(await repo.budgets.remove(req.user.id, req.params.id));
    res.json({ message: 'Budget deleted' });
  }),
});
