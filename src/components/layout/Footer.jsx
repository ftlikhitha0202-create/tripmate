import { Link } from 'react-router-dom';
import { Compass, Mail, Phone, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer style={{ background: 'var(--forest-dark)', color: '#d8e6dc', padding: '64px 0 28px' }}>
      <div className="container">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 36, marginBottom: 44 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <Compass size={24} color="#7da68a" />
              <span style={{ fontFamily: 'var(--font-primary)', fontSize: '1.4rem', fontWeight: 700, letterSpacing: '0.04em', color: '#fff' }}>
                TripMate
              </span>
            </div>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.7, color: '#b4c9ba' }}>
              Curated group travel experiences designed for solo explorers and friends. Travel together, discover more, and make lifelong memories.
            </p>
          </div>

          <div>
            <h4 style={{ color: '#fff', marginBottom: 14, fontSize: '1.05rem' }}>Explore</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: '0.9rem' }}>
              <Link to="/destinations">Destinations</Link>
              <a href="/#popular-trips">Popular Group Trips</a>
              <a href="/#how-it-works">How It Works</a>
              <a href="/#reviews">Customer Reviews</a>
            </div>
          </div>

          <div>
            <h4 style={{ color: '#fff', marginBottom: 14, fontSize: '1.05rem' }}>Account</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: '0.9rem' }}>
              <Link to="/login">Customer Login</Link>
              <Link to="/register">Create Account</Link>
              <Link to="/forgot-password">Forgot Password</Link>
              <Link to="/admin-login" style={{ color: '#8db89a' }}>Admin Portal</Link>
            </div>
          </div>

          <div>
            <h4 style={{ color: '#fff', marginBottom: 14, fontSize: '1.05rem' }}>Contact</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.9rem', color: '#b4c9ba' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Mail size={15} /> hello@tripmate.travel</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Phone size={15} /> +91 98765 43210</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><MapPin size={15} /> Bengaluru, India</span>
            </div>
          </div>
        </div>

        <div style={{ borderTop: '1px solid rgba(255,255,255,0.12)', paddingTop: 22, textAlign: 'center', fontSize: '0.84rem', color: '#9ab3a2' }}>
          © {new Date().getFullYear()} TripMate Group Travel Platform. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
