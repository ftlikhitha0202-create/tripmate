import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ allowedRole, children }) {
  const { currentUser, role, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Loading TripMate...</p>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to={allowedRole === 'admin' ? '/admin-login' : '/login'} replace />;
  }

  if (allowedRole && role !== allowedRole) {
    return <Navigate to={role === 'admin' ? '/admin' : '/customer'} replace />;
  }

  return children;
}
