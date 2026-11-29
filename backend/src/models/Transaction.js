const mongoose = require('mongoose');
const { TRANSACTION_TYPES, EXPENSE_CATEGORIES, INCOME_CATEGORIES, MAX_AMOUNT } = require('../constants');

const transactionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: TRANSACTION_TYPES, required: true },
  amount: { type: Number, required: true, min: 0.01, max: MAX_AMOUNT },
  category: { type: String, enum: [...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])], required: true },
  description: { type: String, required: true, trim: true, maxlength: 120 },
  // Calendar date stored as "YYYY-MM-DD": sortable and free of time zone shifts.
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
}, { timestamps: true });

transactionSchema.index({ userId: 1, date: -1, createdAt: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
