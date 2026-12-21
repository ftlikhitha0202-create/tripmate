import { useEffect, useState } from 'react';
import { Bus, Car } from 'lucide-react';
import { updateTrip } from '../../services/tripService';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../common/StatusBadge';

export default function AdminTransport({ trips, destMap }) {
  const { addToast } = useToast();
  const [selectedTripId, setSelectedTripId] = useState(trips[0]?.id || '');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    busEnabled: true, busAcType: 'AC Sleeper', busVehicleDetails: '', busPickup: '', busTime: '08:00 PM', busPrice: 1200, busSeats: 15,
    carEnabled: true, carVehicleType: 'AC SUV / Innova', carCapacity: 6, carPickup: '', carTime: '06:00 AM', carPrice: 2400, carSeats: 4
  });

  const activeTrip = trips.find((t) => t.id === selectedTripId);

  useEffect(() => {
    if (!activeTrip) return;
    const bus = activeTrip.transportOptions?.bus || {};
    const car = activeTrip.transportOptions?.car || {};
    setForm({
      busEnabled: Boolean(bus.enabled),
      busAcType: bus.acType || 'AC Sleeper',
      busVehicleDetails: bus.vehicleDetails || '',
      busPickup: bus.pickupLocation || activeTrip.pickupLocation || '',
      busTime: bus.departureTime || '08:00 PM',
      busPrice: Number(bus.price || 0),
      busSeats: Number(bus.availableSeats || 0),
      carEnabled: Boolean(car.enabled),
      carVehicleType: car.vehicleType || 'AC SUV / Innova',
      carCapacity: Number(car.seatingCapacity || 6),
      carPickup: car.pickupLocation || activeTrip.pickupLocation || '',
      carTime: car.departureTime || '06:00 AM',
      carPrice: Number(car.price || 0),
      carSeats: Number(car.availableSeats || 0)
    });
  }, [activeTrip]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedTripId) return;
    setSaving(true);
    try {
      await updateTrip(selectedTripId, {
        transportOptions: {
          bus: {
            enabled: form.busEnabled,
            acType: form.busAcType,
            vehicleDetails: form.busVehicleDetails,
            pickupLocation: form.busPickup,
            departureTime: form.busTime,
            price: Number(form.busPrice),
            availableSeats: Number(form.busSeats)
          },
          car: {
            enabled: form.carEnabled,
            vehicleType: form.carVehicleType,
            seatingCapacity: Number(form.carCapacity),
            pickupLocation: form.carPickup,
            departureTime: form.carTime,
            price: Number(form.carPrice),
            availableSeats: Number(form.carSeats)
          }
        }
      });
      addToast('Transport settings updated & synced with Customer Dashboard!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      {/* Overview Table */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Package</th>
              <th>Destination</th>
              <th>Bus Status / Fare</th>
              <th>Car Status / Fare</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {trips.map((t) => {
              const bus = t.transportOptions?.bus;
              const car = t.transportOptions?.car;
              return (
                <tr key={t.id} style={{ background: t.id === selectedTripId ? 'var(--ad-forest-50)' : undefined }}>
                  <td><strong>{t.title}</strong></td>
                  <td>{destMap[t.destinationId] || '—'}</td>
                  <td>
                    {bus?.enabled ? (
                      <span><StatusBadge status="Confirmed" /> ₹{Number(bus.price || 0).toLocaleString('en-IN')} ({bus.availableSeats ?? 0} seats)</span>
                    ) : <span style={{ color: 'var(--ad-text-muted)' }}>Disabled</span>}
                  </td>
                  <td>
                    {car?.enabled ? (
                      <span><StatusBadge status="Confirmed" /> ₹{Number(car.price || 0).toLocaleString('en-IN')} ({car.availableSeats ?? 0} seats)</span>
                    ) : <span style={{ color: 'var(--ad-text-muted)' }}>Disabled</span>}
                  </td>
                  <td>
                    <button type="button" onClick={() => setSelectedTripId(t.id)} className="btn btn-outline btn-sm">
                      Configure
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Editor */}
      <div className="card" style={{ padding: 24 }}>
        <div className="form-group" style={{ maxWidth: 420 }}>
          <label className="form-label">Select Trip Package to Configure</label>
          <select className="form-control" value={selectedTripId} onChange={(e) => setSelectedTripId(e.target.value)}>
            <option value="">-- Choose Package --</option>
            {trips.map((t) => <option key={t.id} value={t.id}>{t.title} ({destMap[t.destinationId] || 'Trip'})</option>)}
          </select>
        </div>

        {activeTrip && (
          <form onSubmit={handleSave} style={{ display: 'grid', gap: 18 }}>
            <div className="ad-forest-box">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 12, color: 'var(--ad-forest-900)' }}>
                <input type="checkbox" checked={form.busEnabled} onChange={(e) => setForm({ ...form, busEnabled: e.target.checked })} />
                <Bus size={17} /> Enable Bus Transportation
              </label>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Bus Type / AC</label><input className="form-control" value={form.busAcType} onChange={(e) => setForm({ ...form, busAcType: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Vehicle Details</label><input className="form-control" value={form.busVehicleDetails} onChange={(e) => setForm({ ...form, busVehicleDetails: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Pickup Location</label><input className="form-control" value={form.busPickup} onChange={(e) => setForm({ ...form, busPickup: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Departure Time</label><input className="form-control" value={form.busTime} onChange={(e) => setForm({ ...form, busTime: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Price / Person (₹)</label><input type="number" min={0} className="form-control" value={form.busPrice} onChange={(e) => setForm({ ...form, busPrice: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Passenger Capacity / Seats</label><input type="number" min={0} className="form-control" value={form.busSeats} onChange={(e) => setForm({ ...form, busSeats: e.target.value })} /></div>
              </div>
            </div>

            <div className="ad-info-box">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 12, color: 'var(--ad-forest-900)' }}>
                <input type="checkbox" checked={form.carEnabled} onChange={(e) => setForm({ ...form, carEnabled: e.target.checked })} />
                <Car size={17} /> Enable Car Transportation
              </label>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Vehicle Type</label><input className="form-control" value={form.carVehicleType} onChange={(e) => setForm({ ...form, carVehicleType: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Seating Capacity</label><input type="number" min={1} className="form-control" value={form.carCapacity} onChange={(e) => setForm({ ...form, carCapacity: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Pickup Location</label><input className="form-control" value={form.carPickup} onChange={(e) => setForm({ ...form, carPickup: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Departure Time</label><input className="form-control" value={form.carTime} onChange={(e) => setForm({ ...form, carTime: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Price / Person (₹)</label><input type="number" min={0} className="form-control" value={form.carPrice} onChange={(e) => setForm({ ...form, carPrice: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Available Seats</label><input type="number" min={0} className="form-control" value={form.carSeats} onChange={(e) => setForm({ ...form, carSeats: e.target.value })} /></div>
              </div>
            </div>

            <button type="submit" disabled={saving} className="btn btn-primary" style={{ justifySelf: 'start' }}>
              {saving ? 'Saving...' : 'Save Transport Details'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
