import { Link } from 'react-router-dom';
import { Wallet } from 'lucide-react';

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5">
      <span className="rounded-xl bg-emerald-700 p-2 text-white"><Wallet className="size-5" /></span>
      <span className="text-xl font-bold tracking-tight">Spend<span className="text-emerald-700">Wise</span></span>
    </Link>
  );
}
