import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Shield, Eye, EyeOff, Mail, Lock, CheckCircle2, Compass, ArrowRight, UserCheck } from 'lucide-react';
import {
  loginAdmin,
  getRememberedAdmin,
  saveRememberedAdmin,
  clearRememberedAdmin
} from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminLoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { refreshProfile, currentUser, role } = useAuth();
  const { addToast } = useToast();

  const routeRegistered = location.state?.registeredAdmin || null;
  const justRegistered = Boolean(location.state?.justRegistered);
  const needsEmailConfirmation = Boolean(location.state?.needsEmailConfirmation);

  const [registeredInfo, setRegisteredInfo] = useState(() => routeRegistered || getRememberedAdmin());
  const [email, setEmail] = useState(() => routeRegistered?.email || getRememberedAdmin()?.email || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentUser && role === 'admin') {
      navigate('/admin', { replace: true });
    } else if (currentUser && role === 'customer') {
      navigate('/customer', { replace: true });
    }
  }, [currentUser, role, navigate]);

  const handleSwitchAccount = () => {
    clearRememberedAdmin();
    setRegisteredInfo(null);
    setEmail('');
    setPassword('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both Admin email address and password.');
      return;
    }

    setLoading(true);
    try {
      const { user, profile } = await loginAdmin(email.trim(), password);
      if (rememberMe) {
        saveRememberedAdmin({ name: profile.name || '', email: profile.email || email.trim() });
      } else {
        clearRememberedAdmin();
      }
      await refreshProfile(user.id);
      addToast(`Welcome back, ${profile.name || 'Administrator'}!`, 'success');
      navigate('/admin', { replace: true });
    } catch (err) {
      const msg = err.message || 'Admin login failed.';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'radial-gradient(circle at 85% 20%, #244f34 0%, transparent 45%), linear-gradient(135deg, #102418 0%, #163020 60%, #1f452d 100%)',
        padding: '28px 18px'
      }}
    >
      <div
        className="card page-fade-in"
        style={{
          maxWidth: 455,
          width: '100%',
          padding: '34px 32px',
          background: '#ffffff',
          border: '1px solid #e3d9c6',
          borderRadius: 22,
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.28)'
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <Compass size={22} color="#1f452d" />
            <span style={{ fontFamily: 'var(--font-primary)', fontSize: '1.3rem', fontWeight: 700, letterSpacing: '0.04em', color: '#163020' }}>
              TripMate
            </span>
          </Link>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 15,
              background: '#f5efe3',
              border: '1px solid #e3d9c6',
              color: '#1f452d',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 12px'
            }}
          >
            <Shield size={25} />
          </div>
          <h2 style={{ fontSize: '1.65rem', color: '#163020' }}>Admin Portal Login</h2>
          <p style={{ color: '#6c7d71', fontSize: '0.89rem', marginTop: 4 }}>
            Authorized TripMate administrators only
          </p>
        </div>

        {/* Success Notice Right After Signup */}
        {justRegistered && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 9,
              padding: '12px 14px',
              borderRadius: 12,
              background: '#e7f3eb',
              border: '1px solid #bad8c4',
              color: '#1b5e35',
              fontSize: '0.85rem',
              marginBottom: 14
            }}
          >
            <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              {needsEmailConfirmation
                ? 'Admin account created! Please verify your email from your inbox, then enter your password to log in.'
                : 'Admin account created successfully! Enter your password below to access the Admin Dashboard.'}
            </span>
          </div>
        )}

        {/* Registered Admin Account Details Card (Name & Email only — NEVER password) */}
        {registeredInfo?.email && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '12px 14px',
              borderRadius: 14,
              background: '#f5efe3',
              border: '1px solid #e3d9c6',
              marginBottom: 18
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  background: '#1f452d',
                  color: '#f5efe3',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <UserCheck size={18} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#6c7d71' }}>
                  Registered Admin
                </div>
                {registeredInfo.name && (
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#163020', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {registeredInfo.name}
                  </div>
                )}
                <div style={{ fontSize: '0.8rem', color: '#435648', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {registeredInfo.email}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSwitchAccount}
              style={{
                background: 'none',
                border: 'none',
                color: '#1f452d',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
                textDecoration: 'underline',
                flexShrink: 0
              }}
            >
              Switch
            </button>
          </div>
        )}

        {error && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: '#fdeaea',
              border: '1px solid #f4c6c6',
              color: '#9b2c2c',
              fontSize: '0.86rem',
              marginBottom: 16
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Mail size={14} color="#3d7150" /> Admin Email Address
            </label>
            <input
              type="email"
              className="form-control"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
            />
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Lock size={14} color="#3d7150" /> Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                style={{ paddingRight: 42 }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#6c7d71' }}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Remember Me & Forgot Password */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: '0.85rem', color: '#435648', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{ accentColor: '#1f452d', width: 15, height: 15 }}
              />
              Remember Me
            </label>
            <Link
              to="/forgot-password?from=admin"
              state={{ email }}
              style={{ fontSize: '0.84rem', color: '#3d7150', fontWeight: 600 }}
            >
              Forgot Password?
            </Link>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', padding: '12px 20px' }}>
            {loading ? 'Verifying...' : 'Login'}
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        <div
          style={{
            marginTop: 20,
            paddingTop: 16,
            borderTop: '1px solid #f0e8da',
            textAlign: 'center',
            display: 'grid',
            gap: 8,
            fontSize: '0.88rem'
          }}
        >
          <p style={{ color: '#435648' }}>
            New administrator?{' '}
            <Link to="/admin-register" style={{ color: '#1f452d', fontWeight: 700 }}>
              Create Admin Account
            </Link>
          </p>
          <p style={{ color: '#6c7d71', fontSize: '0.82rem' }}>
            Customer?{' '}
            <Link to="/customer-login" style={{ color: '#3d7150', fontWeight: 600 }}>
              Customer Login →
            </Link>
          </p>
          <Link to="/" style={{ color: '#6c7d71', fontSize: '0.83rem' }}>
            ← Back to TripMate Home
          </Link>
        </div>
      </div>
    </div>
  );
}
