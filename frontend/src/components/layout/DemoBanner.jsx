import { TriangleAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function DemoBanner() {
  const { demoMode } = useAuth();
  if (!demoMode) return null;
  return (
    <div role="status" className="flex items-center justify-center gap-2 bg-amber-300 px-4 py-2 text-center text-xs font-semibold text-navy-900 sm:text-sm">
      <TriangleAlert className="size-4 shrink-0" />
      DEMO MODE: no database is connected. Changes are temporary and are lost when the server restarts.
    </div>
  );
}
