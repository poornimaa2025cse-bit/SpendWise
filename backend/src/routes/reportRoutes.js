const express = require('express');
const reportController = require('../controllers/reportController');

module.exports = (deps, auth) => {
  const router = express.Router();
  const controller = reportController(deps);
  router.get('/dashboard', auth, controller.dashboard);
  router.get('/reports', auth, controller.report);
  router.get('/reports/comparison', auth, controller.comparison);
  router.get('/reports/export', auth, controller.exportReport);
  return router;
};
