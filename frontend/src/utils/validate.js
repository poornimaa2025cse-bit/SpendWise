// Client-side checks for quick feedback. The server validates everything again.
export const required = (v) => (String(v ?? '').trim() ? '' : 'This field is required');
export const name = (v) => (String(v).trim().length >= 2 ? '' : 'Enter at least 2 characters');
export const email = (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim()) ? '' : 'Enter a valid email address');
export function password(v) {
  if (v.length < 8) return 'Password must be at least 8 characters';
  if (new TextEncoder().encode(v).length > 72) return 'Password must be at most 72 characters';
  if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return 'Use at least one letter and one number';
  return '';
}
export function amount(v) {
  const text = String(v).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text) || Number(text) <= 0) return 'Enter an amount above 0 with up to 2 decimals';
  if (Number(text) > 1e9) return 'Amount is too large';
  return '';
}
export const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) && v >= '1970-01-01' && v <= '2100-12-31' ? '' : 'Choose a valid date');

export function runRules(values, rules) {
  const errors = {};
  Object.entries(rules).forEach(([field, rule]) => {
    const message = rule(values[field], values);
    if (message) errors[field] = message;
  });
  return errors;
}
