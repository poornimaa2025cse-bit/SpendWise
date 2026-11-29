import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function Field({ label, error, as = 'input', options, hint, className = '', type, ...props }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const shared = { id, className: `input ${isPassword ? 'pr-11' : ''}`, 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-error` : undefined, ...props };

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      <div className="relative">
        {as === 'select' ? (
          <select {...shared}>
            {options.map((o) => {
              const option = typeof o === 'string' ? { value: o, label: o } : o;
              return <option key={option.value} value={option.value}>{option.label}</option>;
            })}
          </select>
        ) : (
          <input {...shared} type={isPassword && visible ? 'text' : type} />
        )}
        {isPassword && (
          <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 px-3 text-slate-400">
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </div>
      {error && <p id={`${id}-error`} className="mt-1 text-xs text-red-600">{error}</p>}
      {!error && hint && <p className="mt-1 text-xs text-navy-500">{hint}</p>}
    </div>
  );
}
