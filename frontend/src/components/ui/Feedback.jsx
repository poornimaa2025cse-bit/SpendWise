import { LoaderCircle, Inbox, CircleAlert, TriangleAlert, RotateCcw } from 'lucide-react';
import Button from './Button.jsx';

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-3 py-16 text-navy-500">
      <LoaderCircle className="size-8 animate-spin text-emerald-600" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function EmptyState({ title, message, action, icon: Icon = Inbox }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
      <span className="rounded-2xl bg-emerald-50 p-3 text-emerald-700"><Icon className="size-6" /></span>
      <p className="font-semibold">{title}</p>
      {message && <p className="max-w-sm text-sm text-navy-500">{message}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-8 text-center">
      <CircleAlert className="size-7 text-red-600" />
      <p className="text-sm text-red-800">{message}</p>
      {onRetry && <Button variant="secondary" icon={RotateCcw} onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export function FormError({ message }) {
  if (!message) return null;
  return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{message}</p>;
}

export function Alert({ tone = 'warning', children }) {
  const tones = { warning: 'border-amber-300 bg-amber-50 text-amber-900', danger: 'border-red-300 bg-red-50 text-red-800' };
  const Icon = tone === 'danger' ? CircleAlert : TriangleAlert;
  return (
    <div role="alert" className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${tones[tone]}`}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
