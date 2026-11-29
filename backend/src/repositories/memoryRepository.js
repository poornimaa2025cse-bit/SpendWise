// DEMO MODE storage: plain arrays in memory. Everything is lost on restart.
// It exposes exactly the same methods as mongoRepository.js.
const crypto = require('crypto');
const { newestFirst } = require('../services/finance');
const ApiError = require('../utils/ApiError');

const newId = () => crypto.randomBytes(12).toString('hex');
const copy = (v) => (v ? structuredClone(v) : null);
const now = () => new Date().toISOString();

function createMemoryRepository() {
  const db = { users: [], transactions: [], budgets: [], goals: [] };

  // Every financial query is scoped by userId.
  function collection(name, uniqueCheck) {
    const find = (userId, id) => db[name].find((r) => r.id === id && r.userId === userId);
    return {
      async list(userId) { return db[name].filter((r) => r.userId === userId).map(copy); },
      async get(userId, id) { return copy(find(userId, id)); },
      async create(userId, data) {
        const record = { ...data, id: newId(), userId, createdAt: now() };
        uniqueCheck?.(record);
        db[name].push(record);
        return copy(record);
      },
      async update(userId, id, data) {
        const record = find(userId, id);
        if (!record) return null;
        uniqueCheck?.({ ...record, ...data });
        Object.assign(record, data);
        return copy(record);
      },
      async remove(userId, id) {
        const index = db[name].findIndex((r) => r.id === id && r.userId === userId);
        if (index === -1) return false;
        db[name].splice(index, 1);
        return true;
      },
    };
  }

  const duplicateBudget = (b) => {
    if (db.budgets.some((x) => x.id !== b.id && x.userId === b.userId && x.month === b.month && x.category === b.category)) {
      throw new ApiError(409, 'A budget for this category and month already exists');
    }
  };
  const duplicateEmail = (email, id) => {
    if (db.users.some((u) => u.email === email && u.id !== id)) {
      throw new ApiError(409, 'An account with this email already exists', { email: 'Email is already registered' });
    }
  };

  const transactions = collection('transactions');
  transactions.search = async (userId, { type, category, from, to, search, page, limit }) => {
    const needle = search?.toLowerCase();
    const rows = db.transactions.filter((t) => t.userId === userId
      && (!type || t.type === type)
      && (!category || t.category === category)
      && (!from || t.date >= from)
      && (!to || t.date <= to)
      && (!needle || t.description.toLowerCase().includes(needle) || t.category.toLowerCase().includes(needle)))
      .sort(newestFirst);
    const sum = (kind) => rows.filter((r) => r.type === kind).reduce((s, r) => s + Math.round(r.amount * 100), 0) / 100;
    return {
      items: rows.slice((page - 1) * limit, page * limit).map(copy),
      total: rows.length,
      income: sum('income'),
      expense: sum('expense'),
    };
  };
  transactions.between = async (userId, from, to) => db.transactions
    .filter((t) => t.userId === userId && t.date >= from && t.date <= to)
    .sort(newestFirst)
    .map(copy);

  const goals = collection('goals');
  goals.addContribution = async (userId, id, data) => {
    const goal = db.goals.find((g) => g.id === id && g.userId === userId);
    if (!goal) return null;
    goal.contributions.push({ ...data, id: newId() });
    return copy(goal);
  };
  goals.removeContribution = async (userId, id, contributionId) => {
    const goal = db.goals.find((g) => g.id === id && g.userId === userId);
    const index = goal ? goal.contributions.findIndex((c) => c.id === contributionId) : -1;
    if (index === -1) return null;
    goal.contributions.splice(index, 1);
    return copy(goal);
  };
  const createGoal = goals.create;
  goals.create = (userId, data) => createGoal(userId, { ...data, contributions: [] });

  return {
    users: {
      async findByEmail(email) { return copy(db.users.find((u) => u.email === email)); },
      async findById(id) { return copy(db.users.find((u) => u.id === id)); },
      async create(data) {
        duplicateEmail(data.email);
        const user = { currency: 'INR', tokenVersion: 0, ...data, id: newId(), createdAt: now() };
        db.users.push(user);
        return copy(user);
      },
      async update(id, data) {
        const user = db.users.find((u) => u.id === id);
        if (!user) return null;
        if (data.email) duplicateEmail(data.email, id);
        Object.assign(user, data);
        return copy(user);
      },
    },
    transactions,
    budgets: collection('budgets', duplicateBudget),
    goals,
  };
}

module.exports = { createMemoryRepository };
