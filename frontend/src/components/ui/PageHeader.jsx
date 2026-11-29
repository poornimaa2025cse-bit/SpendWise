import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addMonths, currentMonth, monthLabel } from '../../utils/dates.js';
import { IconButton } from './Button.jsx';

export default function PageHeader({ title, description, children }) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-navy-500">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </header>
  );
}

export function MonthPicker({ month, onChange }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-navy-100 bg-white p-1">
      <IconButton icon={ChevronLeft} label="Previous month" onClick={() => onChange(addMonths(month, -1))} />
      <span className="min-w-32 text-center text-sm font-semibold">{monthLabel(month)}</span>
      <IconButton icon={ChevronRight} label="Next month" onClick={() => onChange(addMonths(month, 1))} />
      {month !== currentMonth() && (
        <button type="button" onClick={() => onChange(currentMonth())} className="rounded-lg px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50">Today</button>
      )}
    </div>
  );
}
