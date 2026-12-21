import { useState } from 'react';
import { Send, Mail, Phone, MessageSquare, AlertTriangle, HelpCircle } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { createSupportTicket } from '../../services/supportService';
import { useToast } from '../../context/ToastContext';

const CATEGORIES = ['Question', 'Booking Issue', 'Payment Issue', 'Complaint', 'Feedback'];

const SUPPORT_FAQS = [
  { q: 'How does booking approval work?', a: 'After submitting a booking request, status starts as Pending. Admin reviews availability, confirms the final price, and approves it for payment.' },
  { q: 'When does a trip appear in My Confirmed Trips?', a: 'Only when BOTH conditions are met: Admin has approved the booking AND your payment reference has been verified by Admin.' },
  { q: 'How do I submit my payment reference?', a: 'Open My Booking Status → Payment, review the instructions, enter your real UPI UTR or transaction reference, and click Submit Payment Reference.' },
  { q: 'Can I cancel a pending request?', a: 'Yes! Pending requests can be cancelled directly from My Booking Status → Booking Requests. For confirmed trips, submit a Booking Issue request here.' }
];

export default function CustomerSupport({
  currentUser,
  userProfile,
  bookings,
  tickets,
  ticketsTableMissing,
  ticketsLoading
}) {
  const { addToast } = useToast();
  const [form, setForm] = useState({
    category: 'Question',
    bookingCode: '',
    subject: '',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.message.trim()) return;
    setSubmitting(true);
    try {
      const created = await createSupportTicket({
        customerId: currentUser.uid,
        customerName: userProfile?.name || currentUser.email,
        customerEmail: currentUser.email,
        category: form.category,
        bookingCode: form.bookingCode,
        subject: form.subject,
        message: form.message
      });
      addToast(`Support ticket ${created.ticketCode} submitted! Admin has been notified.`, 'success');
      setForm({ category: 'Question', bookingCode: '', subject: '', message: '' });
    } catch (err) {
      addToast(err.message || 'Could not submit support request.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      <div className="cd-section-head" style={{ marginBottom: 0 }}>
        <div>
          <h3>Help &amp; Support</h3>
          <p>Ask a question, report a booking issue, submit a complaint, and view responses from the TripMate team.</p>
        </div>
      </div>

      {ticketsTableMissing && (
        <div className="cd-notice">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Database Setup Note:</strong> The <code>public.support_tickets</code> table has not been created in Supabase yet. Run <code>supabase/customer_dashboard_migration.sql</code> in Supabase SQL Editor to store ticket history and Admin responses.
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 22, alignItems: 'start' }}>
        {/* Support Submission Form */}
        <form onSubmit={handleSubmit} className="card" style={{ padding: 26 }}>
          <h3 style={{ fontSize: '1.24rem', marginBottom: 6 }}>Submit a Support Request</h3>
          <p style={{ color: 'var(--cd-text-muted)', fontSize: '0.86rem', marginBottom: 18 }}>
            Our Admin team will respond directly inside this portal and notify you.
          </p>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Related Booking (Optional)</label>
              <select className="form-control" value={form.bookingCode} onChange={(e) => setForm({ ...form, bookingCode: e.target.value })}>
                <option value="">None / General Inquiry</option>
                {bookings.map((b) => (
                  <option key={b.id} value={b.bookingCode}>{b.bookingCode} — {b.tripTitle}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Subject</label>
            <input
              className="form-control"
              required
              placeholder="e.g. Need help with payment verification or pickup point"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Message</label>
            <textarea
              className="form-control"
              rows={4}
              required
              placeholder="Share details so we can help quickly..."
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary" style={{ width: '100%' }}>
            <Send size={15} /> {submitting ? 'Submitting...' : 'Submit Support Request'}
          </button>
        </form>

        {/* FAQs & Direct Contact */}
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: '1.18rem', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 7 }}>
              <HelpCircle size={18} color="var(--cd-forest-600)" /> Frequently Asked Questions
            </h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {SUPPORT_FAQS.map((item) => (
                <div key={item.q} className="cd-info-box">
                  <strong style={{ fontSize: '0.89rem', color: 'var(--cd-forest-900)' }}>{item.q}</strong>
                  <p style={{ fontSize: '0.84rem', color: 'var(--cd-text-secondary)', marginTop: 4 }}>{item.a}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: 22 }}>
            <h4 style={{ marginBottom: 10 }}>Direct Contact</h4>
            <div style={{ display: 'grid', gap: 8, fontSize: '0.89rem', color: 'var(--cd-text-secondary)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Mail size={15} color="var(--cd-forest-600)" /> hello@tripmate.travel</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Phone size={15} color="var(--cd-forest-600)" /> +91 98765 43210</span>
            </div>
          </div>
        </div>
      </div>

      {/* Previous Support Requests & Admin Responses */}
      <div>
        <h3 style={{ fontSize: '1.22rem', marginBottom: 12 }}>My Previous Support Requests</h3>
        {ticketsLoading ? (
          <div className="cd-loading" style={{ padding: 28 }}>
            <div className="cd-spinner" />
            <span>Loading support requests...</span>
          </div>
        ) : tickets.length === 0 ? (
          <div className="cd-empty" style={{ padding: 34 }}>
            <div className="cd-empty-icon"><MessageSquare size={24} /></div>
            <h3>No Support Requests Yet</h3>
            <p style={{ color: 'var(--cd-text-muted)' }}>Questions, booking issues, and Admin replies will appear here.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 14 }}>
            {tickets.map((t) => (
              <div key={t.id} className="card" style={{ padding: 22 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 8 }}>
                  <div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 5 }}>
                      <strong style={{ fontSize: '0.82rem', color: 'var(--cd-forest-600)' }}>{t.ticketCode}</strong>
                      <span className="badge badge-sage">{t.category}</span>
                      {t.bookingCode && <span className="badge badge-info">{t.bookingCode}</span>}
                      <StatusBadge status={t.status === 'Resolved' ? 'Completed' : t.status === 'Open' ? 'Pending' : t.status} />
                    </div>
                    <h4 style={{ fontSize: '1.08rem' }}>{t.subject}</h4>
                  </div>
                  <small style={{ color: 'var(--cd-text-muted)', fontSize: '0.78rem' }}>
                    {new Date(t.createdAt).toLocaleString('en-IN')}
                  </small>
                </div>
                <p style={{ fontSize: '0.9rem', color: 'var(--cd-text-secondary)', lineHeight: 1.6 }}>{t.message}</p>
                {t.adminResponse ? (
                  <div className="cd-forest-box" style={{ marginTop: 12, borderLeft: '4px solid var(--cd-forest-800)' }}>
                    <strong style={{ fontSize: '0.84rem', color: 'var(--cd-forest-900)', display: 'block', marginBottom: 3 }}>
                      Admin Response {t.respondedAt ? `· ${new Date(t.respondedAt).toLocaleString('en-IN')}` : ''}
                    </strong>
                    <p style={{ fontSize: '0.88rem', color: 'var(--cd-text-secondary)', lineHeight: 1.6 }}>{t.adminResponse}</p>
                  </div>
                ) : (
                  <p style={{ fontSize: '0.8rem', color: 'var(--cd-text-muted)', marginTop: 10, fontStyle: 'italic' }}>
                    Awaiting response from TripMate Admin team.
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
