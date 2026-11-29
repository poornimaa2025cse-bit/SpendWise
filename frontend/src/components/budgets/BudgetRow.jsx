import ProgressBar from '../ui/ProgressBar.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export default function BudgetRow({ budget }) {
  const { money } = useAuth();
  const over = budget.remaining < 0;
  return (
    <div>
      <div className="mb-1.5 flex justify-between gap-3 text-sm">
        <span className="font-semibold">{budget.category}</span>
        <span className="text-navy-500">{money(budget.spent)} of {money(budget.limit)}</span>
      </div>
      <ProgressBar percent={budget.percentUsed} status={budget.status} label={`${budget.category} budget used`} />
      <p className={`mt-1 text-xs ${over ? 'font-semibold text-red-600' : 'text-navy-500'}`}>
        {budget.percentUsed}% used · {over ? `${money(-budget.remaining)} over` : `${money(budget.remaining)} remaining`}
      </p>
    </div>
  );
}
