import { useState } from 'react';
import { Download, TrendingUp, TrendingDown, PiggyBank } from 'lucide-react';
import { useApi } from '../hooks/useApi.js';
import { reportApi } from '../api/services.js';
import { errorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card, { StatCard } from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Field from '../components/ui/Field.jsx';
import { LoadingState, ErrorState, EmptyState } from '../components/ui/Feedback.jsx';
import { IncomeExpenseChart, CategoryPieChart, SpendingTrendChart } from '../components/charts/Charts.jsx';
import { addMonths, currentMonth, monthEnd, monthLabel, today } from '../utils/dates.js';
import { date as validDate } from '../utils/validate.js';

const presets = () => {
  const month = currentMonth();
  const last = addMonths(month, -1);
  return [
    ['This month', `${month}-01`, monthEnd(month)],
    ['Last month', `${last}-01`, monthEnd(last)],
    ['Last 6 months', `${addMonths(month, -5)}-01`, monthEnd(month)],
    ['This year', `${today().slice(0, 4)}-01-01`, `${today().slice(0, 4)}-12-31`],
  ];
};

export default function Reports() {
  const { money } = useAuth();
  const toast = useToast();
  const initial = presets()[2];
  const [range, setRange] = useState({ from: initial[1], to: initial[2] });
  const [draft, setDraft] = useState(range);
  const [rangeError, setRangeError] = useState('');
  const [downloading, setDownloading] = useState('');
  const { data, loading, error, reload } = useApi(() => reportApi.report(range.from, range.to), `${range.from}:${range.to}`);

  const apply = (event) => {
    event.preventDefault();
    if (validDate(draft.from) || validDate(draft.to)) return setRangeError('Choose both a start and an end date.');
    if (draft.from > draft.to) return setRangeError('The start date must be on or before the end date.');
    setRangeError('');
    return setRange(draft);
  };
  const choose = (from, to) => { setRangeError(''); setDraft({ from, to }); setRange({ from, to }); };

  const download = async (format) => {
    setDownloading(format);
    try {
      await reportApi.download(range.from, range.to, format);
      toast.success(`${format.toUpperCase()} report downloaded`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setDownloading('');
    }
  };

  return (
    <>
      <PageHeader title="Financial reports" description="Filter by date and download your records.">
        <Button variant="secondary" icon={Download} loading={downloading === 'csv'} disabled={!data} onClick={() => download('csv')}>CSV</Button>
        <Button icon={Download} loading={downloading === 'pdf'} disabled={!data} onClick={() => download('pdf')}>PDF</Button>
      </PageHeader>

      <Card className="mb-5">
        <div className="mb-4 flex flex-wrap gap-2">
          {presets().map(([label, from, to]) => (
            <Button key={label} variant={range.from === from && range.to === to ? 'primary' : 'secondary'} onClick={() => choose(from, to)}>{label}</Button>
          ))}
        </div>
        <form onSubmit={apply} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Field label="From" type="date" value={draft.from} onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))} />
          <Field label="To" type="date" value={draft.to} onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))} />
          <Button type="submit" variant="secondary">Apply dates</Button>
        </form>
        {rangeError && <p role="alert" className="mt-2 text-sm text-red-600">{rangeError}</p>}
      </Card>

      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && loading && <LoadingState label="Building report…" />}
      {data && (
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-3">
            <StatCard label="Income" value={money(data.totals.income)} icon={TrendingUp} />
            <StatCard label="Expenses" value={money(data.totals.expense)} icon={TrendingDown} tone="navy" />
            <StatCard label="Net savings" value={money(data.totals.net)} icon={PiggyBank} tone={data.totals.net < 0 ? 'red' : 'emerald'} />
          </div>
          <div className="grid gap-4 xl:grid-cols-3">
            <Card title="Monthly comparison" className="xl:col-span-2"><IncomeExpenseChart data={data.monthly} /></Card>
            <Card title="Spending by category"><CategoryPieChart data={data.expenseCategories} /></Card>
          </div>
          <Card title="Spending trend"><SpendingTrendChart data={data.monthly} /></Card>
          <Card title="Monthly income and expense report">
            {data.transactions.length ? (
              <div className="max-h-96 overflow-auto">
                <table className="w-full min-w-[30rem] text-sm">
                  <thead className="sticky top-0 bg-white">
                    <tr className="border-b border-navy-100 text-navy-500">
                      {['Month', 'Income', 'Expenses', 'Savings'].map((h, i) => <th key={h} className={`py-2 font-medium ${i ? 'text-right' : 'text-left'}`}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {data.monthly.map((m) => (
                      <tr key={m.month} className="border-b border-navy-50">
                        <td className="py-3 font-semibold">{monthLabel(m.month)}</td>
                        <td className="py-3 text-right">{money(m.income)}</td>
                        <td className="py-3 text-right">{money(m.expense)}</td>
                        <td className={`py-3 text-right font-semibold ${m.savings < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{money(m.savings)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <EmptyState title="No records in this period" message="Choose another date range." />}
          </Card>
        </div>
      )}
    </>
  );
}
