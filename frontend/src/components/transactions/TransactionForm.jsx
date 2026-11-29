import Modal, { FormActions } from '../ui/Modal.jsx';
import Field from '../ui/Field.jsx';
import { FormError } from '../ui/Feedback.jsx';
import { useForm } from '../../hooks/useForm.js';
import { useToast } from '../../context/ToastContext.jsx';
import { transactionApi } from '../../api/services.js';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../../utils/constants.js';
import { today } from '../../utils/dates.js';
import * as v from '../../utils/validate.js';

export default function TransactionForm({ transaction, onClose, onSaved }) {
  const toast = useToast();
  const form = useForm(
    {
      type: transaction?.type || 'expense',
      amount: transaction ? String(transaction.amount) : '',
      category: transaction?.category || 'Food',
      description: transaction?.description || '',
      date: transaction?.date || today(),
    },
    { amount: v.amount, description: v.required, date: v.date },
  );
  const categories = form.values.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const changeType = (type) => form.setValues((s) => ({ ...s, type, category: type === 'income' ? 'Salary' : 'Food' }));

  const submit = form.handleSubmit(async (values) => {
    const body = { ...values, amount: Number(values.amount), description: values.description.trim() };
    if (transaction) await transactionApi.update(transaction.id, body);
    else await transactionApi.create(body);
    toast.success(transaction ? 'Transaction updated' : 'Transaction added');
    onSaved();
    onClose();
  });

  return (
    <Modal title={transaction ? 'Edit transaction' : 'Add transaction'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormError message={form.formError} />
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-navy-50 p-1" role="group" aria-label="Transaction type">
          {['expense', 'income'].map((type) => (
            <button key={type} type="button" aria-pressed={form.values.type === type} onClick={() => form.values.type !== type && changeType(type)} className={`rounded-lg py-2 text-sm font-semibold capitalize ${form.values.type === type ? 'bg-white text-emerald-800 shadow-sm' : 'text-navy-500'}`}>
              {type}
            </button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Amount" inputMode="decimal" placeholder="0.00" autoFocus {...form.bind('amount')} />
          <Field label="Date" type="date" min="1970-01-01" max="2100-12-31" {...form.bind('date')} />
        </div>
        <Field label="Category" as="select" options={categories} {...form.bind('category')} />
        <Field label="Description" maxLength={120} placeholder="What was this for?" {...form.bind('description')} />
        <FormActions onCancel={onClose} submitting={form.submitting} label={transaction ? 'Save changes' : 'Add transaction'} />
      </form>
    </Modal>
  );
}
