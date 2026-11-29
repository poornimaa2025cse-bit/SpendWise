// MongoDB storage using Mongoose. Every financial query includes userId.
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const SavingsGoal = require('../models/SavingsGoal');
const ApiError = require('../utils/ApiError');

// Converts a Mongo document into a plain object with string ids.
function plain(doc) {
  if (!doc) return null;
  const { _id, __v, userId, contributions, createdAt, updatedAt, ...rest } = doc.toObject ? doc.toObject() : doc;
  const out = { ...rest, id: String(_id) };
  if (userId) out.userId = String(userId);
  if (createdAt) out.createdAt = new Date(createdAt).toISOString();
  if (contributions) {
    out.contributions = contributions.map(({ _id: cid, ...c }) => ({ ...c, id: String(cid) }));
  }
  return out;
}

async function guardDuplicate(promise, message, errors) {
  try {
    return await promise;
  } catch (error) {
    if (error && error.code === 11000) throw new ApiError(409, message, errors);
    throw error;
  }
}

function collection(Model, duplicateMessage) {
  const options = { new: true, runValidators: true };
  return {
    async list(userId) { return (await Model.find({ userId }).lean()).map(plain); },
    async get(userId, id) { return plain(await Model.findOne({ _id: id, userId }).lean()); },
    async create(userId, data) {
      return plain(await guardDuplicate(Model.create({ ...data, userId }), duplicateMessage));
    },
    async update(userId, id, data) {
      const query = Model.findOneAndUpdate({ _id: id, userId }, { $set: data }, options).lean();
      return plain(await guardDuplicate(query, duplicateMessage));
    },
    async remove(userId, id) {
      return (await Model.deleteOne({ _id: id, userId })).deletedCount === 1;
    },
  };
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function createMongoRepository() {
  const transactions = collection(Transaction);

  transactions.search = async (userId, { type, category, from, to, search, page, limit }) => {
    const filter = { userId };
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (from || to) filter.date = { ...(from && { $gte: from }), ...(to && { $lte: to }) };
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ description: regex }, { category: regex }];
    }
    const [docs, amounts] = await Promise.all([
      Transaction.find(filter).sort({ date: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Transaction.find(filter).select('type amount').lean(),
    ]);
    const sum = (kind) => amounts.filter((r) => r.type === kind).reduce((s, r) => s + Math.round(r.amount * 100), 0) / 100;
    return { items: docs.map(plain), total: amounts.length, income: sum('income'), expense: sum('expense') };
  };
  transactions.between = async (userId, from, to) => (await Transaction
    .find({ userId, date: { $gte: from, $lte: to } })
    .sort({ date: -1, createdAt: -1 })
    .lean()).map(plain);

  const goals = collection(SavingsGoal);
  goals.addContribution = async (userId, id, data) => plain(await SavingsGoal.findOneAndUpdate(
    { _id: id, userId },
    { $push: { contributions: data } },
    { new: true, runValidators: true },
  ).lean());
  goals.removeContribution = async (userId, id, contributionId) => plain(await SavingsGoal.findOneAndUpdate(
    { _id: id, userId, 'contributions._id': contributionId },
    { $pull: { contributions: { _id: contributionId } } },
    { new: true },
  ).lean());

  const emailTaken = ['An account with this email already exists', { email: 'Email is already registered' }];

  return {
    users: {
      async findByEmail(email) { return plain(await User.findOne({ email }).lean()); },
      async findById(id) { return plain(await User.findById(id).lean()); },
      async create(data) { return plain(await guardDuplicate(User.create(data), ...emailTaken)); },
      async update(id, data) {
        const query = User.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true }).lean();
        return plain(await guardDuplicate(query, ...emailTaken));
      },
    },
    transactions,
    budgets: collection(Budget, 'A budget for this category and month already exists'),
    goals,
  };
}

module.exports = { createMongoRepository };
