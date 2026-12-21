import { useMemo, useState } from 'react';
import {
  Plus, Trash2, Edit3, Calendar, Users, Bus, Car, Clock, CheckCircle2,
  MapPin, Send, AlertTriangle, Search, ShoppingBag, ArrowRight
} from 'lucide-react';
import {
  addSelectedTrip,
  updateSelectedTrip,
  removeSelectedTrip,
  computeTripPrices,
  parseDurationDaysNights
} from '../../services/tripCartService';
import { submitMultiTripBooking } from '../../services/bookingService';
import { getDestinationImage, DEFAULT_TRAVEL_FALLBACK } from '../../constants/travelImages';
import { useToast } from '../../context/ToastContext';
import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';

export default function MultiTripPlanner({
  currentUser,
  userProfile,
  selectedItems,
  tableMissing,
  trips,
  destinations,
  destMap,
  onSubmitted
}) {
  const { addToast } = useToast();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [addingTripId, setAddingTripId] = useState('');

  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState({
    travelDate: '',
    endDate: '',
    numTravellers: 1,
    transportType: 'bus',
    notes: ''
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const [travellerNote, setTravellerNote] = useState('');
  const [submittingAll, setSubmittingAll] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const selectedTripIds = useMemo(() => new Set(selectedItems.map((i) => i.tripId)), [selectedItems]);

  // Enrich each cart row with live trip & destination data + recalculated pricing
  const enrichedItems = useMemo(() => {
    return selectedItems
      .map((item) => {
        const trip = trips.find((t) => t.id === item.tripId);
        const dest = destinations.find((d) => d.id === (item.destinationId || trip?.destinationId));
        const prices = computeTripPrices(trip, item.transportType, item.numTravellers);
        const durationText = item.duration || trip?.duration || '';
        const dn = parseDurationDaysNights(durationText);
        return {
          ...item,
          trip,
          dest,
          destinationName: dest?.name || destMap[item.destinationId] || trip?.title || 'Destination',
          location: dest?.location || trip?.pickupLocation || '',
          tripTitle: trip?.title || 'Trip Package',
          durationText,
          daysCount: dn.days,
          nightsCount: dn.nights,
          baseTotal: trip ? prices.baseTotal : item.totalPrice,
          transportTotal: trip ? prices.transportTotal : 0,
          unitPrice: trip ? prices.unitPrice : item.unitPrice,
          totalPrice: trip ? prices.totalPrice : item.totalPrice,
          image: getDestinationImage(dest?.name || trip?.title || '', trip?.images || dest?.images)
        };
      });
  }, [selectedItems, trips, destinations, destMap]);

  // Live Booking Summary calculations
  const summary = useMemo(() => {
    const count = enrichedItems.length;
    const totalDays = enrichedItems.reduce((sum, i) => sum + Number(i.daysCount || 0), 0);
    const totalNights = enrichedItems.reduce((sum, i) => sum + Number(i.nightsCount || 0), 0);
    const grandTotal = enrichedItems.reduce((sum, i) => sum + Number(i.totalPrice || 0), 0);
    return { count, totalDays, totalNights, grandTotal };
  }, [enrichedItems]);

  const pickerTrips = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return trips.filter((t) => {
      const destName = destMap[t.destinationId] || '';
      const dest = destinations.find((d) => d.id === t.destinationId);
      const status = t.computedStatus || t.status;
      if (['Cancelled', 'Completed', 'Fully Booked'].includes(status)) return false;
      if (!q) return true;
      return (
        (t.title || '').toLowerCase().includes(q) ||
        destName.toLowerCase().includes(q) ||
        (dest?.location || '').toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q)
      );
    });
  }, [trips, destinations, destMap, pickerSearch]);

  const handleAddFromPicker = async (trip) => {
    if (!currentUser) return;
    setAddingTripId(trip.id);
    try {
      await addSelectedTrip(currentUser.uid, trip);
      addToast(`Added "${destMap[trip.destinationId] || trip.title}" to My Selected Trips!`, 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setAddingTripId('');
    }
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setEditForm({
      travelDate: item.travelDate || item.trip?.startDate || '',
      endDate: item.endDate || item.trip?.endDate || '',
      numTravellers: item.numTravellers || 1,
      transportType: item.transportType || 'bus',
      notes: item.notes || ''
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    if (editForm.travelDate && editForm.endDate && editForm.endDate < editForm.travelDate) {
      return addToast('Return date must be on or after the travel date.', 'error');
    }
    setSavingEdit(true);
    try {
      await updateSelectedTrip(editingItem.id, currentUser.uid, editingItem.trip, editForm);
      addToast('Selected trip updated!', 'success');
      setEditingItem(null);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleRemove = async (item) => {
    try {
      await removeSelectedTrip(item.id, currentUser.uid);
      addToast(`Removed ${item.destinationName} from My Selected Trips.`, 'info');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleSubmitAll = async () => {
    if (enrichedItems.length === 0 || submittingAll) return;
    setSubmittingAll(true);
    try {
      const payload = enrichedItems.map((item) => ({
        tripId: item.tripId,
        tripTitle: item.tripTitle,
        destinationId: item.destinationId,
        destinationName: item.destinationName,
        duration: item.durationText,
        daysCount: item.daysCount,
        nightsCount: item.nightsCount,
        travelDate: item.travelDate,
        endDate: item.endDate,
        numTravellers: item.numTravellers,
        transportType: item.transportType,
        baseTotal: item.baseTotal,
        transportTotal: item.transportTotal,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice,
        notes: item.notes || ''
      }));

      const booking = await submitMultiTripBooking({
        customerId: currentUser.uid,
        customerName: userProfile?.name || currentUser.email,
        customerEmail: currentUser.email,
        selectedTrips: payload,
        travellerNote
      });

      setConfirmedBooking(booking);
      setTravellerNote('');
      addToast(`Submitted ${payload.length} trip(s) under Booking ID ${booking.bookingCode}! Status: Pending.`, 'success');
    } catch (err) {
      addToast(err.message || 'Could not submit booking request.', 'error');
    } finally {
      setSubmittingAll(false);
    }
  };

  const editPreviewPrice = editingItem?.trip
    ? computeTripPrices(editingItem.trip, editForm.transportType, editForm.numTravellers).totalPrice
    : 0;

  return (
    <div id="my-selected-trips" style={{ display: 'grid', gap: 18 }}>
      {tableMissing && (
        <div className="cd-notice">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Database Setup Required:</strong> Run <code>supabase/multi_trip_cart_migration.sql</code> in your Supabase SQL Editor to enable persistent multi-trip selection (saved across refreshes and logouts) with Row Level Security.
          </div>
        </div>
      )}

      {/* Confirmation State After Submitting All Trips */}
      {confirmedBooking && (
        <div className="card page-fade-in" style={{ padding: 26, border: '2px solid var(--cd-forest-700)', background: 'var(--cd-forest-50)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
            <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#d7eedf', color: '#1b5e35', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <CheckCircle2 size={26} />
              </div>
              <div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
                  <h3 style={{ fontSize: '1.25rem' }}>All Trips Request Submitted!</h3>
                  <StatusBadge status={confirmedBooking.status || 'Pending'} />
                </div>
                <p style={{ fontSize: '0.9rem', color: 'var(--cd-text-secondary)' }}>
                  Booking ID: <strong>{confirmedBooking.bookingCode}</strong> · Total: <strong>₹{Number(confirmedBooking.finalAmount || 0).toLocaleString('en-IN')}</strong>
                </p>
                <p style={{ fontSize: '0.84rem', color: 'var(--cd-text-muted)', marginTop: 3 }}>
                  Your selected destinations have been sent together to Admin. Status stays <strong>Pending</strong> until reviewed.
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" onClick={() => setConfirmedBooking(null)} className="btn btn-ghost btn-sm">Dismiss</button>
              <button type="button" onClick={() => { setConfirmedBooking(null); onSubmitted?.(); }} className="btn btn-primary btn-sm">
                View My Booking Status <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main My Selected Trips Panel */}
      <div className="card" style={{ padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
          <div>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: '1.32rem' }}>
              <ShoppingBag size={20} color="var(--cd-forest-700)" />
              My Selected Trips
              {enrichedItems.length > 0 && (
                <span className="badge badge-success">{enrichedItems.length} selected</span>
              )}
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--cd-text-muted)', marginTop: 2 }}>
              Build a custom multi-destination plan (Goa, Ooty, Coorg, Jaipur, Pondicherry &amp; more) and submit all together.
            </p>
          </div>
          <button
            type="button"
            disabled={tableMissing}
            onClick={() => setPickerOpen(true)}
            className="btn btn-outline btn-sm"
          >
            <Plus size={15} /> + Add Another Trip
          </button>
        </div>

        {enrichedItems.length === 0 ? (
          <div className="cd-empty" style={{ padding: '28px 18px' }}>
            <ShoppingBag size={26} color="var(--cd-forest-600)" />
            <strong style={{ color: 'var(--cd-forest-900)' }}>No Trips Selected Yet</strong>
            <p style={{ fontSize: '0.86rem', color: 'var(--cd-text-muted)', maxWidth: 420 }}>
              Click <strong>&ldquo;Add to My Trips&rdquo;</strong> on any package below to plan multiple destinations together under one booking request.
            </p>
            <button type="button" disabled={tableMissing} onClick={() => setPickerOpen(true)} className="btn btn-primary btn-sm">
              <Plus size={15} /> Browse &amp; Add Trips
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 20, alignItems: 'start' }}>
            {/* Selected Trip Cards */}
            <div style={{ display: 'grid', gap: 12, gridColumn: 'span 1' }}>
              {enrichedItems.map((item) => (
                <div
                  key={item.id}
                  className="cd-info-box"
                  style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}
                >
                  <img
                    src={item.image}
                    alt={item.destinationName}
                    onError={(e) => { e.currentTarget.src = DEFAULT_TRAVEL_FALLBACK; }}
                    style={{ width: 88, height: 74, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                    <div style={{ fontSize: '0.73rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--cd-forest-600)' }}>
                      {item.destinationName}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--cd-forest-900)' }}>{item.tripTitle}</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: '0.81rem', color: 'var(--cd-text-secondary)', marginTop: 4 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={12} /> {item.durationText || 'TBD'}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Calendar size={12} /> {item.travelDate || 'TBD'}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Users size={12} /> {item.numTravellers} {item.numTravellers === 1 ? 'traveller' : 'travellers'}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, textTransform: 'capitalize' }}>
                        {item.transportType === 'car' ? <Car size={12} /> : <Bus size={12} />} {item.transportType}
                      </span>
                    </div>
                    {item.notes && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--cd-text-muted)', marginTop: 4 }}>
                        Note: {item.notes}
                      </div>
                    )}
                  </div>

                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
                    <strong style={{ fontSize: '1.12rem', color: 'var(--cd-forest-900)' }}>
                      ₹{Number(item.totalPrice || 0).toLocaleString('en-IN')}
                    </strong>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" onClick={() => openEdit(item)} className="btn btn-ghost btn-sm" style={{ padding: '5px 9px' }}>
                        <Edit3 size={13} /> Edit
                      </button>
                      <button type="button" onClick={() => handleRemove(item)} className="btn btn-danger btn-sm" style={{ padding: '5px 9px' }}>
                        <Trash2 size={13} /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="btn btn-outline btn-sm"
                style={{ justifySelf: 'start' }}
              >
                <Plus size={15} /> + Add Another Trip
              </button>
            </div>

            {/* Live Booking Summary */}
            <div
              className="cd-forest-box"
              style={{ padding: 20, display: 'grid', gap: 12, border: '1.5px solid #bdd4c5' }}
            >
              <h4 style={{ fontSize: '1.12rem', color: 'var(--cd-forest-900)', borderBottom: '1px solid #d5e5da', paddingBottom: 8 }}>
                Booking Summary
              </h4>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                <span style={{ color: 'var(--cd-text-secondary)' }}>Selected Trips</span>
                <strong>{summary.count} {summary.count === 1 ? 'Trip' : 'Trips'}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                <span style={{ color: 'var(--cd-text-secondary)' }}>Total Trip Duration</span>
                <strong>
                  {summary.totalDays > 0
                    ? `${summary.totalDays} Days / ${summary.totalNights} Nights`
                    : 'Per package schedule'}
                </strong>
              </div>

              <div style={{ borderTop: '1px dashed #bdd4c5', paddingTop: 10, display: 'grid', gap: 6 }}>
                <span style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--cd-text-muted)' }}>
                  Individual Trip Prices
                </span>
                {enrichedItems.map((i) => (
                  <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', gap: 8 }}>
                    <span style={{ color: 'var(--cd-text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {i.destinationName} ({i.numTravellers}×)
                    </span>
                    <strong style={{ flexShrink: 0 }}>₹{Number(i.totalPrice || 0).toLocaleString('en-IN')}</strong>
                  </div>
                ))}
              </div>

              <div style={{ borderTop: '1.5px solid #9ec0aa', paddingTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '0.96rem' }}>Overall Booking Amount</strong>
                <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.55rem', color: 'var(--cd-forest-900)' }}>
                  ₹{summary.grandTotal.toLocaleString('en-IN')}
                </strong>
              </div>

              <div className="form-group" style={{ marginBottom: 4 }}>
                <label className="form-label" style={{ fontSize: '0.8rem' }}>Overall Note for Admin (Optional)</label>
                <textarea
                  className="form-control"
                  rows={2}
                  placeholder="Preferred order of trips, group requests..."
                  value={travellerNote}
                  onChange={(e) => setTravellerNote(e.target.value)}
                />
              </div>

              <button
                type="button"
                disabled={submittingAll}
                onClick={handleSubmitAll}
                className="btn btn-primary"
                style={{ width: '100%', padding: '12px 18px' }}
              >
                <Send size={15} />
                {submittingAll ? 'Submitting All Trips...' : 'Submit All Trips Request'}
              </button>
              <small style={{ color: 'var(--cd-text-muted)', textAlign: 'center', fontSize: '0.76rem' }}>
                All selected trips are saved under ONE unique Booking ID with status <strong>Pending</strong>.
              </small>
            </div>
          </div>
        )}
      </div>

      {/* Add More Trips Picker Modal */}
      <Modal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Add Another Trip to Your Plan"
      >
        <div style={{ display: 'grid', gap: 14 }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} color="var(--cd-text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              className="form-control"
              style={{ paddingLeft: 38 }}
              placeholder="Search Goa, Ooty, Coorg, Jaipur, Pondicherry..."
              value={pickerSearch}
              onChange={(e) => setPickerSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gap: 12, maxHeight: 420, overflowY: 'auto', paddingRight: 4 }}>
            {pickerTrips.length === 0 ? (
              <p style={{ textAlign: 'center', color: 'var(--cd-text-muted)', padding: 24 }}>No matching trips available.</p>
            ) : (
              pickerTrips.map((trip) => {
                const dest = destinations.find((d) => d.id === trip.destinationId);
                const destName = dest?.name || destMap[trip.destinationId] || 'Trip';
                const alreadyAdded = selectedTripIds.has(trip.id);
                const image = getDestinationImage(destName, trip.images || dest?.images);
                return (
                  <div
                    key={trip.id}
                    className="cd-info-box"
                    style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}
                  >
                    <img
                      src={image}
                      alt={trip.title}
                      onError={(e) => { e.currentTarget.src = DEFAULT_TRAVEL_FALLBACK; }}
                      style={{ width: 82, height: 68, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                    />
                    <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                      <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--cd-forest-600)', textTransform: 'uppercase' }}>
                        {destName}{dest?.location ? ` · ${dest.location}` : ''}
                      </div>
                      <div style={{ fontWeight: 700, color: 'var(--cd-forest-900)' }}>{trip.title}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--cd-text-secondary)', marginTop: 2 }}>
                        {trip.duration} · ₹{Number(trip.basePrice || 0).toLocaleString('en-IN')}/person
                      </div>
                      <div style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                        {trip.transportOptions?.bus?.enabled && <span className="badge badge-sage"><Bus size={11} /> Bus</span>}
                        {trip.transportOptions?.car?.enabled && <span className="badge badge-sage"><Car size={11} /> Car</span>}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={alreadyAdded || addingTripId === trip.id}
                      onClick={() => handleAddFromPicker(trip)}
                      className={`btn btn-sm ${alreadyAdded ? 'btn-ghost' : 'btn-primary'}`}
                    >
                      {alreadyAdded ? (
                        <><CheckCircle2 size={14} /> Added</>
                      ) : addingTripId === trip.id ? (
                        'Adding...'
                      ) : (
                        <><Plus size={14} /> Add to My Trips</>
                      )}
                    </button>
                  </div>
                );
              })
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setPickerOpen(false)} className="btn btn-outline btn-sm">
              Done Adding Trips ({enrichedItems.length} Selected)
            </button>
          </div>
        </div>
      </Modal>

      {/* Edit Selected Trip Modal */}
      <Modal
        isOpen={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title={`Edit Trip — ${editingItem?.destinationName || ''}`}
      >
        {editingItem && (
          <form onSubmit={handleSaveEdit} style={{ display: 'grid', gap: 12 }}>
            <div className="cd-info-box" style={{ fontSize: '0.86rem' }}>
              <strong>{editingItem.tripTitle}</strong>
              <div style={{ color: 'var(--cd-text-muted)', display: 'flex', gap: 10, marginTop: 3 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><MapPin size={13} /> {editingItem.location || editingItem.destinationName}</span>
                <span>{editingItem.durationText}</span>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Travel Date</label>
                <input type="date" className="form-control" required value={editForm.travelDate} onChange={(e) => setEditForm({ ...editForm, travelDate: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Return Date</label>
                <input type="date" className="form-control" value={editForm.endDate} onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })} />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Number of Travellers</label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, Number(editingItem.trip?.availableSeats || 20))}
                  className="form-control"
                  required
                  value={editForm.numTravellers}
                  onChange={(e) => setEditForm({ ...editForm, numTravellers: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Transport Option</label>
                <select className="form-control" value={editForm.transportType} onChange={(e) => setEditForm({ ...editForm, transportType: e.target.value })}>
                  {editingItem.trip?.transportOptions?.bus?.enabled && (
                    <option value="bus">Bus (+₹{Number(editingItem.trip.transportOptions.bus.price || 0).toLocaleString('en-IN')}/person)</option>
                  )}
                  {editingItem.trip?.transportOptions?.car?.enabled && (
                    <option value="car">Car (+₹{Number(editingItem.trip.transportOptions.car.price || 0).toLocaleString('en-IN')}/person)</option>
                  )}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Notes for this Trip (Optional)</label>
              <input className="form-control" value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} placeholder="Pickup preference, room type..." />
            </div>

            <div className="cd-forest-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>Updated Trip Price</span>
              <strong style={{ fontSize: '1.25rem', color: 'var(--cd-forest-900)' }}>₹{Number(editPreviewPrice).toLocaleString('en-IN')}</strong>
            </div>

            <button type="submit" disabled={savingEdit} className="btn btn-primary" style={{ width: '100%' }}>
              {savingEdit ? 'Saving...' : 'Save Trip Changes'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
