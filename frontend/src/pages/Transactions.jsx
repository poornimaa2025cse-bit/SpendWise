import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, RotateCcw } from 'lucide-react';
import { useApi } from '../hooks/useApi.js';
import { transactionApi } from '../api/services.js';
import { useAuth } from '../context/AuthContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Field from '../components/ui/Field.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import { LoadingState, ErrorState, EmptyState } from '../components/ui/Feedback.jsx';
import TransactionList from '../components/transactions/TransactionList.jsx';
import TransactionForm from '../components/transactions/TransactionForm.jsx';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../utils/constants.js';

export default function Transactions() {
  const { money } = useAuth();
  // Filters live in the URL so they survive refresh and can be linked to.
  const [params, setParams] = useSearchParams();
  const get = (key) => params.get(key) || '';
  const filters = { type: get('type'), category: get('category'), from: get('from'), to: get('to'), search: get('search') };
  const page = Number(get('page')) || 1;
  const [search, setSearch] = useState(filters.search);
  const [editing, setEditing] = useState(null); // null | 'new' | transaction
  const [deleting, setDeleting] = useState(null);

  const update = (changes) => setParams((current) => {
    const next = new URLSearchParams(current);
    if (!('page' in changes)) next.delete('page');
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    return next;
  }, { replace: true });

  // Keep the box in step when the URL changes (for example from the sidebar).
  useEffect(() => {
    setSearch((current) => (current.trim() === filters.search ? current : filters.search));
  }, [filters.search]);

  // Wait until typing pauses before searching.
  useEffect(() => {
    if (search.trim() === filters.search) return undefined;
    const timer = setTimeout(() => update({ search: search.trim() }), 350);
    return () => clearTimeout(timer);
  }, [search, params]); // eslint-disable-line react-hooks/exhaustive-deps

  const query = Object.fromEntries(Object.entries({ ...filters, page, limit: 10 }).filter(([, v]) => v));
  const { data, loading, error, reload } = useApi(() => transactionApi.list(query), JSON.stringify(query));

  // Deleting the only row on the last page steps back one page.
  useEffect(() => { if (data && page > data.pages) update({ page: data.pages > 1 ? String(data.pages) : '' }); }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const categories = filters.type === 'income' ? INCOME_CATEGORIES
    : filters.type === 'expense' ? EXPENSE_CATEGORIES
      : [...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])];
  const filtered = Object.values(filters).some(Boolean);
  const clear = () => { setSearch(''); setParams({}, { replace: true }); };

  return (
    <>
      <PageHeader title="Transactions" description="Add, edit and review your income and expenses.">
        <Button icon={Plus} onClick={() => setEditing('new')}>Add transaction</Button>
      </PageHeader>

      <Card className="mb-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Field label="Search" type="search" placeholder="Description or category" maxLength={100} value={search} onChange={(e) => setSearch(e.target.value)} />
            <Search className="pointer-events-none absolute right-3 bottom-3 size-4 text-slate-400" />
          </div>
          <Field label="Type" as="select" value={filters.type} onChange={(e) => update({ type: e.target.value, category: '' })} options={[{ value: '', label: 'All types' }, { value: 'income', label: 'Income' }, { value: 'expense', label: 'Expense' }]} />
          <Field label="Category" as="select" value={filters.category} onChange={(e) => update({ category: e.target.value })} options={[{ value: '', label: 'All categories' }, ...categories.map((c) => ({ value: c, label: c }))]} />
          <Field label="From" type="date" value={filters.from} max={filters.to || '2100-12-31'} onChange={(e) => update({ from: e.target.value })} />
          <Field label="To" type="date" value={filters.to} min={filters.from || '1970-01-01'} onChange={(e) => update({ to: e.target.value })} />
        </div>
        {filtered && <Button variant="ghost" icon={RotateCcw} className="mt-3" onClick={clear}>Clear filters</Button>}
      </Card>

      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && loading && <LoadingState label="Loading transactions…" />}
      {data && (
        <Card
          title={`${data.total} transaction${data.total === 1 ? '' : 's'}`}
          subtitle={`Income ${money(data.totals.income)} · Expenses ${money(data.totals.expense)}`}
        >
          {data.items.length ? (
            <TransactionList items={data.items} onEdit={setEditing} onDelete={setDeleting} />
          ) : (
            <EmptyState
              title={filtered ? 'No matching transactions' : 'No transactions yet'}
              message={filtered ? 'Try changing or clearing the filters.' : 'Add your first transaction to get started.'}
              action={filtered ? <Button variant="secondary" onClick={clear}>Clear filters</Button> : <Button icon={Plus} onClick={() => setEditing('new')}>Add transaction</Button>}
            />
          )}
          {data.pages > 1 && (
            <div className="mt-4 flex items-center justify-between border-t border-navy-100 pt-4">
              <Button variant="secondary" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>Previous</Button>
              <span className="text-sm text-navy-500">Page {data.page} of {data.pages}</span>
              <Button variant="secondary" disabled={page >= data.pages} onClick={() => update({ page: String(page + 1) })}>Next</Button>
            </div>
          )}
        </Card>
      )}

      {editing && <TransactionForm transaction={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={reload} />}
      {deleting && (
        <ConfirmDialog
          title="Delete transaction?"
          message={`"${deleting.description}" (${money(deleting.amount)}) will be permanently deleted.`}
          successMessage="Transaction deleted"
          onConfirm={async () => { await transactionApi.remove(deleting.id); reload(); }}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
