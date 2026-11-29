import { useState } from 'react';
import { useApi } from '../hooks/useApi.js';
import { reportApi } from '../api/services.js';
import { useAuth } from '../context/AuthContext.jsx';
import PageHeader, { MonthPicker } from '../components/ui/PageHeader.jsx';
import Card, { StatCard } from '../components/ui/Card.jsx';
import { LoadingState, ErrorState, EmptyState } from '../components/ui/Feedback.jsx';
import { CategoryComparisonChart, CumulativeChart, IncomeExpenseChart } from '../components/charts/Charts.jsx';
import { currentMonth, monthLabel, shortMonth } from '../utils/dates.js';

const describe = (change) => {
  if (change === null) return 'New spending';
  if (change === 0) return 'No change';
  return `${change > 0 ? '▲' : '▼'} ${Math.abs(change)}%`;
};
const tone = (change) => (change === 0 ? 'text-navy-500' : change === null || change > 0 ? 'text-red-600' : 'text-emerald-700');

export default function Comparison() {
  const { money } = useAuth();
  const [month, setMonth] = useState(currentMonth());
  const { data, loading, error, reload } = useApi(() => reportApi.comparison(month), month);
  const labels = data && { currentLabel: shortMonth(data.month), previousLabel: shortMonth(data.previousMonth) };

  return (
    <>
      <PageHeader title="Month-to-month comparison" description="Compare your spending with the previous month.">
        <MonthPicker month={month} onChange={setMonth} />
      </PageHeader>
      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && loading && <LoadingState />}
      {data && (
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-3">
            <StatCard label={`Expenses in ${monthLabel(data.month)}`} value={money(data.current.expense)} hint={month === currentMonth() ? 'Month still in progress' : undefined} />
            <StatCard label={`Expenses in ${monthLabel(data.previousMonth)}`} value={money(data.previous.expense)} />
            <StatCard
              label="Change in expenses"
              value={data.expenseChange === null ? 'No baseline' : describe(data.expenseChange)}
              hint={data.expenseChange === null ? 'The previous month has no expenses' : `${data.expenseDifference >= 0 ? '+' : '−'}${money(Math.abs(data.expenseDifference))}`}
            />
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <Card title="By category"><CategoryComparisonChart data={data.categories} {...labels} /></Card>
            <Card title="Cumulative spending by day"><CumulativeChart data={data.daily} {...labels} /></Card>
          </div>
          <Card title="Category changes">
            {data.categories.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[32rem] text-sm">
                  <thead>
                    <tr className="border-b border-navy-100 text-left text-navy-500">
                      <th className="py-2 font-medium">Category</th>
                      <th className="py-2 text-right font-medium">{labels.previousLabel}</th>
                      <th className="py-2 text-right font-medium">{labels.currentLabel}</th>
                      <th className="py-2 text-right font-medium">Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.categories.map((c) => (
                      <tr key={c.category} className="border-b border-navy-50">
                        <td className="py-3 font-semibold">{c.category}</td>
                        <td className="py-3 text-right">{money(c.previous)}</td>
                        <td className="py-3 text-right">{money(c.current)}</td>
                        <td className={`py-3 text-right font-semibold ${tone(c.percentChange)}`}>{describe(c.percentChange)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <EmptyState title="Nothing to compare yet" message="Add expenses to either month." />}
          </Card>
          <Card title="Six-month view"><IncomeExpenseChart data={data.trend} /></Card>
        </div>
      )}
    </>
  );
}
