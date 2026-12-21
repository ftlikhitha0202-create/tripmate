import { Link } from 'react-router-dom';
import { Compass, User, Shield, ArrowRight, ArrowLeft } from 'lucide-react';

export default function LoginPortalPage() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-sage-soft)',
        padding: '32px 20px'
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              background: 'var(--forest-primary)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Compass size={24} />
          </div>
          <span style={{ fontFamily: 'var(--font-primary)', fontSize: '1.7rem', fontWeight: 700, letterSpacing: '0.04em', color: 'var(--forest-dark)' }}>
            TripMate
          </span>
        </Link>
        <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.2rem)', marginBottom: 8 }}>Choose Your Login Portal</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.96rem' }}>
          Select your role to continue to your TripMate dashboard.
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: 24,
          maxWidth: 740,
          width: '100%'
        }}
      >
        {/* Customer Portal Card */}
        <div className="card card-hover" style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 14,
              background: 'var(--bg-sage-soft)',
              color: 'var(--forest-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <User size={28} />
          </div>
          <h2 style={{ fontSize: '1.45rem' }}>Customer Login</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', flex: 1 }}>
            Explore curated destinations, select Bus or Car transport, submit booking requests, and connect with your travel group.
          </p>
          <Link to="/customer-login" className="btn btn-primary" style={{ width: '100%' }}>
            Continue as Customer <ArrowRight size={16} />
          </Link>
          <p style={{ textAlign: 'center', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            New traveller?{' '}
            <Link to="/register" style={{ color: 'var(--forest-primary)', fontWeight: 600 }}>
              Create an account
            </Link>
          </p>
        </div>

        {/* Admin Portal Card */}
        <div
          className="card card-hover"
          style={{
            padding: 32,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            background: 'var(--forest-dark)',
            color: '#e6efe8',
            borderColor: 'var(--forest-primary)'
          }}
        >
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 14,
              background: 'rgba(255,255,255,0.12)',
              color: '#a8d1b5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Shield size={28} />
          </div>
          <h2 style={{ fontSize: '1.45rem', color: '#ffffff' }}>Admin Login</h2>
          <p style={{ color: '#c4d8ca', fontSize: '0.92rem', flex: 1 }}>
            Authorized administrators only. Manage destinations, trip packages, Bus/Car options, booking approvals, and payments.
          </p>
          <Link to="/admin-login" className="btn btn-sage" style={{ width: '100%' }}>
            Continue as Admin <ArrowRight size={16} />
          </Link>
          <p style={{ textAlign: 'center', fontSize: '0.84rem', color: '#b7cbbd' }}>
            New administrator?{' '}
            <Link to="/admin-register" style={{ color: '#f5efe3', fontWeight: 600, textDecoration: 'underline' }}>
              Create Admin Account
            </Link>
          </p>
        </div>
      </div>

      <Link
        to="/"
        style={{
          marginTop: 28,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          color: 'var(--text-secondary)',
          fontWeight: 600,
          fontSize: '0.92rem'
        }}
      >
        <ArrowLeft size={16} /> Back to Home
      </Link>
    </div>
  );
}
