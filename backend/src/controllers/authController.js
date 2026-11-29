const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const schemas = require('../validators/schemas');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const ROUNDS = 12;
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, currency: u.currency, createdAt: u.createdAt });

module.exports = ({ repo, config }) => {
  const sign = (user) => jwt.sign({ ver: user.tokenVersion }, config.jwtSecret, {
    subject: user.id, expiresIn: config.jwtExpiresIn, algorithm: 'HS256',
  });
  const session = (user) => ({ token: sign(user), user: publicUser(user) });
  // Compared against when the email is unknown, so timing does not reveal it.
  const dummyHash = bcrypt.hashSync('spendwise-timing-placeholder', ROUNDS);

  return {
    register: asyncHandler(async (req, res) => {
      const { name, email, password } = schemas.register(req.body);
      if (await repo.users.findByEmail(email)) {
        throw new ApiError(409, 'An account with this email already exists', { email: 'Email is already registered' });
      }
      const user = await repo.users.create({ name, email, passwordHash: await bcrypt.hash(password, ROUNDS) });
      res.status(201).json(session(user));
    }),

    login: asyncHandler(async (req, res) => {
      const { email, password } = schemas.login(req.body);
      const user = await repo.users.findByEmail(email);
      const ok = await bcrypt.compare(password, user ? user.passwordHash : dummyHash);
      if (!user || !ok) throw new ApiError(401, 'Incorrect email or password');
      res.json(session(user));
    }),

    me: (req, res) => res.json({ user: publicUser(req.user) }),

    updateProfile: asyncHandler(async (req, res) => {
      const data = schemas.profile(req.body);
      const existing = await repo.users.findByEmail(data.email);
      if (existing && existing.id !== req.user.id) {
        throw new ApiError(409, 'An account with this email already exists', { email: 'Email is already registered' });
      }
      res.json({ user: publicUser(await repo.users.update(req.user.id, data)) });
    }),

    changePassword: asyncHandler(async (req, res) => {
      const { currentPassword, newPassword } = schemas.passwordChange(req.body);
      // 400 (not 401) so the browser does not treat a typo as an expired session.
      if (!(await bcrypt.compare(currentPassword, req.user.passwordHash))) {
        throw new ApiError(400, 'Current password is incorrect', { currentPassword: 'Current password is incorrect' });
      }
      if (currentPassword === newPassword) {
        throw new ApiError(400, 'Choose a different password', { newPassword: 'Must differ from the current password' });
      }
      const user = await repo.users.update(req.user.id, {
        passwordHash: await bcrypt.hash(newPassword, ROUNDS),
        tokenVersion: req.user.tokenVersion + 1,
      });
      res.json(session(user)); // new token keeps this device signed in
    }),
  };
};
