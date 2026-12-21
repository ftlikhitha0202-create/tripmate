import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bus, Car, Calendar, CheckCircle2, Users, Plus, Trash2, ArrowRight,
  AlertCircle, MapPin, Hotel, Utensils, Tag
} from 'lucide-react';
import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';
import { submitBookingRequest } from '../../services/bookingService';
import { TRIP_CATEGORIES, ROOM_TYPES, MEAL_PREFERENCES } from '../../constants/tripOptions';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function BookingRequestModal({
  isOpen,
  onClose,
  trip,
  availableTrips = [],
  defaultCategory = '',
  destinationName,
  savedPassengers = [],
  onViewBookings
}) {
  const { currentUser, userProfile } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [selectedTripId, setSelectedTripId] = useState('');
  const [transportType, setTransportType] = useState('bus');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [pickupLocation, setPickupLocation] = useState('');
  const [roomType, setRoomType] = useState(ROOM_TYPES[0]);
  const [mealPreference, setMealPreference] = useState(MEAL_PREFERENCES[0]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [specialNotes, setSpecialNotes] = useState('');
  const [passengers, setPassengers] = useState([{ name: '', age: '', phone: '' }]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const packageOptions = availableTrips.length > 0 ? availableTrips : trip ? [trip] : [];
  const activeTrip = packageOptions.find((t) => t.id === selectedTripId) || trip;

  useEffect(() => {
    if (!trip || !isOpen) return;
    setSelectedTripId(trip.id);
    setSelectedCategories(defaultCategory ? [defaultCategory] : []);
    setRoomType(ROOM_TYPES[0]);
    setMealPreference(MEAL_PREFERENCES[0]);
    setSpecialNotes('');
    setPassengers([
      {
        name: userProfile?.name || '',
        age: '',
        phone: userProfile?.phone || ''
      }
    ]);
    setError('');
    setConfirmedBooking(null);
  }, [trip, isOpen, userProfile, defaultCategory]);

  useEffect(() => {
    if (!activeTrip || !isOpen) return;
    const busOk = activeTrip.transportOptions?.bus?.enabled;
    const carOk = activeTrip.transportOptions?.car?.enabled;
    const nextTransport = busOk ? 'bus' : carOk ? 'car' : '';
    setTransportType(nextTransport);
    setStartDate(activeTrip.startDate || '');
    setEndDate(activeTrip.endDate || '');
    setPickupLocation(
      activeTrip.transportOptions?.[nextTransport]?.pickupLocation ||
      activeTrip.pickupLocation ||
      ''
    );
  }, [activeTrip?.id, isOpen]);

  if (!activeTrip) return null;

  const busOpt = activeTrip.transportOptions?.bus;
  const carOpt = activeTrip.transportOptions?.car;
  const selectedOpt = transportType ? activeTrip.transportOptions?.[transportType] : null;
  const maxSeats = Math.max(
    1,
    Math.min(
      Number(activeTrip.availableSeats || 1),
      Number(selectedOpt?.availableSeats || activeTrip.availableSeats || 1)
    )
  );
  const numTravellers = passengers.length;
  const baseTotal = Number(activeTrip.basePrice || 0) * numTravellers;
  const transportTotal = Number(selectedOpt?.price || 0) * numTravellers;
  const estimatedTotal = baseTotal + transportTotal;

  const handleSelectTransport = (type) => {
    setTransportType(type);
    const optPickup = activeTrip.transportOptions?.[type]?.pickupLocation;
    if (optPickup) setPickupLocation(optPickup);
  };

  const toggleCategory = (cat) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handlePassengerChange = (idx, field, value) => {
    setPassengers((prev) => prev.map((p, i) => (i === idx ? { ...p, [field]: value } : p)));
  };

  const addPassenger = () => {
    if (passengers.length >= maxSeats) {
      addToast(`Only ${maxSeats} seat(s) available for the selected option.`, 'warning');
      return;
    }
    setPassengers((prev) => [...prev, { name: '', age: '', phone: '' }]);
  };

  const removePassenger = (idx) => {
    if (passengers.length <= 1) return;
    setPassengers((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (activeTrip.isStarterPreview) {
      setError('This is a starter preview package. Please run supabase/seed_destinations.sql in your Supabase SQL Editor to enable live bookings.');
      return;
    }
    if (!currentUser) {
      navigate('/customer-login');
      return;
    }
    if (!transportType) {
      setError('Please select a transport option.');
      return;
    }
    if (startDate && endDate && endDate < startDate) {
      setError('Return date must be on or after the departure date.');
      return;
    }
    const invalidPassenger = passengers.some((p) => !p.name.trim());
    if (invalidPassenger) {
      setError('Please enter the full name for every passenger.');
      return;
    }

    setSubmitting(true);
    try {
      const formattedTravellers = passengers.map((p) => {
        const parts = [p.name.trim()];
        if (p.age.trim()) parts.push(`Age ${p.age.trim()}`);
        if (p.phone.trim()) parts.push(p.phone.trim());
        return parts.length > 1 ? `${parts[0]} (${parts.slice(1).join(', ')})` : parts[0];
      });

      // Append customer-selected trip details cleanly as readable text
      const detailParts = [];
      if (selectedCategories.length > 0) detailParts.push(`Categories: ${selectedCategories.join(', ')}`);
      if (pickupLocation.trim()) detailParts.push(`Pickup: ${pickupLocation.trim()}`);
      if (roomType) detailParts.push(`Room: ${roomType}`);
      if (mealPreference && mealPreference !== 'No Preference') detailParts.push(`Meal: ${mealPreference}`);
      if (specialNotes.trim()) detailParts.push(`Notes: ${specialNotes.trim()}`);
      if (detailParts.length > 0) {
        formattedTravellers.push(`[Trip Details: ${detailParts.join(' | ')}]`);
      }

      const booking = await submitBookingRequest({
        customerId: currentUser.uid,
        customerName: userProfile?.name || currentUser.email,
        customerEmail: currentUser.email,
        trip: activeTrip,
        transportType,
        numTravellers,
        travellers: formattedTravellers,
        startDate,
        endDate
      });

      setConfirmedBooking(booking);
      addToast(`Booking request ${booking.bookingCode} submitted! Status: Pending.`, 'success');
    } catch (err) {
      const msg = err.message || 'Could not submit booking request.';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={confirmedBooking ? 'Booking Request Submitted!' : 'Select Trip Details & Book'}
    >
      {confirmedBooking ? (
        <div style={{ textAlign: 'center', padding: '10px 6px' }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: 'var(--status-success-bg)',
              color: 'var(--status-success-text)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 14
            }}
          >
            <CheckCircle2 size={34} />
          </div>
          <h3 style={{ fontSize: '1.4rem', marginBottom: 6 }}>Request Sent to Admin</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: 18 }}>
            Your booking request and trip preferences have been saved. Our team will review and confirm your final amount shortly.
          </p>

          <div
            style={{
              background: 'var(--bg-sage-soft)',
              border: '1px solid var(--border-light)',
              borderRadius: 12,
              padding: 18,
              textAlign: 'left',
              marginBottom: 20,
              display: 'grid',
              gap: 8,
              fontSize: '0.9rem'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Booking Code</span>
              <strong style={{ color: 'var(--forest-dark)' }}>{confirmedBooking.bookingCode}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Status</span>
              <StatusBadge status={confirmedBooking.status || 'Pending'} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Package</span>
              <strong>{confirmedBooking.tripTitle}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Travel Dates</span>
              <span>{confirmedBooking.startDate} to {confirmedBooking.endDate}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Transport</span>
              <span style={{ textTransform: 'capitalize' }}>{confirmedBooking.transportType}</span>
            </div>
            {pickupLocation && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Pickup Point</span>
                <span>{pickupLocation}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Room / Meal</span>
              <span>{roomType} · {mealPreference}</span>
            </div>
            {selectedCategories.length > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <span>Categories</span>
                <span style={{ textAlign: 'right' }}>{selectedCategories.join(', ')}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Passengers</span>
              <span>{confirmedBooking.numTravellers}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-medium)', paddingTop: 8, marginTop: 4 }}>
              <strong>Estimated Total</strong>
              <strong style={{ color: 'var(--forest-dark)', fontSize: '1.05rem' }}>
                ₹{Number(confirmedBooking.finalAmount).toLocaleString('en-IN')}
              </strong>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" onClick={onClose} className="btn btn-outline">
              Continue Exploring
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onViewBookings) onViewBookings();
                else navigate('/customer?tab=bookingStatus&sub=requests');
              }}
              className="btn btn-primary"
            >
              View Booking Status <ArrowRight size={16} />
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          {/* Selected Destination & Package Selector */}
          <div
            style={{
              background: 'var(--bg-sage-soft)',
              border: '1px solid var(--border-light)',
              borderRadius: 12,
              padding: '14px 16px',
              marginBottom: 18
            }}
          >
            {destinationName && (
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--sage-primary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                {destinationName}
              </div>
            )}
            {packageOptions.length > 1 ? (
              <div className="form-group" style={{ marginTop: 6, marginBottom: 4 }}>
                <label className="form-label">Select Trip Package</label>
                <select
                  className="form-control"
                  value={activeTrip.id}
                  onChange={(e) => setSelectedTripId(e.target.value)}
                >
                  {packageOptions.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.title} — ₹{Number(pkg.basePrice).toLocaleString('en-IN')}/person ({pkg.duration})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', fontWeight: 700, color: 'var(--forest-dark)' }}>
                {activeTrip.title}
              </div>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              <span>{activeTrip.duration}</span>
              <span>₹{Number(activeTrip.basePrice).toLocaleString('en-IN')} / person</span>
              <span>{activeTrip.availableSeats} seats left</span>
            </div>
          </div>

          {error && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                padding: 12,
                borderRadius: 10,
                background: 'var(--status-danger-bg)',
                color: 'var(--status-danger-text)',
                fontSize: '0.86rem',
                marginBottom: 16
              }}
            >
              <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          {/* Travel Dates */}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Calendar size={14} color="var(--sage-primary)" /> Departure Date
              </label>
              <input
                type="date"
                className="form-control"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Calendar size={14} color="var(--sage-primary)" /> Return Date
              </label>
              <input
                type="date"
                className="form-control"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          {/* Transport Selection */}
          <div className="form-group">
            <label className="form-label">Select Transport</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
              {busOpt?.enabled && (
                <button
                  type="button"
                  onClick={() => handleSelectTransport('bus')}
                  style={{
                    textAlign: 'left',
                    padding: 12,
                    borderRadius: 10,
                    cursor: 'pointer',
                    border: transportType === 'bus' ? '2px solid var(--forest-primary)' : '1.5px solid var(--border-light)',
                    background: transportType === 'bus' ? 'var(--bg-sage-soft)' : '#fff',
                    transition: 'var(--transition)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: 'var(--forest-dark)' }}>
                      <Bus size={16} /> Bus
                    </span>
                    <strong style={{ color: 'var(--sage-primary)' }}>₹{Number(busOpt.price).toLocaleString('en-IN')}/person</strong>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {busOpt.acType || busOpt.vehicleDetails} · {busOpt.availableSeats} seats left
                  </div>
                </button>
              )}
              {carOpt?.enabled && (
                <button
                  type="button"
                  onClick={() => handleSelectTransport('car')}
                  style={{
                    textAlign: 'left',
                    padding: 12,
                    borderRadius: 10,
                    cursor: 'pointer',
                    border: transportType === 'car' ? '2px solid var(--forest-primary)' : '1.5px solid var(--border-light)',
                    background: transportType === 'car' ? 'var(--bg-sage-soft)' : '#fff',
                    transition: 'var(--transition)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: 'var(--forest-dark)' }}>
                      <Car size={16} /> Car
                    </span>
                    <strong style={{ color: 'var(--sage-primary)' }}>₹{Number(carOpt.price).toLocaleString('en-IN')}/person</strong>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {carOpt.vehicleType} · {carOpt.availableSeats} seats left
                  </div>
                </button>
              )}
            </div>
          </div>

          {/* Pickup Point */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <MapPin size={14} color="var(--sage-primary)" /> Preferred Pickup Point
            </label>
            <input
              className="form-control"
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              placeholder="Enter city / pickup point"
            />
          </div>

          {/* Room & Meal Preferences */}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Hotel size={14} color="var(--sage-primary)" /> Room Preference
              </label>
              <select className="form-control" value={roomType} onChange={(e) => setRoomType(e.target.value)}>
                {ROOM_TYPES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Utensils size={14} color="var(--sage-primary)" /> Meal Preference
              </label>
              <select className="form-control" value={mealPreference} onChange={(e) => setMealPreference(e.target.value)}>
                {MEAL_PREFERENCES.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Trip Category / Experience Selection */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Tag size={14} color="var(--sage-primary)" /> Trip Category / Experience Preferences
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, maxHeight: 132, overflowY: 'auto', padding: '4px 2px' }}>
              {TRIP_CATEGORIES.map((cat) => {
                const active = selectedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`btn btn-sm ${active ? 'btn-primary' : 'btn-ghost'}`}
                    style={{ fontSize: '0.78rem', padding: '5px 11px' }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Passenger Details */}
          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, flexWrap: 'wrap', gap: 6 }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
                <Users size={14} color="var(--sage-primary)" /> Passenger Details ({numTravellers})
              </label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {savedPassengers.length > 0 && (
                  <select
                    className="form-control"
                    style={{ width: 'auto', padding: '5px 10px', fontSize: '0.78rem' }}
                    value=""
                    onChange={(e) => {
                      const sp = savedPassengers.find((x) => x.id === e.target.value);
                      if (!sp) return;
                      if (passengers.length >= maxSeats) {
                        addToast(`Only ${maxSeats} seat(s) available for the selected option.`, 'warning');
                        return;
                      }
                      setPassengers((prev) => [
                        ...prev,
                        { name: sp.fullName || '', age: sp.age ? String(sp.age) : '', phone: sp.phone || '' }
                      ]);
                    }}
                  >
                    <option value="">+ Add saved passenger...</option>
                    {savedPassengers.map((sp) => (
                      <option key={sp.id} value={sp.id}>{sp.fullName}</option>
                    ))}
                  </select>
                )}
                <button type="button" onClick={addPassenger} className="btn btn-ghost btn-sm">
                  <Plus size={14} /> Add Passenger
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {passengers.map((p, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(130px, 1.5fr) 80px minmax(115px, 1fr) auto',
                    gap: 8,
                    alignItems: 'center'
                  }}
                >
                  <input
                    className="form-control"
                    required
                    placeholder={`Passenger ${idx + 1} Full Name`}
                    value={p.name}
                    onChange={(e) => handlePassengerChange(idx, 'name', e.target.value)}
                  />
                  <input
                    type="number"
                    min={1}
                    max={100}
                    className="form-control"
                    placeholder="Age"
                    value={p.age}
                    onChange={(e) => handlePassengerChange(idx, 'age', e.target.value)}
                  />
                  <input
                    className="form-control"
                    placeholder="Phone (opt.)"
                    value={p.phone}
                    onChange={(e) => handlePassengerChange(idx, 'phone', e.target.value)}
                  />
                  {passengers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removePassenger(idx)}
                      className="btn btn-danger btn-sm"
                      style={{ padding: '9px 10px' }}
                      aria-label="Remove passenger"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Special Requests */}
          <div className="form-group">
            <label className="form-label">Special Requests / Notes (Optional)</label>
            <textarea
              className="form-control"
              rows={2}
              value={specialNotes}
              onChange={(e) => setSpecialNotes(e.target.value)}
              placeholder="Window seat preference, dietary notes, anniversary, accessibility needs..."
            />
          </div>

          {/* Price Summary */}
          <div style={{ padding: 14, background: 'var(--bg-sage-soft)', borderRadius: 10, marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 4 }}>
              <span>Package ({numTravellers} × ₹{Number(activeTrip.basePrice).toLocaleString('en-IN')})</span>
              <span>₹{baseTotal.toLocaleString('en-IN')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
              <span style={{ textTransform: 'capitalize' }}>{transportType || 'Transport'} ({numTravellers} × ₹{Number(selectedOpt?.price || 0).toLocaleString('en-IN')})</span>
              <span>₹{transportTotal.toLocaleString('en-IN')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-medium)', paddingTop: 8 }}>
              <strong>Estimated Total</strong>
              <strong style={{ fontSize: '1.12rem', color: 'var(--forest-dark)' }}>
                ₹{estimatedTotal.toLocaleString('en-IN')}
              </strong>
            </div>
            <small style={{ color: 'var(--text-muted)', display: 'block', marginTop: 4 }}>
              Your booking request starts with status <strong>Pending</strong> until reviewed and approved by Admin.
            </small>
          </div>

          <button type="submit" disabled={submitting || !transportType} className="btn btn-primary" style={{ width: '100%', padding: '13px 20px' }}>
            {submitting ? 'Submitting Request...' : 'Submit Booking Request'}
          </button>
        </form>
      )}
    </Modal>
  );
}
