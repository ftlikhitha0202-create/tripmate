import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Compass, ChevronDown, User, Shield, LayoutDashboard, LogOut,
  PlayCircle, ArrowRight, Users, MapPin, ShieldCheck, Bus
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_TRAVEL_FALLBACK } from '../../constants/travelImages';
import HeroVideoPlayer from '../../components/travel/HeroVideoPlayer';

export default function HomePage() {
  const { currentUser, userProfile, role, logout } = useAuth();
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState(null);
  const videoRef = useRef(null);
  const videoSectionRef = useRef(null);

  const handleWatchStory = () => {
    videoSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-page)' }} onClick={() => setOpenMenu(null)}>
      {/* HERO SECTION WITH VIDEO */}
      <section
        style={{
          backgroundImage: `linear-gradient(135deg, rgba(22, 48, 32, 0.9) 0%, rgba(22, 48, 32, 0.74) 100%), url("${DEFAULT_TRAVEL_FALLBACK}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          color: '#ffffff',
          paddingBottom: 72
        }}
      >
        {/* Top Bar with Login and Sign Up */}
        <header style={{ padding: '20px 24px' }}>
          <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.16)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Compass size={22} />
              </div>
              <span style={{ fontFamily: 'var(--font-primary)', fontSize: '1.4rem', fontWeight: 700, letterSpacing: '0.04em', color: '#ffffff' }}>
                TripMate
              </span>
            </Link>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {currentUser ? (
                <>
                  <button
                    onClick={() => navigate(role === 'admin' ? '/admin' : '/customer')}
                    className="btn btn-sage btn-sm"
                  >
                    <LayoutDashboard size={15} /> {userProfile?.name || (role === 'admin' ? 'Admin Dashboard' : 'Dashboard')}
                  </button>
                  <button
                    onClick={async () => { await logout(); navigate('/'); }}
                    className="btn btn-sm"
                    style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', border: '1px solid rgba(255,255,255,0.35)' }}
                  >
                    <LogOut size={15} /> Logout
                  </button>
                </>
              ) : (
                <>
                  <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => setOpenMenu(openMenu === 'login' ? null : 'login')}
                      className="btn btn-sm"
                      style={{ background: 'rgba(255,255,255,0.18)', color: '#ffffff', border: '1.5px solid rgba(255,255,255,0.45)', padding: '10px 18px' }}
                    >
                      Login <ChevronDown size={16} />
                    </button>
                    {openMenu === 'login' && (
                      <div style={{ position: 'absolute', right: 0, top: 'calc(100% + 8px)', width: 200, background: '#ffffff', borderRadius: 12, boxShadow: 'var(--shadow-lg)', overflow: 'hidden', zIndex: 50 }}>
                        <Link to="/customer-login" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', color: 'var(--forest-dark)', fontWeight: 600, fontSize: '0.9rem', borderBottom: '1px solid var(--border-light)' }}>
                          <User size={16} color="var(--sage-primary)" /> Customer Login
                        </Link>
                        <Link to="/admin-login" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', color: 'var(--forest-dark)', fontWeight: 600, fontSize: '0.9rem' }}>
                          <Shield size={16} color="var(--forest-primary)" /> Admin Login
                        </Link>
                      </div>
                    )}
                  </div>

                  <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => setOpenMenu(openMenu === 'signup' ? null : 'signup')}
                      className="btn btn-sage btn-sm"
                      style={{ padding: '10px 18px' }}
                    >
                      Sign Up <ChevronDown size={16} />
                    </button>
                    {openMenu === 'signup' && (
                      <div style={{ position: 'absolute', right: 0, top: 'calc(100% + 8px)', width: 200, background: '#ffffff', borderRadius: 12, boxShadow: 'var(--shadow-lg)', overflow: 'hidden', zIndex: 50 }}>
                        <Link to="/register" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', color: 'var(--forest-dark)', fontWeight: 600, fontSize: '0.9rem', borderBottom: '1px solid var(--border-light)' }}>
                          <User size={16} color="var(--sage-primary)" /> Customer Sign Up
                        </Link>
                        <Link to="/admin-register" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', color: 'var(--forest-dark)', fontWeight: 600, fontSize: '0.9rem' }}>
                          <Shield size={16} color="var(--forest-primary)" /> Admin Sign Up
                        </Link>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Hero Content + Advertisement Video */}
        <div className="container" style={{ paddingTop: 36 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
              gap: 40,
              alignItems: 'center'
            }}
          >
            <div>
              <span
                style={{
                  display: 'inline-block',
                  padding: '6px 14px',
                  borderRadius: 999,
                  background: 'rgba(255,255,255,0.14)',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: '#c8e0ce',
                  marginBottom: 16
                }}
              >
                TRIPMATE – GROUP TRAVEL &amp; STRANGER TRAVEL BOOKING PLATFORM
              </span>
              <h1 style={{ color: '#ffffff', fontSize: 'clamp(2.2rem, 4.5vw, 3.4rem)', lineHeight: 1.15, marginBottom: 16 }}>
                Discover. Connect. Travel Together.
              </h1>
              <p style={{ color: '#e4efe6', fontSize: '1.05rem', lineHeight: 1.7, marginBottom: 28 }}>
                Your journey becomes more exciting when you travel with others. Connect with travellers, discover destinations, and experience unforgettable adventures with TRIPMATE.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
                <Link to="/destinations" className="btn btn-sage" style={{ padding: '13px 26px', fontSize: '0.98rem' }}>
                  Explore Trips <ArrowRight size={17} />
                </Link>
                <button
                  type="button"
                  onClick={handleWatchStory}
                  className="btn"
                  style={{ padding: '13px 26px', fontSize: '0.98rem', background: '#ffffff', color: 'var(--forest-dark)' }}
                >
                  <PlayCircle size={18} /> Watch Our Story
                </button>
              </div>
            </div>

            <div ref={videoSectionRef}>
              <HeroVideoPlayer videoRef={videoRef} />
            </div>
          </div>
        </div>
      </section>

      {/* BELOW VIDEO: CORE SECTIONS */}
      <section className="section-pad">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">About TRIPMATE</span>
            <h2 className="section-title">How TRIPMATE Works</h2>
            <p className="section-subtitle">
              Join curated group departures, meet new travel companions, and travel safely with verified itineraries.
            </p>
          </div>
          <div className="grid-4">
            {[
              { icon: MapPin, title: 'Explore Destinations', desc: 'Browse admin-verified destinations and multi-day group packages.' },
              { icon: Bus, title: 'Choose Transport', desc: 'Select comfortable Bus or Car options configured for each trip.' },
              { icon: Users, title: 'Connect with Travellers', desc: 'Join confirmed travel groups and meet fellow explorers.' },
              { icon: ShieldCheck, title: 'Why Choose TRIPMATE', desc: 'Transparent pricing, dedicated safety info, and verified stays.' }
            ].map((item) => (
              <div key={item.title} className="card" style={{ padding: 24 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--bg-sage-soft)', color: 'var(--forest-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
                  <item.icon size={22} />
                </div>
                <h3 style={{ fontSize: '1.12rem', marginBottom: 8 }}>{item.title}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
