import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Users, MapPin } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toDateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function AdminCalendar({ trips, bookings, payments, destMap }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = toDateKey(today);
  const [viewDate, setViewDate] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  // Only bookings that are BOTH Confirmed AND have a Verified payment
  const verifiedBookingIds = useMemo(
    () => new Set(payments.filter((p) => p.status === 'Verified').map((p) => p.bookingId)),
    [payments]
  );

  const confirmedTripsSummary = useMemo(() => {
    const confirmedBookings = bookings.filter((b) => ['Confirmed', 'Completed'].includes(b.status) && verifiedBookingIds.has(b.id));
    const map = {};
    confirmedBookings.forEach((b) => {
      if (!b.tripId) return;
      if (!map[b.tripId]) {
        const trip = trips.find((t) => t.id === b.tripId);
        map[b.tripId] = {
          tripId: b.tripId,
          title: b.tripTitle || trip?.title || 'Trip',
          destination: destMap[b.destinationId] || destMap[trip?.destinationId] || '—',
          startDate: b.startDate || trip?.startDate || '',
          endDate: b.endDate || trip?.endDate || b.startDate || '',
          passengers: 0,
          capacity: trip?.totalSeats || 0,
          status: trip?.computedStatus || trip?.status || 'Confirmed'
        };
      }
      map[b.tripId].passengers += Number(b.numTravellers || 0);
    });
    return Object.values(map).sort((a, b) => (a.startDate || '9999').localeCompare(b.startDate || '9999'));
  }, [bookings, payments, verifiedBookingIds, trips, destMap]);

  const cells = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const first = new Date(year, month, 1);
    const start = new Date(year, month, 1 - first.getDay());
    const out = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const key = toDateKey(d);
      const matches = confirmedTripsSummary.filter((t) => t.startDate && key >= t.startDate && key <= (t.endDate || t.startDate));
      out.push({ key, dayNum: d.getDate(), inMonth: d.getMonth() === month, isToday: key === todayKey, matches });
    }
    return out;
  }, [viewDate, confirmedTripsSummary, todayKey]);

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <div className="card" style={{ padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <h3 style={{ fontSize: '1.28rem' }}>{viewDate.toLocaleString('en-IN', { month: 'long', year: 'numeric' })}</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={() => setViewDate((p) => new Date(p.getFullYear(), p.getMonth() - 1, 1))} className="btn btn-ghost btn-sm"><ChevronLeft size={16} /></button>
            <button type="button" onClick={() => setViewDate(new Date(today.getFullYear(), today.getMonth(), 1))} className="btn btn-outline btn-sm">Today</button>
            <button type="button" onClick={() => setViewDate((p) => new Date(p.getFullYear(), p.getMonth() + 1, 1))} className="btn btn-ghost btn-sm"><ChevronRight size={16} /></button>
          </div>
        </div>
        <div className="ad-cal-weekdays">
          {WEEKDAYS.map((w) => <div key={w} className="ad-cal-weekday">{w}</div>)}
        </div>
        <div className="ad-cal-grid">
          {cells.map((cell) => (
            <div key={cell.key} className={`ad-cal-cell ${cell.inMonth ? '' : 'other-month'} ${cell.isToday ? 'is-today' : ''} ${cell.matches.length > 0 ? 'has-trip' : ''}`}>
              <span style={{ fontSize: '0.76rem', fontWeight: 700 }}>{cell.dayNum}</span>
              {cell.matches.slice(0, 2).map((t) => (
                <div key={t.tripId} className="ad-cal-pill" title={`${t.destination} — ${t.title} (${t.passengers} passengers)`}>
                  {t.destination} ({t.passengers})
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 style={{ marginBottom: 12, fontSize: '1.18rem' }}>Upcoming Confirmed Trips ({confirmedTripsSummary.length})</h3>
        {confirmedTripsSummary.length === 0 ? (
          <div className="ad-empty">No confirmed trips with verified payments yet.</div>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {confirmedTripsSummary.map((t) => (
              <div key={t.tripId} className="card" style={{ padding: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, borderLeft: '4px solid var(--ad-forest-800)' }}>
                <div>
                  <h4 style={{ fontSize: '1.08rem' }}>{t.title}</h4>
                  <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.84rem', color: 'var(--ad-text-secondary)', marginTop: 4 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={13} color="var(--ad-forest-600)" /> {t.destination}</span>
                    <span>{t.startDate} to {t.endDate}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Users size={13} color="var(--ad-forest-600)" /> {t.passengers}{t.capacity ? ` / ${t.capacity}` : ''} confirmed passengers</span>
                  </div>
                </div>
                <StatusBadge status="Confirmed" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
