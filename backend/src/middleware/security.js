const ApiError = require('../utils/ApiError');

function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.path.startsWith('/api')) res.setHeader('Cache-Control', 'no-store');
  next();
}

// Simple in-memory limiter to slow down password guessing.
function rateLimit({ windowMs, max }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 10000) hits.forEach((v, k) => { if (v.reset <= now) hits.delete(k); });
    let entry = hits.get(req.ip);
    if (!entry || entry.reset <= now) { entry = { count: 0, reset: now + windowMs }; hits.set(req.ip, entry); }
    entry.count += 1;
    if (entry.count > max) return next(new ApiError(429, 'Too many attempts. Please wait a few minutes and try again'));
    return next();
  };
}

module.exports = { securityHeaders, rateLimit };
