const EXPENSE_CATEGORIES = [
  'Food', 'Transportation', 'Shopping', 'Education',
  'Healthcare', 'Entertainment', 'Bills', 'Other',
];
const INCOME_CATEGORIES = ['Salary', 'Allowance', 'Freelance', 'Investment', 'Gift', 'Other'];
const TRANSACTION_TYPES = ['income', 'expense'];
const OVERALL = 'Overall';
const BUDGET_CATEGORIES = [OVERALL, ...EXPENSE_CATEGORIES];
const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'];
const MAX_AMOUNT = 1_000_000_000;
const WARNING_PERCENT = 80;

module.exports = {
  EXPENSE_CATEGORIES, INCOME_CATEGORIES, TRANSACTION_TYPES, OVERALL,
  BUDGET_CATEGORIES, CURRENCIES, MAX_AMOUNT, WARNING_PERCENT,
};
