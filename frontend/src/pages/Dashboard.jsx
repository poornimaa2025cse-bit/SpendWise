import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Wallet, TrendingUp, TrendingDown, PiggyBank, ArrowUpRight, ArrowDownRight, Gauge } from 'lucide-react';
import { useApi } from '../hooks/useApi.js';
import { reportApi } from '../api/services.js';
import { useAuth } from '../context/AuthContext.jsx';
import PageHeader, { MonthPicker } from '../components/ui/PageHeader.jsx';
import Card, { StatCard } from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import { LoadingState, ErrorState, EmptyState } from '../components/ui/Feedback.jsx';
import { IncomeExpenseChart, CategoryPieChart, SpendingTrendChart } from '../components/charts/Charts.jsx';
import TransactionList from '../components/transactions/TransactionList.jsx';
import TransactionForm from '../components/transactions/TransactionForm.jsx';
import BudgetAlerts from '../components/budgets/BudgetAlerts.jsx';
import BudgetRow from '../components/budgets/BudgetRow.jsx';
import DailyLimitCard from '../components/budgets/DailyLimitCard.jsx';
import { currentMonth, monthLabel } from '../utils/dates.js';

export default function Dashboard() {
  const { user, money } = useAuth();
  const [month, setMonth] = useState(currentMonth());
  const [adding, setAdding] = useState(false);
  const { data, loading, error, reload } = useApi(() => reportApi.dashboard(month), month);

  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(' ')[0]}`} description="Here is your financial summary.">
        <MonthPicker month={month} onChange={setMonth} />
        <Button icon={Plus} onClick={() => setAdding(true)}>Add transaction</Button>
      </PageHeader>

      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && loading && <LoadingState label="Loading your dashboard…" />}
      {data && <Summary data={data} money={money} />}
      {adding && <TransactionForm onClose={() => setAdding(false)} onSaved={reload} />}
    </>
  );
}

function Summary({ data, money }) {
  const { allTime, monthly, comparison, budget } = data;
  const change = comparison.expenseChange;
  const ChangeIcon = change > 0 ? ArrowUpRight : ArrowDownRight;

  return (
    <div className="space-y-6">
      {data.transactionCount === 0 && (
        <Card><EmptyState title="Your dashboard is ready" message="Add your first income or expense and every figure here will be calculated from it." /></Card>
      )}
      <BudgetAlerts alerts={budget.alerts} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total income" value={money(allTime.income)} hint={`${money(monthly.income)} in ${monthLabel(data.month)}`} icon={TrendingUp} />
        <StatCard label="Total expenses" value={money(allTime.expense)} hint={`${money(monthly.expense)} in ${monthLabel(data.month)}`} icon={TrendingDown} tone="navy" />
        <StatCard label="Available balance" value={money(allTime.net)} hint={`Includes ${money(data.savedInGoals)} set aside in goals`} icon={Wallet} tone={allTime.net < 0 ? 'red' : 'emerald'} />
        <StatCard label="Monthly savings" value={money(monthly.net)} hint="Income minus expenses this month" icon={PiggyBank} tone={monthly.net < 0 ? 'red' : 'emerald'} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DailyLimitCard daily={data.daily} />
        <Card title="Compared with last month" action={<Link to="/comparison" className="text-sm font-semibold text-emerald-700">Details</Link>}>
          {change === null ? (
            <p className="text-sm text-navy-500">No expenses in {monthLabel(comparison.previousMonth)} to compare with.</p>
          ) : (
            <p className={`flex items-center gap-2 text-2xl font-bold ${change > 0 ? 'text-red-600' : 'text-emerald-700'}`}>
              {change !== 0 && <ChangeIcon className="size-6" />}
              {change === 0 ? 'No change' : `${Math.abs(change)}% ${change > 0 ? 'increase' : 'decrease'}`}
            </p>
          )}
          <p className="mt-2 text-sm text-navy-500">{money(comparison.currentExpense)} spent vs {money(comparison.previousExpense)} in {monthLabel(comparison.previousMonth)}</p>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="Income vs expenses" subtitle="Last 6 months" className="xl:col-span-2"><IncomeExpenseChart data={data.trend} /></Card>
        <Card title="Expense categories" subtitle={monthLabel(data.month)}><CategoryPieChart data={data.categories} /></Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="Monthly spending trend" subtitle="Last 6 months" className="xl:col-span-2"><SpendingTrendChart data={data.trend} /></Card>
        <Card title="Budget usage" action={<Link to="/budgets" className="text-sm font-semibold text-emerald-700">Manage</Link>}>
          {budget.items.length ? (
            <div className="space-y-5">{budget.items.map((b) => <BudgetRow key={b.id} budget={b} />)}</div>
          ) : (
            <EmptyState title="No budgets set" message="Create a budget to follow your limits here." />
          )}
        </Card>
      </div>

      <Card title="Recent transactions" action={<Link to="/transactions" className="text-sm font-semibold text-emerald-700">View all</Link>}>
        {data.recent.length ? <TransactionList items={data.recent} /> : <EmptyState title="No transactions yet" />}
      </Card>
    </div>
  );
}
