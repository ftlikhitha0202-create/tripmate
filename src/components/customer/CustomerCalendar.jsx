import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar, MapPin, ArrowRight } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toDateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function CustomerCalendar({
  confirmedBookings,
  destMap,
  onViewTripDetails,
  onExploreTrips
}) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = toDateKey(today);

  const [viewDate, setViewDate] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  const monthLabel = viewDate.toLocaleString('en-IN', { month: 'long', year: 'numeric' });

  // Build calendar cells for current view month
  const calendarDays = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay();
    const gridStart = new Date(year, month, 1 - startWeekday);

    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      const key = toDateKey(d);
      const matchingTrips = (confirmedBookings || []).filter((b) => {
        if (!b.startDate) return false;
        const end = b.endDate || b.startDate;
        return key >= b.startDate && key <= end;
      });
      cells.push({
        key,
        date: d,
        dayNum: d.getDate(),
        inMonth: d.getMonth() === month,
        isToday: key === todayKey,
        trips: matchingTrips
      });
    }
    return cells;
  }, [viewDate, confirmedBookings, todayKey]);

  const sortedTrips = useMemo(() => {
    return [...(confirmedBookings || [])].sort((a, b) => (a.startDate || '9999').localeCompare(b.startDate || '9999'));
  }, [confirmedBookings]);

  const goPrevMonth = () => setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  const goNextMonth = () => setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  const goToday = () => setViewDate(new Date(today.getFullYear(), today.getMonth(), 1));

  const daysUntil = (dateStr) => {
    if (!dateStr) return null;
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return null;
    return Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  };

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      <div className="cd-section-head" style={{ marginBottom: 0 }}>
        <div>
          <h3>Travel Calendar</h3>
          <p>Your confirmed trips highlighted by travel date, upcoming departures, and quick itinerary access.</p>
        </div>
        <span className="badge badge-success">{confirmedBookings.length} confirmed {confirmedBookings.length === 1 ? 'trip' : 'trips'}</span>
      </div>

      {/* Interactive Month Grid */}
      <div className="card" style={{ padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
          <h3 style={{ fontSize: '1.3rem' }}>{monthLabel}</h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button type="button" onClick={goPrevMonth} className="btn btn-ghost btn-sm" aria-label="Previous month">
              <ChevronLeft size={16} />
            </button>
            <button type="button" onClick={goToday} className="btn btn-outline btn-sm">
              Today
            </button>
            <button type="button" onClick={goNextMonth} className="btn btn-ghost btn-sm" aria-label="Next month">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="cd-cal-weekdays">
          {WEEKDAYS.map((w) => (
            <div key={w} className="cd-cal-weekday">{w}</div>
          ))}
        </div>
        <div className="cd-cal-grid">
          {calendarDays.map((cell) => (
            <div
              key={cell.key}
              className={`cd-cal-cell ${cell.inMonth ? '' : 'other-month'} ${cell.isToday ? 'is-today' : ''} ${cell.trips.length > 0 ? 'has-trip' : ''}`}
            >
              <span className="cd-cal-day">{cell.dayNum}</span>
              {cell.trips.slice(0, 2).map((trip) => {
                const diff = daysUntil(trip.endDate || trip.startDate);
                const isPast = diff !== null && diff < 0;
                return (
                  <button
                    key={trip.id}
                    type="button"
                    onClick={() => onViewTripDetails(trip)}
                    className={`cd-cal-pill ${isPast ? 'past' : ''}`}
                    style={{ border: 'none', textAlign: 'left' }}
                    title={`${destMap[trip.destinationId] || trip.tripTitle} (${trip.startDate} to ${trip.endDate})`}
                  >
                    {destMap[trip.destinationId] || trip.tripTitle}
                  </button>
                );
              })}
              {cell.trips.length > 2 && (
                <span style={{ fontSize: '0.62rem', color: 'var(--cd-forest-800)', fontWeight: 700 }}>
                  +{cell.trips.length - 2} more
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Confirmed Trips Chronological List */}
      <div>
        <h3 style={{ fontSize: '1.22rem', marginBottom: 12 }}>Confirmed Trip Schedule</h3>
        {sortedTrips.length === 0 ? (
          <div className="cd-empty">
            <div className="cd-empty-icon"><Calendar size={26} /></div>
            <h3>No Confirmed Trips on Your Calendar</h3>
            <p style={{ color: 'var(--cd-text-muted)', maxWidth: 440 }}>
              Once your booking is approved by Admin and your payment is verified, your travel dates will automatically appear here.
            </p>
            <button type="button" onClick={onExploreTrips} className="btn btn-primary btn-sm">
              Explore Available Trips
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 14 }}>
            {sortedTrips.map((b) => {
              const diff = daysUntil(b.startDate);
              const isUpcoming = diff !== null && diff >= 0;
              const startObj = b.startDate ? new Date(`${b.startDate}T00:00:00`) : null;
              return (
                <div
                  key={b.id}
                  className="card"
                  style={{
                    padding: 20,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 14,
                    borderLeft: isUpcoming ? '5px solid var(--cd-forest-800)' : '5px solid #9aa89d'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div
                      style={{
                        minWidth: 74,
                        textAlign: 'center',
                        padding: '10px 12px',
                        borderRadius: 12,
                        background: isUpcoming ? 'var(--cd-forest-100)' : 'var(--cd-beige-100)',
                        color: 'var(--cd-forest-900)'
                      }}
                    >
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--cd-forest-600)' }}>
                        {startObj && !Number.isNaN(startObj.getTime()) ? startObj.toLocaleString('en-IN', { month: 'short' }) : 'TBD'}
                      </div>
                      <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.45rem', fontWeight: 700, lineHeight: 1.1 }}>
                        {startObj && !Number.isNaN(startObj.getTime()) ? startObj.getDate() : '--'}
                      </div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--cd-text-muted)' }}>
                        {startObj && !Number.isNaN(startObj.getTime()) ? startObj.getFullYear() : ''}
                      </div>
                    </div>

                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                        <StatusBadge status="Confirmed" />
                        {isUpcoming && (
                          <span className="badge badge-warning">
                            {diff === 0 ? 'Departing Today' : `In ${diff} ${diff === 1 ? 'day' : 'days'}`}
                          </span>
                        )}
                      </div>
                      <h3 style={{ fontSize: '1.14rem' }}>{b.tripTitle}</h3>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: '0.84rem', color: 'var(--cd-text-secondary)', marginTop: 3 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <MapPin size={13} color="var(--cd-forest-600)" /> {destMap[b.destinationId] || 'TripMate'}
                        </span>
                        <span>{b.startDate || 'TBD'}{b.endDate ? ` to ${b.endDate}` : ''}</span>
                      </div>
                    </div>
                  </div>

                  <button type="button" onClick={() => onViewTripDetails(b)} className="btn btn-primary btn-sm">
                    Trip Details <ArrowRight size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
