import { useMemo, useState } from 'react';
import {
  Bell, CheckCheck, ClipboardList, CreditCard, CheckCircle2, Megaphone, CalendarClock
} from 'lucide-react';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'booking', label: 'Bookings' },
  { id: 'payment', label: 'Payments' },
  { id: 'announcement', label: 'Announcements' },
  { id: 'reminder', label: 'Trip Reminders' }
];

function classifyNotif(n) {
  const hay = `${n.title || ''} ${n.message || ''}`.toLowerCase();
  if (hay.includes('announcement')) return 'announcement';
  if (hay.includes('reminder') || hay.includes('upcoming')) return 'reminder';
  if (hay.includes('payment') || hay.includes('utr') || hay.includes('verified')) return 'payment';
  return 'booking';
}

function getIcon(kind) {
  if (kind === 'payment') return { Icon: CreditCard, bg: '#e6f2f5', color: '#1d5c6e' };
  if (kind === 'announcement') return { Icon: Megaphone, bg: '#fbf3e2', color: '#8a5a00' };
  if (kind === 'reminder') return { Icon: CalendarClock, bg: '#e3f3e8', color: '#1b5e35' };
  return { Icon: ClipboardList, bg: '#e7f0ea', color: '#1f452d' };
}

export default function CustomerNotifications({
  notifications,
  upcomingConfirmedTrips,
  destMap,
  onMarkRead,
  onMarkAllRead
}) {
  const [filter, setFilter] = useState('all');

  // Generate dynamic reminders from REAL confirmed upcoming trips (never fake DB rows)
  const tripReminders = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return (upcomingConfirmedTrips || [])
      .map((b) => {
        if (!b.startDate) return null;
        const start = new Date(`${b.startDate}T00:00:00`);
        if (Number.isNaN(start.getTime())) return null;
        const daysAway = Math.ceil((start.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        if (daysAway < 0 || daysAway > 45) return null;
        return {
          id: `reminder-${b.id}`,
          isComputedReminder: true,
          kind: 'reminder',
          title: daysAway === 0 ? `Departing Today: ${b.tripTitle}` : `Upcoming Trip Reminder (${daysAway} ${daysAway === 1 ? 'day' : 'days'} away)`,
          message: `Your confirmed trip to ${destMap[b.destinationId] || b.tripTitle} departs on ${b.startDate}. Check your itinerary & guidelines inside My Booking Status.`,
          read: false,
          createdAt: b.startDate
        };
      })
      .filter(Boolean);
  }, [upcomingConfirmedTrips, destMap]);

  const combined = useMemo(() => {
    const real = notifications.map((n) => ({ ...n, kind: classifyNotif(n) }));
    return [...tripReminders, ...real];
  }, [notifications, tripReminders]);

  const filtered = useMemo(() => {
    if (filter === 'all') return combined;
    if (filter === 'unread') return combined.filter((n) => !n.read);
    return combined.filter((n) => n.kind === filter);
  }, [combined, filter]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="cd-section-head" style={{ marginBottom: 0 }}>
        <div>
          <h3>Notifications</h3>
          <p>Booking updates, payment verification status, travel announcements, and upcoming trip reminders.</p>
        </div>
        {unreadCount > 0 && (
          <button type="button" onClick={onMarkAllRead} className="btn btn-outline btn-sm">
            <CheckCheck size={15} /> Mark All Read ({unreadCount})
          </button>
        )}
      </div>

      {/* Category Filter Pills */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`cd-chip ${filter === f.id ? 'active' : ''}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="cd-empty">
          <div className="cd-empty-icon"><Bell size={26} /></div>
          <h3>No Notifications Here</h3>
          <p style={{ color: 'var(--cd-text-muted)' }}>
            {filter === 'all'
              ? 'You are all caught up! Updates about your bookings, payments, and trips will appear here.'
              : 'No notifications match the selected category.'}
          </p>
        </div>
      ) : (
        <div className="card" style={{ overflow: 'hidden' }}>
          {filtered.map((n, idx) => {
            const { Icon, bg, color } = getIcon(n.kind);
            const isLast = idx === filtered.length - 1;
            return (
              <div
                key={n.id}
                onClick={() => !n.isComputedReminder && !n.read && onMarkRead(n.id)}
                style={{
                  display: 'flex',
                  gap: 14,
                  padding: '16px 20px',
                  borderBottom: isLast ? 'none' : '1px solid #f0e8da',
                  background: n.isComputedReminder ? '#f2f7f3' : n.read ? '#fff' : '#fbf6eb',
                  cursor: n.isComputedReminder || n.read ? 'default' : 'pointer',
                  transition: 'var(--transition)'
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    background: bg,
                    color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <Icon size={18} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                    <strong style={{ color: 'var(--cd-forest-900)', fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                      {!n.read && !n.isComputedReminder && (
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--cd-beige-gold)', display: 'inline-block' }} />
                      )}
                      {n.title}
                    </strong>
                    <small style={{ color: 'var(--cd-text-muted)', fontSize: '0.76rem' }}>
                      {n.isComputedReminder ? `Departs ${n.createdAt}` : new Date(n.createdAt).toLocaleString('en-IN')}
                    </small>
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--cd-text-secondary)', marginTop: 4, lineHeight: 1.55 }}>
                    {n.message}
                  </p>
                  {n.read && !n.isComputedReminder && (
                    <span style={{ fontSize: '0.72rem', color: 'var(--cd-text-muted)', display: 'inline-flex', alignItems: 'center', gap: 3, marginTop: 4 }}>
                      <CheckCircle2 size={12} /> Read
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
