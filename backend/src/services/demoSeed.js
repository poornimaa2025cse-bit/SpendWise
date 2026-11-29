// Sample data for DEMO MODE only. It is never written to MongoDB.
const bcrypt = require('bcryptjs');
const { todayString, addMonths, daysInMonth } = require('../utils/dates');

const DEMO_USER = { name: 'Demo User', email: 'demo@spendwise.local', password: 'Demo@1234' };

async function seedDemoData(repo, today = todayString()) {
  const user = await repo.users.create({
    name: DEMO_USER.name,
    email: DEMO_USER.email,
    passwordHash: await bcrypt.hash(DEMO_USER.password, 10),
  });
  const thisMonth = today.slice(0, 7);
  const plan = [
    ['income', 'Allowance', 18000, 1, 'Monthly allowance'],
    ['income', 'Freelance', 6500, 12, 'Website design work'],
    ['expense', 'Bills', 4200, 2, 'Hostel electricity and internet'],
    ['expense', 'Food', 1850, 3, 'Mess fee top-up'],
    ['expense', 'Transportation', 720, 5, 'Bus pass'],
    ['expense', 'Education', 1600, 8, 'Reference books'],
    ['expense', 'Food', 640, 11, 'Dinner with friends'],
    ['expense', 'Shopping', 2300, 15, 'Clothes'],
    ['expense', 'Entertainment', 500, 18, 'Movie tickets'],
    ['expense', 'Healthcare', 450, 21, 'Pharmacy'],
    ['expense', 'Food', 980, 24, 'Groceries and snacks'],
    ['expense', 'Other', 300, 27, 'Stationery'],
  ];
  for (let back = 5; back >= 0; back -= 1) {
    const month = addMonths(thisMonth, -back);
    const factor = [1, 0.92, 1.08, 0.97, 1.12, 0.88][back];
    for (const [type, category, amount, day, description] of plan) {
      const date = `${month}-${String(Math.min(day, daysInMonth(month))).padStart(2, '0')}`;
      if (date > today) continue;
      await repo.transactions.create(user.id, {
        type, category, description, date, amount: type === 'expense' ? Math.round(amount * factor) : amount,
      });
    }
  }
  for (const [category, limit] of [['Overall', 16000], ['Food', 3800], ['Shopping', 2500], ['Entertainment', 1200], ['Bills', 4000]]) {
    await repo.budgets.create(user.id, { month: thisMonth, category, limit });
  }
  const goal = await repo.goals.create(user.id, {
    name: 'New laptop', targetAmount: 55000, targetDate: `${addMonths(thisMonth, 8)}-01`,
  });
  await repo.goals.addContribution(user.id, goal.id, { amount: 8000, date: `${addMonths(thisMonth, -1)}-05`, note: 'From freelance work' });
  await repo.goals.addContribution(user.id, goal.id, { amount: 4500, date: `${thisMonth}-01`, note: 'Monthly saving' });
}

module.exports = { seedDemoData, DEMO_USER };
