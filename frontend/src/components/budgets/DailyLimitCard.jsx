import { Link } from 'react-router-dom';
import Card from '../ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export default function DailyLimitCard({ daily }) {
  const { money } = useAuth();
  const showLimit = daily.state === 'active' || daily.state === 'upcoming';
  const over = daily.leftToday < 0;

  return (
    <Card title="Daily spending limit" subtitle={daily.basis === 'categories' ? 'Based on your category budgets' : 'Based on your monthly budget'}>
      {daily.state === 'no-budget' && <p className="text-sm text-navy-500">Set a budget for this month to get a suggested daily limit. <Link to="/budgets" className="font-semibold text-emerald-700">Set budget</Link></p>}
      {daily.state === 'past' && <p className="text-sm text-navy-500">This month has ended, so there is no daily limit to suggest.</p>}
      {showLimit && (
        <>
          <p className="text-2xl font-bold">{money(daily.limit)} <span className="text-sm font-medium text-navy-500">per day</span></p>
          <p className="mt-2 text-sm text-navy-500">{daily.daysLeft} days {daily.state === 'upcoming' ? 'in the month' : 'left, including today'} · {money(daily.monthlyRemaining)} budget remaining</p>
          {daily.state === 'active' && (
            <p className={`mt-1 text-sm font-semibold ${over ? 'text-red-600' : 'text-emerald-700'}`}>
              Spent today: {money(daily.spentToday)} · {over ? `${money(-daily.leftToday)} over today’s limit` : `${money(daily.leftToday)} left today`}
            </p>
          )}
        </>
      )}
    </Card>
  );
}
