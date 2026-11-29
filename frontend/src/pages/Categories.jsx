import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApi } from '../hooks/useApi.js';
import { reportApi } from '../api/services.js';
import { useAuth } from '../context/AuthContext.jsx';
import PageHeader, { MonthPicker } from '../components/ui/PageHeader.jsx';
import { LoadingState, ErrorState } from '../components/ui/Feedback.jsx';
import { CATEGORY_META, EXPENSE_CATEGORIES } from '../utils/constants.js';
import { currentMonth, monthEnd } from '../utils/dates.js';

export default function Categories() {
  const { money } = useAuth();
  const [month, setMonth] = useState(currentMonth());
  const from = `${month}-01`;
  const to = monthEnd(month);
  const { data, loading, error, reload } = useApi(() => reportApi.report(from, to), month);

  return (
    <>
      <PageHeader title="Expense categories" description="See how your transactions are organised. Open a category to view its records.">
        <MonthPicker month={month} onChange={setMonth} />
      </PageHeader>
      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && loading && <LoadingState />}
      {data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {EXPENSE_CATEGORIES.map((category) => {
            const { icon: Icon, color } = CATEGORY_META[category];
            const row = data.expenseCategories.find((c) => c.category === category) || { amount: 0, count: 0, percent: 0 };
            const query = new URLSearchParams({ type: 'expense', category, from, to });
            return (
              <Link key={category} to={`/transactions?${query}`} className="group rounded-2xl border border-navy-100 bg-white p-5 shadow-card transition hover:border-emerald-300">
                <div className="flex items-center justify-between">
                  <span className="rounded-xl p-3" style={{ color, background: `${color}14` }}><Icon className="size-6" /></span>
                  <ArrowRight className="size-4 text-slate-300 group-hover:text-emerald-700" />
                </div>
                <h2 className="mt-4 font-semibold">{category}</h2>
                <p className="mt-1 text-2xl font-bold">{money(row.amount)}</p>
                <p className="mt-1 text-xs text-navy-500">{row.count} transaction{row.count === 1 ? '' : 's'} · {row.percent}% of spending</p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-navy-100"><div className="h-full rounded-full" style={{ width: `${row.percent}%`, background: color }} /></div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
