import { Alert } from '../ui/Feedback.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export default function BudgetAlerts({ alerts }) {
  const { money } = useAuth();
  if (!alerts.length) return null;
  return (
    <div className="space-y-2">
      {alerts.map((a) => {
        const name = a.category === 'Overall' ? 'Overall monthly' : a.category;
        return a.status === 'exceeded' ? (
          <Alert key={a.category} tone="danger"><strong>{name} budget exceeded</strong> by {money(-a.remaining)} ({a.percentUsed}% used).</Alert>
        ) : (
          <Alert key={a.category}><strong>Warning: {name} budget is {a.percentUsed}% used.</strong> {money(a.remaining)} remaining.</Alert>
        );
      })}
    </div>
  );
}
