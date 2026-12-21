import { useEffect, useState } from 'react';
import { Hotel } from 'lucide-react';
import { getAccommodation, saveAccommodation } from '../../services/tripService';
import { useToast } from '../../context/ToastContext';

const EMPTY_ACC = {
  hotelName: '',
  address: '',
  roomDetails: '',
  checkInTime: '12:00 PM',
  checkOutTime: '10:00 AM',
  includedInPrice: true
};

export default function AdminAccommodations({ trips, destinations, destMap, accommodationsMap }) {
  const { addToast } = useToast();
  const [destFilter, setDestFilter] = useState('All');
  const [selectedTripId, setSelectedTripId] = useState(trips[0]?.id || '');
  const [form, setForm] = useState(EMPTY_ACC);
  const [saving, setSaving] = useState(false);

  const visibleTrips = destFilter === 'All' ? trips : trips.filter((t) => t.destinationId === destFilter);

  useEffect(() => {
    if (!selectedTripId) return;
    getAccommodation(selectedTripId).then((acc) => {
      setForm(acc || EMPTY_ACC);
    });
  }, [selectedTripId]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedTripId) return;
    setSaving(true);
    try {
      await saveAccommodation(selectedTripId, form);
      addToast('Accommodation saved & synced with Customer Dashboard!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <div className="card" style={{ padding: 24 }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <Hotel size={19} color="var(--ad-forest-600)" /> Add / Update Hotel &amp; Stay Details
        </h3>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Filter by Destination</label>
            <select className="form-control" value={destFilter} onChange={(e) => setDestFilter(e.target.value)}>
              <option value="All">All Destinations</option>
              {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Related Trip Package</label>
            <select className="form-control" value={selectedTripId} onChange={(e) => setSelectedTripId(e.target.value)}>
              <option value="">-- Select Trip Package --</option>
              {visibleTrips.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
          </div>
        </div>

        {selectedTripId && (
          <form onSubmit={handleSave}>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Hotel Name</label><input className="form-control" required value={form.hotelName} onChange={(e) => setForm({ ...form, hotelName: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Hotel Address</label><input className="form-control" required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
            </div>
            <div className="form-group"><label className="form-label">Room Details</label><textarea className="form-control" rows={2} value={form.roomDetails} onChange={(e) => setForm({ ...form, roomDetails: e.target.value })} placeholder="Twin/Triple sharing AC rooms, Wi-Fi, complimentary breakfast..." /></div>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Check-in Information</label><input className="form-control" value={form.checkInTime} onChange={(e) => setForm({ ...form, checkInTime: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Check-out Information</label><input className="form-control" value={form.checkOutTime} onChange={(e) => setForm({ ...form, checkOutTime: e.target.value })} /></div>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, fontSize: '0.9rem', fontWeight: 500 }}>
              <input type="checkbox" checked={Boolean(form.includedInPrice)} onChange={(e) => setForm({ ...form, includedInPrice: e.target.checked })} />
              Included in package price
            </label>
            <button type="submit" disabled={saving} className="btn btn-primary">{saving ? 'Saving...' : 'Save Accommodation'}</button>
          </form>
        )}
      </div>

      {/* Summary Table */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Package</th>
              <th>Destination</th>
              <th>Hotel Name</th>
              <th>Address</th>
              <th>Check-in / Out</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {trips.map((t) => {
              const acc = accommodationsMap[t.id];
              return (
                <tr key={t.id}>
                  <td><strong>{t.title}</strong></td>
                  <td>{destMap[t.destinationId] || '—'}</td>
                  <td>{acc?.hotelName || <span style={{ color: 'var(--ad-text-muted)' }}>Not set</span>}</td>
                  <td>{acc?.address || '—'}</td>
                  <td>{acc ? `${acc.checkInTime || 'TBD'} / ${acc.checkOutTime || 'TBD'}` : '—'}</td>
                  <td><button type="button" onClick={() => setSelectedTripId(t.id)} className="btn btn-outline btn-sm">Edit</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
