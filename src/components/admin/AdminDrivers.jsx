import { useMemo, useState } from 'react';
import {
  Car, Bus, Plus, Edit3, Trash2, MapPin, Navigation, UserCheck,
  CheckCircle2, AlertTriangle, Phone, Calendar, Clock
} from 'lucide-react';
import {
  createDriver, updateDriver, deleteDriver,
  createVehicle, updateVehicle, deleteVehicle,
  createPickupLocation, deletePickupLocation,
  upsertDriverAssignment, updateAssignmentStage, removeDriverAssignment
} from '../../services/driverService';
import { buildGoogleMapsDirectionsUrl, buildTelUrl } from '../../utils/travelLinks';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../common/StatusBadge';
import Modal from '../common/Modal';

const EMPTY_DRIVER = { name: '', phone: '', transportType: 'car', licenseNumber: '', status: 'Active', notes: '' };
const EMPTY_VEHICLE = {
  driverId: '',
  transportType: 'car',
  carModel: '',
  carRegNumber: '',
  busOperator: '',
  busNumber: '',
  busType: 'AC Sleeper',
  seatingCapacity: 6,
  status: 'Active'
};
const EMPTY_PICKUP = { destinationId: '', tripId: '', transportType: 'car', label: '', address: '', city: '', landmark: '' };

export default function AdminDrivers({
  drivers,
  vehicles,
  pickupLocations,
  assignments,
  bookings,
  payments,
  trips,
  destinations,
  destMap,
  tableMissing
}) {
  const { addToast } = useToast();
  const [subTab, setSubTab] = useState('assign');

  // Driver form + edit modal
  const [driverForm, setDriverForm] = useState(EMPTY_DRIVER);
  const [savingDriver, setSavingDriver] = useState(false);
  const [editingDriver, setEditingDriver] = useState(null);
  const [editDriverForm, setEditDriverForm] = useState(EMPTY_DRIVER);

  // Vehicle form + edit modal
  const [vehicleForm, setVehicleForm] = useState(EMPTY_VEHICLE);
  const [savingVehicle, setSavingVehicle] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [editVehicleForm, setEditVehicleForm] = useState(EMPTY_VEHICLE);

  // Pickup location form
  const [pickupForm, setPickupForm] = useState(EMPTY_PICKUP);
  const [savingPickup, setSavingPickup] = useState(false);

  // Assignment modal
  const [assignTarget, setAssignTarget] = useState(null);
  const [assignForm, setAssignForm] = useState({
    driverId: '',
    vehicleId: '',
    pickupLocationId: '',
    pickupLocation: '',
    pickupLandmark: '',
    pickupDate: '',
    pickupTime: '',
    travelStage: 'Driver Assigned',
    notes: ''
  });
  const [savingAssign, setSavingAssign] = useState(false);

  // Strictly confirmed trips (Approved/Confirmed AND Payment Verified)
  const verifiedBookingIds = useMemo(
    () => new Set(payments.filter((p) => p.status === 'Verified').map((p) => p.bookingId)),
    [payments]
  );

  // Expand multi-trip bookings so EACH selected trip can receive its own driver & pickup point!
  const assignableTripSlots = useMemo(() => {
    const slots = [];
    bookings
      .filter((b) => ['Confirmed', 'Completed'].includes(b.status) && verifiedBookingIds.has(b.id))
      .forEach((b) => {
        if (Array.isArray(b.selectedTrips) && b.selectedTrips.length > 0) {
          b.selectedTrips.forEach((st) => {
            const existing = assignments.find((a) => a.bookingId === b.id && a.tripId === st.tripId);
            slots.push({
              key: `${b.id}-${st.tripId}`,
              booking: b,
              tripId: st.tripId,
              tripTitle: st.tripTitle || b.tripTitle,
              destinationName: st.destinationName || destMap[st.destinationId] || '—',
              transportType: st.transportType === 'bus' ? 'bus' : 'car',
              travelDate: st.travelDate || b.startDate || '',
              numTravellers: Number(st.numTravellers || b.numTravellers || 1),
              assignment: existing || null
            });
          });
        } else {
          const existing = assignments.find((a) => a.bookingId === b.id && (a.tripId === b.tripId || !a.tripId));
          slots.push({
            key: `${b.id}-${b.tripId || 'single'}`,
            booking: b,
            tripId: b.tripId,
            tripTitle: b.tripTitle,
            destinationName: destMap[b.destinationId] || '—',
            transportType: b.transportType === 'bus' ? 'bus' : 'car',
            travelDate: b.startDate || '',
            numTravellers: Number(b.numTravellers || 1),
            assignment: existing || null
          });
        }
      });
    return slots;
  }, [bookings, verifiedBookingIds, assignments, destMap]);

  const openAssignModal = (slot) => {
    const a = slot.assignment;
    setAssignTarget(slot);
    const matchingDriver = a?.driverId || drivers.find((d) => d.transportType === slot.transportType && d.status === 'Active')?.id || '';
    const matchingVehicle = a?.vehicleId || vehicles.find((v) => v.driverId === matchingDriver)?.id || '';
    setAssignForm({
      driverId: matchingDriver,
      vehicleId: matchingVehicle,
      pickupLocationId: a?.pickupLocationId || '',
      pickupLocation: a?.pickupLocation || '',
      pickupLandmark: a?.pickupLandmark || '',
      pickupDate: a?.pickupDate || slot.travelDate || '',
      pickupTime: a?.pickupTime || '',
      travelStage: a?.travelStage || 'Driver Assigned',
      notes: a?.notes || ''
    });
  };

  const handleCreateDriver = async (e) => {
    e.preventDefault();
    setSavingDriver(true);
    try {
      await createDriver(driverForm);
      addToast(`${driverForm.transportType.toUpperCase()} driver added!`, 'success');
      setDriverForm({ ...EMPTY_DRIVER, transportType: driverForm.transportType });
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingDriver(false);
    }
  };

  const handleUpdateDriver = async (e) => {
    e.preventDefault();
    if (!editingDriver) return;
    try {
      await updateDriver(editingDriver.id, editDriverForm);
      addToast('Driver details updated!', 'success');
      setEditingDriver(null);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleCreateVehicle = async (e) => {
    e.preventDefault();
    setSavingVehicle(true);
    try {
      await createVehicle(vehicleForm);
      addToast('Vehicle saved!', 'success');
      setVehicleForm({ ...EMPTY_VEHICLE, transportType: vehicleForm.transportType });
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingVehicle(false);
    }
  };

  const handleUpdateVehicle = async (e) => {
    e.preventDefault();
    if (!editingVehicle) return;
    try {
      await updateVehicle(editingVehicle.id, editVehicleForm);
      addToast('Vehicle updated!', 'success');
      setEditingVehicle(null);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleCreatePickup = async (e) => {
    e.preventDefault();
    setSavingPickup(true);
    try {
      await createPickupLocation(pickupForm);
      addToast('Pickup / boarding location saved!', 'success');
      setPickupForm({ ...EMPTY_PICKUP, transportType: pickupForm.transportType });
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingPickup(false);
    }
  };

  const handleSaveAssignment = async (e) => {
    e.preventDefault();
    if (!assignTarget) return;
    const driver = drivers.find((d) => d.id === assignForm.driverId);
    if (!driver) return addToast('Please select a driver.', 'error');
    setSavingAssign(true);
    try {
      await upsertDriverAssignment({
        booking: assignTarget.booking,
        tripId: assignTarget.tripId,
        tripTitle: assignTarget.tripTitle,
        driver,
        vehicleId: assignForm.vehicleId || null,
        pickupLocationId: assignForm.pickupLocationId || null,
        transportType: assignTarget.transportType,
        pickupLocation: assignForm.pickupLocation,
        pickupLandmark: assignForm.pickupLandmark,
        pickupDate: assignForm.pickupDate,
        pickupTime: assignForm.pickupTime,
        travelStage: assignForm.travelStage,
        notes: assignForm.notes
      });
      addToast(`Assigned ${driver.name} to ${assignTarget.tripTitle}! Customer notified.`, 'success');
      setAssignTarget(null);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingAssign(false);
    }
  };

  const matchingDrivers = assignTarget
    ? drivers.filter((d) => d.transportType === assignTarget.transportType)
    : drivers;
  const matchingVehicles = assignTarget
    ? vehicles.filter((v) => v.transportType === assignTarget.transportType)
    : vehicles;
  const matchingPickups = assignTarget
    ? pickupLocations.filter((p) => p.transportType === assignTarget.transportType)
    : pickupLocations;

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {tableMissing && (
        <div className="ad-notice">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Database Setup Required:</strong> Run <code>supabase/driver_travel_migration.sql</code> in your Supabase SQL Editor to create the <code>drivers</code>, <code>vehicles</code>, <code>pickup_locations</code>, and <code>driver_assignments</code> tables with strict Admin-only write RLS.
          </div>
        </div>
      )}

      {/* Sub Tabs */}
      <div className="ad-tabs-wrap">
        <button type="button" onClick={() => setSubTab('assign')} className={`ad-tab-btn ${subTab === 'assign' ? 'active' : ''}`}>
          <UserCheck size={15} /> Assign Drivers ({assignableTripSlots.length})
        </button>
        <button type="button" onClick={() => setSubTab('active')} className={`ad-tab-btn ${subTab === 'active' ? 'active' : ''}`}>
          <CheckCircle2 size={15} /> Active Assignments ({assignments.length})
        </button>
        <button type="button" onClick={() => setSubTab('fleet')} className={`ad-tab-btn ${subTab === 'fleet' ? 'active' : ''}`}>
          <Car size={15} /> Drivers &amp; Vehicles ({drivers.length})
        </button>
        <button type="button" onClick={() => setSubTab('pickups')} className={`ad-tab-btn ${subTab === 'pickups' ? 'active' : ''}`}>
          <MapPin size={15} /> Pickup Points ({pickupLocations.length})
        </button>
      </div>

      {/* 1. ASSIGN DRIVERS TO CONFIRMED TRIPS */}
      {subTab === 'assign' && (
        <div style={{ display: 'grid', gap: 14 }}>
          <div className="ad-info-box" style={{ fontSize: '0.86rem', color: 'var(--ad-text-secondary)' }}>
            Only <strong>Confirmed Trips</strong> (Admin approved + Payment verified) appear here. Multi-trip bookings are listed separately so every trip receives its own assigned Car or Bus driver and pickup address.
          </div>
          {assignableTripSlots.length === 0 ? (
            <div className="ad-empty">
              <UserCheck size={26} />
              <strong>No Confirmed Trips Ready for Assignment</strong>
              <span style={{ fontSize: '0.86rem' }}>Verify a customer&apos;s payment inside Payment Verification to unlock driver assignment.</span>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Booking ID</th>
                    <th>Customer</th>
                    <th>Destination / Trip</th>
                    <th>Mode</th>
                    <th>Travel Date</th>
                    <th>Assigned Driver</th>
                    <th>Stage</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {assignableTripSlots.map((slot) => (
                    <tr key={slot.key}>
                      <td><strong>{slot.booking.bookingCode}</strong></td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{slot.booking.customerName}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--ad-text-muted)' }}>{slot.numTravellers} traveller(s)</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{slot.tripTitle}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--ad-text-muted)' }}>{slot.destinationName}</div>
                      </td>
                      <td>
                        <span className="badge badge-sage" style={{ textTransform: 'capitalize' }}>
                          {slot.transportType === 'bus' ? <Bus size={12} /> : <Car size={12} />} {slot.transportType}
                        </span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>{slot.travelDate || 'TBD'}</td>
                      <td>
                        {slot.assignment?.driver ? (
                          <div>
                            <strong>{slot.assignment.driver.name}</strong>
                            <div style={{ fontSize: '0.76rem', color: 'var(--ad-text-muted)' }}>{slot.assignment.driver.phone}</div>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--ad-text-muted)' }}>Not Assigned</span>
                        )}
                      </td>
                      <td>
                        <StatusBadge status={slot.assignment ? slot.assignment.travelStage : 'Trip Confirmed'} />
                      </td>
                      <td>
                        <button type="button" onClick={() => openAssignModal(slot)} className="btn btn-primary btn-sm">
                          {slot.assignment ? 'Change / Edit' : 'Assign Driver'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 2. ACTIVE ASSIGNMENTS */}
      {subTab === 'active' && (
        assignments.length === 0 ? (
          <div className="ad-empty">
            <Car size={26} />
            <strong>No Driver Assignments Yet</strong>
            <span style={{ fontSize: '0.86rem' }}>Assign drivers to confirmed trips from the Assign Drivers tab.</span>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 14 }}>
            {assignments.map((a) => {
              const booking = bookings.find((b) => b.id === a.bookingId);
              const mapsUrl = buildGoogleMapsDirectionsUrl(a.pickupLocation || a.pickupRef?.address, a.pickupLandmark || a.pickupRef?.landmark);
              const telUrl = buildTelUrl(a.driver?.phone);
              return (
                <div key={a.id} className="card" style={{ padding: 20, display: 'grid', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center', marginBottom: 4 }}>
                        <strong>{booking?.bookingCode || 'Booking'}</strong>
                        <span className="badge badge-sage" style={{ textTransform: 'capitalize' }}>
                          {a.transportType === 'bus' ? <Bus size={12} /> : <Car size={12} />} {a.transportType}
                        </span>
                        <StatusBadge status={a.travelStage === 'Trip Completed' ? 'Completed' : a.travelStage === 'Ready to Travel' ? 'Confirmed' : 'Ongoing'} />
                      </div>
                      <h4 style={{ fontSize: '1.08rem' }}>{booking?.customerName || 'Customer'} — {booking?.tripTitle || 'Trip'}</h4>
                    </div>
                    <select
                      className="form-control"
                      style={{ width: 190 }}
                      value={a.travelStage}
                      onChange={async (e) => {
                        try {
                          await updateAssignmentStage(a, e.target.value);
                          addToast(`Updated stage to "${e.target.value}". Customer notified.`, 'success');
                        } catch (err) {
                          addToast(err.message, 'error');
                        }
                      }}
                    >
                      <option value="Driver Assigned">Driver Assigned</option>
                      <option value="Ready to Travel">Ready to Travel</option>
                      <option value="Trip Completed">Trip Completed</option>
                    </select>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10, fontSize: '0.86rem' }}>
                    <div className="ad-info-box">
                      <strong>Driver:</strong> {a.driver?.name || '—'}
                      <div style={{ color: 'var(--ad-text-muted)' }}>{a.driver?.phone || '—'}</div>
                    </div>
                    <div className="ad-info-box">
                      <strong>Vehicle:</strong>{' '}
                      {a.transportType === 'car'
                        ? `${a.vehicle?.carModel || '—'} (${a.vehicle?.carRegNumber || '—'})`
                        : `${a.vehicle?.busOperator || '—'} · ${a.vehicle?.busNumber || '—'} (${a.vehicle?.busType || '—'})`}
                    </div>
                    <div className="ad-info-box">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <MapPin size={13} color="var(--ad-forest-600)" />
                        <strong>{a.pickupLocation || a.pickupRef?.address || 'Not set'}</strong>
                      </div>
                      <div style={{ color: 'var(--ad-text-muted)', display: 'flex', gap: 10, marginTop: 2 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><Calendar size={12} /> {a.pickupDate || 'TBD'}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><Clock size={12} /> {a.pickupTime || 'TBD'}</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {telUrl && <a href={telUrl} className="btn btn-outline btn-sm"><Phone size={13} /> Call Driver</a>}
                    {mapsUrl && (
                      <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                        <Navigation size={13} /> Check Pickup Pin
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm('Remove this driver assignment?')) return;
                        try {
                          await removeDriverAssignment(a);
                          addToast('Driver assignment removed.', 'info');
                        } catch (err) {
                          addToast(err.message, 'error');
                        }
                      }}
                      className="btn btn-danger btn-sm"
                    >
                      <Trash2 size={13} /> Remove Assignment
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* 3. DRIVERS & VEHICLES */}
      {subTab === 'fleet' && (
        <div style={{ display: 'grid', gap: 22 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 18 }}>
            {/* Add Driver */}
            <form onSubmit={handleCreateDriver} className="card" style={{ padding: 22 }}>
              <h3 style={{ fontSize: '1.16rem', marginBottom: 12 }}>Add Car / Bus Driver</h3>
              <div className="form-group">
                <label className="form-label">Transport Type</label>
                <select className="form-control" value={driverForm.transportType} onChange={(e) => setDriverForm({ ...driverForm, transportType: e.target.value })}>
                  <option value="car">Car Driver</option>
                  <option value="bus">Bus Driver</option>
                </select>
              </div>
              <div className="form-group"><label className="form-label">Driver Full Name</label><input className="form-control" required value={driverForm.name} onChange={(e) => setDriverForm({ ...driverForm, name: e.target.value })} placeholder="e.g. Rajesh Kumar" /></div>
              <div className="form-group"><label className="form-label">Phone Number (for Call &amp; WhatsApp)</label><input className="form-control" required value={driverForm.phone} onChange={(e) => setDriverForm({ ...driverForm, phone: e.target.value })} placeholder="+91 98765 43210" /></div>
              <div className="form-group"><label className="form-label">License Number (Optional)</label><input className="form-control" value={driverForm.licenseNumber} onChange={(e) => setDriverForm({ ...driverForm, licenseNumber: e.target.value })} placeholder="KA-01-2020-XXXX" /></div>
              <button type="submit" disabled={savingDriver || tableMissing} className="btn btn-primary btn-sm"><Plus size={14} /> {savingDriver ? 'Adding...' : 'Add Driver'}</button>
            </form>

            {/* Add Vehicle */}
            <form onSubmit={handleCreateVehicle} className="card" style={{ padding: 22 }}>
              <h3 style={{ fontSize: '1.16rem', marginBottom: 12 }}>Add Car / Bus Vehicle</h3>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Vehicle Type</label>
                  <select className="form-control" value={vehicleForm.transportType} onChange={(e) => setVehicleForm({ ...vehicleForm, transportType: e.target.value, seatingCapacity: e.target.value === 'bus' ? 35 : 6 })}>
                    <option value="car">Car</option>
                    <option value="bus">Bus</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Link Driver (Optional)</label>
                  <select className="form-control" value={vehicleForm.driverId} onChange={(e) => setVehicleForm({ ...vehicleForm, driverId: e.target.value })}>
                    <option value="">-- Unassigned --</option>
                    {drivers.filter((d) => d.transportType === vehicleForm.transportType).map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {vehicleForm.transportType === 'car' ? (
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Car Model</label><input className="form-control" required value={vehicleForm.carModel} onChange={(e) => setVehicleForm({ ...vehicleForm, carModel: e.target.value })} placeholder="e.g. Toyota Innova Crysta" /></div>
                  <div className="form-group"><label className="form-label">Registration Number</label><input className="form-control" required value={vehicleForm.carRegNumber} onChange={(e) => setVehicleForm({ ...vehicleForm, carRegNumber: e.target.value })} placeholder="KA-01-AB-1234" /></div>
                </div>
              ) : (
                <>
                  <div className="form-row">
                    <div className="form-group"><label className="form-label">Bus Operator</label><input className="form-control" required value={vehicleForm.busOperator} onChange={(e) => setVehicleForm({ ...vehicleForm, busOperator: e.target.value })} placeholder="e.g. TripMate Express" /></div>
                    <div className="form-group"><label className="form-label">Bus Number</label><input className="form-control" required value={vehicleForm.busNumber} onChange={(e) => setVehicleForm({ ...vehicleForm, busNumber: e.target.value })} placeholder="KA-01-F-4455" /></div>
                  </div>
                  <div className="form-group"><label className="form-label">Bus Type</label><input className="form-control" value={vehicleForm.busType} onChange={(e) => setVehicleForm({ ...vehicleForm, busType: e.target.value })} placeholder="AC Volvo Multi-Axle Semi-Sleeper" /></div>
                </>
              )}

              <div className="form-group"><label className="form-label">Seating Capacity</label><input type="number" min={1} className="form-control" value={vehicleForm.seatingCapacity} onChange={(e) => setVehicleForm({ ...vehicleForm, seatingCapacity: e.target.value })} /></div>
              <button type="submit" disabled={savingVehicle || tableMissing} className="btn btn-primary btn-sm"><Plus size={14} /> {savingVehicle ? 'Saving...' : 'Add Vehicle'}</button>
            </form>
          </div>

          {/* Drivers Table */}
          <div>
            <h3 style={{ marginBottom: 10, fontSize: '1.12rem' }}>Saved Drivers ({drivers.length})</h3>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Name</th><th>Type</th><th>Phone</th><th>License</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {drivers.length === 0 ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--ad-text-muted)' }}>No drivers added yet.</td></tr>
                  ) : drivers.map((d) => (
                    <tr key={d.id}>
                      <td><strong>{d.name}</strong></td>
                      <td style={{ textTransform: 'capitalize' }}><span className="badge badge-sage">{d.transportType}</span></td>
                      <td>{d.phone}</td>
                      <td>{d.licenseNumber || '—'}</td>
                      <td><StatusBadge status={d.status === 'Active' ? 'Confirmed' : 'Hidden'} /></td>
                      <td style={{ display: 'flex', gap: 6 }}>
                        <button type="button" onClick={() => { setEditingDriver(d); setEditDriverForm(d); }} className="btn btn-ghost btn-sm"><Edit3 size={13} /></button>
                        <button type="button" onClick={() => deleteDriver(d.id).then(() => addToast('Driver deleted.', 'info')).catch((e) => addToast(e.message, 'error'))} className="btn btn-danger btn-sm"><Trash2 size={13} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Vehicles Table */}
          <div>
            <h3 style={{ marginBottom: 10, fontSize: '1.12rem' }}>Saved Vehicles ({vehicles.length})</h3>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Type</th><th>Vehicle Details</th><th>Number</th><th>Linked Driver</th><th>Capacity</th><th>Actions</th></tr></thead>
                <tbody>
                  {vehicles.length === 0 ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--ad-text-muted)' }}>No vehicles added yet.</td></tr>
                  ) : vehicles.map((v) => {
                    const drv = drivers.find((d) => d.id === v.driverId);
                    return (
                      <tr key={v.id}>
                        <td style={{ textTransform: 'capitalize' }}><span className="badge badge-sage">{v.transportType}</span></td>
                        <td>{v.transportType === 'car' ? v.carModel : `${v.busOperator} (${v.busType})`}</td>
                        <td><strong>{v.transportType === 'car' ? v.carRegNumber : v.busNumber}</strong></td>
                        <td>{drv?.name || '—'}</td>
                        <td>{v.seatingCapacity || '—'}</td>
                        <td style={{ display: 'flex', gap: 6 }}>
                          <button type="button" onClick={() => { setEditingVehicle(v); setEditVehicleForm(v); }} className="btn btn-ghost btn-sm"><Edit3 size={13} /></button>
                          <button type="button" onClick={() => deleteVehicle(v.id).then(() => addToast('Vehicle deleted.', 'info')).catch((e) => addToast(e.message, 'error'))} className="btn btn-danger btn-sm"><Trash2 size={13} /></button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. PICKUP & BOARDING LOCATIONS */}
      {subTab === 'pickups' && (
        <div style={{ display: 'grid', gap: 20 }}>
          <form onSubmit={handleCreatePickup} className="card" style={{ padding: 22 }}>
            <h3 style={{ fontSize: '1.16rem', marginBottom: 12 }}>Add Pickup Location / Bus Boarding Point</h3>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Transport Type</label>
                <select className="form-control" value={pickupForm.transportType} onChange={(e) => setPickupForm({ ...pickupForm, transportType: e.target.value })}>
                  <option value="car">Car Pickup Location</option>
                  <option value="bus">Bus Boarding Point</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Destination (Optional)</label>
                <select className="form-control" value={pickupForm.destinationId} onChange={(e) => setPickupForm({ ...pickupForm, destinationId: e.target.value })}>
                  <option value="">-- Any Destination --</option>
                  {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Trip Package (Optional)</label>
                <select className="form-control" value={pickupForm.tripId} onChange={(e) => setPickupForm({ ...pickupForm, tripId: e.target.value })}>
                  <option value="">-- Any Package --</option>
                  {trips.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label">Short Label</label><input className="form-control" required value={pickupForm.label} onChange={(e) => setPickupForm({ ...pickupForm, label: e.target.value })} placeholder="e.g. Majestic Bus Stand Platform 5" /></div>
              <div className="form-group"><label className="form-label">City</label><input className="form-control" value={pickupForm.city} onChange={(e) => setPickupForm({ ...pickupForm, city: e.target.value })} placeholder="e.g. Bengaluru" /></div>
              <div className="form-group"><label className="form-label">Landmark</label><input className="form-control" value={pickupForm.landmark} onChange={(e) => setPickupForm({ ...pickupForm, landmark: e.target.value })} placeholder="Opposite Metro Exit B" /></div>
            </div>
            <div className="form-group"><label className="form-label">Full Address (used for Google Maps Directions)</label><input className="form-control" required value={pickupForm.address} onChange={(e) => setPickupForm({ ...pickupForm, address: e.target.value })} placeholder="Kempegowda Bus Station, Majestic, Bengaluru, Karnataka 560009" /></div>
            <button type="submit" disabled={savingPickup || tableMissing} className="btn btn-primary btn-sm"><Plus size={14} /> {savingPickup ? 'Saving...' : 'Save Pickup Location'}</button>
          </form>

          <div className="table-wrap">
            <table>
              <thead><tr><th>Label</th><th>Type</th><th>Full Address</th><th>Destination</th><th>Map</th><th>Delete</th></tr></thead>
              <tbody>
                {pickupLocations.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--ad-text-muted)' }}>No saved pickup points yet.</td></tr>
                ) : pickupLocations.map((p) => {
                  const url = buildGoogleMapsDirectionsUrl(p.address, p.landmark);
                  return (
                    <tr key={p.id}>
                      <td><strong>{p.label}</strong></td>
                      <td style={{ textTransform: 'capitalize' }}><span className="badge badge-sage">{p.transportType}</span></td>
                      <td>{p.address}{p.landmark ? ` (${p.landmark})` : ''}</td>
                      <td>{destMap[p.destinationId] || '—'}</td>
                      <td>
                        {url && <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm"><Navigation size={13} /> Open</a>}
                      </td>
                      <td>
                        <button type="button" onClick={() => deletePickupLocation(p.id).then(() => addToast('Removed pickup point.', 'info')).catch((e) => addToast(e.message, 'error'))} className="btn btn-danger btn-sm"><Trash2 size={13} /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ASSIGN DRIVER MODAL */}
      <Modal isOpen={Boolean(assignTarget)} onClose={() => setAssignTarget(null)} title={`Assign ${assignTarget?.transportType?.toUpperCase() || ''} Driver — ${assignTarget?.tripTitle || ''}`}>
        {assignTarget && (
          <form onSubmit={handleSaveAssignment} style={{ display: 'grid', gap: 12 }}>
            <div className="ad-info-box" style={{ fontSize: '0.86rem' }}>
              <strong>{assignTarget.booking.bookingCode}</strong> · {assignTarget.booking.customerName} ({assignTarget.numTravellers} traveller(s))
              <div style={{ color: 'var(--ad-text-muted)' }}>{assignTarget.destinationName} · {assignTarget.tripTitle}</div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Select Driver ({assignTarget.transportType.toUpperCase()})</label>
                <select
                  className="form-control"
                  required
                  value={assignForm.driverId}
                  onChange={(e) => {
                    const id = e.target.value;
                    const linkedVehicle = vehicles.find((v) => v.driverId === id && v.transportType === assignTarget.transportType);
                    setAssignForm((p) => ({ ...p, driverId: id, vehicleId: linkedVehicle?.id || p.vehicleId }));
                  }}
                >
                  <option value="">-- Choose Driver --</option>
                  {matchingDrivers.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.phone})</option>)}
                </select>
                {matchingDrivers.length === 0 && (
                  <small style={{ color: '#9b2c2c' }}>No {assignTarget.transportType} drivers found. Add one under Drivers &amp; Vehicles first.</small>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Select Vehicle</label>
                <select className="form-control" value={assignForm.vehicleId} onChange={(e) => setAssignForm({ ...assignForm, vehicleId: e.target.value })}>
                  <option value="">-- Choose Vehicle --</option>
                  {matchingVehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.transportType === 'car' ? `${v.carModel} (${v.carRegNumber})` : `${v.busOperator} ${v.busNumber} (${v.busType})`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {matchingPickups.length > 0 && (
              <div className="form-group">
                <label className="form-label">Use Saved {assignTarget.transportType === 'bus' ? 'Boarding Point' : 'Pickup Location'}</label>
                <select
                  className="form-control"
                  value={assignForm.pickupLocationId}
                  onChange={(e) => {
                    const picked = matchingPickups.find((p) => p.id === e.target.value);
                    setAssignForm((p) => ({
                      ...p,
                      pickupLocationId: e.target.value,
                      pickupLocation: picked ? picked.address : p.pickupLocation,
                      pickupLandmark: picked ? picked.landmark : p.pickupLandmark
                    }));
                  }}
                >
                  <option value="">-- Custom Address Below --</option>
                  {matchingPickups.map((p) => <option key={p.id} value={p.id}>{p.label} — {p.city || p.address}</option>)}
                </select>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Actual {assignTarget.transportType === 'bus' ? 'Boarding Point Address' : 'Pickup Location Address'} (for Google Maps)</label>
              <input className="form-control" required value={assignForm.pickupLocation} onChange={(e) => setAssignForm({ ...assignForm, pickupLocation: e.target.value })} placeholder="Full street address for Google Maps directions" />
            </div>

            <div className="form-row">
              <div className="form-group"><label className="form-label">Landmark (Optional)</label><input className="form-control" value={assignForm.pickupLandmark} onChange={(e) => setAssignForm({ ...assignForm, pickupLandmark: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Pickup / Departure Date</label><input type="date" className="form-control" required value={assignForm.pickupDate} onChange={(e) => setAssignForm({ ...assignForm, pickupDate: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Pickup / Departure Time</label><input className="form-control" required value={assignForm.pickupTime} onChange={(e) => setAssignForm({ ...assignForm, pickupTime: e.target.value })} placeholder="e.g. 08:30 PM" /></div>
              <div className="form-group">
                <label className="form-label">Travel Stage</label>
                <select className="form-control" value={assignForm.travelStage} onChange={(e) => setAssignForm({ ...assignForm, travelStage: e.target.value })}>
                  <option value="Driver Assigned">Driver Assigned</option>
                  <option value="Ready to Travel">Ready to Travel</option>
                  <option value="Trip Completed">Trip Completed</option>
                </select>
              </div>
            </div>

            <button type="submit" disabled={savingAssign || matchingDrivers.length === 0} className="btn btn-primary" style={{ width: '100%' }}>
              {savingAssign ? 'Saving Assignment...' : 'Save Driver Assignment & Notify Customer'}
            </button>
          </form>
        )}
      </Modal>

      {/* Edit Driver Modal */}
      <Modal isOpen={Boolean(editingDriver)} onClose={() => setEditingDriver(null)} title={`Edit Driver — ${editingDriver?.name || ''}`}>
        {editingDriver && (
          <form onSubmit={handleUpdateDriver}>
            <div className="form-group"><label className="form-label">Name</label><input className="form-control" required value={editDriverForm.name} onChange={(e) => setEditDriverForm({ ...editDriverForm, name: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Phone</label><input className="form-control" required value={editDriverForm.phone} onChange={(e) => setEditDriverForm({ ...editDriverForm, phone: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">License Number</label><input className="form-control" value={editDriverForm.licenseNumber} onChange={(e) => setEditDriverForm({ ...editDriverForm, licenseNumber: e.target.value })} /></div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-control" value={editDriverForm.status} onChange={(e) => setEditDriverForm({ ...editDriverForm, status: e.target.value })}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Save Driver</button>
          </form>
        )}
      </Modal>

      {/* Edit Vehicle Modal */}
      <Modal isOpen={Boolean(editingVehicle)} onClose={() => setEditingVehicle(null)} title="Edit Vehicle">
        {editingVehicle && (
          <form onSubmit={handleUpdateVehicle}>
            {editingVehicle.transportType === 'car' ? (
              <>
                <div className="form-group"><label className="form-label">Car Model</label><input className="form-control" required value={editVehicleForm.carModel} onChange={(e) => setEditVehicleForm({ ...editVehicleForm, carModel: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Registration Number</label><input className="form-control" required value={editVehicleForm.carRegNumber} onChange={(e) => setEditVehicleForm({ ...editVehicleForm, carRegNumber: e.target.value })} /></div>
              </>
            ) : (
              <>
                <div className="form-group"><label className="form-label">Bus Operator</label><input className="form-control" required value={editVehicleForm.busOperator} onChange={(e) => setEditVehicleForm({ ...editVehicleForm, busOperator: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Bus Number</label><input className="form-control" required value={editVehicleForm.busNumber} onChange={(e) => setEditVehicleForm({ ...editVehicleForm, busNumber: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Bus Type</label><input className="form-control" value={editVehicleForm.busType} onChange={(e) => setEditVehicleForm({ ...editVehicleForm, busType: e.target.value })} /></div>
              </>
            )}
            <div className="form-group"><label className="form-label">Capacity</label><input type="number" min={1} className="form-control" value={editVehicleForm.seatingCapacity} onChange={(e) => setEditVehicleForm({ ...editVehicleForm, seatingCapacity: e.target.value })} /></div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Save Vehicle</button>
          </form>
        )}
      </Modal>
    </div>
  );
}
