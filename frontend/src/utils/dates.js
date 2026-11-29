const pad = (n) => String(n).padStart(2, '0');

// The user's local calendar date (not UTC).
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export const currentMonth = () => today().slice(0, 7);

export function addMonths(month, delta) {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function monthEnd(month) {
  const [y, m] = month.split('-').map(Number);
  return `${month}-${pad(new Date(y, m, 0).getDate())}`;
}

const format = (value, options) => {
  const [y, m, d = 1] = value.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', options);
};
export const formatDate = (date) => format(date, { day: 'numeric', month: 'short', year: 'numeric' });
export const monthLabel = (month) => format(month, { month: 'long', year: 'numeric' });
export const shortMonth = (month) => format(month, { month: 'short', year: '2-digit' });
