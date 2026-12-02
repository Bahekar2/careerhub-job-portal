import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Spinner from './Spinner';

export const homeFor = (role) =>
  role === 'admin' ? '/admin' : role === 'recruiter' ? '/recruiter' : '/dashboard';

// <ProtectedRoute roles={['recruiter']} /> wraps child routes in an auth + role check
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}
