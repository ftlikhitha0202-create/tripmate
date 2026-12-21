import { useMemo } from 'react';
import {
  Users, MapPin, Compass, ClipboardList, Clock, CheckCircle2,
  XCircle, Ban, CreditCard, BarChart3, ArrowRight, ShieldCheck
} from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { AdminBarChart, AdminDonutChart, AdminMonthlyColumnChart } from './AdminCharts';

export default function AdminOverview({
  userProfile,
  customers,
  destinations,
  trips,
  bookings,
  payments,
  destMap,
  onNavigate,
  onReviewBooking
}) {
  const pendingCount = bookings.filter((b) => b.status === 'Pending').length;
  const approvedCount = bookings.filter((b) => ['Accepted', 'Approved', 'Awaiting Payment', 'Payment Completed', 'Confirmed', 'Completed'].includes(b.status)).length;
  const rejectedCount = bookings.filter((b) => b.status === 'Rejected').length;
  const cancelledCount = bookings.filter((b) => b.status === 'Cancelled').length;
  const confirmedCount = bookings.filter((b) => b.status === 'Confirmed').length;
  const pendingPaymentsCount = payments.filter((p) => p.status === 'Pending Verification').length;
  const verifiedPaymentsCount = payments.filter((p) => p.status === 'Verified').length;
  const totalRevenue = payments
    .filter((p) => p.status === 'Verified')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const stats = [
    { label: 'Total Registered Customers', value: customers.length, icon: Users, bg: '#e7f0ea', color: '#1f452d', tab: 'customers' },
    { label: 'Total Destinations', value: destinations.length, icon: MapPin, bg: '#f5efe3', color: '#8c6734', tab: 'destinations' },
    { label: 'Total Trip Packages', value: trips.length, icon: Compass, bg: '#e7f0ea', color: '#1f452d', tab: 'trips' },
    { label: 'Total Booking Requests', value: bookings.length, icon: ClipboardList, bg: '#e6f2f5', color: '#1d5c6e', tab: 'bookings' },
    { label: 'Pending Requests', value: pendingCount, icon: Clock, bg: '#fbf3e2', color: '#8a5a00', tab: 'bookings' },
    { label: 'Approved Bookings', value: approvedCount, icon: CheckCircle2, bg: '#e6f2f5', color: '#1d5c6e', tab: 'bookings' },
    { label: 'Rejected Bookings', value: rejectedCount, icon: XCircle, bg: '#fdeaea', color: '#9b2c2c', tab: 'bookings' },
    { label: 'Cancelled Bookings', value: cancelledCount, icon: Ban, bg: '#eef0ee', color: '#556358', tab: 'bookings' },
    { label: 'Pending Payments', value: pendingPaymentsCount, icon: CreditCard, bg: '#fbf3e2', color: '#8a5a00', tab: 'payments' },
    { label: 'Verified Payments', value: verifiedPaymentsCount, icon: ShieldCheck, bg: '#e3f3e8', color: '#1b5e35', tab: 'payments' },
    { label: 'Total Verified Revenue', value: `₹${totalRevenue.toLocaleString('en-IN')}`, icon: BarChart3, bg: '#e3f3e8', color: '#1b5e35', tab: 'reports' }
  ];

  // Status Donut Data
  const statusDonutData = [
    { label: 'Pending', value: pendingCount, color: '#d49a1a' },
    { label: 'Awaiting Payment', value: bookings.filter((b) => ['Accepted', 'Approved', 'Awaiting Payment', 'Payment Completed'].includes(b.status)).length, color: '#1d5c6e' },
    { label: 'Confirmed', value: confirmedCount, color: '#1b5e35' },
    { label: 'Rejected', value: rejectedCount, color: '#9b2c2c' },
    { label: 'Cancelled', value: cancelledCount, color: '#7d8a80' }
  ];

  // Booking Statistics Bar Chart (by destination)
  const destinationBookings = useMemo(() => {
    const counts = {};
    bookings.forEach((b) => {
      const label = destMap[b.destinationId] || b.tripTitle || 'Other';
      counts[label] = (counts[label] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([label, value]) => ({ label, value, color: '#2b5a3d' }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [bookings, destMap]);

  // Monthly Verified Revenue Chart (last 6 months)
  const monthlyRevenue = useMemo(() => {
    const buckets = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      buckets.push({
        key,
        label: d.toLocaleString('en-IN', { month: 'short' }),
        value: 0
      });
    }
    const map = Object.fromEntries(buckets.map((b) => [b.key, b]));
    payments.forEach((p) => {
      if (p.status !== 'Verified') return;
      const dt = new Date(p.verifiedAt || p.paymentDate);
      if (Number.isNaN(dt.getTime())) return;
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      if (map[key]) map[key].value += Number(p.amount || 0);
    });
    return buckets;
  }, [payments]);

  // Popular Destinations
  const popularDestinations = useMemo(() => {
    return destinations
      .map((d) => {
        const pkgCount = trips.filter((t) => t.destinationId === d.id).length;
        const bookingCount = bookings.filter((b) => b.destinationId === d.id).length;
        return { ...d, pkgCount, bookingCount };
      })
      .sort((a, b) => b.bookingCount - a.bookingCount || b.pkgCount - a.pkgCount)
      .slice(0, 5);
  }, [destinations, trips, bookings]);

  // Upcoming Trips
  const upcomingTrips = useMemo(() => {
    return [...trips]
      .filter((t) => !['Cancelled', 'Completed'].includes(t.computedStatus || t.status))
      .sort((a, b) => (a.startDate || '9999').localeCompare(b.startDate || '9999'))
      .slice(0, 5);
  }, [trips]);

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      {/* Hero Banner */}
      <div className="ad-hero">
        <div>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#ebe1ce' }}>
            TripMate Administration
          </span>
          <h1 style={{ color: '#fff', fontSize: 'clamp(1.45rem, 2.5vw, 1.95rem)', marginTop: 4 }}>
            Welcome back, {userProfile?.name || 'Administrator'}
          </h1>
          <p style={{ color: '#e2ebe4', fontSize: '0.9rem', marginTop: 4 }}>
            Live overview of customers, destinations, trip packages, booking approvals, and verified payments.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => onNavigate('bookings')} className="btn ad-btn-beige btn-sm">
            Review Bookings ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('payments')}
            className="btn btn-sm"
            style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', borderColor: 'rgba(245,239,227,0.32)' }}
          >
            Verify Payments ({pendingPaymentsCount})
          </button>
        </div>
      </div>

      {/* 11 Live Statistics Cards */}
      <div className="ad-stats-grid">
        {stats.map((s) => (
          <button key={s.label} type="button" onClick={() => onNavigate(s.tab)} className="ad-stat-card">
            <div style={{ minWidth: 0 }}>
              <div className="ad-stat-label">{s.label}</div>
              <div className="ad-stat-value">{s.value}</div>
            </div>
            <div className="ad-stat-icon" style={{ background: s.bg, color: s.color }}>
              <s.icon size={20} />
            </div>
          </button>
        ))}
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
        <AdminDonutChart
          title="Booking Status Overview"
          subtitle="Live distribution across all requests"
          items={statusDonutData}
        />
        <AdminMonthlyColumnChart
          title="Monthly Verified Revenue"
          subtitle="Last 6 months (Admin-verified payments only)"
          months={monthlyRevenue}
          valuePrefix="₹"
        />
        <AdminBarChart
          title="Booking Statistics"
          subtitle="Requests by destination"
          items={destinationBookings}
        />
      </div>

      {/* Recent Booking Requests */}
      <div>
        <div className="ad-section-head">
          <div>
            <h3>Recent Booking Requests</h3>
            <p>Latest customer booking submissions awaiting action</p>
          </div>
          <button type="button" onClick={() => onNavigate('bookings')} className="btn btn-ghost btn-sm">
            View All <ArrowRight size={14} />
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Customer</th>
                <th>Destination</th>
                <th>Package</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {bookings.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 26, color: 'var(--ad-text-muted)' }}>No booking requests yet.</td></tr>
              ) : (
                bookings.slice(0, 6).map((b) => (
                  <tr key={b.id}>
                    <td><strong>{b.bookingCode}</strong></td>
                    <td>{b.customerName}</td>
                    <td>{destMap[b.destinationId] || '—'}</td>
                    <td>{b.tripTitle}</td>
                    <td>₹{Number(b.finalAmount || 0).toLocaleString('en-IN')}</td>
                    <td><StatusBadge status={b.status} /></td>
                    <td>
                      {b.status === 'Pending' ? (
                        <button type="button" onClick={() => onReviewBooking(b)} className="btn btn-primary btn-sm">
                          Review
                        </button>
                      ) : (
                        <button type="button" onClick={() => onNavigate('bookings')} className="btn btn-ghost btn-sm">
                          View
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3-Column Bottom Grid: Recent Customers, Upcoming Trips, Popular Destinations */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 18 }}>
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ fontSize: '1.08rem' }}>Recent Customer Registrations</h3>
            <button type="button" onClick={() => onNavigate('customers')} className="btn btn-ghost btn-sm">All</button>
          </div>
          {customers.length === 0 ? (
            <p style={{ color: 'var(--ad-text-muted)', fontSize: '0.86rem' }}>No registered customers yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {customers.slice(0, 5).map((c) => (
                <div key={c.uid} className="ad-info-box" style={{ padding: '10px 12px', display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: '0.88rem', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name || 'Customer'}</strong>
                    <span style={{ fontSize: '0.76rem', color: 'var(--ad-text-muted)', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.email}</span>
                  </div>
                  <span style={{ fontSize: '0.72rem', color: 'var(--ad-text-muted)', flexShrink: 0 }}>
                    {c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ fontSize: '1.08rem' }}>Upcoming Trips</h3>
            <button type="button" onClick={() => onNavigate('calendar')} className="btn btn-ghost btn-sm">Calendar</button>
          </div>
          {upcomingTrips.length === 0 ? (
            <p style={{ color: 'var(--ad-text-muted)', fontSize: '0.86rem' }}>No upcoming trips scheduled.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {upcomingTrips.map((t) => (
                <div key={t.id} className="ad-forest-box" style={{ padding: '10px 12px', display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: '0.88rem', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</strong>
                    <span style={{ fontSize: '0.76rem', color: 'var(--ad-text-muted)' }}>
                      {t.startDate || 'TBD'} · {t.availableSeats}/{t.totalSeats} seats left
                    </span>
                  </div>
                  <StatusBadge status={t.computedStatus || t.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ fontSize: '1.08rem' }}>Popular Destinations</h3>
            <button type="button" onClick={() => onNavigate('destinations')} className="btn btn-ghost btn-sm">Manage</button>
          </div>
          {popularDestinations.length === 0 ? (
            <p style={{ color: 'var(--ad-text-muted)', fontSize: '0.86rem' }}>No destinations added yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {popularDestinations.map((d) => (
                <div key={d.id} className="ad-info-box" style={{ padding: '10px 12px', display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: '0.88rem' }}>{d.name}</strong>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ad-text-muted)' }}>{d.category} · {d.pkgCount} pkg(s)</div>
                  </div>
                  <span className="badge badge-sage">{d.bookingCount} bookings</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
