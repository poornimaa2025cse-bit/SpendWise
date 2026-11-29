import { ResponsiveContainer, BarChart, Bar, LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { useAuth } from '../../context/AuthContext.jsx';
import { CATEGORY_META, CHART } from '../../utils/constants.js';
import { shortMonth } from '../../utils/dates.js';
import { EmptyState } from '../ui/Feedback.jsx';

const hasValues = (rows, keys) => rows.some((r) => keys.some((k) => r[k]));
const Empty = ({ message = 'Add transactions to see this chart.' }) => <EmptyState title="No data yet" message={message} />;
const axis = { tick: { fontSize: 12, fill: '#51617e' }, tickLine: false, axisLine: false };

function Frame({ label, height = 280, children }) {
  return (
    <div role="img" aria-label={label} style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
    </div>
  );
}

export function IncomeExpenseChart({ data }) {
  const { money } = useAuth();
  if (!hasValues(data, ['income', 'expense'])) return <Empty />;
  return (
    <Frame label="Bar chart of monthly income and expenses">
      <BarChart data={data} barGap={4}>
        <CartesianGrid stroke={CHART.grid} vertical={false} />
        <XAxis dataKey="month" tickFormatter={shortMonth} {...axis} />
        <YAxis tickFormatter={(v) => money(v, true)} width={64} {...axis} />
        <Tooltip formatter={(v) => money(v)} labelFormatter={shortMonth} cursor={{ fill: '#f3f6fb' }} />
        <Legend />
        <Bar dataKey="income" name="Income" fill={CHART.income} radius={[6, 6, 0, 0]} />
        <Bar dataKey="expense" name="Expenses" fill={CHART.expense} radius={[6, 6, 0, 0]} />
      </BarChart>
    </Frame>
  );
}

export function SpendingTrendChart({ data }) {
  const { money } = useAuth();
  if (!hasValues(data, ['expense'])) return <Empty />;
  return (
    <Frame label="Area chart of monthly spending">
      <AreaChart data={data}>
        <CartesianGrid stroke={CHART.grid} vertical={false} />
        <XAxis dataKey="month" tickFormatter={shortMonth} {...axis} />
        <YAxis tickFormatter={(v) => money(v, true)} width={64} {...axis} />
        <Tooltip formatter={(v) => money(v)} labelFormatter={shortMonth} />
        <Area type="monotone" dataKey="expense" name="Expenses" stroke={CHART.income} strokeWidth={2.5} fill={CHART.income} fillOpacity={0.12} />
      </AreaChart>
    </Frame>
  );
}

export function CategoryPieChart({ data }) {
  const { money } = useAuth();
  if (!data.length) return <Empty message="No expenses recorded for this period." />;
  return (
    <div>
      <Frame label="Pie chart of expenses by category" height={220}>
        <PieChart>
          <Pie data={data} dataKey="amount" nameKey="category" innerRadius={55} outerRadius={95} paddingAngle={2}>
            {data.map((d) => <Cell key={d.category} fill={CATEGORY_META[d.category].color} />)}
          </Pie>
          <Tooltip formatter={(v) => money(v)} />
        </PieChart>
      </Frame>
      <ul className="mt-3 space-y-2 text-sm">
        {data.map((d) => (
          <li key={d.category} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: CATEGORY_META[d.category].color }} />
            <span className="flex-1">{d.category}</span>
            <span className="text-navy-500">{d.percent}%</span>
            <span className="min-w-20 text-right font-semibold">{money(d.amount)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CategoryComparisonChart({ data, currentLabel, previousLabel }) {
  const { money } = useAuth();
  if (!data.length) return <Empty message="No expenses in either month." />;
  return (
    <Frame label="Bar chart comparing category spending between two months" height={320}>
      <BarChart data={data}>
        <CartesianGrid stroke={CHART.grid} vertical={false} />
        <XAxis dataKey="category" interval={0} angle={-30} textAnchor="end" height={70} {...axis} />
        <YAxis tickFormatter={(v) => money(v, true)} width={64} {...axis} />
        <Tooltip formatter={(v) => money(v)} cursor={{ fill: '#f3f6fb' }} />
        <Legend />
        <Bar dataKey="previous" name={previousLabel} fill={CHART.previous} radius={[5, 5, 0, 0]} />
        <Bar dataKey="current" name={currentLabel} fill={CHART.income} radius={[5, 5, 0, 0]} />
      </BarChart>
    </Frame>
  );
}

export function CumulativeChart({ data, currentLabel, previousLabel }) {
  const { money } = useAuth();
  if (!hasValues(data, ['current', 'previous'])) return <Empty message="No expenses in either month." />;
  return (
    <Frame label="Line chart of cumulative spending by day for two months">
      <LineChart data={data}>
        <CartesianGrid stroke={CHART.grid} vertical={false} />
        <XAxis dataKey="day" {...axis} />
        <YAxis tickFormatter={(v) => money(v, true)} width={64} {...axis} />
        <Tooltip formatter={(v) => money(v)} labelFormatter={(d) => `Day ${d}`} />
        <Legend />
        <Line dataKey="previous" name={previousLabel} stroke={CHART.previous} strokeWidth={2} strokeDasharray="6 4" dot={false} />
        <Line dataKey="current" name={currentLabel} stroke={CHART.income} strokeWidth={2.5} dot={false} />
      </LineChart>
    </Frame>
  );
}
