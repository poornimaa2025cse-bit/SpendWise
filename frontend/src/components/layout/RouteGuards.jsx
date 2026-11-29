import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { LoadingState, ErrorState } from '../ui/Feedback.jsx';
import Button from '../ui/Button.jsx';

export function ProtectedRoute() {
  const { user, loading, loadError, signedOut, retry, logout } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingState label="Checking your session…" />;
  if (loadError) {
    return (
      <div className="mx-auto mt-16 max-w-md space-y-3 px-4">
        <ErrorState message={loadError} onRetry={retry} />
        <Button variant="ghost" className="w-full" onClick={logout}>Log out</Button>
      </div>
    );
  }
  if (!user) {
    // Return to the requested page after login, but not after a deliberate logout.
    const from = signedOut ? undefined : location.pathname + location.search;
    return <Navigate to="/login" replace state={{ from }} />;
  }
  return <Outlet />;
}

// Login and register pages: signed-in users go straight to the app.
export function GuestRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingState />;
  if (user) return <Navigate to={location.state?.from || '/dashboard'} replace />;
  return <Outlet />;
}
