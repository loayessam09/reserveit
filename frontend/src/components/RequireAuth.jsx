import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Spinner from './Spinner';

export default function RequireAuth({ children, adminOnly = false, customerOnly = false }) {
  const { isLoggedIn, isAdmin, checking } = useAuth();
  const location = useLocation();

  if (checking) {
    return (
      <div className="container page">
        <Spinner label="Checking your session" />
      </div>
    );
  }

  if (!isLoggedIn) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
  if (customerOnly && isAdmin) return <Navigate to="/admin" replace />;

  return children;
}
