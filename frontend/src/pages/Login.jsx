import { Link } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import Field from '../components/ui/Field.jsx';
import Button from '../components/ui/Button.jsx';
import { FormError } from '../components/ui/Feedback.jsx';
import { useForm } from '../hooks/useForm.js';
import { useAuth } from '../context/AuthContext.jsx';
import * as v from '../utils/validate.js';

export default function Login() {
  const { login, demoMode } = useAuth();
  const form = useForm({ email: '', password: '' }, { email: v.email, password: v.required });

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to continue to your dashboard.">
      <form onSubmit={form.handleSubmit(login)} noValidate className="space-y-4">
        <FormError message={form.formError} />
        <Field label="Email" type="email" autoComplete="email" {...form.bind('email')} />
        <Field label="Password" type="password" autoComplete="current-password" {...form.bind('password')} />
        <Button type="submit" className="w-full" loading={form.submitting}>Log in</Button>
        {demoMode && (
          <Button variant="secondary" className="w-full" onClick={() => form.setValues({ email: 'demo@spendwise.local', password: 'Demo@1234' })}>
            Fill demo account details
          </Button>
        )}
      </form>
      <p className="mt-5 text-center text-sm text-navy-500">New to SpendWise? <Link to="/register" className="font-semibold text-emerald-700">Create an account</Link></p>
    </AuthLayout>
  );
}
