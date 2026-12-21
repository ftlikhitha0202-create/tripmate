import {
  ClipboardList, Clock, CheckCircle2, CreditCard, Calendar,
  ArrowRight, Heart, Sparkles, Compass
} from 'lucide-react';
import CustomerAvatar from './CustomerAvatar';
import StatusBadge from '../common/StatusBadge';
import DestinationCard from '../travel/DestinationCard';
import TripCard from '../travel/TripCard';

export default function CustomerOverview({
  userProfile,
  currentUser,
  destinations,
  trips,
  bookings,
  approvedBookings,
  confirmedBookings,
  upcomingConfirmedTrips,
  destMap,
  destStats,
  wishlistIds,
  onToggleWishlist,
  onNavigateTab,
  onNavigateBookingSub,
  onViewDestination,
  onBookTrip
}) {
  const displayName = userProfile?.name || currentUser?.displayName || 'Traveller';
  const pendingCount = bookings.filter((b) => b.status === 'Pending').length;

  const firstName = displayName.split(/\s+/)[0] || displayName;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  // Recommended packages: prefer open departures matching customer interests, otherwise newest open packages
  const interestWords = (userProfile?.interests || '')
    .toLowerCase()
    .split(/[,\s]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3);

  const recommendedTrips = [...trips]
    .filter((t) => !['Cancelled', 'Paused', 'Completed'].includes(t.computedStatus || t.status))
    .sort((a, b) => {
      const score = (trip) => {
        if (interestWords.length === 0) return 0;
        const dest = destinations.find((d) => d.id === trip.destinationId);
        const hay = `${trip.title} ${trip.description || ''} ${dest?.category || ''} ${dest?.name || ''}`.toLowerCase();
        return interestWords.reduce((sum, w) => sum + (hay.includes(w) ? 1 : 0), 0);
      };
      const diff = score(b) - score(a);
      if (diff !== 0) return diff;
      return (a.startDate || '9999').localeCompare(b.startDate || '9999');
    })
    .slice(0, 3);

  const stats = [
    {
      label: 'Total Booking Requests',
      value: bookings.length,
      icon: ClipboardList,
      iconBg: '#e7f0ea',
      iconColor: '#1f452d',
      onClick: () => onNavigateBookingSub('requests')
    },
    {
      label: 'Pending Requests',
      value: pendingCount,
      icon: Clock,
      iconBg: '#fbf3e2',
      iconColor: '#8a5a00',
      onClick: () => onNavigateBookingSub('requests')
    },
    {
      label: 'Approved Bookings',
      value: approvedBookings.length,
      icon: CreditCard,
      iconBg: '#e6f2f5',
      iconColor: '#1d5c6e',
      onClick: () => onNavigateBookingSub('approved')
    },
    {
      label: 'Confirmed Trips',
      value: confirmedBookings.length,
      icon: CheckCircle2,
      iconBg: '#e3f3e8',
      iconColor: '#1b5e35',
      onClick: () => onNavigateBookingSub('confirmed')
    },
    {
      label: 'Upcoming Trips',
      value: upcomingConfirmedTrips.length,
      icon: Calendar,
      iconBg: '#f5efe3',
      iconColor: '#8c6734',
      onClick: () => onNavigateTab('calendar')
    }
  ];

  return (
    <div style={{ display: 'grid', gap: 28 }}>
      {/* Welcome Banner with Profile Picture */}
      <section className="cd-hero">
        <div className="cd-hero-user">
          <CustomerAvatar
            src={userProfile?.photoUrl}
            name={displayName}
            size={68}
            border="3px solid rgba(245, 239, 227, 0.72)"
          />
          <div style={{ minWidth: 0 }}>
            <span className="cd-eyebrow">
              <Sparkles size={12} /> {greeting}
            </span>
            <h1 style={{ color: '#fff', fontSize: 'clamp(1.5rem, 2.6vw, 2.1rem)', marginTop: 8, marginBottom: 4 }}>
              Welcome back, {firstName}!
            </h1>
            <p style={{ color: '#e3ece6', fontSize: '0.94rem', maxWidth: 580 }}>
              Track your booking requests, verify payments, view confirmed itineraries, and discover your next group escape with TripMate.
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => onNavigateTab('destinations')} className="btn cd-btn-beige">
            Explore Destinations <ArrowRight size={16} />
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('trips')}
            className="btn"
            style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', borderColor: 'rgba(245,239,227,0.32)' }}
          >
            <Compass size={16} /> Available Trips
          </button>
        </div>
      </section>

      {/* Statistics Cards (Real DB counts) */}
      <section className="cd-stats-grid">
        {stats.map((s) => (
          <button key={s.label} type="button" onClick={s.onClick} className="cd-stat-card">
            <div>
              <div className="cd-stat-label">{s.label}</div>
              <div className="cd-stat-value">{s.value}</div>
            </div>
            <div className="cd-stat-icon" style={{ background: s.iconBg, color: s.iconColor }}>
              <s.icon size={22} />
            </div>
          </button>
        ))}
      </section>

      {/* Recent Booking Activity */}
      <section>
        <div className="cd-section-head">
          <div>
            <h3>Recent Booking Activity</h3>
            <p>Latest requests and updates from your TripMate account</p>
          </div>
          <button type="button" onClick={() => onNavigateBookingSub('requests')} className="btn btn-ghost btn-sm">
            My Booking Status <ArrowRight size={14} />
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Destination</th>
                <th>Package</th>
                <th>Travel Dates</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 30, color: 'var(--cd-text-muted)' }}>
                    No booking requests yet. Explore destinations to request your first group adventure!
                  </td>
                </tr>
              ) : (
                bookings.slice(0, 5).map((b) => (
                  <tr key={b.id}>
                    <td><strong>{b.bookingCode}</strong></td>
                    <td>{destMap[b.destinationId] || '—'}</td>
                    <td>{b.tripTitle}</td>
                    <td>{b.startDate ? `${b.startDate}${b.endDate ? ` to ${b.endDate}` : ''}` : 'TBD'}</td>
                    <td>₹{Number(b.finalAmount || 0).toLocaleString('en-IN')}</td>
                    <td><StatusBadge status={b.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Popular Destinations */}
      <section>
        <div className="cd-section-head">
          <div>
            <h3>Popular Destinations</h3>
            <p>Handpicked group escapes live from TripMate</p>
          </div>
          <button type="button" onClick={() => onNavigateTab('destinations')} className="btn btn-ghost btn-sm">
            View All Destinations <ArrowRight size={14} />
          </button>
        </div>
        {destinations.length === 0 ? (
          <div className="cd-empty">
            <p style={{ color: 'var(--cd-text-muted)' }}>No destinations published yet.</p>
          </div>
        ) : (
          <div className="grid-3">
            {destinations.slice(0, 3).map((d) => {
              const saved = wishlistIds.includes(d.id);
              return (
                <div key={d.id} style={{ position: 'relative' }}>
                  <DestinationCard
                    destination={d}
                    startingPrice={destStats[d.id]?.minPrice}
                    packageCount={destStats[d.id]?.count || 0}
                    actionLabel="View Details"
                    onSelect={() => onViewDestination(d.id)}
                  />
                  <button
                    type="button"
                    className="cd-wish-btn"
                    onClick={() => onToggleWishlist(d)}
                    title={saved ? 'Remove from Wishlist' : 'Save to Wishlist'}
                    aria-label={saved ? 'Remove from Wishlist' : 'Save to Wishlist'}
                  >
                    <Heart size={16} fill={saved ? '#b91c1c' : 'none'} color={saved ? '#b91c1c' : '#163020'} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recommended Travel Packages */}
      <section>
        <div className="cd-section-head">
          <div>
            <h3>Recommended Travel Packages</h3>
            <p>
              {interestWords.length > 0
                ? `Curated for your interests (${userProfile.interests})`
                : 'Open departures ready for booking requests'}
            </p>
          </div>
          <button type="button" onClick={() => onNavigateTab('trips')} className="btn btn-ghost btn-sm">
            Browse All Trips <ArrowRight size={14} />
          </button>
        </div>
        {recommendedTrips.length === 0 ? (
          <div className="cd-empty">
            <p style={{ color: 'var(--cd-text-muted)' }}>No recommended trip packages available right now.</p>
          </div>
        ) : (
          <div className="grid-3">
            {recommendedTrips.map((t) => (
              <TripCard
                key={t.id}
                trip={t}
                destinationName={destMap[t.destinationId]}
                actionLabel="Book This Trip"
                onAction={onBookTrip}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
