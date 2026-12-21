import { useEffect, useState } from 'react';
import {
  ClipboardList, CheckCircle2, CreditCard, ShieldAlert, History,
  Hotel, Calendar, Bus, Car, Users, Sparkles, Phone, MapPin, Send,
  AlertCircle, Clock
} from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { getFullTripDetails } from '../../services/tripService';

const SUB_TABS = [
  { id: 'requests', label: 'Booking Requests', icon: ClipboardList },
  { id: 'approved', label: 'Approved Bookings', icon: CheckCircle2 },
  { id: 'payment', label: 'Payment', icon: CreditCard },
  { id: 'confirmed', label: 'My Confirmed Trips', icon: Sparkles },
  { id: 'history', label: 'Booking History', icon: History }
];

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function getLatestPaymentForBooking(payments, bookingId) {
  const list = (payments || []).filter((p) => p.bookingId === bookingId);
  if (list.length === 0) return null;
  // Prefer Verified, then Pending Verification, then most recent
  const verified = list.find((p) => p.status === 'Verified');
  if (verified) return verified;
  const pending = list.find((p) => p.status === 'Pending Verification');
  if (pending) return pending;
  return list[0];
}

export default function CustomerBookingStatus({
  subTab,
  focusBookingId = '',
  onChangeSubTab,
  bookings,
  payments,
  trips,
  groups,
  destMap,
  approvedBookings,
  paymentEligibleBookings,
  confirmedBookings,
  historyBookings,
  onCancelBooking,
  onSubmitPayment,
  onExploreTrips,
  onViewDestination,
  onGoToTravelDetails
}) {
  const [refsByBooking, setRefsByBooking] = useState({});
  const [submittingPaymentId, setSubmittingPaymentId] = useState('');
  const [cancellingId, setCancellingId] = useState('');
  const [selectedDetailId, setSelectedDetailId] = useState('');
  const [tripDetails, setTripDetails] = useState({ itinerary: [], accommodation: null, safety: null });
  const [detailsLoading, setDetailsLoading] = useState(false);

  const detailBookingId = selectedDetailId || focusBookingId;
  const activeBooking = confirmedBookings.find((b) => b.id === detailBookingId) || null;

  useEffect(() => {
    if (!activeBooking?.tripId) {
      setTripDetails({ itinerary: [], accommodation: null, safety: null });
      return;
    }
    let mounted = true;
    setDetailsLoading(true);
    getFullTripDetails(activeBooking.tripId).then((res) => {
      if (!mounted) return;
      setTripDetails(res);
      setDetailsLoading(false);
    });
    return () => { mounted = false; };
  }, [activeBooking?.tripId]);

  const handlePaymentSubmit = async (e, booking) => {
    e.preventDefault();
    const refValue = (refsByBooking[booking.id] || '').trim();
    setSubmittingPaymentId(booking.id);
    try {
      const ok = await onSubmitPayment(booking, refValue);
      if (ok) {
        setRefsByBooking((prev) => ({ ...prev, [booking.id]: '' }));
      }
    } finally {
      setSubmittingPaymentId('');
    }
  };

  const handleCancel = async (booking) => {
    setCancellingId(booking.id);
    try {
      await onCancelBooking(booking);
    } finally {
      setCancellingId('');
    }
  };

  const counts = {
    requests: bookings.length,
    approved: approvedBookings.length,
    payment: paymentEligibleBookings.length,
    confirmed: confirmedBookings.length,
    history: historyBookings.length
  };

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="cd-section-head" style={{ marginBottom: 0 }}>
        <div>
          <h3>My Booking Status</h3>
          <p>Track every request, approval, payment verification, confirmed trip, and past booking in one place.</p>
        </div>
      </div>

      {/* 5 Tabs Inside Single Sidebar Menu */}
      <div className="cd-tabs-wrap" role="tablist" aria-label="Booking Status Tabs">
        {SUB_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={subTab === t.id}
            onClick={() => onChangeSubTab(t.id)}
            className={`cd-tab-btn ${subTab === t.id ? 'active' : ''}`}
          >
            <t.icon size={15} />
            <span>{t.label}</span>
            <span className="cd-tab-count">{counts[t.id]}</span>
          </button>
        ))}
      </div>

      {/* A. BOOKING REQUESTS */}
      {subTab === 'requests' && (
        bookings.length === 0 ? (
          <div className="cd-empty">
            <div className="cd-empty-icon"><ClipboardList size={26} /></div>
            <h3>No Booking Requests Yet</h3>
            <p style={{ color: 'var(--cd-text-muted)', maxWidth: 420 }}>
              Once you select a package and submit a booking request, it will appear here with live Admin review updates.
            </p>
            <button type="button" onClick={onExploreTrips} className="btn btn-primary btn-sm">
              Browse Available Trips
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Booking ID</th>
                  <th>Destination</th>
                  <th>Package</th>
                  <th>Booking Date</th>
                  <th>Travellers</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => {
                  const displayStatus =
                    b.status === 'Awaiting Payment' ? 'Approved (Awaiting Payment)' : b.status;
                  return (
                    <tr key={b.id}>
                      <td><strong>{b.bookingCode}</strong></td>
                      <td>
                        {Array.isArray(b.selectedTrips) && b.selectedTrips.length > 1
                          ? b.selectedTrips.map((st) => st.destinationName || st.tripTitle).join(', ')
                          : destMap[b.destinationId] || '—'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 600, color: 'var(--cd-forest-900)' }}>{b.tripTitle}</span>
                          {Array.isArray(b.selectedTrips) && b.selectedTrips.length > 1 && (
                            <span className="badge badge-info">{b.selectedTrips.length} Trips</span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--cd-text-muted)', textTransform: 'capitalize' }}>
                          {b.transportType || '—'} · {b.startDate || 'TBD'}
                        </div>
                      </td>
                      <td>{formatDate(b.createdAt)}</td>
                      <td>{b.numTravellers}</td>
                      <td>₹{Number(b.finalAmount || 0).toLocaleString('en-IN')}</td>
                      <td><StatusBadge status={displayStatus} /></td>
                      <td>
                        {b.status === 'Pending' && (
                          <button
                            type="button"
                            disabled={cancellingId === b.id}
                            onClick={() => handleCancel(b)}
                            className="btn btn-danger btn-sm"
                          >
                            {cancellingId === b.id ? 'Cancelling...' : 'Cancel'}
                          </button>
                        )}
                        {b.status === 'Awaiting Payment' && (
                          <button
                            type="button"
                            onClick={() => onChangeSubTab('payment')}
                            className="btn btn-primary btn-sm"
                          >
                            Go to Payment
                          </button>
                        )}
                        {b.status === 'Confirmed' && (
                          <button
                            type="button"
                            onClick={() => { onChangeSubTab('confirmed'); setSelectedDetailId(b.id); }}
                            className="btn btn-outline btn-sm"
                          >
                            View Trip
                          </button>
                        )}
                        {b.rejectionReason && (
                          <div style={{ fontSize: '0.78rem', color: '#9b2c2c', marginTop: 4 }}>
                            {b.rejectionReason}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* B. APPROVED BOOKINGS */}
      {subTab === 'approved' && (
        approvedBookings.length === 0 ? (
          <div className="cd-empty">
            <div className="cd-empty-icon"><CheckCircle2 size={26} /></div>
            <h3>No Approved Bookings Yet</h3>
            <p style={{ color: 'var(--cd-text-muted)', maxWidth: 420 }}>
              When Admin approves a booking request and finalizes the price, it appears here with complete passenger &amp; travel details.
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 16 }}>
            {approvedBookings.map((b) => {
              const payment = getLatestPaymentForBooking(payments, b.id);
              const passengers = Array.isArray(b.travellers) ? b.travellers : [];
              return (
                <div key={b.id} className="card" style={{ padding: 24 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
                    <div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
                        <StatusBadge status={b.status} />
                        {payment && <StatusBadge status={payment.status} />}
                        <span style={{ fontSize: '0.8rem', color: 'var(--cd-text-muted)', fontWeight: 600 }}>{b.bookingCode}</span>
                      </div>
                      <h3 style={{ fontSize: '1.28rem' }}>{b.tripTitle}</h3>
                      <div style={{ fontSize: '0.86rem', color: 'var(--cd-forest-600)', fontWeight: 600, marginTop: 2 }}>
                        {destMap[b.destinationId] || 'TripMate Destination'}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '0.74rem', color: 'var(--cd-text-muted)', textTransform: 'uppercase' }}>Approved Price</span>
                      <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.65rem', fontWeight: 700, color: 'var(--cd-forest-900)' }}>
                        ₹{Number(b.finalAmount || 0).toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12, marginBottom: 14 }}>
                    <div className="cd-info-box">
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--cd-text-muted)', textTransform: 'uppercase' }}>Travel Dates</span>
                      <div style={{ fontWeight: 600, marginTop: 3 }}>
                        {b.startDate || 'TBD'}{b.endDate ? ` to ${b.endDate}` : ''}
                      </div>
                    </div>
                    <div className="cd-info-box">
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--cd-text-muted)', textTransform: 'uppercase' }}>Transport</span>
                      <div style={{ fontWeight: 600, marginTop: 3, textTransform: 'capitalize' }}>
                        {b.transportType || 'Standard'} ({b.numTravellers} {b.numTravellers === 1 ? 'seat' : 'seats'})
                      </div>
                    </div>
                    <div className="cd-info-box">
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--cd-text-muted)', textTransform: 'uppercase' }}>Booking Date</span>
                      <div style={{ fontWeight: 600, marginTop: 3 }}>{formatDate(b.createdAt)}</div>
                    </div>
                  </div>

                  {passengers.length > 0 && (
                    <div className="cd-forest-box" style={{ marginBottom: 12 }}>
                      <strong style={{ fontSize: '0.84rem', color: 'var(--cd-forest-900)' }}>Passenger Details &amp; Preferences:</strong>
                      <ul style={{ margin: '6px 0 0 18px', fontSize: '0.86rem', color: 'var(--cd-text-secondary)', display: 'grid', gap: 3 }}>
                        {passengers.map((p, idx) => (
                          <li key={idx}>{typeof p === 'string' ? p : JSON.stringify(p)}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {b.adminInstructions && (
                    <p style={{ fontSize: '0.88rem', color: '#6b4c14', background: '#fbf3e2', padding: '10px 14px', borderRadius: 10, border: '1px solid #e7d1a5', marginBottom: 12 }}>
                      <strong>Admin Instructions:</strong> {b.adminInstructions}
                    </p>
                  )}

                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {payment?.status !== 'Verified' && (
                      <button type="button" onClick={() => onChangeSubTab('payment')} className="btn btn-primary btn-sm">
                        <CreditCard size={15} /> Go to Payment Tab
                      </button>
                    )}
                    {b.status === 'Pending' && (
                      <button type="button" onClick={() => handleCancel(b)} className="btn btn-danger btn-sm">
                        Cancel Booking
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* C. PAYMENT */}
      {subTab === 'payment' && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="cd-notice">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Important Payment Notice:</strong> TripMate never automatically marks a payment as successful. After completing your payment using the instructions shared by Admin, submit your real UPI UTR / Transaction Reference below. Your trip moves to <strong>My Confirmed Trips</strong> only after Admin verifies your payment.
            </div>
          </div>

          {paymentEligibleBookings.length === 0 ? (
            <div className="cd-empty">
              <div className="cd-empty-icon"><CreditCard size={26} /></div>
              <h3>No Payments Due</h3>
              <p style={{ color: 'var(--cd-text-muted)', maxWidth: 420 }}>
                Once Admin approves a booking request, your payable amount, instructions, and reference submission form will appear here.
              </p>
            </div>
          ) : (
            paymentEligibleBookings.map((b) => {
              const payment = getLatestPaymentForBooking(payments, b.id);
              const isPendingVerify = payment?.status === 'Pending Verification';
              const isVerified = payment?.status === 'Verified';
              const isFailed = payment?.status === 'Failed';
              const canSubmitRef = !isPendingVerify && !isVerified;

              return (
                <div key={b.id} className="card" style={{ padding: 24 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
                    <div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                        <StatusBadge status={payment ? payment.status : 'Awaiting Payment'} />
                        <span style={{ fontSize: '0.8rem', color: 'var(--cd-text-muted)', fontWeight: 600 }}>{b.bookingCode}</span>
                      </div>
                      <h3 style={{ fontSize: '1.25rem' }}>{b.tripTitle}</h3>
                      <p style={{ fontSize: '0.86rem', color: 'var(--cd-text-secondary)', marginTop: 2 }}>
                        {destMap[b.destinationId] || 'TripMate'} · {b.startDate || 'TBD'} to {b.endDate || 'TBD'}
                      </p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '0.74rem', color: 'var(--cd-text-muted)', textTransform: 'uppercase' }}>Approved Payment Amount</span>
                      <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.7rem', fontWeight: 700, color: 'var(--cd-forest-900)' }}>
                        ₹{Number(b.finalAmount || 0).toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>

                  {/* Payment Instructions */}
                  <div className="cd-info-box" style={{ marginBottom: 16 }}>
                    <strong style={{ fontSize: '0.84rem', color: 'var(--cd-forest-900)', display: 'block', marginBottom: 4 }}>
                      Payment Instructions
                    </strong>
                    <p style={{ fontSize: '0.88rem', color: 'var(--cd-text-secondary)', lineHeight: 1.6 }}>
                      {b.adminInstructions || 'Complete your transfer for the exact approved amount via the official TripMate UPI / Bank account shared by Admin, then submit your transaction reference (UTR) ID below for manual verification.'}
                    </p>
                  </div>

                  {/* Current Payment Status Details */}
                  {isPendingVerify && (
                    <div className="cd-forest-box" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Clock size={18} color="#8a5a00" style={{ flexShrink: 0 }} />
                      <div style={{ fontSize: '0.89rem' }}>
                        <strong>Pending Verification:</strong> Reference <code>{payment.transactionRef}</code> submitted on {formatDate(payment.paymentDate)}. Waiting for Admin verification.
                      </div>
                    </div>
                  )}

                  {isVerified && (
                    <div className="cd-forest-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.89rem' }}>
                        <CheckCircle2 size={18} color="#1b5e35" style={{ flexShrink: 0 }} />
                        <span>
                          <strong>Verified:</strong> Reference <code>{payment.transactionRef}</code> verified by Admin.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => { onChangeSubTab('confirmed'); setSelectedDetailId(b.id); }}
                        className="btn btn-primary btn-sm"
                      >
                        View Confirmed Trip
                      </button>
                    </div>
                  )}

                  {isFailed && (
                    <div className="cd-error-banner" style={{ marginBottom: 14 }}>
                      <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                      <div>
                        <strong>Payment Failed / Rejected:</strong> Reference <code>{payment.transactionRef}</code> could not be verified.
                        {payment.failureReason ? ` Reason: ${payment.failureReason}` : ' Please verify your reference and submit again below.'}
                      </div>
                    </div>
                  )}

                  {/* Reference Submission Form */}
                  {canSubmitRef && (
                    <form onSubmit={(e) => handlePaymentSubmit(e, b)} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
                      <div style={{ flex: '1 1 260px' }}>
                        <label className="form-label" style={{ display: 'block', marginBottom: 6 }}>
                          {isFailed ? 'Resubmit Payment Reference / UTR Number' : 'Payment Reference / UTR Number'}
                        </label>
                        <input
                          className="form-control"
                          required
                          minLength={4}
                          placeholder="e.g. UPI Ref 412345678901 or NEFT UTR"
                          value={refsByBooking[b.id] || ''}
                          onChange={(e) => setRefsByBooking((prev) => ({ ...prev, [b.id]: e.target.value }))}
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={submittingPaymentId === b.id}
                        className="btn btn-primary"
                        style={{ padding: '11px 22px' }}
                      >
                        <Send size={15} />
                        {submittingPaymentId === b.id ? 'Submitting...' : 'Submit Payment Reference'}
                      </button>
                    </form>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* D. MY CONFIRMED TRIPS (Strict Dual Condition: Admin Approved + Payment Verified) */}
      {subTab === 'confirmed' && (
        confirmedBookings.length === 0 ? (
          <div className="cd-empty">
            <div className="cd-empty-icon"><Sparkles size={26} /></div>
            <h3>No Confirmed Trips Yet</h3>
            <p style={{ color: 'var(--cd-text-muted)', maxWidth: 460 }}>
              A trip appears here only when <strong>both</strong> conditions are met: Admin has approved your booking <strong>and</strong> your payment has been verified by Admin.
            </p>
            <button type="button" onClick={() => onChangeSubTab('payment')} className="btn btn-outline btn-sm">
              Check Payment Status
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 20 }}>
            <div className="grid-3">
              {confirmedBookings.map((b) => {
                const isSelected = activeBooking?.id === b.id;
                const trip = trips.find((t) => t.id === b.tripId);
                return (
                  <div
                    key={b.id}
                    className="card"
                    style={{
                      padding: 22,
                      borderColor: isSelected ? 'var(--cd-forest-800)' : undefined,
                      borderWidth: isSelected ? 2 : 1
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <StatusBadge status="Confirmed" />
                      <span className="badge badge-success">Payment Verified</span>
                    </div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--cd-forest-600)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      {destMap[b.destinationId] || 'TripMate Destination'}
                    </div>
                    <h3 style={{ fontSize: '1.2rem', marginTop: 3 }}>{b.tripTitle}</h3>
                    <div style={{ display: 'grid', gap: 5, fontSize: '0.86rem', color: 'var(--cd-text-secondary)', marginTop: 10 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Calendar size={14} color="var(--cd-forest-600)" /> {b.startDate || trip?.startDate || 'TBD'} to {b.endDate || trip?.endDate || 'TBD'}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6, textTransform: 'capitalize' }}>
                        {b.transportType === 'car' ? <Car size={14} color="var(--cd-forest-600)" /> : <Bus size={14} color="var(--cd-forest-600)" />}
                        {b.transportType || 'Transport'} · {b.numTravellers} seat(s)
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
                      <button
                        type="button"
                        onClick={() => setSelectedDetailId(isSelected ? '' : b.id)}
                        className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                      >
                        {isSelected ? 'Hide Trip Details' : 'Complete Trip Details'}
                      </button>
                      {onGoToTravelDetails && (
                        <button
                          type="button"
                          onClick={onGoToTravelDetails}
                          className="btn btn-primary btn-sm"
                        >
                          Driver &amp; Pickup
                        </button>
                      )}
                      {b.destinationId && (
                        <button
                          type="button"
                          onClick={() => onViewDestination(b.destinationId)}
                          className="btn btn-ghost btn-sm"
                        >
                          Destination Page
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {activeBooking && (
              <div className="card page-fade-in" style={{ padding: 26, display: 'grid', gap: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, paddingBottom: 14, borderBottom: '1px solid #f0e8da' }}>
                  <div>
                    <span className="badge badge-success" style={{ marginBottom: 6 }}>Booking {activeBooking.bookingCode} · Verified</span>
                    <h2 style={{ fontSize: '1.45rem' }}>{activeBooking.tripTitle}</h2>
                    <p style={{ color: 'var(--cd-text-secondary)', fontSize: '0.9rem' }}>
                      {destMap[activeBooking.destinationId] || 'TripMate'} · {activeBooking.startDate} to {activeBooking.endDate}
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--cd-text-muted)' }}>Paid &amp; Verified</span>
                    <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.45rem', fontWeight: 700, color: 'var(--cd-forest-900)' }}>
                      ₹{Number(activeBooking.finalAmount || 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                {detailsLoading ? (
                  <div className="cd-loading" style={{ padding: 24 }}>
                    <div className="cd-spinner" />
                    <span>Loading complete trip details...</span>
                  </div>
                ) : (
                  <>
                    {/* Accommodation + Transport + Group */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
                      <div className="cd-info-box">
                        <h4 style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                          <Hotel size={16} color="var(--cd-forest-600)" /> Accommodation
                        </h4>
                        {tripDetails.accommodation ? (
                          <div style={{ fontSize: '0.86rem', color: 'var(--cd-text-secondary)', display: 'grid', gap: 4 }}>
                            <div><strong>{tripDetails.accommodation.hotelName}</strong></div>
                            <div>{tripDetails.accommodation.address}</div>
                            <div>{tripDetails.accommodation.roomDetails}</div>
                            <div>Check-in: {tripDetails.accommodation.checkInTime} · Out: {tripDetails.accommodation.checkOutTime}</div>
                          </div>
                        ) : (
                          <p style={{ fontSize: '0.86rem', color: 'var(--cd-text-muted)' }}>Stay details will be updated by Admin.</p>
                        )}
                      </div>

                      <div className="cd-info-box">
                        <h4 style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                          {activeBooking.transportType === 'car' ? <Car size={16} color="var(--cd-forest-600)" /> : <Bus size={16} color="var(--cd-forest-600)" />}
                          Transport Details
                        </h4>
                        {(() => {
                          const trip = trips.find((t) => t.id === activeBooking.tripId);
                          const opt = trip?.transportOptions?.[activeBooking.transportType];
                          return (
                            <div style={{ fontSize: '0.86rem', color: 'var(--cd-text-secondary)', display: 'grid', gap: 4 }}>
                              <div style={{ textTransform: 'capitalize' }}><strong>Mode:</strong> {activeBooking.transportType || '—'}</div>
                              {opt?.acType && <div><strong>Type:</strong> {opt.acType}</div>}
                              {opt?.vehicleType && <div><strong>Vehicle:</strong> {opt.vehicleType}</div>}
                              {opt?.pickupLocation && <div><strong>Pickup:</strong> {opt.pickupLocation}</div>}
                              {opt?.departureTime && <div><strong>Departure:</strong> {opt.departureTime}</div>}
                            </div>
                          );
                        })()}
                      </div>

                      <div className="cd-info-box">
                        <h4 style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                          <Users size={16} color="var(--cd-forest-600)" /> Group &amp; Passengers
                        </h4>
                        {(() => {
                          const grp = (groups || []).find((g) => g.tripId === activeBooking.tripId);
                          return (
                            <div style={{ fontSize: '0.86rem', color: 'var(--cd-text-secondary)', display: 'grid', gap: 4 }}>
                              <div><strong>Group:</strong> {grp?.groupName || `${activeBooking.tripTitle} Explorers`}</div>
                              <div><strong>Seats Booked:</strong> {activeBooking.numTravellers}</div>
                              <div><strong>Members Joined:</strong> {grp?.members ? Object.keys(grp.members).length : '—'}</div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Itinerary & Activities */}
                    <div>
                      <h4 style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
                        <Sparkles size={17} color="var(--cd-forest-600)" /> Day-Wise Itinerary &amp; Activities
                      </h4>
                      {tripDetails.itinerary.length === 0 ? (
                        <p style={{ color: 'var(--cd-text-muted)', fontSize: '0.88rem' }}>Itinerary not published yet.</p>
                      ) : (
                        <div style={{ display: 'grid', gap: 10 }}>
                          {tripDetails.itinerary.map((d, idx) => (
                            <div key={idx} className="cd-forest-box" style={{ borderLeft: '4px solid var(--cd-forest-800)' }}>
                              <strong>Day {d.dayNumber}: {d.title}</strong>
                              <p style={{ fontSize: '0.88rem', color: 'var(--cd-text-secondary)', marginTop: 4 }}>{d.activities}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Travel Guidelines & Safety */}
                    <div className="cd-info-box">
                      <h4 style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8 }}>
                        <ShieldAlert size={17} color="var(--cd-forest-600)" /> Travel Guidelines &amp; Emergency Contacts
                      </h4>
                      {tripDetails.safety ? (
                        <div style={{ display: 'grid', gap: 8, fontSize: '0.88rem', color: 'var(--cd-text-secondary)' }}>
                          <p style={{ lineHeight: 1.65 }}>{tripDetails.safety.guidelines}</p>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><Phone size={14} /> <strong>Emergency:</strong> {tripDetails.safety.emergencyContact || '112'}</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><Phone size={14} /> <strong>Organizer:</strong> {tripDetails.safety.organizerContact || '—'}</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><Phone size={14} /> <strong>Driver:</strong> {tripDetails.safety.driverContact || '—'}</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><MapPin size={14} /> <strong>Pickup:</strong> {tripDetails.safety.pickupDropInfo || '—'}</span>
                          </div>
                        </div>
                      ) : (
                        <p style={{ color: 'var(--cd-text-muted)', fontSize: '0.88rem' }}>Travel guidelines not published yet.</p>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )
      )}

      {/* E. BOOKING HISTORY (Completed, Rejected, Cancelled + Payment Records) */}
      {subTab === 'history' && (
        <div style={{ display: 'grid', gap: 24 }}>
          <div>
            <h4 style={{ marginBottom: 12, fontSize: '1.1rem' }}>Closed Bookings (Completed, Rejected &amp; Cancelled)</h4>
            {historyBookings.length === 0 ? (
              <div className="cd-empty" style={{ padding: 34 }}>
                <div className="cd-empty-icon"><History size={24} /></div>
                <h3>No Booking History Yet</h3>
                <p style={{ color: 'var(--cd-text-muted)' }}>Completed, rejected, and cancelled bookings will appear here.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Booking ID</th>
                      <th>Destination</th>
                      <th>Package</th>
                      <th>Booking Date</th>
                      <th>Amount</th>
                      <th>Final Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyBookings.map((b) => (
                      <tr key={b.id}>
                        <td><strong>{b.bookingCode}</strong></td>
                        <td>{destMap[b.destinationId] || '—'}</td>
                        <td>
                          <div>{b.tripTitle}</div>
                          {b.rejectionReason && (
                            <div style={{ fontSize: '0.78rem', color: '#9b2c2c' }}>Reason: {b.rejectionReason}</div>
                          )}
                        </td>
                        <td>{formatDate(b.createdAt)}</td>
                        <td>₹{Number(b.finalAmount || 0).toLocaleString('en-IN')}</td>
                        <td><StatusBadge status={b.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {payments.length > 0 && (
            <div>
              <h4 style={{ marginBottom: 12, fontSize: '1.1rem' }}>Payment Transaction Records</h4>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Reference / UTR</th>
                      <th>Booking ID</th>
                      <th>Trip</th>
                      <th>Amount</th>
                      <th>Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td><strong>{p.transactionRef}</strong></td>
                        <td>{p.bookingCode}</td>
                        <td>{p.tripTitle}</td>
                        <td>₹{Number(p.amount || 0).toLocaleString('en-IN')}</td>
                        <td>{formatDate(p.paymentDate)}</td>
                        <td>
                          <StatusBadge status={p.status} />
                          {p.failureReason && (
                            <div style={{ fontSize: '0.76rem', color: '#9b2c2c', marginTop: 3 }}>{p.failureReason}</div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
