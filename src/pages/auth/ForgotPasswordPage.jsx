import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Compass, Mail } from 'lucide-react';
import { resetPassword } from '../../services/authService';
import { useToast } from '../../context/ToastContext';

export default function ForgotPasswordPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const fromAdmin = searchParams.get('from') === 'admin';
  const [email, setEmail] = useState(location.state?.email || '');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const { addToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
      addToast('Password reset email sent! Check your inbox.', 'success');
    } catch (err) {
      addToast(err.message || 'Could not send reset email.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: fromAdmin ? 'linear-gradient(135deg, #102418 0%, #163020 100%)' : 'var(--bg-sage-soft)', padding: 20 }}>
      <div className="card" style={{ maxWidth: 430, width: '100%', padding: 34, border: '1px solid #e3d9c6', borderRadius: 20 }}>
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <Compass size={22} color="#1f452d" />
            <span style={{ fontFamily: 'var(--font-primary)', fontSize: '1.3rem', fontWeight: 700, letterSpacing: '0.04em', color: '#163020' }}>TripMate</span>
          </Link>
          <h2 style={{ fontSize: '1.55rem' }}>Reset Password</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.89rem', marginTop: 4 }}>
            Enter your registered email address and we will send you a password reset link.
          </p>
        </div>

        {sent && (
          <div style={{ padding: 12, borderRadius: 10, background: '#e7f3eb', border: '1px solid #bad8c4', color: '#1b5e35', fontSize: '0.86rem', marginBottom: 16 }}>
            Reset link sent to <strong>{email}</strong>. Please check your inbox (and spam folder).
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Mail size={14} color="#3d7150" /> Email Address
            </label>
            <input type="email" className="form-control" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%' }}>
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>
        <p style={{ textAlign: 'center', marginTop: 18, fontSize: '0.88rem' }}>
          <Link to={fromAdmin ? '/admin-login' : '/login'} style={{ color: 'var(--forest-primary)', fontWeight: 600 }}>
            ← Back to {fromAdmin ? 'Admin Login' : 'Login'}
          </Link>
        </p>
      </div>
    </div>
  );
}
