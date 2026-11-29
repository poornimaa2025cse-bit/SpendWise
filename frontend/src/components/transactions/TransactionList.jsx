import { Pencil, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { CATEGORY_META } from '../../utils/constants.js';
import { formatDate } from '../../utils/dates.js';
import { IconButton } from '../ui/Button.jsx';

// Rows stack neatly on phones and line up in columns on larger screens.
export default function TransactionList({ items, onEdit, onDelete }) {
  const { money } = useAuth();
  return (
    <ul className="divide-y divide-navy-100">
      {items.map((t) => {
        const { icon: Icon, color } = CATEGORY_META[t.category] || CATEGORY_META.Other;
        const income = t.type === 'income';
        return (
          <li key={t.id} className="flex items-center gap-3 py-3">
            <span className="rounded-xl p-2.5" style={{ color, background: `${color}14` }}><Icon className="size-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{t.description}</p>
              <p className="text-xs text-navy-500">{t.category} · {formatDate(t.date)}</p>
            </div>
            <div className="flex flex-col items-end sm:flex-row sm:items-center sm:gap-4">
              <p className={`text-sm font-bold whitespace-nowrap ${income ? 'text-emerald-700' : 'text-navy-900'}`}>
                {income ? '+' : '−'}{money(t.amount)}
              </p>
              {onEdit && (
                <div className="flex">
                  <IconButton icon={Pencil} label={`Edit ${t.description}`} onClick={() => onEdit(t)} />
                  <IconButton icon={Trash2} danger label={`Delete ${t.description}`} onClick={() => onDelete(t)} />
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
