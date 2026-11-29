// Sums are done in integer paise/cents to avoid floating point drift.
const toMinor = (amount) => Math.round(Number(amount) * 100);
const fromMinor = (minor) => minor / 100;
const sumAmounts = (items) => fromMinor(items.reduce((total, i) => total + toMinor(i.amount), 0));
const subtract = (a, b) => fromMinor(toMinor(a) - toMinor(b));
const percentOf = (part, whole) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0);

module.exports = { toMinor, fromMinor, sumAmounts, subtract, percentOf };
