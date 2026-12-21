import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Eye, EyeOff, User, Mail, Phone, Lock, Compass, ArrowRight } from 'lucide-react';
import { registerAdmin } from '../../services/authService';
import { useToast } from '../../context/ToastContext';

export default function AdminRegisterPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanName = form.name.trim();
    const cleanEmail = form.email.trim().toLowerCase();
    const cleanPhone = form.phone.trim();

    if (!cleanName) return setError('Full name is required.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return setError('Please enter a valid email address.');
    }
    if (!/^\+?[\d\s-]{8,15}$/.test(cleanPhone)) {
      return setError('Please enter a valid phone number (8–15 digits).');
    }
    if (form.password.length < 6) {
      return setError('Password must be at least 6 characters.');
    }
    if (form.password !== form.confirmPassword) {
      return setError('Passwords do not match.');
    }

    setLoading(true);
    try {
      const { needsEmailConfirmation, profile } = await registerAdmin({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        password: form.password
      });

      addToast(
        needsEmailConfirmation
          ? 'Admin account created! Please confirm your email, then sign in.'
          : 'Admin account created successfully! Please sign in with your password.',
        'success'
      );

      navigate('/admin-login', {
        replace: true,
        state: {
          justRegistered: true,
          needsEmailConfirmation,
          registeredAdmin: {
            name: profile.name,
            email: profile.email
          }
        }
      });
    } catch (err) {
      const msg = err.message || 'Admin registration failed.';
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
        background: 'radial-gradient(circle at 15% 20%, #244f34 0%, transparent 45%), linear-gradient(135deg, #102418 0%, #163020 60%, #1f452d 100%)',
        padding: '28px 18px'
      }}
    >
      <div
        className="card page-fade-in"
        style={{
          maxWidth: 480,
          width: '100%',
          padding: '34px 32px',
          background: '#ffffff',
          border: '1px solid #e3d9c6',
          borderRadius: 22,
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.28)'
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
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
          <h2 style={{ fontSize: '1.65rem', color: '#163020' }}>Create Admin Account</h2>
          <p style={{ color: '#6c7d71', fontSize: '0.9rem', marginTop: 4 }}>
            Register securely to manage TripMate destinations, bookings &amp; payments
          </p>
        </div>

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
              <User size={14} color="#3d7150" /> Full Name
            </label>
            <input
              className="form-control"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Navya Sharma"
            />
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Mail size={14} color="#3d7150" /> Email Address
            </label>
            <input
              type="email"
              className="form-control"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="admin@example.com"
            />
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Phone size={14} color="#3d7150" /> Phone Number
            </label>
            <input
              type="tel"
              className="form-control"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98765 43210"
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
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 6 characters"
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

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Lock size={14} color="#3d7150" /> Confirm Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showConfirm ? 'text' : 'password'}
                className="form-control"
                required
                minLength={6}
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Re-enter password"
                style={{ paddingRight: 42 }}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#6c7d71' }}
                aria-label="Toggle confirm password visibility"
              >
                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px 20px', marginTop: 4 }}
          >
            {loading ? 'Creating Admin Account...' : 'Create Admin Account'}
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
            Already have an Admin account?{' '}
            <Link to="/admin-login" style={{ color: '#1f452d', fontWeight: 700 }}>
              Login here
            </Link>
          </p>
          <Link to="/" style={{ color: '#6c7d71', fontSize: '0.84rem' }}>
            ← Back to TripMate Home
          </Link>
        </div>
      </div>
    </div>
  );
}
