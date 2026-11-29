const express = require('express');
const { requireAuth, validateId } = require('../middleware/auth');
const { rateLimit } = require('../middleware/security');
const authRoutes = require('./authRoutes');
const crudRouter = require('./crudRouter');
const reportRoutes = require('./reportRoutes');
const transactionController = require('../controllers/transactionController');
const budgetController = require('../controllers/budgetController');
const goalController = require('../controllers/goalController');

function createApiRouter(deps) {
  const router = express.Router();
  const auth = requireAuth(deps);

  router.get('/health', (req, res) => res.json({ status: 'ok', demoMode: deps.config.demoMode }));
  router.use('/auth', authRoutes(deps, auth, rateLimit({ windowMs: 15 * 60 * 1000, max: 30 })));
  router.use('/transactions', auth, crudRouter(transactionController(deps)));
  router.use('/budgets', auth, crudRouter(budgetController(deps)));

  const goals = goalController(deps);
  const goalRouter = crudRouter(goals);
  goalRouter.param('contributionId', validateId);
  goalRouter.post('/:id/contributions', goals.addContribution);
  goalRouter.delete('/:id/contributions/:contributionId', goals.removeContribution);
  router.use('/goals', auth, goalRouter);

  router.use('/', reportRoutes(deps, auth));
  return router;
}

module.exports = { createApiRouter };
