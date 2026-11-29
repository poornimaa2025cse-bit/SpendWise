const mongoose = require('mongoose');
const { MAX_AMOUNT } = require('../constants');

const contributionSchema = new mongoose.Schema({
  amount: { type: Number, required: true, min: 0.01, max: MAX_AMOUNT },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  note: { type: String, trim: true, maxlength: 120, default: '' },
});

const savingsGoalSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
  targetAmount: { type: Number, required: true, min: 0.01, max: MAX_AMOUNT },
  targetDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  contributions: { type: [contributionSchema], default: [] },
}, { timestamps: true });

module.exports = mongoose.model('SavingsGoal', savingsGoalSchema);
