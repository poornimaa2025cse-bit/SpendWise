import { Link } from 'react-router-dom';
import Logo from '../components/layout/Logo.jsx';
import { buttonClass } from '../components/ui/Button.jsx';

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <Logo />
      <h1 className="mt-4 text-5xl font-extrabold text-emerald-700">404</h1>
      <p className="text-navy-500">The page you are looking for does not exist.</p>
      <Link to="/" className={buttonClass()}>Back to home</Link>
    </main>
  );
}
