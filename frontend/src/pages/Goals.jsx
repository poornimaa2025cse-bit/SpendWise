import { useState } from 'react';
import { Plus, Pencil, Trash2, Target, PiggyBank } from 'lucide-react';
import { useApi } from '../hooks/useApi.js';
import { useForm } from '../hooks/useForm.js';
import { goalApi } from '../api/services.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Button, { IconButton } from '../components/ui/Button.jsx';
import Field from '../components/ui/Field.jsx';
import Modal, { FormActions } from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import { LoadingState, ErrorState, EmptyState, FormError } from '../components/ui/Feedback.jsx';
import { formatDate, today } from '../utils/dates.js';
import * as v from '../utils/validate.js';

function GoalForm({ goal, onClose, onSaved }) {
  const toast = useToast();
  const form = useForm(
    { name: goal?.name || '', targetAmount: goal ? String(goal.targetAmount) : '', targetDate: goal?.targetDate || '' },
    {
      name: v.name,
      targetAmount: v.amount,
      targetDate: (value) => v.date(value) || (value !== goal?.targetDate && value < today() ? 'Target date cannot be in the past' : ''),
    },
  );
  const submit = form.handleSubmit(async (values) => {
    const body = { ...values, targetAmount: Number(values.targetAmount) };
    if (goal) await goalApi.update(goal.id, body);
    else await goalApi.create(body);
    toast.success(goal ? 'Goal updated' : 'Goal created');
    onSaved();
    onClose();
  });
  return (
    <Modal title={goal ? 'Edit savings goal' : 'New savings goal'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormError message={form.formError} />
        <Field label="Goal name" placeholder="For example: New laptop" maxLength={60} autoFocus {...form.bind('name')} />
        <Field label="Target amount" inputMode="decimal" {...form.bind('targetAmount')} />
        <Field label="Target date" type="date" min={goal ? undefined : today()} max="2100-12-31" {...form.bind('targetDate')} />
        <FormActions onCancel={onClose} submitting={form.submitting} label={goal ? 'Save changes' : 'Create goal'} />
      </form>
    </Modal>
  );
}

function ContributionForm({ goal, onClose, onSaved }) {
  const toast = useToast();
  const form = useForm(
    { amount: '', date: today(), note: '' },
    { amount: v.amount, date: (value) => v.date(value) || (value > today() ? 'Date cannot be in the future' : '') },
  );
  const submit = form.handleSubmit(async (values) => {
    await goalApi.contribute(goal.id, { ...values, amount: Number(values.amount) });
    toast.success('Contribution recorded');
    onSaved();
    onClose();
  });
  return (
    <Modal title={`Add to “${goal.name}”`} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormError message={form.formError} />
        <Field label="Amount" inputMode="decimal" autoFocus {...form.bind('amount')} />
        <Field label="Date" type="date" max={today()} {...form.bind('date')} />
        <Field label="Note (optional)" maxLength={120} {...form.bind('note')} />
        <FormActions onCancel={onClose} submitting={form.submitting} label="Record contribution" />
      </form>
    </Modal>
  );
}

export default function Goals() {
  const { money } = useAuth();
  const { data, loading, error, reload } = useApi(() => goalApi.list());
  const [dialog, setDialog] = useState(null); // { kind, goal, contribution }
  const close = () => setDialog(null);
  const badge = { completed: ['Completed', 'bg-emerald-100 text-emerald-900'], overdue: ['Overdue', 'bg-red-100 text-red-800'], 'in-progress': ['In progress', 'bg-navy-100 text-navy-900'] };

  return (
    <>
      <PageHeader title="Savings goals" description="Set targets and record what you put aside.">
        <Button icon={Plus} onClick={() => setDialog({ kind: 'create' })}>New goal</Button>
      </PageHeader>

      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && loading && <LoadingState label="Loading goals…" />}
      {data && !data.items.length && (
        <Card><EmptyState icon={Target} title="No savings goals yet" message="Create a goal with a target amount and date." action={<Button icon={Plus} onClick={() => setDialog({ kind: 'create' })}>New goal</Button>} /></Card>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {data?.items.map((g) => (
          <Card key={g.id}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-lg font-bold break-words">{g.name}</h2>
                <p className="text-sm text-navy-500">Target date: {formatDate(g.targetDate)}{g.status === 'in-progress' && ` · ${g.daysLeft} days left`}</p>
              </div>
              <div className="flex shrink-0">
                <IconButton icon={Pencil} label={`Edit ${g.name}`} onClick={() => setDialog({ kind: 'edit', goal: g })} />
                <IconButton icon={Trash2} danger label={`Delete ${g.name}`} onClick={() => setDialog({ kind: 'delete', goal: g })} />
              </div>
            </div>
            <span className={`mt-3 inline-block rounded-full px-2.5 py-1 text-xs font-bold ${badge[g.status][1]}`}>{badge[g.status][0]}</span>
            <p className="mt-3 mb-2 text-2xl font-bold">{money(g.saved)} <span className="text-sm font-medium text-navy-500">of {money(g.targetAmount)}</span></p>
            <ProgressBar percent={g.percent} label={`${g.name} progress`} />
            <p className="mt-2 text-sm text-navy-500">
              {g.percent}% saved · {money(g.remaining)} to go
              {g.monthlyNeeded > 0 && ` · about ${money(g.monthlyNeeded)} per month needed`}
            </p>
            <Button icon={PiggyBank} variant="secondary" className="mt-4 w-full" onClick={() => setDialog({ kind: 'contribute', goal: g })}>Add contribution</Button>
            {g.contributions.length > 0 && (
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-semibold text-emerald-700">Contribution history ({g.contributions.length})</summary>
                <ul className="mt-2 divide-y divide-navy-100">
                  {g.contributions.map((c) => (
                    <li key={c.id} className="flex items-center gap-3 py-2 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{money(c.amount)}</p>
                        <p className="truncate text-xs text-navy-500">{formatDate(c.date)}{c.note && ` · ${c.note}`}</p>
                      </div>
                      <IconButton icon={Trash2} danger label="Delete contribution" onClick={() => setDialog({ kind: 'delete-contribution', goal: g, contribution: c })} />
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </Card>
        ))}
      </div>

      {dialog?.kind === 'create' && <GoalForm onClose={close} onSaved={reload} />}
      {dialog?.kind === 'edit' && <GoalForm goal={dialog.goal} onClose={close} onSaved={reload} />}
      {dialog?.kind === 'contribute' && <ContributionForm goal={dialog.goal} onClose={close} onSaved={reload} />}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog title="Delete savings goal?" message={`"${dialog.goal.name}" and its contribution history will be permanently deleted.`} successMessage="Goal deleted" onClose={close}
          onConfirm={async () => { await goalApi.remove(dialog.goal.id); reload(); }} />
      )}
      {dialog?.kind === 'delete-contribution' && (
        <ConfirmDialog title="Delete contribution?" message={`Remove ${money(dialog.contribution.amount)} from "${dialog.goal.name}"?`} successMessage="Contribution deleted" onClose={close}
          onConfirm={async () => { await goalApi.removeContribution(dialog.goal.id, dialog.contribution.id); reload(); }} />
      )}
    </>
  );
}
