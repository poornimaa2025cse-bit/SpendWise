const express = require('express');
const authController = require('../controllers/authController');

module.exports = (deps, auth, limiter) => {
  const router = express.Router();
  const controller = authController(deps);
  router.post('/register', limiter, controller.register);
  router.post('/login', limiter, controller.login);
  router.get('/me', auth, controller.me);
  router.put('/profile', auth, controller.updateProfile);
  router.put('/password', auth, limiter, controller.changePassword);
  return router;
};
