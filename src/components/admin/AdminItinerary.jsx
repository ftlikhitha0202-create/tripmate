import { useEffect, useState } from 'react';
import { Plus, Trash2, CalendarDays } from 'lucide-react';
import { getItinerary, saveItinerary } from '../../services/tripService';
import { useToast } from '../../context/ToastContext';

export default function AdminItinerary({ trips, destinations, destMap }) {
  const { addToast } = useToast();
  const [destFilter, setDestFilter] = useState('All');
  const [selectedTripId, setSelectedTripId] = useState(trips[0]?.id || '');
  const [days, setDays] = useState([]);
  const [dayForm, setDayForm] = useState({
    dayNumber: 1,
    title: '',
    activities: '',
    description: '',
    schedule: ''
  });
  const [saving, setSaving] = useState(false);

  const visibleTrips = destFilter === 'All' ? trips : trips.filter((t) => t.destinationId === destFilter);

  useEffect(() => {
    if (!selectedTripId) return;
    getItinerary(selectedTripId).then((rows) => {
      const list = Array.isArray(rows) ? rows : [];
      setDays(list);
      setDayForm({ dayNumber: list.length + 1, title: '', activities: '', description: '', schedule: '' });
    });
  }, [selectedTripId]);

  const handleAddDay = async (e) => {
    e.preventDefault();
    if (!selectedTripId) return;
    setSaving(true);
    try {
      const next = [
        ...days,
        {
          dayNumber: Number(dayForm.dayNumber),
          title: dayForm.title.trim(),
          activities: dayForm.activities.trim(),
          description: dayForm.description.trim(),
          schedule: dayForm.schedule.trim()
        }
      ].sort((a, b) => Number(a.dayNumber) - Number(b.dayNumber));
      await saveItinerary(selectedTripId, next);
      setDays(next);
      setDayForm({ dayNumber: next.length + 1, title: '', activities: '', description: '', schedule: '' });
      addToast('Itinerary day saved!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveDay = async (idx) => {
    const next = days.filter((_, i) => i !== idx);
    try {
      await saveItinerary(selectedTripId, next);
      setDays(next);
      addToast('Day removed from itinerary.', 'info');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div className="card" style={{ padding: 24, display: 'grid', gap: 20 }}>
      <div>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <CalendarDays size={19} color="var(--ad-forest-600)" /> Manage Day-Wise Itinerary
        </h3>
        <p style={{ fontSize: '0.86rem', color: 'var(--ad-text-muted)' }}>
          Build structured daily travel schedules visible in Destination Details &amp; Confirmed Trips.
        </p>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Destination</label>
          <select className="form-control" value={destFilter} onChange={(e) => setDestFilter(e.target.value)}>
            <option value="All">All Destinations</option>
            {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Trip Package</label>
          <select className="form-control" value={selectedTripId} onChange={(e) => setSelectedTripId(e.target.value)}>
            <option value="">-- Choose Trip Package --</option>
            {visibleTrips.map((t) => <option key={t.id} value={t.id}>{t.title} ({destMap[t.destinationId] || 'Trip'})</option>)}
          </select>
        </div>
      </div>

      {selectedTripId && (
        <>
          <form onSubmit={handleAddDay} className="ad-info-box">
            <div className="form-row">
              <div className="form-group"><label className="form-label">Day Number</label><input type="number" min={1} className="form-control" required value={dayForm.dayNumber} onChange={(e) => setDayForm({ ...dayForm, dayNumber: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Day Title</label><input className="form-control" required value={dayForm.title} onChange={(e) => setDayForm({ ...dayForm, title: e.target.value })} placeholder="e.g. Arrival & Sunset Beach Walk" /></div>
              <div className="form-group"><label className="form-label">Travel Schedule (Timings)</label><input className="form-control" value={dayForm.schedule} onChange={(e) => setDayForm({ ...dayForm, schedule: e.target.value })} placeholder="e.g. 08:00 AM – 09:00 PM" /></div>
            </div>
            <div className="form-group"><label className="form-label">Activities</label><textarea className="form-control" rows={2} required value={dayForm.activities} onChange={(e) => setDayForm({ ...dayForm, activities: e.target.value })} placeholder="Sightseeing, water sports, heritage walk..." /></div>
            <div className="form-group"><label className="form-label">Description / Notes (Optional)</label><textarea className="form-control" rows={2} value={dayForm.description} onChange={(e) => setDayForm({ ...dayForm, description: e.target.value })} placeholder="Extra tips, meal inclusions, or meetup details..." /></div>
            <button type="submit" disabled={saving} className="btn btn-primary btn-sm"><Plus size={14} /> {saving ? 'Saving...' : 'Add Day to Itinerary'}</button>
          </form>

          <div style={{ display: 'grid', gap: 12 }}>
            {days.length === 0 ? (
              <div className="ad-empty" style={{ padding: 28 }}>No itinerary days added for this package yet.</div>
            ) : (
              days.map((d, idx) => (
                <div key={idx} className="ad-forest-box" style={{ display: 'flex', justifyContent: 'space-between', gap: 14, borderLeft: '4px solid var(--ad-forest-800)' }}>
                  <div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <strong style={{ color: 'var(--ad-forest-900)', fontSize: '0.98rem' }}>Day {d.dayNumber}: {d.title}</strong>
                      {d.schedule && <span className="badge badge-sage">{d.schedule}</span>}
                    </div>
                    <p style={{ fontSize: '0.88rem', color: 'var(--ad-text-secondary)', marginTop: 5 }}>{d.activities}</p>
                    {d.description && <p style={{ fontSize: '0.82rem', color: 'var(--ad-text-muted)', marginTop: 3 }}>{d.description}</p>}
                  </div>
                  <button type="button" onClick={() => handleRemoveDay(idx)} className="btn btn-danger btn-sm" style={{ alignSelf: 'start' }} title="Remove day">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
