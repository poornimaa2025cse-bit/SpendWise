const express = require('express');
const { validateId } = require('../middleware/auth');

// Standard REST routes shared by transactions, budgets and savings goals.
module.exports = (controller) => {
  const router = express.Router();
  router.param('id', validateId);
  router.get('/', controller.list);
  router.post('/', controller.create);
  router.get('/:id', controller.get);
  router.put('/:id', controller.update);
  router.delete('/:id', controller.remove);
  return router;
};
