import { LogOut } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Field from '../components/ui/Field.jsx';
import Button from '../components/ui/Button.jsx';
import { FormError } from '../components/ui/Feedback.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { CURRENCIES } from '../utils/constants.js';
import * as v from '../utils/validate.js';

export default function Profile() {
  const { user, updateProfile, changePassword, logout } = useAuth();
  const toast = useToast();

  const profile = useForm({ name: user.name, email: user.email, currency: user.currency }, { name: v.name, email: v.email });
  const saveProfile = profile.handleSubmit(async (values) => {
    await updateProfile(values);
    toast.success('Profile updated');
  });

  const empty = { currentPassword: '', newPassword: '', confirm: '' };
  const password = useForm(empty, {
    currentPassword: v.required,
    newPassword: v.password,
    confirm: (value, all) => (value === all.newPassword ? '' : 'Passwords do not match'),
  });
  const savePassword = password.handleSubmit(async ({ currentPassword, newPassword }) => {
    await changePassword({ currentPassword, newPassword });
    password.setValues(empty);
    toast.success('Password changed. Other devices have been signed out.');
  });

  return (
    <>
      <PageHeader title="Profile & settings" description="Manage your account details and password." />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card title="Your profile">
          <form onSubmit={saveProfile} noValidate className="space-y-4">
            <FormError message={profile.formError} />
            <Field label="Full name" maxLength={60} {...profile.bind('name')} />
            <Field label="Email" type="email" {...profile.bind('email')} />
            <Field label="Currency" as="select" options={CURRENCIES} hint="Changes how amounts are displayed. Values are not converted." {...profile.bind('currency')} />
            <Button type="submit" loading={profile.submitting}>Save profile</Button>
          </form>
        </Card>
        <Card title="Change password">
          <form onSubmit={savePassword} noValidate className="space-y-4">
            <FormError message={password.formError} />
            <Field label="Current password" type="password" autoComplete="current-password" {...password.bind('currentPassword')} />
            <Field label="New password" type="password" autoComplete="new-password" {...password.bind('newPassword')} />
            <Field label="Confirm new password" type="password" autoComplete="new-password" {...password.bind('confirm')} />
            <Button type="submit" loading={password.submitting}>Change password</Button>
          </form>
        </Card>
        <Card title="Session" subtitle="Sign out of SpendWise on this device.">
          <Button variant="danger" icon={LogOut} onClick={logout}>Log out</Button>
        </Card>
      </div>
    </>
  );
}
