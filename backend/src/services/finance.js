// Pure business logic. No database or HTTP code, so it is easy to unit test.
const { EXPENSE_CATEGORIES, INCOME_CATEGORIES, OVERALL, WARNING_PERCENT } = require('../constants');
const { sumAmounts, subtract, toMinor, fromMinor, percentOf } = require('../utils/money');
const { daysInMonth, addMonths, daysBetween } = require('../utils/dates');

const monthOf = (t) => t.date.slice(0, 7);
const inMonth = (list, month) => list.filter((t) => monthOf(t) === month);

function totals(transactions) {
  const income = sumAmounts(transactions.filter((t) => t.type === 'income'));
  const expense = sumAmounts(transactions.filter((t) => t.type === 'expense'));
  return { income, expense, net: subtract(income, expense) };
}

function categoryBreakdown(transactions, type = 'expense') {
  const list = transactions.filter((t) => t.type === type);
  const total = sumAmounts(list);
  const names = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  return names
    .map((category) => {
      const rows = list.filter((t) => t.category === category);
      const amount = sumAmounts(rows);
      return { category, amount, count: rows.length, percent: percentOf(amount, total) };
    })
    .filter((c) => c.count > 0)
    .sort((a, b) => b.amount - a.amount);
}

function monthlySeries(transactions, months) {
  return months.map((month) => {
    const t = totals(inMonth(transactions, month));
    return { month, income: t.income, expense: t.expense, savings: t.net };
  });
}

const lastMonths = (month, count) => Array.from({ length: count }, (_, i) => addMonths(month, i - count + 1));

// "exceeded" = spent more than the limit; "warning" = 80% or more used.
function budgetStatus(spent, limit) {
  if (toMinor(spent) > toMinor(limit)) return 'exceeded';
  if (toMinor(spent) * 100 >= toMinor(limit) * WARNING_PERCENT) return 'warning';
  return 'ok';
}

function budgetSummary(budgets, transactions, month) {
  const expenses = inMonth(transactions, month).filter((t) => t.type === 'expense');
  const items = budgets
    .filter((b) => b.month === month)
    .map((b) => {
      const spent = sumAmounts(b.category === OVERALL ? expenses : expenses.filter((t) => t.category === b.category));
      return {
        id: b.id,
        month: b.month,
        category: b.category,
        limit: b.limit,
        spent,
        remaining: subtract(b.limit, spent),
        percentUsed: percentOf(spent, b.limit),
        status: budgetStatus(spent, b.limit),
      };
    })
    .sort((a, b) => (a.category === OVERALL ? -1 : b.category === OVERALL ? 1 : b.percentUsed - a.percentUsed));

  // The monthly total is the "Overall" budget when present. Otherwise it is the
  // sum of category budgets, compared only against spending in those categories.
  let total = null;
  const overall = items.find((i) => i.category === OVERALL);
  if (overall) {
    total = { ...overall, basis: 'overall' };
  } else if (items.length) {
    const limit = sumAmounts(items.map((i) => ({ amount: i.limit })));
    const spent = sumAmounts(items.map((i) => ({ amount: i.spent })));
    total = {
      limit,
      spent,
      remaining: subtract(limit, spent),
      percentUsed: percentOf(spent, limit),
      status: budgetStatus(spent, limit),
      basis: 'categories',
    };
  }

  const alerts = items
    .filter((i) => i.status !== 'ok')
    .map((i) => ({ category: i.category, status: i.status, percentUsed: i.percentUsed, remaining: i.remaining }));

  return { month, items, total, alerts };
}

/**
 * Suggested daily limit = money left at the start of today / days left in the
 * month (including today). Today's spending is then compared with that figure.
 */
function dailyLimit({ budgets, transactions, month, today }) {
  const summary = budgetSummary(budgets, transactions, month);
  const currentMonth = today.slice(0, 7);
  const categories = summary.items.map((i) => i.category);
  const counts = (t) => t.type === 'expense'
    && (summary.total?.basis === 'overall' || categories.includes(t.category));

  const spentToday = sumAmounts(inMonth(transactions, month).filter((t) => t.date === today && counts(t)));
  const base = { month, spentToday, basis: summary.total?.basis ?? null };

  if (month < currentMonth) return { ...base, state: 'past', daysLeft: 0, limit: null };
  if (!summary.total) return { ...base, state: 'no-budget', daysLeft: 0, limit: null };

  const isFuture = month > currentMonth;
  const daysLeft = isFuture ? daysInMonth(month) : daysInMonth(month) - Number(today.slice(8)) + 1;
  const availableMinor = toMinor(summary.total.limit) - toMinor(summary.total.spent) + toMinor(spentToday);
  const limitMinor = Math.max(0, Math.floor(availableMinor / daysLeft));

  return {
    ...base,
    state: isFuture ? 'upcoming' : 'active',
    daysLeft,
    monthlyRemaining: summary.total.remaining,
    limit: fromMinor(limitMinor),
    leftToday: fromMinor(limitMinor - toMinor(spentToday)),
  };
}

function percentChange(current, previous) {
  if (previous === 0) return current === 0 ? 0 : null; // null = no baseline
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function compareMonths(transactions, month) {
  const previousMonth = addMonths(month, -1);
  const currentList = inMonth(transactions, month);
  const previousList = inMonth(transactions, previousMonth);
  const current = totals(currentList);
  const previous = totals(previousList);
  const cur = categoryBreakdown(currentList);
  const prev = categoryBreakdown(previousList);

  const categories = EXPENSE_CATEGORIES.map((category) => {
    const c = cur.find((x) => x.category === category)?.amount ?? 0;
    const p = prev.find((x) => x.category === category)?.amount ?? 0;
    return { category, current: c, previous: p, difference: subtract(c, p), percentChange: percentChange(c, p) };
  }).filter((x) => x.current > 0 || x.previous > 0);

  // Cumulative spending by day of month, for a side-by-side trend chart.
  const length = Math.max(daysInMonth(month), daysInMonth(previousMonth));
  let a = 0;
  let b = 0;
  const daily = Array.from({ length }, (_, i) => {
    const dd = String(i + 1).padStart(2, '0');
    const on = (list, m) => list.filter((t) => t.type === 'expense' && t.date === `${m}-${dd}`);
    on(currentList, month).forEach((t) => { a += toMinor(t.amount); });
    on(previousList, previousMonth).forEach((t) => { b += toMinor(t.amount); });
    return {
      day: i + 1,
      current: i < daysInMonth(month) ? fromMinor(a) : null,
      previous: i < daysInMonth(previousMonth) ? fromMinor(b) : null,
    };
  });

  return {
    month,
    previousMonth,
    current,
    previous,
    expenseDifference: subtract(current.expense, previous.expense),
    expenseChange: percentChange(current.expense, previous.expense),
    incomeChange: percentChange(current.income, previous.income),
    categories,
    daily,
  };
}

function goalProgress(goal, today) {
  const saved = sumAmounts(goal.contributions);
  const remaining = Math.max(0, subtract(goal.targetAmount, saved));
  const daysLeft = daysBetween(today, goal.targetDate);
  const completed = remaining === 0;
  const monthsLeft = Math.max(1, Math.ceil(daysLeft / 30.44));
  let status = 'in-progress';
  if (completed) status = 'completed';
  else if (daysLeft < 0) status = 'overdue';
  return {
    ...goal,
    contributions: [...goal.contributions].sort((x, y) => y.date.localeCompare(x.date)),
    saved,
    remaining,
    percent: percentOf(saved, goal.targetAmount),
    daysLeft,
    status,
    monthlyNeeded: status === 'in-progress' ? fromMinor(Math.ceil(toMinor(remaining) / monthsLeft)) : 0,
  };
}

const newestFirst = (a, b) => b.date.localeCompare(a.date)
  || String(b.createdAt).localeCompare(String(a.createdAt));

function dashboard({ transactions, budgets, goals, month, today }) {
  const monthList = inMonth(transactions, month);
  const budget = budgetSummary(budgets, transactions, month);
  const comparison = compareMonths(transactions, month);
  const goalList = goals.map((g) => goalProgress(g, today));
  return {
    month,
    today,
    allTime: totals(transactions),
    monthly: totals(monthList),
    recent: [...transactions].sort(newestFirst).slice(0, 6),
    categories: categoryBreakdown(monthList),
    trend: monthlySeries(transactions, lastMonths(month, 6)),
    budget,
    daily: dailyLimit({ budgets, transactions, month, today }),
    comparison: {
      previousMonth: comparison.previousMonth,
      currentExpense: comparison.current.expense,
      previousExpense: comparison.previous.expense,
      expenseChange: comparison.expenseChange,
    },
    savedInGoals: sumAmounts(goalList.map((g) => ({ amount: g.saved }))),
    transactionCount: transactions.length,
  };
}

module.exports = {
  totals, categoryBreakdown, monthlySeries, lastMonths, budgetStatus, budgetSummary,
  dailyLimit, percentChange, compareMonths, goalProgress, dashboard, newestFirst,
};
