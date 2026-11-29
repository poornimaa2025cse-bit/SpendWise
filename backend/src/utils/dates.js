// All calendar dates travel through the app as "YYYY-MM-DD" strings and months
// as "YYYY-MM", so results never shift with the server's time zone.
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;
const pad = (n) => String(n).padStart(2, '0');

function isValidDate(value) {
  if (typeof value !== 'string') return false;
  const m = DATE_RE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (y < 1970 || y > 2100) return false;
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

const isValidMonth = (v) => typeof v === 'string' && MONTH_RE.test(v)
  && Number(v.slice(0, 4)) >= 1970 && Number(v.slice(0, 4)) <= 2100;

function todayString(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function daysInMonth(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function addMonths(month, delta) {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

const monthRange = (month) => ({ from: `${month}-01`, to: `${month}-${pad(daysInMonth(month))}` });

function monthsBetween(fromMonth, toMonth) {
  const list = [];
  for (let m = fromMonth; m <= toMonth; m = addMonths(m, 1)) list.push(m);
  return list;
}

const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

module.exports = {
  isValidDate, isValidMonth, todayString, daysInMonth, addMonths,
  monthRange, monthsBetween, daysBetween,
};
