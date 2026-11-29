import { LoaderCircle } from 'lucide-react';

const variants = {
  primary: 'bg-emerald-700 text-white hover:bg-emerald-800 shadow-sm',
  secondary: 'border border-navy-100 bg-white text-navy-900 hover:bg-navy-50',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  ghost: 'text-navy-500 hover:bg-navy-50 hover:text-navy-900',
};
export const buttonClass = (variant = 'primary', extra = '') => `inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${extra}`;

export default function Button({ variant, icon: Icon, loading, className = '', children, disabled, type = 'button', ...props }) {
  return (
    <button type={type} className={buttonClass(variant, className)} disabled={disabled || loading} {...props}>
      {loading ? <LoaderCircle className="size-4 animate-spin" /> : Icon && <Icon className="size-4" />}
      {children}
    </button>
  );
}

export function IconButton({ icon: Icon, label, danger, ...props }) {
  return (
    <button type="button" aria-label={label} title={label} className={`rounded-lg p-2 text-navy-500 transition ${danger ? 'hover:bg-red-50 hover:text-red-600' : 'hover:bg-navy-50 hover:text-navy-900'}`} {...props}>
      <Icon className="size-4" />
    </button>
  );
}
