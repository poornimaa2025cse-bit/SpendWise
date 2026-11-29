const jwt = require('jsonwebtoken');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// Verifies "Authorization: Bearer <token>" and attaches req.user.
const requireAuth = ({ repo, config }) => asyncHandler(async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new ApiError(401, 'Please log in to continue');
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new ApiError(401, 'Your session has expired. Please log in again');
  }
  const user = await repo.users.findById(payload.sub);
  if (!user || user.tokenVersion !== payload.ver) throw new ApiError(401, 'Your session has expired. Please log in again');
  req.user = user;
  next();
});

// Rejects malformed ids before they reach the database.
function validateId(req, res, next, value) {
  if (!/^[a-f\d]{24}$/i.test(value)) return next(new ApiError(404, 'Record not found'));
  return next();
}

module.exports = { requireAuth, validateId };
