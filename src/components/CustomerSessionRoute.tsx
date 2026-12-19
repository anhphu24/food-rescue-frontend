import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { signedInDestination } from '../utils/authNavigation';

export function CustomerSessionRoute({ signIn = false }: { signIn?: boolean }) {
  const { authReady, authError, refreshSession, session } = useApp();
  const location = useLocation();
  if (!authReady) return <p role="status" className="p-space-lg">アカウントを確認中…</p>;
  if (authError) return <div className="p-space-lg">
    <p role="alert">{authError}</p>
    <button type="button" className="mt-space-sm underline text-primary" onClick={() => void refreshSession()}>再確認する</button>
  </div>;
  if (signIn) {
    return session ? <Navigate replace to={signedInDestination(session.profile?.role, location.state)} /> : <Outlet />;
  }
  if (!session) return <Navigate replace to="/auth" state={{ returnTo: location.pathname }} />;
  if (session.profile?.role !== 'customer') return <Navigate replace to={signedInDestination(session.profile?.role, null)} />;
  return <Outlet />;
}
