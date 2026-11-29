import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, ArrowLeftRight, Shapes, Wallet, GitCompareArrows, Target, FileText, Settings, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import Logo from './Logo.jsx';
import DemoBanner from './DemoBanner.jsx';

const links = [
  ['/dashboard', 'Dashboard', LayoutDashboard],
  ['/transactions', 'Transactions', ArrowLeftRight],
  ['/categories', 'Categories', Shapes],
  ['/budgets', 'Budgets', Wallet],
  ['/comparison', 'Comparison', GitCompareArrows],
  ['/goals', 'Savings goals', Target],
  ['/reports', 'Reports', FileText],
  ['/profile', 'Profile & settings', Settings],
];

function Sidebar({ onClose }) {
  const { user, logout } = useAuth();
  return (
    <div className="flex h-full flex-col bg-white p-4">
      <div className="mb-6 flex items-center justify-between px-2 pt-1">
        <Logo to="/dashboard" />
        {onClose && <button type="button" onClick={onClose} aria-label="Close menu" className="rounded-lg p-2 hover:bg-navy-50"><X className="size-5" /></button>}
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto" aria-label="Main">
        {links.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-emerald-50 text-emerald-800' : 'text-navy-500 hover:bg-navy-50 hover:text-navy-900'}`}>
            <Icon className="size-5" />{label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-4 border-t border-navy-100 pt-4">
        <div className="mb-2 flex items-center gap-3 px-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-white">{user.name.charAt(0).toUpperCase()}</span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-navy-500">{user.email}</p>
          </div>
        </div>
        <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-navy-500 hover:bg-red-50 hover:text-red-600">
          <LogOut className="size-5" />Log out
        </button>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="min-h-dvh bg-navy-50/60">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-navy-100 lg:block"><Sidebar /></aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Close menu overlay" className="absolute inset-0 bg-navy-900/50" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-72 max-w-[85%] shadow-2xl"><Sidebar onClose={() => setOpen(false)} /></aside>
        </div>
      )}

      <div className="lg:pl-64">
        <div className="sticky top-0 z-20">
          <DemoBanner />
          <div className="flex items-center gap-3 border-b border-navy-100 bg-white px-4 py-3 lg:hidden">
            <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-2 hover:bg-navy-50"><Menu className="size-5" /></button>
            <Logo to="/dashboard" />
          </div>
        </div>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8"><Outlet /></main>
      </div>
    </div>
  );
}
