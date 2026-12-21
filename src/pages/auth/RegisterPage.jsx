import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, Eye, EyeOff } from 'lucide-react';
import { registerCustomer } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function RegisterPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    interests: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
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

    if (!form.name.trim()) {
      setError('Full name is required.');
      return;
    }
    if (!/^\+?[\d\s-]{8,15}$/.test(form.phone.trim())) {
      setError('Please enter a valid mobile number.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const { user, needsEmailConfirmation } = await registerCustomer({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        interests: form.interests.trim()
      });
      if (needsEmailConfirmation) {
        addToast('Account created! Please check your email to confirm your account before signing in.', 'success');
        navigate('/login');
        return;
      }
      await refreshProfile(user.id);
      addToast('Account created! Welcome to TripMate.', 'success');
      navigate('/customer', { replace: true });
    } catch (err) {
      const msg = err.message || 'Registration failed.';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-sage-soft)', padding: 20 }}>
      <div className="card" style={{ maxWidth: 470, width: '100%', padding: 34 }}>
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Compass size={26} color="var(--forest-primary)" />
            <span style={{ fontFamily: 'var(--font-primary)', fontSize: '1.5rem', fontWeight: 700, letterSpacing: '0.04em' }}>TripMate</span>
          </Link>
          <h2 style={{ fontSize: '1.6rem' }}>Create Customer Account</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Join group trips and meet fellow explorers</p>
        </div>

        {error && (
          <div style={{ padding: 12, borderRadius: 10, background: 'var(--status-danger-bg)', color: 'var(--status-danger-text)', fontSize: '0.86rem', marginBottom: 16 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ananya Verma" />
          </div>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="ananya@example.com" />
          </div>
          <div className="form-group">
            <label className="form-label">Mobile Number</label>
            <input className="form-control" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" />
          </div>
          <div className="form-group">
            <label className="form-label">Travel Interests (Optional)</label>
            <input className="form-control" value={form.interests} onChange={(e) => setForm({ ...form, interests: e.target.value })} placeholder="Trekking, Photography, Beaches" />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 6 characters"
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
          <div className="form-group">
            <label className="form-label">Confirm Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showConfirm ? 'text' : 'password'}
                className="form-control"
                required
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Re-enter password"
                style={{ paddingRight: 42 }}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                aria-label="Toggle confirm password visibility"
              >
                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%' }}>
            {loading ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--forest-primary)', fontWeight: 600 }}>Sign In</Link>
        </p>
      </div>
    </div>
  );
}
