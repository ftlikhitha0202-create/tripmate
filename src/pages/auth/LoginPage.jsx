import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, Eye, EyeOff } from 'lucide-react';
import { loginCustomer } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { refreshProfile, currentUser, role } = useAuth();
  const { addToast } = useToast();

  useEffect(() => {
    if (currentUser && role === 'customer') {
      navigate('/customer', { replace: true });
    } else if (currentUser && role === 'admin') {
      navigate('/admin', { replace: true });
    }
  }, [currentUser, role, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setLoading(true);
    try {
      const { user } = await loginCustomer(email.trim(), password);
      await refreshProfile(user.id);
      addToast('Welcome back to TripMate!', 'success');
      navigate('/customer', { replace: true });
    } catch (err) {
      const msg = err.message || 'Login failed.';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-sage-soft)', padding: 20 }}>
      <div className="card" style={{ maxWidth: 430, width: '100%', padding: 34 }}>
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Compass size={26} color="var(--forest-primary)" />
            <span style={{ fontFamily: 'var(--font-primary)', fontSize: '1.5rem', fontWeight: 700, letterSpacing: '0.04em' }}>TripMate</span>
          </Link>
          <h2 style={{ fontSize: '1.6rem' }}>Customer Login</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Sign in to explore trips and manage bookings</p>
        </div>

        {error && (
          <div style={{ padding: 12, borderRadius: 10, background: 'var(--status-danger-bg)', color: 'var(--status-danger-text)', fontSize: '0.86rem', marginBottom: 16 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input type="email" className="form-control" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                style={{ paddingRight: 42 }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <div style={{ textAlign: 'right', marginBottom: 18 }}>
            <Link to="/forgot-password" style={{ fontSize: '0.84rem', color: 'var(--sage-primary)', fontWeight: 600 }}>Forgot Password?</Link>
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%' }}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          New to TripMate? <Link to="/register" style={{ color: 'var(--forest-primary)', fontWeight: 600 }}>Create an account</Link>
        </p>
        <p style={{ textAlign: 'center', marginTop: 10, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          Administrator? <Link to="/admin-login" style={{ color: 'var(--sage-primary)', fontWeight: 600 }}>Admin Portal Login →</Link>
        </p>
      </div>
    </div>
  );
}
