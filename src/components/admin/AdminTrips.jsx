import { useMemo, useState } from 'react';
import { Plus, Edit3, Trash2, Search } from 'lucide-react';
import { createTrip, updateTrip, deleteTrip } from '../../services/tripService';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../common/StatusBadge';
import Modal from '../common/Modal';

const EMPTY_TRIP = {
  destinationId: '',
  title: '',
  days: 3,
  nights: 2,
  basePrice: 5499,
  startDate: '',
  endDate: '',
  totalSeats: 20,
  availableSeats: 20,
  pickupLocation: '',
  dropLocation: '',
  description: '',
  busEnabled: true,
  busPrice: 1200,
  busSeats: 15,
  carEnabled: true,
  carPrice: 2400,
  carSeats: 5,
  status: 'Booking Open'
};

function parseDaysNights(duration = '') {
  const d = String(duration).match(/(\d+)\s*Day/i);
  const n = String(duration).match(/(\d+)\s*Night/i);
  return { days: d ? Number(d[1]) : 3, nights: n ? Number(n[1]) : 2 };
}

export default function AdminTrips({ trips, destinations, destMap }) {
  const { addToast } = useToast();
  const [form, setForm] = useState(EMPTY_TRIP);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [destFilter, setDestFilter] = useState('All');

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_TRIP);
  const [updating, setUpdating] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trips.filter((t) => {
      const matchQ = !q || (t.title || '').toLowerCase().includes(q) || (destMap[t.destinationId] || '').toLowerCase().includes(q);
      const matchD = destFilter === 'All' || t.destinationId === destFilter;
      return matchQ && matchD;
    });
  }, [trips, destMap, search, destFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.destinationId) return addToast('Please select a destination.', 'error');
    setSaving(true);
    try {
      const duration = `${form.days} ${Number(form.days) === 1 ? 'Day' : 'Days'} / ${form.nights} ${Number(form.nights) === 1 ? 'Night' : 'Nights'}`;
      await createTrip({
        destinationId: form.destinationId,
        title: form.title.trim(),
        description: form.description.trim(),
        startDate: form.startDate,
        endDate: form.endDate,
        duration,
        basePrice: Number(form.basePrice),
        totalSeats: Number(form.totalSeats),
        pickupLocation: form.pickupLocation.trim(),
        dropLocation: (form.dropLocation || form.pickupLocation).trim(),
        status: form.status,
        transportOptions: {
          bus: { enabled: form.busEnabled, acType: 'AC Sleeper / Coach', price: Number(form.busPrice), availableSeats: Number(form.busSeats) },
          car: { enabled: form.carEnabled, vehicleType: 'AC SUV / Innova', price: Number(form.carPrice), availableSeats: Number(form.carSeats) }
        }
      });
      addToast('Trip package created and synced with Customer Dashboard!', 'success');
      setForm(EMPTY_TRIP);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (t) => {
    const dn = parseDaysNights(t.duration);
    setEditing(t);
    setEditForm({
      destinationId: t.destinationId || '',
      title: t.title || '',
      days: dn.days,
      nights: dn.nights,
      basePrice: t.basePrice || 0,
      startDate: t.startDate || '',
      endDate: t.endDate || '',
      totalSeats: t.totalSeats || 0,
      availableSeats: t.availableSeats || 0,
      pickupLocation: t.pickupLocation || '',
      dropLocation: t.dropLocation || '',
      description: t.description || '',
      busEnabled: Boolean(t.transportOptions?.bus?.enabled),
      busPrice: Number(t.transportOptions?.bus?.price || 0),
      busSeats: Number(t.transportOptions?.bus?.availableSeats || 0),
      carEnabled: Boolean(t.transportOptions?.car?.enabled),
      carPrice: Number(t.transportOptions?.car?.price || 0),
      carSeats: Number(t.transportOptions?.car?.availableSeats || 0),
      status: t.status || 'Booking Open'
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setUpdating(true);
    try {
      const duration = `${editForm.days} ${Number(editForm.days) === 1 ? 'Day' : 'Days'} / ${editForm.nights} ${Number(editForm.nights) === 1 ? 'Night' : 'Nights'}`;
      await updateTrip(editing.id, {
        destinationId: editForm.destinationId,
        title: editForm.title.trim(),
        duration,
        basePrice: Number(editForm.basePrice),
        startDate: editForm.startDate,
        endDate: editForm.endDate,
        totalSeats: Number(editForm.totalSeats),
        availableSeats: Number(editForm.availableSeats),
        pickupLocation: editForm.pickupLocation.trim(),
        dropLocation: (editForm.dropLocation || editForm.pickupLocation).trim(),
        description: editForm.description.trim(),
        status: editForm.status,
        transportOptions: {
          bus: { ...(editing.transportOptions?.bus || {}), enabled: editForm.busEnabled, price: Number(editForm.busPrice), availableSeats: Number(editForm.busSeats) },
          car: { ...(editing.transportOptions?.car || {}), enabled: editForm.carEnabled, price: Number(editForm.carPrice), availableSeats: Number(editForm.carSeats) }
        }
      });
      addToast('Trip package updated!', 'success');
      setEditing(null);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (t) => {
    if (!window.confirm(`Delete package "${t.title}"?`)) return;
    try {
      await deleteTrip(t.id);
      addToast('Trip package deleted.', 'info');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <form onSubmit={handleCreate} className="card" style={{ padding: 24 }}>
        <h3 style={{ marginBottom: 14 }}>Create Trip Package</h3>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Destination</label>
            <select className="form-control" required value={form.destinationId} onChange={(e) => setForm({ ...form, destinationId: e.target.value })}>
              <option value="">-- Select Destination --</option>
              {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">Package Name</label><input className="form-control" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Goa Coastal Weekend" /></div>
          <div className="form-group"><label className="form-label">Number of Days</label><input type="number" min={1} className="form-control" required value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Number of Nights</label><input type="number" min={0} className="form-control" required value={form.nights} onChange={(e) => setForm({ ...form, nights: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Price Per Person (₹)</label><input type="number" min={0} className="form-control" required value={form.basePrice} onChange={(e) => setForm({ ...form, basePrice: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Group Capacity (Seats)</label><input type="number" min={1} className="form-control" required value={form.totalSeats} onChange={(e) => setForm({ ...form, totalSeats: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Start Date</label><input type="date" className="form-control" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">End Date</label><input type="date" className="form-control" required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Pickup Location</label><input className="form-control" required value={form.pickupLocation} onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Drop Location</label><input className="form-control" value={form.dropLocation} onChange={(e) => setForm({ ...form, dropLocation: e.target.value })} placeholder="Same as pickup if blank" /></div>
        </div>
        <div className="ad-info-box" style={{ marginBottom: 14 }}>
          <strong style={{ display: 'block', marginBottom: 10, fontSize: '0.88rem' }}>Transport Options</strong>
          <div className="form-row">
            <div className="form-group" style={{ marginBottom: 6 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.86rem' }}>
                <input type="checkbox" checked={form.busEnabled} onChange={(e) => setForm({ ...form, busEnabled: e.target.checked })} /> Bus Available
              </label>
              {form.busEnabled && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <input type="number" min={0} className="form-control" placeholder="Bus ₹" value={form.busPrice} onChange={(e) => setForm({ ...form, busPrice: e.target.value })} />
                  <input type="number" min={0} className="form-control" placeholder="Seats" value={form.busSeats} onChange={(e) => setForm({ ...form, busSeats: e.target.value })} />
                </div>
              )}
            </div>
            <div className="form-group" style={{ marginBottom: 6 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.86rem' }}>
                <input type="checkbox" checked={form.carEnabled} onChange={(e) => setForm({ ...form, carEnabled: e.target.checked })} /> Car Available
              </label>
              {form.carEnabled && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <input type="number" min={0} className="form-control" placeholder="Car ₹" value={form.carPrice} onChange={(e) => setForm({ ...form, carPrice: e.target.value })} />
                  <input type="number" min={0} className="form-control" placeholder="Seats" value={form.carSeats} onChange={(e) => setForm({ ...form, carSeats: e.target.value })} />
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="form-group"><label className="form-label">Description</label><textarea className="form-control" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        <button type="submit" disabled={saving} className="btn btn-primary"><Plus size={16} /> {saving ? 'Creating...' : 'Create Trip Package'}</button>
      </form>

      {/* Filter Bar */}
      <div className="ad-filter-bar" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={15} color="var(--ad-text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input className="form-control" style={{ paddingLeft: 36 }} placeholder="Search packages..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="form-control" style={{ width: 'auto', minWidth: 180 }} value={destFilter} onChange={(e) => setDestFilter(e.target.value)}>
          <option value="All">All Destinations</option>
          {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <span className="badge badge-sage">{filtered.length} packages</span>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Package</th>
              <th>Destination</th>
              <th>Duration</th>
              <th>Travel Dates</th>
              <th>Price / Person</th>
              <th>Seats</th>
              <th>Transport</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={9} style={{ textAlign: 'center', padding: 30, color: 'var(--ad-text-muted)' }}>No trip packages found.</td></tr>
            ) : (
              filtered.map((t) => (
                <tr key={t.id}>
                  <td><strong>{t.title}</strong></td>
                  <td>{destMap[t.destinationId] || '—'}</td>
                  <td>{t.duration}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{t.startDate || 'TBD'} → {t.endDate || 'TBD'}</td>
                  <td>₹{Number(t.basePrice || 0).toLocaleString('en-IN')}</td>
                  <td>{t.availableSeats} / {t.totalSeats}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {t.transportOptions?.bus?.enabled && <span className="badge badge-sage">Bus</span>}
                      {t.transportOptions?.car?.enabled && <span className="badge badge-sage">Car</span>}
                    </div>
                  </td>
                  <td><StatusBadge status={t.computedStatus || t.status} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button type="button" onClick={() => openEdit(t)} className="btn btn-ghost btn-sm" title="Edit"><Edit3 size={13} /></button>
                      <button
                        type="button"
                        onClick={async () => {
                          await updateTrip(t.id, { status: t.status === 'Paused' ? 'Booking Open' : 'Paused' });
                          addToast('Package availability updated.', 'info');
                        }}
                        className="btn btn-outline btn-sm"
                      >
                        {t.status === 'Paused' ? 'Resume' : 'Pause'}
                      </button>
                      <button type="button" onClick={() => handleDelete(t)} className="btn btn-danger btn-sm" title="Delete"><Trash2 size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Modal */}
      <Modal isOpen={Boolean(editing)} onClose={() => setEditing(null)} title={`Edit Package — ${editing?.title || ''}`}>
        {editing && (
          <form onSubmit={handleUpdate}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Destination</label>
                <select className="form-control" required value={editForm.destinationId} onChange={(e) => setEditForm({ ...editForm, destinationId: e.target.value })}>
                  {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label">Package Name</label><input className="form-control" required value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Days</label><input type="number" min={1} className="form-control" value={editForm.days} onChange={(e) => setEditForm({ ...editForm, days: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Nights</label><input type="number" min={0} className="form-control" value={editForm.nights} onChange={(e) => setEditForm({ ...editForm, nights: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Price / Person (₹)</label><input type="number" min={0} className="form-control" value={editForm.basePrice} onChange={(e) => setEditForm({ ...editForm, basePrice: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Status</label>
                <select className="form-control" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                  <option value="Booking Open">Booking Open</option>
                  <option value="Paused">Paused</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
              <div className="form-group"><label className="form-label">Total Capacity</label><input type="number" min={1} className="form-control" value={editForm.totalSeats} onChange={(e) => setEditForm({ ...editForm, totalSeats: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Available Seats</label><input type="number" min={0} className="form-control" value={editForm.availableSeats} onChange={(e) => setEditForm({ ...editForm, availableSeats: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Start Date</label><input type="date" className="form-control" value={editForm.startDate} onChange={(e) => setEditForm({ ...editForm, startDate: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">End Date</label><input type="date" className="form-control" value={editForm.endDate} onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })} /></div>
            </div>
            <div className="form-group"><label className="form-label">Pickup Location</label><input className="form-control" value={editForm.pickupLocation} onChange={(e) => setEditForm({ ...editForm, pickupLocation: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="form-control" rows={2} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></div>
            <button type="submit" disabled={updating} className="btn btn-primary" style={{ width: '100%' }}>
              {updating ? 'Saving...' : 'Save Package Changes'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
