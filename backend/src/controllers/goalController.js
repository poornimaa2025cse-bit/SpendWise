const schemas = require('../validators/schemas');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { goalProgress } = require('../services/finance');

const found = (record, label = 'Savings goal') => {
  if (!record) throw new ApiError(404, `${label} not found`);
  return record;
};

module.exports = ({ repo }) => {
  const present = (req, goal) => {
    const { userId, ...rest } = goalProgress(goal, schemas.period({ today: req.query.today }).today);
    return rest;
  };
  const checkFutureDate = (req, data) => {
    const { today } = schemas.period({ today: req.query.today });
    if (data.targetDate < today) {
      throw new ApiError(400, 'Please correct the highlighted fields', { targetDate: 'Target date cannot be in the past' });
    }
  };

  return {
    list: asyncHandler(async (req, res) => {
      const goals = await repo.goals.list(req.user.id);
      goals.sort((a, b) => a.targetDate.localeCompare(b.targetDate));
      res.json({ items: goals.map((g) => present(req, g)) });
    }),
    get: asyncHandler(async (req, res) => {
      res.json({ goal: present(req, found(await repo.goals.get(req.user.id, req.params.id))) });
    }),
    create: asyncHandler(async (req, res) => {
      const data = schemas.goal(req.body);
      checkFutureDate(req, data);
      res.status(201).json({ goal: present(req, await repo.goals.create(req.user.id, data)) });
    }),
    update: asyncHandler(async (req, res) => {
      const data = schemas.goal(req.body);
      const existing = found(await repo.goals.get(req.user.id, req.params.id));
      // An overdue goal can still be renamed; only a changed date is checked.
      if (data.targetDate !== existing.targetDate) checkFutureDate(req, data);
      res.json({ goal: present(req, found(await repo.goals.update(req.user.id, req.params.id, data))) });
    }),
    remove: asyncHandler(async (req, res) => {
      found(await repo.goals.remove(req.user.id, req.params.id));
      res.json({ message: 'Savings goal deleted' });
    }),
    addContribution: asyncHandler(async (req, res) => {
      const data = schemas.contribution(req.body);
      const goal = found(await repo.goals.addContribution(req.user.id, req.params.id, data));
      res.status(201).json({ goal: present(req, goal) });
    }),
    removeContribution: asyncHandler(async (req, res) => {
      const goal = await repo.goals.removeContribution(req.user.id, req.params.id, req.params.contributionId);
      res.json({ goal: present(req, found(goal, 'Contribution')) });
    }),
  };
};
