const { rules, optional, validate } = require('./common');
const ApiError = require('../utils/ApiError');
const { todayString } = require('../utils/dates');
const C = require('../constants');

const name = rules.string({ min: 2, max: 60 });

const register = (body) => validate({ name, email: rules.email(), password: rules.password() }, body);
const login = (body) => validate({ email: rules.email(), password: rules.string({ min: 1, max: 200, trim: false }) }, body);
const profile = (body) => validate({ name, email: rules.email(), currency: rules.oneOf(C.CURRENCIES) }, body);
const passwordChange = (body) => validate({
  currentPassword: rules.string({ min: 1, max: 200, trim: false }),
  newPassword: rules.password(),
}, body);

function transaction(body) {
  const data = validate({
    type: rules.oneOf(C.TRANSACTION_TYPES),
    amount: rules.amount(),
    category: rules.string({ min: 1, max: 40 }),
    description: rules.string({ min: 1, max: 120 }),
    date: rules.date(),
  }, body);
  const allowed = data.type === 'income' ? C.INCOME_CATEGORIES : C.EXPENSE_CATEGORIES;
  if (!allowed.includes(data.category)) {
    throw new ApiError(400, 'Please correct the highlighted fields', { category: `Choose a valid ${data.type} category` });
  }
  return data;
}

function transactionQuery(query) {
  const q = validate({
    type: optional(rules.oneOf(C.TRANSACTION_TYPES)),
    category: optional(rules.oneOf([...new Set([...C.EXPENSE_CATEGORIES, ...C.INCOME_CATEGORIES])])),
    from: optional(rules.date()),
    to: optional(rules.date()),
    search: optional(rules.string({ max: 100 })),
    page: optional((v) => (/^[1-9]\d{0,5}$/.test(v) ? { value: Number(v) } : { error: 'Invalid page' }), 1),
    limit: optional((v) => (/^[1-9]\d{0,2}$/.test(v) && Number(v) <= 100 ? { value: Number(v) } : { error: 'Limit must be 1-100' }), 10),
  }, query);
  if (q.from && q.to && q.from > q.to) throw new ApiError(400, '"From" date must be on or before "To" date', { to: 'Must not be before the start date' });
  return q;
}

const budget = (body) => validate({
  month: rules.month(),
  category: rules.oneOf(C.BUDGET_CATEGORIES),
  limit: rules.amount(),
}, body);

const goalFields = {
  name: rules.string({ min: 2, max: 60 }),
  targetAmount: rules.amount(),
  targetDate: rules.date(),
};
const goal = (body) => validate(goalFields, body);

const contribution = (body) => {
  const data = validate({
    amount: rules.amount(),
    date: rules.date(),
    note: optional(rules.string({ max: 120 }), ''),
  }, body);
  // One day of slack covers users who are ahead of the server's time zone.
  const latest = todayString(new Date(Date.now() + 86400000));
  if (data.date > latest) throw new ApiError(400, 'Please correct the highlighted fields', { date: 'Contribution date cannot be in the future' });
  return data;
};

// Dashboard queries: the browser sends its local date so "today" is correct.
const period = (query) => {
  const q = validate({ month: optional(rules.month()), today: optional(rules.date()) }, query);
  const today = q.today || todayString();
  return { today, month: q.month || today.slice(0, 7) };
};

function reportQuery(query) {
  const q = validate({ from: rules.date(), to: rules.date(), format: optional(rules.oneOf(['csv', 'pdf']), 'csv') }, query);
  if (q.from > q.to) throw new ApiError(400, '"From" date must be on or before "To" date', { to: 'Must not be before the start date' });
  if (Number(q.to.slice(0, 4)) - Number(q.from.slice(0, 4)) > 10) throw new ApiError(400, 'Choose a period of 10 years or less');
  return q;
}

module.exports = {
  register, login, profile, passwordChange, transaction, transactionQuery,
  budget, goal, contribution, period, reportQuery,
};
