const mongoose = require('mongoose');
const { BUDGET_CATEGORIES, MAX_AMOUNT } = require('../constants');

const budgetSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  month: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
  category: { type: String, enum: BUDGET_CATEGORIES, required: true },
  limit: { type: Number, required: true, min: 0.01, max: MAX_AMOUNT },
}, { timestamps: true });

// One budget per user, month and category.
budgetSchema.index({ userId: 1, month: 1, category: 1 }, { unique: true });

module.exports = mongoose.model('Budget', budgetSchema);
