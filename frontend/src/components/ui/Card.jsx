export default function Card({ title, subtitle, action, className = '', children }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-navy-100 bg-white p-5 shadow-card ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-navy-500">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatCard({ label, value, hint, icon: Icon, tone = 'emerald' }) {
  const tones = { emerald: 'bg-emerald-50 text-emerald-700', navy: 'bg-navy-100 text-navy-900', red: 'bg-red-50 text-red-600', amber: 'bg-amber-50 text-amber-700' };
  return (
    <div className="rounded-2xl border border-navy-100 bg-white p-5 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-navy-500">{label}</p>
        {Icon && <span className={`rounded-xl p-2 ${tones[tone]}`}><Icon className="size-5" /></span>}
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight break-words">{value}</p>
      {hint && <p className="mt-1 text-xs text-navy-500">{hint}</p>}
    </div>
  );
}
