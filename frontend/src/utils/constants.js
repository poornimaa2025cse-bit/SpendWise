import { Utensils, Bus, ShoppingBag, GraduationCap, HeartPulse, Film, Receipt, Ellipsis, Banknote, Wallet, Briefcase, TrendingUp, Gift } from 'lucide-react';

// Keep these lists in step with backend/src/constants.js
export const EXPENSE_CATEGORIES = ['Food', 'Transportation', 'Shopping', 'Education', 'Healthcare', 'Entertainment', 'Bills', 'Other'];
export const INCOME_CATEGORIES = ['Salary', 'Allowance', 'Freelance', 'Investment', 'Gift', 'Other'];
export const BUDGET_CATEGORIES = ['Overall', ...EXPENSE_CATEGORIES];
export const CURRENCIES = [
  { value: 'INR', label: 'Indian Rupee (INR)' },
  { value: 'USD', label: 'US Dollar (USD)' },
  { value: 'EUR', label: 'Euro (EUR)' },
  { value: 'GBP', label: 'British Pound (GBP)' },
];

export const CATEGORY_META = {
  Food: { icon: Utensils, color: '#059669' },
  Transportation: { icon: Bus, color: '#2563eb' },
  Shopping: { icon: ShoppingBag, color: '#d97706' },
  Education: { icon: GraduationCap, color: '#7c3aed' },
  Healthcare: { icon: HeartPulse, color: '#dc2626' },
  Entertainment: { icon: Film, color: '#db2777' },
  Bills: { icon: Receipt, color: '#0891b2' },
  Other: { icon: Ellipsis, color: '#64748b' },
  Salary: { icon: Banknote, color: '#059669' },
  Allowance: { icon: Wallet, color: '#0f766e' },
  Freelance: { icon: Briefcase, color: '#2563eb' },
  Investment: { icon: TrendingUp, color: '#7c3aed' },
  Gift: { icon: Gift, color: '#db2777' },
  Overall: { icon: Wallet, color: '#0f1d38' },
};
export const CHART = { income: '#059669', expense: '#1e3a8a', previous: '#94a3b8', grid: '#e4eaf4' };
