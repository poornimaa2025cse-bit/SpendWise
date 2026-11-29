import Logo from './Logo.jsx';
import DemoBanner from './DemoBanner.jsx';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="flex min-h-dvh flex-col bg-navy-50/60">
      <DemoBanner />
      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-10">
        <Logo />
        <div className="w-full max-w-md rounded-2xl border border-navy-100 bg-white p-6 shadow-card sm:p-8">
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mt-1 mb-6 text-sm text-navy-500">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
