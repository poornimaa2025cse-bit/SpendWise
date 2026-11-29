const ApiError = require('../utils/ApiError');
const { isValidDate, isValidMonth } = require('../utils/dates');
const { MAX_AMOUNT } = require('../constants');

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// Each rule returns { value } or { error }. Only declared fields are kept, so a
// client can never set userId or other internal fields (mass assignment).
const rules = {
  string: ({ min = 0, max = 200, trim = true } = {}) => (v) => {
    if (typeof v !== 'string') return { error: 'Must be text' };
    const value = trim ? v.trim() : v;
    if (value.length < min) return { error: min === 1 ? 'This field is required' : `Must be at least ${min} characters` };
    if (value.length > max) return { error: `Must be at most ${max} characters` };
    return { value };
  },
  email: () => (v) => {
    const value = typeof v === 'string' ? v.trim().toLowerCase() : '';
    if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return { error: 'Enter a valid email address' };
    return { value };
  },
  password: () => (v) => {
    if (typeof v !== 'string' || v.length < 8) return { error: 'Password must be at least 8 characters' };
    // bcrypt only reads the first 72 bytes.
    if (Buffer.byteLength(v, 'utf8') > 72) return { error: 'Password must be at most 72 characters' };
    if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return { error: 'Password needs at least one letter and one number' };
    return { value: v };
  },
  amount: () => (v) => {
    const n = typeof v === 'number' ? v : (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : NaN);
    if (!Number.isFinite(n) || n <= 0) return { error: 'Enter an amount greater than 0' };
    if (n > MAX_AMOUNT) return { error: 'Amount is too large' };
    if (Math.abs(n * 100 - Math.round(n * 100)) > 1e-6) return { error: 'Use at most 2 decimal places' };
    return { value: Math.round(n * 100) / 100 };
  },
  date: () => (v) => (isValidDate(v) ? { value: v } : { error: 'Enter a valid date (YYYY-MM-DD)' }),
  month: () => (v) => (isValidMonth(v) ? { value: v } : { error: 'Enter a valid month (YYYY-MM)' }),
  oneOf: (list) => (v) => (list.includes(v) ? { value: v } : { error: `Must be one of: ${list.join(', ')}` }),
};

const optional = (rule, fallback) => Object.assign((v) => rule(v), { optional: true, fallback });

function validate(schema, data) {
  if (!isPlainObject(data)) throw new ApiError(400, 'Request body must be a JSON object');
  const values = {};
  const errors = {};
  Object.entries(schema).forEach(([field, rule]) => {
    const raw = data[field];
    if (raw === undefined || raw === null || (rule.optional && raw === '')) {
      if (!rule.optional) errors[field] = 'This field is required';
      else if (rule.fallback !== undefined) values[field] = rule.fallback;
      return;
    }
    const result = rule(raw);
    if (result.error) errors[field] = result.error;
    else values[field] = result.value;
  });
  if (Object.keys(errors).length) throw new ApiError(400, 'Please correct the highlighted fields', errors);
  return values;
}

module.exports = { rules, optional, validate };
