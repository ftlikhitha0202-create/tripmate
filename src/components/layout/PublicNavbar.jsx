import { Link, useNavigate } from 'react-router-dom';
import { Compass, LogOut, User, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function PublicNavbar() {
  const { currentUser, userProfile, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 40,
        background: 'rgba(255, 255, 255, 0.94)',
        backdropFilter: 'blur(10px)',
        borderBottom: '1px solid var(--border-light)'
      }}
    >
      <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 74 }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: 'var(--forest-primary)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Compass size={22} />
          </div>
          <span style={{ fontFamily: 'var(--font-primary)', fontSize: '1.45rem', fontWeight: 700, letterSpacing: '0.04em', color: 'var(--forest-dark)' }}>
            TripMate
          </span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {currentUser ? (
            <>
              <button
                onClick={() => navigate(role === 'admin' ? '/admin' : '/customer')}
                className="btn btn-primary btn-sm"
              >
                <LayoutDashboard size={15} /> {userProfile?.name || (role === 'admin' ? 'Admin Dashboard' : 'Dashboard')}
              </button>
              <button onClick={handleLogout} className="btn btn-outline btn-sm" title="Logout">
                <LogOut size={15} /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/customer-login" className="btn btn-outline btn-sm">
                <User size={15} /> Customer Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Customer Sign Up
              </Link>
              <Link to="/admin-login" className="btn btn-ghost btn-sm">
                Admin Login
              </Link>
              <Link to="/admin-register" className="btn btn-sage btn-sm">
                Admin Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
