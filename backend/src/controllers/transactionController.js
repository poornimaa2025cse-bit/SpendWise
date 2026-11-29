const schemas = require('../validators/schemas');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const present = ({ userId, ...t }) => t;
const found = (record) => {
  if (!record) throw new ApiError(404, 'Transaction not found');
  return record;
};

module.exports = ({ repo }) => ({
  list: asyncHandler(async (req, res) => {
    const query = schemas.transactionQuery(req.query);
    const result = await repo.transactions.search(req.user.id, query);
    res.json({
      items: result.items.map(present),
      total: result.total,
      page: query.page,
      pages: Math.max(1, Math.ceil(result.total / query.limit)),
      totals: { income: result.income, expense: result.expense },
    });
  }),
  get: asyncHandler(async (req, res) => {
    res.json({ transaction: present(found(await repo.transactions.get(req.user.id, req.params.id))) });
  }),
  create: asyncHandler(async (req, res) => {
    const record = await repo.transactions.create(req.user.id, schemas.transaction(req.body));
    res.status(201).json({ transaction: present(record) });
  }),
  update: asyncHandler(async (req, res) => {
    const record = await repo.transactions.update(req.user.id, req.params.id, schemas.transaction(req.body));
    res.json({ transaction: present(found(record)) });
  }),
  remove: asyncHandler(async (req, res) => {
    found(await repo.transactions.remove(req.user.id, req.params.id));
    res.json({ message: 'Transaction deleted' });
  }),
});
