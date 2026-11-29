const test = require('node:test');
const assert = require('node:assert/strict');
const s = require('../src/validators/schemas');
const { loadConfig } = require('../src/config/env');

const fields = (fn) => {
  try { fn(); } catch (error) { return Object.keys(error.errors || {}); }
  return assert.fail('Expected a validation error');
};
const good = { type: 'expense', amount: 10.5, category: 'Food', description: ' Lunch ', date: '2026-11-29' };

test('transaction input is trimmed and extra fields are dropped', () => {
  const t = s.transaction({ ...good, userId: 'someone-else', _id: 'x' });
  assert.deepEqual(t, { ...good, description: 'Lunch' });
});

test('invalid transaction values are rejected', () => {
  for (const amount of [0, -1, 'abc', '1e5', 1.234, Infinity, null, { $gt: 0 }]) {
    assert.deepEqual(fields(() => s.transaction({ ...good, amount })), ['amount']);
  }
  assert.deepEqual(fields(() => s.transaction({ ...good, date: '2026-02-30' })), ['date']);
  assert.deepEqual(fields(() => s.transaction({ ...good, category: 'Salary' })), ['category']);
  assert.deepEqual(fields(() => s.transaction({ ...good, description: '   ' })), ['description']);
});

test('query operators cannot be injected', () => {
  assert.deepEqual(fields(() => s.login({ email: { $ne: null }, password: { $ne: null } })), ['email', 'password']);
  assert.deepEqual(fields(() => s.transactionQuery({ search: { $regex: '.*' } })), ['search']);
});

test('password rules', () => {
  const base = { name: 'Asha', email: 'A@Example.com' };
  assert.equal(s.register({ ...base, password: 'secret123' }).email, 'a@example.com');
  for (const password of ['short1', 'allletters', '12345678', `a1${'x'.repeat(80)}`]) {
    assert.deepEqual(fields(() => s.register({ ...base, password })), ['password']);
  }
});

test('query defaults and date order', () => {
  assert.deepEqual(s.transactionQuery({ type: '', search: '' }), { page: 1, limit: 10 });
  assert.deepEqual(fields(() => s.transactionQuery({ from: '2026-11-02', to: '2026-11-01' })), ['to']);
});

test('configuration refuses to start without a database or secret, unless demo', () => {
  assert.throws(() => loadConfig({}, []), /MONGODB_URI/);
  assert.throws(() => loadConfig({ MONGODB_URI: 'mongodb://x', JWT_SECRET: 'short' }, []), /JWT_SECRET/);
  assert.equal(loadConfig({}, ['--demo']).demoMode, true);
});
