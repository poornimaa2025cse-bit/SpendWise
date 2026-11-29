import { Link } from 'react-router-dom';
import { ArrowRight, ChartPie, Wallet, Target, Gauge, FileText, ShieldCheck, GitCompareArrows, ArrowLeftRight, CircleCheck } from 'lucide-react';
import Logo from '../components/layout/Logo.jsx';
import DemoBanner from '../components/layout/DemoBanner.jsx';
import { buttonClass } from '../components/ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const features = [
  [ArrowLeftRight, 'Track every rupee', 'Record income and expenses, then search and filter them by date, type and category.'],
  [ChartPie, 'See where money goes', 'Clear charts show spending by category, monthly trends and income against expenses.'],
  [Wallet, 'Budgets with alerts', 'Set monthly and category limits and get warned at 80% before you overspend.'],
  [Gauge, 'Daily spending limit', 'Know how much you can spend today and still stay within your monthly budget.'],
  [GitCompareArrows, 'Month-to-month view', 'Compare this month with the last one and spot rising categories early.'],
  [Target, 'Savings goals', 'Set a target and date, record contributions and watch your progress grow.'],
  [FileText, 'Downloadable reports', 'Filter by date and export your records as CSV or PDF.'],
  [ShieldCheck, 'Private by design', 'Passwords are hashed and each account can only reach its own records.'],
];

const steps = [
  ['Create your account', 'Sign up with your name, email and a password.'],
  ['Add transactions', 'Log what you earn and spend as it happens.'],
  ['Plan ahead', 'Set budgets and goals, then follow your dashboard.'],
];

export default function Landing() {
  const { user } = useAuth();
  const primary = user
    ? <Link to="/dashboard" className={buttonClass('primary', 'px-6 py-3')}>Open dashboard <ArrowRight className="size-4" /></Link>
    : <Link to="/register" className={buttonClass('primary', 'px-6 py-3')}>Create free account <ArrowRight className="size-4" /></Link>;

  return (
    <div className="min-h-dvh">
      <DemoBanner />
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2">
          <a href="#features" className={buttonClass('ghost', 'max-sm:hidden')}>Features</a>
          {user ? <Link to="/dashboard" className={buttonClass()}>Dashboard</Link> : (
            <>
              <Link to="/login" className={buttonClass('secondary')}>Login</Link>
              <Link to="/register" className={buttonClass()}>Register</Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="mb-4 inline-block rounded-full bg-emerald-50 px-4 py-1.5 text-sm font-semibold text-emerald-800">Personal Expense Tracker and Financial Management</p>
            <h1 className="text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl">Spend with a plan.<br /><span className="text-emerald-700">Save with purpose.</span></h1>
            <p className="mt-5 max-w-xl text-lg text-navy-500">SpendWise brings your income, expenses, budgets and savings goals into one clear dashboard, so you always know where you stand.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {primary}
              {!user && <Link to="/login" className={buttonClass('secondary', 'px-6 py-3')}>I already have an account</Link>}
            </div>
          </div>
          <div className="rounded-3xl bg-navy-900 p-6 text-white shadow-2xl sm:p-8">
            <h2 className="text-lg font-bold">Your money, answered</h2>
            <ul className="mt-5 space-y-4">
              {['How much do I have available?', 'Which category costs me the most?', 'Am I close to a budget limit?', 'What can I safely spend today?', 'Will I reach my savings goal?'].map((q) => (
                <li key={q} className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 text-sm sm:text-base">
                  <CircleCheck className="size-5 shrink-0 text-emerald-400" />{q}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="features" className="bg-navy-50/70 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-center text-3xl font-bold">Everything you need to manage money</h2>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {features.map(([Icon, title, text]) => (
                <article key={title} className="rounded-2xl border border-navy-100 bg-white p-6 shadow-card">
                  <span className="inline-block rounded-xl bg-emerald-50 p-3 text-emerald-700"><Icon className="size-6" /></span>
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-2 text-sm text-navy-500">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-center text-3xl font-bold">Start in three steps</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map(([title, text], i) => (
              <li key={title} className="text-center">
                <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-700 text-lg font-bold text-white">{i + 1}</span>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-navy-500">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="px-4 pb-16 sm:px-6">
          <div className="mx-auto max-w-6xl rounded-3xl bg-emerald-800 px-6 py-14 text-center text-white">
            <h2 className="text-3xl font-bold">Take control of your finances today</h2>
            <p className="mx-auto mt-3 max-w-xl text-emerald-50">A few minutes of tracking can show you exactly where to save.</p>
            <Link to={user ? '/dashboard' : '/register'} className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3 text-sm font-bold text-emerald-900 hover:bg-emerald-50">
              {user ? 'Open dashboard' : 'Get started'} <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>
      </main>
      <footer className="border-t border-navy-100 py-6 text-center text-sm text-navy-500">SpendWise – Personal Expense Tracker and Financial Management System</footer>
    </div>
  );
}
