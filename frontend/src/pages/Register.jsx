import { Link } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import Field from '../components/ui/Field.jsx';
import Button from '../components/ui/Button.jsx';
import { FormError } from '../components/ui/Feedback.jsx';
import { useForm } from '../hooks/useForm.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import * as v from '../utils/validate.js';

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const form = useForm(
    { name: '', email: '', password: '', confirm: '' },
    {
      name: v.name,
      email: v.email,
      password: v.password,
      confirm: (value, all) => (value === all.password ? '' : 'Passwords do not match'),
    },
  );
  const submit = form.handleSubmit(async ({ name, email, password }) => {
    await register({ name, email, password });
    toast.success('Account created. Welcome to SpendWise!');
  });

  return (
    <AuthLayout title="Create your account" subtitle="Start tracking your money in minutes.">
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormError message={form.formError} />
        <Field label="Full name" autoComplete="name" maxLength={60} {...form.bind('name')} />
        <Field label="Email" type="email" autoComplete="email" {...form.bind('email')} />
        <Field label="Password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number." {...form.bind('password')} />
        <Field label="Confirm password" type="password" autoComplete="new-password" {...form.bind('confirm')} />
        <Button type="submit" className="w-full" loading={form.submitting}>Register</Button>
      </form>
      <p className="mt-5 text-center text-sm text-navy-500">Already registered? <Link to="/login" className="font-semibold text-emerald-700">Log in</Link></p>
    </AuthLayout>
  );
}
