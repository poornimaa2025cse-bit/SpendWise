const colors = { ok: 'bg-emerald-600', warning: 'bg-amber-500', exceeded: 'bg-red-600' };

export default function ProgressBar({ percent, status = 'ok', label }) {
  const width = Math.min(100, Math.max(0, percent));
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(width)} aria-valuemin={0} aria-valuemax={100} className="h-2.5 w-full overflow-hidden rounded-full bg-navy-100">
      <div className={`h-full rounded-full transition-all ${colors[status]}`} style={{ width: `${width}%` }} />
    </div>
  );
}
