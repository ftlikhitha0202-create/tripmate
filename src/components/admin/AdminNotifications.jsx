import { useState } from 'react';
import { Bell, CheckCheck, Send, MessageSquare } from 'lucide-react';
import { markNotificationRead, markAllNotificationsRead, sendNotification } from '../../services/notificationService';
import { adminRespondToTicket } from '../../services/supportService';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../common/StatusBadge';

const NOTIF_TEMPLATES = [
  'Booking Approval Update',
  'Booking Rejection Notice',
  'Payment Verification Update',
  'Trip Confirmation Details',
  'Travel Announcement',
  'Important Travel Update'
];

export default function AdminNotifications({
  currentUser,
  notifications,
  customers,
  trips,
  bookings,
  supportTickets
}) {
  const { addToast } = useToast();
  const [subTab, setSubTab] = useState('inbox');

  const [sendForm, setSendForm] = useState({
    audience: 'all',
    targetCustomerId: '',
    targetTripId: '',
    type: 'info',
    title: NOTIF_TEMPLATES[0],
    message: ''
  });
  const [sending, setSending] = useState(false);

  const [ticketReplies, setTicketReplies] = useState({});
  const [ticketStatuses, setTicketStatuses] = useState({});

  const unreadCount = notifications.filter((n) => !n.read).length;
  const openTickets = supportTickets.filter((t) => t.status === 'Open').length;

  const handleSend = async (e) => {
    e.preventDefault();
    if (!sendForm.message.trim()) return;
    setSending(true);
    try {
      let recipientIds = [];
      if (sendForm.audience === 'customer') {
        if (!sendForm.targetCustomerId) throw new Error('Please choose a customer.');
        recipientIds = [sendForm.targetCustomerId];
      } else if (sendForm.audience === 'trip') {
        if (!sendForm.targetTripId) throw new Error('Please choose a trip package.');
        recipientIds = Array.from(
          new Set(bookings.filter((b) => b.tripId === sendForm.targetTripId && b.status === 'Confirmed').map((b) => b.customerId).filter(Boolean))
        );
      } else {
        recipientIds = customers.map((c) => c.uid).filter(Boolean);
      }

      if (recipientIds.length === 0) {
        addToast('No matching recipients found.', 'warning');
        return;
      }

      await Promise.all(
        recipientIds.map((uid) =>
          sendNotification(uid, { title: sendForm.title.trim(), message: sendForm.message.trim(), type: sendForm.type })
        )
      );
      addToast(`Notification sent to ${recipientIds.length} recipient(s)!`, 'success');
      setSendForm((p) => ({ ...p, message: '' }));
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  const handleReplyTicket = async (t) => {
    const text = (ticketReplies[t.id] || '').trim();
    if (!text) return addToast('Please write a response first.', 'error');
    try {
      await adminRespondToTicket(t, { adminResponse: text, status: ticketStatuses[t.id] || 'Resolved' });
      addToast(`Reply sent for ${t.ticketCode}.`, 'success');
      setTicketReplies((prev) => ({ ...prev, [t.id]: '' }));
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="ad-tabs-wrap">
        <button type="button" onClick={() => setSubTab('inbox')} className={`ad-tab-btn ${subTab === 'inbox' ? 'active' : ''}`}>
          <Bell size={15} /> Inbox ({unreadCount} unread)
        </button>
        <button type="button" onClick={() => setSubTab('send')} className={`ad-tab-btn ${subTab === 'send' ? 'active' : ''}`}>
          <Send size={15} /> Send Notification
        </button>
        <button type="button" onClick={() => setSubTab('support')} className={`ad-tab-btn ${subTab === 'support' ? 'active' : ''}`}>
          <MessageSquare size={15} /> Support Tickets ({openTickets} open)
        </button>
      </div>

      {/* INBOX */}
      {subTab === 'inbox' && (
        <div style={{ display: 'grid', gap: 12 }}>
          {unreadCount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => markAllNotificationsRead(currentUser.uid)} className="btn btn-outline btn-sm">
                <CheckCheck size={15} /> Mark All Read
              </button>
            </div>
          )}
          <div className="card" style={{ overflow: 'hidden' }}>
            {notifications.length === 0 ? (
              <p style={{ padding: 28, textAlign: 'center', color: 'var(--ad-text-muted)' }}>No notifications yet.</p>
            ) : (
              notifications.map((n, idx) => (
                <div
                  key={n.id}
                  onClick={() => !n.read && markNotificationRead(currentUser.uid, n.id)}
                  style={{
                    padding: 16,
                    borderBottom: idx === notifications.length - 1 ? 'none' : '1px solid #f0e8da',
                    background: n.read ? '#fff' : '#fbf6eb',
                    cursor: n.read ? 'default' : 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                    <strong>{n.title}</strong>
                    <small style={{ color: 'var(--ad-text-muted)' }}>{new Date(n.createdAt).toLocaleString('en-IN')}</small>
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--ad-text-secondary)', marginTop: 4 }}>{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SEND NOTIFICATION */}
      {subTab === 'send' && (
        <form onSubmit={handleSend} className="card" style={{ padding: 24, maxWidth: 680 }}>
          <h3 style={{ marginBottom: 14 }}>Send Customer Notification</h3>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Audience</label>
              <select className="form-control" value={sendForm.audience} onChange={(e) => setSendForm({ ...sendForm, audience: e.target.value })}>
                <option value="all">All Customers ({customers.length})</option>
                <option value="customer">Specific Customer</option>
                <option value="trip">Confirmed Travellers of a Trip</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Priority / Type</label>
              <select className="form-control" value={sendForm.type} onChange={(e) => setSendForm({ ...sendForm, type: e.target.value })}>
                <option value="info">Information</option>
                <option value="success">Success / Confirmation</option>
                <option value="warning">Warning / Important Update</option>
                <option value="danger">Urgent / Alert</option>
              </select>
            </div>
          </div>

          {sendForm.audience === 'customer' && (
            <div className="form-group">
              <label className="form-label">Select Customer</label>
              <select className="form-control" required value={sendForm.targetCustomerId} onChange={(e) => setSendForm({ ...sendForm, targetCustomerId: e.target.value })}>
                <option value="">-- Choose Customer --</option>
                {customers.map((c) => <option key={c.uid} value={c.uid}>{c.name} ({c.email})</option>)}
              </select>
            </div>
          )}

          {sendForm.audience === 'trip' && (
            <div className="form-group">
              <label className="form-label">Select Trip Package</label>
              <select className="form-control" required value={sendForm.targetTripId} onChange={(e) => setSendForm({ ...sendForm, targetTripId: e.target.value })}>
                <option value="">-- Choose Trip --</option>
                {trips.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </select>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Title</label>
            <input className="form-control" list="tm-notif-templates" required value={sendForm.title} onChange={(e) => setSendForm({ ...sendForm, title: e.target.value })} />
            <datalist id="tm-notif-templates">
              {NOTIF_TEMPLATES.map((tpl) => <option key={tpl} value={tpl} />)}
            </datalist>
          </div>
          <div className="form-group">
            <label className="form-label">Message</label>
            <textarea className="form-control" rows={3} required value={sendForm.message} onChange={(e) => setSendForm({ ...sendForm, message: e.target.value })} placeholder="Write the notification message..." />
          </div>
          <button type="submit" disabled={sending} className="btn btn-primary">
            <Send size={15} /> {sending ? 'Sending...' : 'Send Notification'}
          </button>
        </form>
      )}

      {/* SUPPORT TICKETS */}
      {subTab === 'support' && (
        <div style={{ display: 'grid', gap: 14 }}>
          {supportTickets.length === 0 ? (
            <div className="ad-empty">
              <MessageSquare size={24} />
              <span>No customer support tickets yet.</span>
            </div>
          ) : (
            supportTickets.map((t) => (
              <div key={t.id} className="card" style={{ padding: 20, display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center', marginBottom: 4 }}>
                      <strong>{t.ticketCode}</strong>
                      <span className="badge badge-sage">{t.category}</span>
                      {t.bookingCode && <span className="badge badge-info">{t.bookingCode}</span>}
                      <StatusBadge status={t.status} />
                    </div>
                    <h4 style={{ fontSize: '1.06rem' }}>{t.subject}</h4>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ad-text-muted)' }}>From: {t.customerName} ({t.customerEmail})</div>
                  </div>
                  <small style={{ color: 'var(--ad-text-muted)' }}>{new Date(t.createdAt).toLocaleString('en-IN')}</small>
                </div>
                <p style={{ fontSize: '0.89rem', color: 'var(--ad-text-secondary)' }}>{t.message}</p>
                {t.adminResponse && (
                  <div className="ad-forest-box" style={{ fontSize: '0.85rem' }}>
                    <strong>Admin Reply:</strong> {t.adminResponse}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input
                    className="form-control"
                    style={{ flex: '1 1 220px' }}
                    placeholder="Write response to customer..."
                    value={ticketReplies[t.id] || ''}
                    onChange={(e) => setTicketReplies((p) => ({ ...p, [t.id]: e.target.value }))}
                  />
                  <select className="form-control" style={{ width: 150 }} value={ticketStatuses[t.id] || 'Resolved'} onChange={(e) => setTicketStatuses((p) => ({ ...p, [t.id]: e.target.value }))}>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Closed">Closed</option>
                  </select>
                  <button type="button" onClick={() => handleReplyTicket(t)} className="btn btn-primary btn-sm">Send Reply</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
