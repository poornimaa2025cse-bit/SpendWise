// End-to-end API checks, run against both storage back ends.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

module.exports = function apiSuite(label, setup) {
  test(`${label}: full API flow`, async (t) => {
    const { repo, teardown } = await setup();
    const config = { demoMode: false, jwtSecret: 'test-secret-'.repeat(4), jwtExpiresIn: '1h', clientOrigins: ['http://localhost:5173'] };
    const server = createApp({ repo, config }).listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const base = `http://127.0.0.1:${server.address().port}/api`;

    const call = async (method, path, { token, body, raw } = {}) => {
      const response = await fetch(base + path, {
        method,
        headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body !== undefined && { 'Content-Type': 'application/json' }) },
        body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
      });
      const result = raw ? Buffer.from(await response.arrayBuffer()) : await response.json();
      return { status: response.status, body: result, headers: response.headers };
    };

    const day = '2026-11-20';
    const q = `?month=2026-11&today=${day}`;
    let alice;
    let bob;
    let txId;
    let budgetId;
    let goalId;

    try {
      await t.test('register, duplicate email and login', async () => {
        const a = await call('POST', '/auth/register', { body: { name: 'Alice', email: 'alice@example.com', password: 'secret123' } });
        assert.equal(a.status, 201);
        assert.equal(a.body.user.passwordHash, undefined);
        alice = a.body.token;
        bob = (await call('POST', '/auth/register', { body: { name: 'Bob', email: 'bob@example.com', password: 'secret123' } })).body.token;
        assert.equal((await call('POST', '/auth/register', { body: { name: 'Alice', email: 'ALICE@example.com', password: 'secret123' } })).status, 409);
        assert.equal((await call('POST', '/auth/login', { body: { email: 'alice@example.com', password: 'wrong' } })).status, 401);
        assert.equal((await call('POST', '/auth/login', { body: { email: 'alice@example.com', password: 'secret123' } })).status, 200);
        const stored = await repo.users.findByEmail('alice@example.com');
        assert.match(stored.passwordHash, /^\$2[aby]\$12\$/);
      });

      await t.test('protected routes and bad input', async () => {
        assert.equal((await call('GET', '/transactions')).status, 401);
        assert.equal((await call('GET', '/dashboard', { token: 'not-a-token' })).status, 401);
        assert.equal((await call('POST', '/transactions', { token: alice, body: '{bad json' })).status, 400);
        const invalid = await call('POST', '/transactions', { token: alice, body: { amount: -5 } });
        assert.equal(invalid.status, 400);
        assert.ok(invalid.body.errors.amount);
        assert.equal((await call('GET', '/transactions/not-an-id', { token: alice })).status, 404);
        assert.equal((await call('GET', '/nope')).status, 404);
      });

      await t.test('transaction CRUD, filters, search and paging', async () => {
        const add = (body) => call('POST', '/transactions', { token: alice, body });
        assert.equal((await add({ type: 'income', amount: 20000, category: 'Salary', description: 'Pay', date: '2026-11-01' })).status, 201);
        const food = await add({ type: 'expense', amount: 900, category: 'Food', description: 'Groceries (weekly)', date: day });
        txId = food.body.transaction.id;
        await add({ type: 'expense', amount: 400, category: 'Bills', description: 'Internet', date: '2026-10-10' });
        const found = await call('GET', '/transactions?search=(weekly)', { token: alice });
        assert.equal(found.body.total, 1);
        const filtered = await call('GET', '/transactions?type=expense&category=Bills&from=2026-10-01&to=2026-10-31', { token: alice });
        assert.equal(filtered.body.total, 1);
        const paged = await call('GET', '/transactions?limit=2&page=2', { token: alice });
        assert.equal(paged.body.items.length, 1);
        assert.equal(paged.body.pages, 2);
        assert.deepEqual(paged.body.totals, { income: 20000, expense: 1300 });
        const edited = await call('PUT', `/transactions/${txId}`, { token: alice, body: { type: 'expense', amount: 850, category: 'Food', description: 'Groceries', date: day } });
        assert.equal(edited.body.transaction.amount, 850);
      });

      await t.test('budgets use real spending and reject duplicates', async () => {
        const body = { month: '2026-11', category: 'Food', limit: 1000 };
        const created = await call('POST', '/budgets', { token: alice, body });
        assert.equal(created.status, 201);
        budgetId = created.body.budget.id;
        assert.equal((await call('POST', '/budgets', { token: alice, body })).status, 409);
        let list = await call('GET', `/budgets${q}`, { token: alice });
        assert.equal(list.body.items[0].status, 'warning');
        assert.equal(list.body.items[0].remaining, 150);
        await call('PUT', `/budgets/${budgetId}`, { token: alice, body: { ...body, limit: 800 } });
        list = await call('GET', `/budgets${q}`, { token: alice });
        assert.equal(list.body.items[0].status, 'exceeded');
      });

      await t.test('savings goals and contributions', async () => {
        const body = { name: 'Laptop', targetAmount: 50000, targetDate: '2027-06-01' };
        assert.equal((await call('POST', `/goals?today=${day}`, { token: alice, body: { ...body, targetDate: '2020-01-01' } })).status, 400);
        goalId = (await call('POST', `/goals?today=${day}`, { token: alice, body })).body.goal.id;
        const added = await call('POST', `/goals/${goalId}/contributions?today=${day}`, { token: alice, body: { amount: 5000, date: '2026-11-10' } });
        assert.equal(added.body.goal.percent, 10);
        const cid = added.body.goal.contributions[0].id;
        const removed = await call('DELETE', `/goals/${goalId}/contributions/${cid}?today=${day}`, { token: alice });
        assert.equal(removed.body.goal.saved, 0);
        const renamed = await call('PUT', `/goals/${goalId}?today=${day}`, { token: alice, body: { ...body, name: 'New laptop' } });
        assert.equal(renamed.body.goal.name, 'New laptop');
      });

      await t.test('users cannot read or change each other’s records', async () => {
        const body = { type: 'expense', amount: 1, category: 'Food', description: 'x', date: day };
        const attempts = [
          ['GET', `/transactions/${txId}`], ['PUT', `/transactions/${txId}`, body], ['DELETE', `/transactions/${txId}`],
          ['GET', `/budgets/${budgetId}`], ['PUT', `/budgets/${budgetId}`, { month: '2026-11', category: 'Food', limit: 1 }], ['DELETE', `/budgets/${budgetId}`],
          ['GET', `/goals/${goalId}`], ['PUT', `/goals/${goalId}`, { name: 'Hack', targetAmount: 1, targetDate: '2027-01-01' }], ['DELETE', `/goals/${goalId}`],
          ['POST', `/goals/${goalId}/contributions`, { amount: 1, date: '2026-11-01' }],
        ];
        for (const [method, path, payload] of attempts) {
          assert.equal((await call(method, path, { token: bob, body: payload })).status, 404, `${method} ${path}`);
        }
        const dash = await call('GET', `/dashboard${q}`, { token: bob });
        assert.equal(dash.body.transactionCount, 0);
        assert.equal(dash.body.allTime.expense, 0);
        assert.equal((await call('GET', `/transactions/${txId}`, { token: alice })).body.transaction.amount, 850);
      });

      await t.test('dashboard, comparison and reports reflect stored data', async () => {
        const dash = (await call('GET', `/dashboard${q}`, { token: alice })).body;
        assert.deepEqual(dash.allTime, { income: 20000, expense: 1250, net: 18750 });
        assert.equal(dash.monthly.expense, 850);
        assert.equal(dash.daily.spentToday, 850);
        assert.equal(dash.comparison.expenseChange, 112.5);
        const cmp = (await call('GET', `/reports/comparison${q}`, { token: alice })).body;
        assert.equal(cmp.trend.length, 6);
        const range = 'from=2026-10-01&to=2026-11-30';
        const report = (await call('GET', `/reports?${range}`, { token: alice })).body;
        assert.equal(report.monthly.length, 2);
        assert.equal(report.totals.net, 18750);
        const csv = await call('GET', `/reports/export?${range}&format=csv`, { token: alice, raw: true });
        assert.match(csv.headers.get('content-disposition'), /\.csv/);
        assert.match(csv.body.toString(), /Groceries/);
        const pdf = await call('GET', `/reports/export?${range}&format=pdf`, { token: alice, raw: true });
        assert.equal(pdf.headers.get('content-type'), 'application/pdf');
        assert.equal(pdf.body.subarray(0, 5).toString(), '%PDF-');
        await call('DELETE', `/transactions/${txId}`, { token: alice });
        assert.equal((await call('GET', `/dashboard${q}`, { token: alice })).body.allTime.expense, 400);
      });

      await t.test('profile update and password change', async () => {
        const taken = await call('PUT', '/auth/profile', { token: alice, body: { name: 'Alice', email: 'bob@example.com', currency: 'INR' } });
        assert.equal(taken.status, 409);
        const ok = await call('PUT', '/auth/profile', { token: alice, body: { name: 'Alice A', email: 'alice@example.com', currency: 'USD' } });
        assert.equal(ok.body.user.currency, 'USD');
        assert.equal((await call('PUT', '/auth/password', { token: alice, body: { currentPassword: 'nope', newPassword: 'newsecret1' } })).status, 400);
        const changed = await call('PUT', '/auth/password', { token: alice, body: { currentPassword: 'secret123', newPassword: 'newsecret1' } });
        assert.equal(changed.status, 200);
        assert.equal((await call('GET', '/auth/me', { token: alice })).status, 401);
        assert.equal((await call('GET', '/auth/me', { token: changed.body.token })).status, 200);
        assert.equal((await call('DELETE', `/goals/${goalId}`, { token: changed.body.token })).status, 200);
        assert.equal((await call('DELETE', `/budgets/${budgetId}`, { token: changed.body.token })).status, 200);
      });
    } finally {
      server.closeAllConnections();
      server.close();
      await teardown();
    }
  });
};
