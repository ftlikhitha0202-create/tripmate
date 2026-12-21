import { useMemo, useState } from 'react';
import { Search, Eye, CheckCircle2, XCircle, Ban } from 'lucide-react';
import { adminAcceptBooking, adminRejectBooking, adminCancelBooking } from '../../services/bookingService';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../common/StatusBadge';
import Modal from '../common/Modal';

const STATUS_FILTERS = ['All', 'Pending', 'Awaiting Payment', 'Payment Completed', 'Confirmed', 'Rejected', 'Cancelled'];
const PAGE_SIZE = 10;

export default function AdminBookings({ bookings, destMap, externalReviewBooking, onClearExternalReview }) {
  const { addToast } = useToast();
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [detailBooking, setDetailBooking] = useState(null);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [finalAmount, setFinalAmount] = useState(0);
  const [adminInstructions, setAdminInstructions] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const activeReview = reviewBooking || externalReviewBooking;

  const openReview = (b) => {
    setReviewBooking(b);
    setFinalAmount(b.finalAmount);
    setAdminInstructions(b.adminInstructions || 'Please transfer the approved amount via TripMate UPI / Bank and submit your UTR reference inside My Booking Status → Payment.');
    setRejectionReason('');
    setCancelReason('');
  };

  const closeReview = () => {
    setReviewBooking(null);
    onClearExternalReview?.();
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      const matchS = statusFilter === 'All' || b.status === statusFilter;
      const matchQ =
        !q ||
        (b.bookingCode || '').toLowerCase().includes(q) ||
        (b.customerName || '').toLowerCase().includes(q) ||
        (b.customerEmail || '').toLowerCase().includes(q) ||
        (b.tripTitle || '').toLowerCase().includes(q) ||
        (destMap[b.destinationId] || '').toLowerCase().includes(q);
      return matchS && matchQ;
    });
  }, [bookings, statusFilter, search, destMap]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleApprove = async () => {
    if (!activeReview) return;
    setProcessing(true);
    try {
      await adminAcceptBooking(activeReview, {
        finalAmount: Number(finalAmount || activeReview.finalAmount),
        additionalCharges: Number(finalAmount || 0) - Number((activeReview.baseAmount || 0) + (activeReview.transportAmount || 0)),
        adminInstructions
      });
      addToast(`Booking ${activeReview.bookingCode} approved! Customer notified to submit payment.`, 'success');
      closeReview();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!activeReview) return;
    setProcessing(true);
    try {
      await adminRejectBooking(activeReview, rejectionReason);
      addToast(`Booking ${activeReview.bookingCode} rejected.`, 'info');
      closeReview();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleCancel = async (booking, reason) => {
    setProcessing(true);
    try {
      await adminCancelBooking(booking, reason);
      addToast(`Booking ${booking.bookingCode} cancelled.`, 'info');
      closeReview();
      setDetailBooking(null);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="ad-filter-bar" style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 260px' }}>
            <Search size={15} color="var(--ad-text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              className="form-control"
              style={{ paddingLeft: 36 }}
              placeholder="Search booking ID, customer, email, destination..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <span className="badge badge-sage">{filtered.length} bookings</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => { setStatusFilter(s); setPage(1); }}
              className={`ad-chip ${statusFilter === s ? 'active' : ''}`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Booking ID</th>
              <th>Customer</th>
              <th>Destination / Package</th>
              <th>Travel Dates</th>
              <th>Transport</th>
              <th>Amount</th>
              <th>Booking Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr><td colSpan={9} style={{ textAlign: 'center', padding: 30, color: 'var(--ad-text-muted)' }}>No booking requests match your filter.</td></tr>
            ) : (
              paged.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.bookingCode}</strong></td>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--ad-forest-900)' }}>{b.customerName}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ad-text-muted)' }}>{b.customerEmail}</div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 600 }}>{b.tripTitle}</span>
                      {Array.isArray(b.selectedTrips) && b.selectedTrips.length > 1 && (
                        <span className="badge badge-info">{b.selectedTrips.length} Trips</span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ad-text-muted)' }}>
                      {Array.isArray(b.selectedTrips) && b.selectedTrips.length > 1
                        ? b.selectedTrips.map((st) => st.destinationName || st.tripTitle).join(' • ')
                        : destMap[b.destinationId] || '—'}
                    </div>
                  </td>
                  <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem' }}>{b.startDate || 'TBD'} → {b.endDate || 'TBD'}</td>
                  <td style={{ textTransform: 'capitalize' }}>{b.transportType || '—'} ({b.numTravellers})</td>
                  <td><strong>₹{Number(b.finalAmount || 0).toLocaleString('en-IN')}</strong></td>
                  <td style={{ whiteSpace: 'nowrap' }}>{b.createdAt ? new Date(b.createdAt).toLocaleDateString('en-IN') : '—'}</td>
                  <td><StatusBadge status={b.status} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button type="button" onClick={() => setDetailBooking(b)} className="btn btn-ghost btn-sm" title="View Details"><Eye size={13} /></button>
                      {b.status === 'Pending' && (
                        <button type="button" onClick={() => openReview(b)} className="btn btn-primary btn-sm">Review</button>
                      )}
                      {['Awaiting Payment', 'Payment Completed', 'Confirmed'].includes(b.status) && (
                        <button type="button" onClick={() => openReview(b)} className="btn btn-outline btn-sm">Manage</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="ad-pagination">
          <span>Page {currentPage} of {totalPages} ({filtered.length} total)</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
            <button type="button" className="btn btn-outline btn-sm" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Next</button>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      <Modal isOpen={Boolean(detailBooking)} onClose={() => setDetailBooking(null)} title={`Booking Details — ${detailBooking?.bookingCode || ''}`}>
        {detailBooking && (
          <div style={{ display: 'grid', gap: 12, fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <StatusBadge status={detailBooking.status} />
              <span style={{ color: 'var(--ad-text-muted)', fontSize: '0.8rem' }}>Submitted {new Date(detailBooking.createdAt).toLocaleString('en-IN')}</span>
            </div>
            <div className="ad-info-box" style={{ display: 'grid', gap: 5 }}>
              <div><strong>Customer:</strong> {detailBooking.customerName} ({detailBooking.customerEmail})</div>
              <div><strong>Destination:</strong> {destMap[detailBooking.destinationId] || '—'}</div>
              <div><strong>Package:</strong> {detailBooking.tripTitle}</div>
              <div><strong>Travel Dates:</strong> {detailBooking.startDate || 'TBD'} to {detailBooking.endDate || 'TBD'}</div>
              <div style={{ textTransform: 'capitalize' }}><strong>Transport:</strong> {detailBooking.transportType || '—'} · <strong>Travellers:</strong> {detailBooking.numTravellers}</div>
            </div>
            {Array.isArray(detailBooking.selectedTrips) && detailBooking.selectedTrips.length > 0 && (
              <div className="ad-info-box" style={{ overflowX: 'auto' }}>
                <strong style={{ display: 'block', marginBottom: 8 }}>Selected Destinations ({detailBooking.selectedTrips.length})</strong>
                <table>
                  <thead>
                    <tr>
                      <th>Destination</th>
                      <th>Package</th>
                      <th>Duration</th>
                      <th>Date</th>
                      <th>Transport</th>
                      <th>Travellers</th>
                      <th>Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailBooking.selectedTrips.map((st, i) => (
                      <tr key={st.tripId || i}>
                        <td><strong>{st.destinationName || '—'}</strong></td>
                        <td>{st.tripTitle}</td>
                        <td>{st.duration || '—'}</td>
                        <td style={{ whiteSpace: 'nowrap' }}>{st.travelDate || 'TBD'}</td>
                        <td style={{ textTransform: 'capitalize' }}>{st.transportType || '—'}</td>
                        <td>{st.numTravellers}</td>
                        <td>₹{Number(st.totalPrice || 0).toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="ad-forest-box">
              <strong>Passenger Details &amp; Preferences:</strong>
              <ul style={{ margin: '6px 0 0 18px', display: 'grid', gap: 3 }}>
                {(detailBooking.travellers || []).map((t, i) => <li key={i}>{typeof t === 'string' ? t : JSON.stringify(t)}</li>)}
              </ul>
            </div>
            <div className="ad-info-box" style={{ display: 'grid', gap: 4 }}>
              <div>Base Amount: ₹{Number(detailBooking.baseAmount || 0).toLocaleString('en-IN')}</div>
              <div>Transport Amount: ₹{Number(detailBooking.transportAmount || 0).toLocaleString('en-IN')}</div>
              <div>Additional Charges: ₹{Number(detailBooking.additionalCharges || 0).toLocaleString('en-IN')}</div>
              <div style={{ fontSize: '1.05rem', borderTop: '1px solid var(--ad-beige-border)', paddingTop: 6, marginTop: 4 }}>
                <strong>Final Amount: ₹{Number(detailBooking.finalAmount || 0).toLocaleString('en-IN')}</strong>
              </div>
            </div>
            {detailBooking.adminInstructions && <div style={{ fontSize: '0.85rem' }}><strong>Admin Instructions:</strong> {detailBooking.adminInstructions}</div>}
            {detailBooking.rejectionReason && <div style={{ fontSize: '0.85rem', color: '#9b2c2c' }}><strong>Rejection/Cancel Reason:</strong> {detailBooking.rejectionReason}</div>}
          </div>
        )}
      </Modal>

      {/* Review / Approve / Reject / Cancel Modal */}
      <Modal isOpen={Boolean(activeReview)} onClose={closeReview} title={`Review Booking — ${activeReview?.bookingCode || ''}`}>
        {activeReview && (
          <div style={{ display: 'grid', gap: 12 }}>
            <div className="ad-info-box" style={{ fontSize: '0.88rem', display: 'grid', gap: 4 }}>
              <div><strong>{activeReview.customerName}</strong> ({activeReview.customerEmail})</div>
              <div>{activeReview.tripTitle} · {activeReview.numTravellers} seat(s) · <span style={{ textTransform: 'capitalize' }}>{activeReview.transportType}</span></div>
              {Array.isArray(activeReview.selectedTrips) && activeReview.selectedTrips.length > 1 && (
                <div style={{ marginTop: 6, paddingTop: 6, borderTop: '1px solid var(--ad-beige-border)', display: 'grid', gap: 3, fontSize: '0.82rem' }}>
                  <strong>All Selected Destinations ({activeReview.selectedTrips.length}):</strong>
                  {activeReview.selectedTrips.map((st, idx) => (
                    <div key={st.tripId || idx} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span>{st.destinationName} — {st.tripTitle} ({st.numTravellers}×, {(st.transportType || 'bus').toUpperCase()})</span>
                      <strong>₹{Number(st.totalPrice || 0).toLocaleString('en-IN')}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {activeReview.status === 'Pending' && (
              <>
                <div className="form-group" style={{ marginBottom: 4 }}>
                  <label className="form-label">Approved Final Amount (₹)</label>
                  <input type="number" className="form-control" value={finalAmount} onChange={(e) => setFinalAmount(e.target.value)} />
                </div>
                <div className="form-group" style={{ marginBottom: 4 }}>
                  <label className="form-label">Payment Instructions for Customer</label>
                  <textarea className="form-control" rows={2} value={adminInstructions} onChange={(e) => setAdminInstructions(e.target.value)} />
                </div>
                <button type="button" disabled={processing} onClick={handleApprove} className="btn btn-primary" style={{ width: '100%' }}>
                  <CheckCircle2 size={16} /> Approve Booking (Awaiting Payment)
                </button>

                <div style={{ borderTop: '1px solid var(--ad-beige-border)', paddingTop: 12, marginTop: 4 }}>
                  <div className="form-group" style={{ marginBottom: 8 }}>
                    <label className="form-label">Rejection Reason</label>
                    <input className="form-control" value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} placeholder="Seats full / invalid passenger details" />
                  </div>
                  <button type="button" disabled={processing} onClick={handleReject} className="btn btn-danger" style={{ width: '100%' }}>
                    <XCircle size={16} /> Reject Booking
                  </button>
                </div>
              </>
            )}

            {['Awaiting Payment', 'Payment Completed', 'Confirmed'].includes(activeReview.status) && (
              <div>
                <div className="form-group">
                  <label className="form-label">Cancellation Reason</label>
                  <input className="form-control" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Customer requested cancellation / schedule change" />
                </div>
                <button type="button" disabled={processing} onClick={() => handleCancel(activeReview, cancelReason)} className="btn btn-danger" style={{ width: '100%' }}>
                  <Ban size={16} /> Cancel Booking
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
