import { useMemo, useState } from 'react';
import { Clock, CheckCircle2, XCircle, BarChart3, Search, Eye, AlertCircle } from 'lucide-react';
import { adminVerifyPayment, adminMarkPaymentFailed } from '../../services/paymentService';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../common/StatusBadge';
import Modal from '../common/Modal';

export default function AdminPayments({ payments, bookings, destMap }) {
  const { addToast } = useToast();
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [detailPayment, setDetailPayment] = useState(null);
  const [failTarget, setFailTarget] = useState(null);
  const [failReason, setFailReason] = useState('');
  const [processingId, setProcessingId] = useState('');

  const pendingCount = payments.filter((p) => p.status === 'Pending Verification').length;
  const verifiedCount = payments.filter((p) => p.status === 'Verified').length;
  const failedCount = payments.filter((p) => p.status === 'Failed').length;
  const totalRevenue = payments.filter((p) => p.status === 'Verified').reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      const matchS = statusFilter === 'All' || p.status === statusFilter;
      const matchQ =
        !q ||
        (p.transactionRef || '').toLowerCase().includes(q) ||
        (p.bookingCode || '').toLowerCase().includes(q) ||
        (p.customerName || '').toLowerCase().includes(q) ||
        (p.tripTitle || '').toLowerCase().includes(q);
      return matchS && matchQ;
    });
  }, [payments, statusFilter, search]);

  const handleVerify = async (payment) => {
    const booking = bookings.find((b) => b.id === payment.bookingId);
    if (!booking) return addToast('Associated booking record not found.', 'error');
    setProcessingId(payment.id);
    try {
      await adminVerifyPayment(payment, booking);
      addToast('Payment verified! Trip confirmed & customer added to Travel Group.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setProcessingId('');
    }
  };

  const handleFailConfirm = async () => {
    if (!failTarget) return;
    const booking = bookings.find((b) => b.id === failTarget.bookingId);
    setProcessingId(failTarget.id);
    try {
      await adminMarkPaymentFailed(failTarget, booking, failReason);
      addToast('Payment marked as Failed. Customer notified to resubmit.', 'info');
      setFailTarget(null);
      setFailReason('');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setProcessingId('');
    }
  };

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="ad-notice">
        <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Manual Verification Policy:</strong> Payments are never auto-verified. Carefully confirm the customer&apos;s UTR / reference against your bank or UPI statement before clicking <strong>Verify Payment</strong>. Only approved bookings with verified payments become Confirmed Trips.
        </div>
      </div>

      {/* Summary Cards */}
      <div className="ad-stats-grid">
        <div className="ad-stat-card" style={{ cursor: 'default' }}>
          <div><div className="ad-stat-label">Pending Verification</div><div className="ad-stat-value">{pendingCount}</div></div>
          <div className="ad-stat-icon" style={{ background: '#fbf3e2', color: '#8a5a00' }}><Clock size={20} /></div>
        </div>
        <div className="ad-stat-card" style={{ cursor: 'default' }}>
          <div><div className="ad-stat-label">Verified Payments</div><div className="ad-stat-value">{verifiedCount}</div></div>
          <div className="ad-stat-icon" style={{ background: '#e3f3e8', color: '#1b5e35' }}><CheckCircle2 size={20} /></div>
        </div>
        <div className="ad-stat-card" style={{ cursor: 'default' }}>
          <div><div className="ad-stat-label">Failed Payments</div><div className="ad-stat-value">{failedCount}</div></div>
          <div className="ad-stat-icon" style={{ background: '#fdeaea', color: '#9b2c2c' }}><XCircle size={20} /></div>
        </div>
        <div className="ad-stat-card" style={{ cursor: 'default' }}>
          <div><div className="ad-stat-label">Verified Revenue</div><div className="ad-stat-value">₹{totalRevenue.toLocaleString('en-IN')}</div></div>
          <div className="ad-stat-icon" style={{ background: '#e3f3e8', color: '#1b5e35' }}><BarChart3 size={20} /></div>
        </div>
      </div>

      {/* Filters */}
      <div className="ad-filter-bar" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={15} color="var(--ad-text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input className="form-control" style={{ paddingLeft: 36 }} placeholder="Search UTR, booking ID, customer..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
          {['All', 'Pending Verification', 'Verified', 'Failed'].map((s) => (
            <button key={s} type="button" onClick={() => setStatusFilter(s)} className={`ad-chip ${statusFilter === s ? 'active' : ''}`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Payment Table */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Booking ID</th>
              <th>Customer</th>
              <th>Destination / Trip</th>
              <th>Approved Amount</th>
              <th>Payment Reference</th>
              <th>Submitted On</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: 30, color: 'var(--ad-text-muted)' }}>No payment records found.</td></tr>
            ) : (
              filtered.map((p) => {
                const booking = bookings.find((b) => b.id === p.bookingId);
                return (
                  <tr key={p.id}>
                    <td><strong>{p.bookingCode}</strong></td>
                    <td>{p.customerName}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{p.tripTitle}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--ad-text-muted)' }}>{booking ? destMap[booking.destinationId] || '—' : '—'}</div>
                    </td>
                    <td><strong>₹{Number(p.amount || 0).toLocaleString('en-IN')}</strong></td>
                    <td><code>{p.transactionRef}</code></td>
                    <td style={{ whiteSpace: 'nowrap' }}>{p.paymentDate ? new Date(p.paymentDate).toLocaleString('en-IN') : '—'}</td>
                    <td>
                      <StatusBadge status={p.status} />
                      {p.failureReason && <div style={{ fontSize: '0.74rem', color: '#9b2c2c', marginTop: 2 }}>{p.failureReason}</div>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button type="button" onClick={() => setDetailPayment(p)} className="btn btn-ghost btn-sm" title="View Details"><Eye size={13} /></button>
                        {p.status === 'Pending Verification' && (
                          <>
                            <button type="button" disabled={processingId === p.id} onClick={() => handleVerify(p)} className="btn btn-primary btn-sm">
                              Verify Payment
                            </button>
                            <button type="button" disabled={processingId === p.id} onClick={() => { setFailTarget(p); setFailReason(''); }} className="btn btn-danger btn-sm">
                              Mark Failed
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* View Payment Details Modal */}
      <Modal isOpen={Boolean(detailPayment)} onClose={() => setDetailPayment(null)} title={`Payment Details — ${detailPayment?.transactionRef || ''}`}>
        {detailPayment && (
          <div style={{ display: 'grid', gap: 10, fontSize: '0.9rem' }}>
            <StatusBadge status={detailPayment.status} />
            <div className="ad-info-box" style={{ display: 'grid', gap: 6 }}>
              <div><strong>Reference / UTR:</strong> <code>{detailPayment.transactionRef}</code></div>
              <div><strong>Booking Code:</strong> {detailPayment.bookingCode}</div>
              <div><strong>Customer:</strong> {detailPayment.customerName}</div>
              <div><strong>Trip:</strong> {detailPayment.tripTitle}</div>
              <div><strong>Amount:</strong> ₹{Number(detailPayment.amount || 0).toLocaleString('en-IN')}</div>
              <div><strong>Submitted:</strong> {detailPayment.paymentDate ? new Date(detailPayment.paymentDate).toLocaleString('en-IN') : '—'}</div>
              {detailPayment.verifiedAt && <div><strong>Verified At:</strong> {new Date(detailPayment.verifiedAt).toLocaleString('en-IN')}</div>}
              {detailPayment.failureReason && <div style={{ color: '#9b2c2c' }}><strong>Failure Reason:</strong> {detailPayment.failureReason}</div>}
            </div>
          </div>
        )}
      </Modal>

      {/* Mark Failed Modal */}
      <Modal isOpen={Boolean(failTarget)} onClose={() => setFailTarget(null)} title={`Mark Payment Failed — ${failTarget?.transactionRef || ''}`}>
        {failTarget && (
          <div style={{ display: 'grid', gap: 12 }}>
            <p style={{ fontSize: '0.9rem', color: 'var(--ad-text-secondary)' }}>
              Booking <strong>{failTarget.bookingCode}</strong> will return to <em>Awaiting Payment</em> so the customer can submit a valid reference.
            </p>
            <div className="form-group">
              <label className="form-label">Reason for Failure</label>
              <input className="form-control" value={failReason} onChange={(e) => setFailReason(e.target.value)} placeholder="e.g. UTR not found / amount mismatch" />
            </div>
            <button type="button" onClick={handleFailConfirm} disabled={processingId === failTarget.id} className="btn btn-danger" style={{ width: '100%' }}>
              Confirm Mark as Failed
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
