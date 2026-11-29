import { useState } from 'react';
import { Plus, Pencil, Trash2, Wallet } from 'lucide-react';
import { useApi } from '../hooks/useApi.js';
import { useForm } from '../hooks/useForm.js';
import { budgetApi } from '../api/services.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader, { MonthPicker } from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Button, { IconButton } from '../components/ui/Button.jsx';
import Field from '../components/ui/Field.jsx';
import Modal, { FormActions } from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import { LoadingState, ErrorState, EmptyState, FormError } from '../components/ui/Feedback.jsx';
import BudgetAlerts from '../components/budgets/BudgetAlerts.jsx';
import BudgetRow from '../components/budgets/BudgetRow.jsx';
import DailyLimitCard from '../components/budgets/DailyLimitCard.jsx';
import { BUDGET_CATEGORIES } from '../utils/constants.js';
import { currentMonth, monthLabel } from '../utils/dates.js';
import * as v from '../utils/validate.js';

function BudgetForm({ budget, month, taken, onClose, onSaved }) {
  const toast = useToast();
  const available = BUDGET_CATEGORIES.filter((c) => c === budget?.category || !taken.includes(c));
  const form = useForm({ category: budget?.category || available[0], limit: budget ? String(budget.limit) : '' }, { limit: v.amount });

  const submit = form.handleSubmit(async ({ category, limit }) => {
    const body = { month, category, limit: Number(limit) };
    if (budget) await budgetApi.update(budget.id, body);
    else await budgetApi.create(body);
    toast.success(budget ? 'Budget updated' : 'Budget created');
    onSaved();
    onClose();
  });

  return (
    <Modal title={`${budget ? 'Edit' : 'New'} budget – ${monthLabel(month)}`} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormError message={form.formError} />
        <Field label="Category" as="select" options={available} hint="Choose Overall for a limit on all spending this month." {...form.bind('category')} />
        <Field label="Spending limit" inputMode="decimal" autoFocus {...form.bind('limit')} />
        <FormActions onCancel={onClose} submitting={form.submitting} label={budget ? 'Save changes' : 'Create budget'} />
      </form>
    </Modal>
  );
}

export default function Budgets() {
  const { money } = useAuth();
  const [month, setMonth] = useState(currentMonth());
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const { data, loading, error, reload } = useApi(() => budgetApi.list(month), month);
  const taken = data?.items.map((b) => b.category) || [];
  const allUsed = taken.length === BUDGET_CATEGORIES.length;

  return (
    <>
      <PageHeader title="Budgets" description="Set monthly limits and follow how much remains.">
        <MonthPicker month={month} onChange={setMonth} />
        <Button icon={Plus} disabled={!data || allUsed} onClick={() => setEditing('new')}>Create budget</Button>
      </PageHeader>

      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && loading && <LoadingState label="Loading budgets…" />}
      {data && (
        <div className="space-y-5">
          <BudgetAlerts alerts={data.alerts} />
          {data.total ? (
            <div className="grid gap-4 lg:grid-cols-2">
              <Card title="Monthly total" subtitle={data.total.basis === 'overall' ? 'Overall budget' : 'Sum of category budgets (spending in those categories)'}>
                <p className="mb-3 text-2xl font-bold">{money(data.total.remaining)} <span className="text-sm font-medium text-navy-500">remaining</span></p>
                <BudgetRow budget={{ ...data.total, category: 'Total' }} />
              </Card>
              <DailyLimitCard daily={data.daily} />
            </div>
          ) : (
            <Card><EmptyState icon={Wallet} title={`No budgets for ${monthLabel(month)}`} message="Create an overall budget or set limits for individual categories." action={<Button icon={Plus} onClick={() => setEditing('new')}>Create budget</Button>} /></Card>
          )}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.items.map((b) => (
              <Card key={b.id}>
                <div className="mb-2 flex items-center justify-between">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${{ ok: 'bg-emerald-50 text-emerald-800', warning: 'bg-amber-100 text-amber-900', exceeded: 'bg-red-100 text-red-800' }[b.status]}`}>
                    {{ ok: 'On track', warning: 'Near limit', exceeded: 'Exceeded' }[b.status]}
                  </span>
                  <div>
                    <IconButton icon={Pencil} label={`Edit ${b.category} budget`} onClick={() => setEditing(b)} />
                    <IconButton icon={Trash2} danger label={`Delete ${b.category} budget`} onClick={() => setDeleting(b)} />
                  </div>
                </div>
                <BudgetRow budget={b} />
              </Card>
            ))}
          </div>
        </div>
      )}

      {editing && <BudgetForm budget={editing === 'new' ? null : editing} month={month} taken={taken} onClose={() => setEditing(null)} onSaved={reload} />}
      {deleting && (
        <ConfirmDialog
          title="Delete budget?"
          message={`The ${deleting.category} budget for ${monthLabel(month)} will be removed. Your transactions are not affected.`}
          successMessage="Budget deleted"
          onConfirm={async () => { await budgetApi.remove(deleting.id); reload(); }}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
