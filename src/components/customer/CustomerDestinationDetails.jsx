import { useEffect, useState } from 'react';
import {
  ArrowLeft, MapPin, Calendar, Clock, Users, Bus, Car, Hotel,
  Sparkles, ShieldCheck, Phone, CheckCircle2, Heart, Plus
} from 'lucide-react';
import { getDestinationById } from '../../services/destinationService';
import { subscribeTripsByDestination, getFullTripDetails } from '../../services/tripService';
import { getDestinationGallery, DEFAULT_TRAVEL_FALLBACK } from '../../constants/travelImages';
import StatusBadge from '../common/StatusBadge';

export default function CustomerDestinationDetails({
  destinationId,
  groups,
  wishlistIds,
  selectedTripIds = new Set(),
  onAddToMyTrips,
  onGoToMyTrips,
  onToggleWishlist,
  onBack,
  onBookTrip
}) {
  const [destination, setDestination] = useState(null);
  const [trips, setTrips] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState('');
  const [itinerary, setItinerary] = useState([]);
  const [accommodation, setAccommodation] = useState(null);
  const [safety, setSafety] = useState(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    setActiveImageIdx(0);
    setLoading(true);
    let mounted = true;

    getDestinationById(destinationId).then((dest) => {
      if (!mounted) return;
      setDestination(dest);
      setLoading(false);
    });

    const unsub = subscribeTripsByDestination(destinationId, (rows) => {
      if (!mounted) return;
      setTrips(rows || []);
      setSelectedTripId((prev) => {
        if (prev && rows.some((t) => t.id === prev)) return prev;
        return rows[0]?.id || '';
      });
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, [destinationId]);

  const selectedTrip = trips.find((t) => t.id === selectedTripId) || trips[0] || null;

  useEffect(() => {
    if (!selectedTrip?.id) {
      setItinerary([]);
      setAccommodation(null);
      setSafety(null);
      return;
    }
    let mounted = true;
    setDetailsLoading(true);
    getFullTripDetails(selectedTrip.id).then((res) => {
      if (!mounted) return;
      setItinerary(res.itinerary || []);
      setAccommodation(res.accommodation || null);
      setSafety(res.safety || null);
      setDetailsLoading(false);
    });
    return () => { mounted = false; };
  }, [selectedTrip?.id]);

  if (loading) {
    return (
      <div className="cd-loading">
        <div className="cd-spinner" />
        <span>Loading destination details...</span>
      </div>
    );
  }

  if (!destination) {
    return (
      <div className="cd-empty">
        <h3>Destination Not Found</h3>
        <p style={{ color: 'var(--cd-text-muted)' }}>This destination may have been removed or unpublished by Admin.</p>
        <button type="button" onClick={onBack} className="btn btn-primary btn-sm">
          <ArrowLeft size={15} /> Back to Explore Destinations
        </button>
      </div>
    );
  }

  const gallery = getDestinationGallery(destination.name, [
    ...(destination.images || []),
    ...(selectedTrip?.images || [])
  ]);
  const isSaved = wishlistIds.includes(destination.id);
  const activeGroup = selectedTrip ? (groups || []).find((g) => g.tripId === selectedTrip.id) : null;
  const memberCount = activeGroup?.members ? Object.keys(activeGroup.members).length : 0;

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      {/* Top Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <button type="button" onClick={onBack} className="btn btn-ghost btn-sm">
          <ArrowLeft size={15} /> Back to Explore Destinations
        </button>
        <button
          type="button"
          onClick={() => onToggleWishlist(destination)}
          className={`btn btn-sm ${isSaved ? 'btn-danger' : 'btn-outline'}`}
        >
          <Heart size={15} fill={isSaved ? '#9b2c2c' : 'none'} />
          {isSaved ? 'Saved in Wishlist' : 'Save to Wishlist'}
        </button>
      </div>

      {/* Gallery + Overview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24, alignItems: 'start' }}>
        <div>
          <div className="card" style={{ overflow: 'hidden', borderRadius: 20, marginBottom: 12 }}>
            <img
              src={gallery[activeImageIdx] || DEFAULT_TRAVEL_FALLBACK}
              alt={destination.name}
              onError={(e) => { e.currentTarget.src = DEFAULT_TRAVEL_FALLBACK; }}
              style={{ width: '100%', height: 360, objectFit: 'cover' }}
            />
          </div>
          {gallery.length > 1 && (
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(gallery.length, 4)}, 1fr)`, gap: 10 }}>
              {gallery.slice(0, 4).map((url, idx) => (
                <button
                  key={url + idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`gallery-thumb ${activeImageIdx === idx ? 'active' : ''}`}
                  style={{ padding: 0, background: 'none' }}
                >
                  <img
                    src={url}
                    alt={`${destination.name} ${idx + 1}`}
                    onError={(e) => { e.currentTarget.src = DEFAULT_TRAVEL_FALLBACK; }}
                    style={{ width: '100%', height: 74, objectFit: 'cover', display: 'block' }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="card" style={{ padding: 26 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className="badge badge-sage">{destination.category || 'Nature'}</span>
            {selectedTrip && <StatusBadge status={selectedTrip.computedStatus || selectedTrip.status} />}
          </div>
          <h1 style={{ fontSize: 'clamp(1.8rem, 3vw, 2.3rem)', marginBottom: 10 }}>{destination.name}</h1>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, color: 'var(--cd-text-secondary)', fontSize: '0.9rem', marginBottom: 14 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <MapPin size={15} color="var(--cd-forest-600)" /> {destination.location}, {destination.country || 'India'}
            </span>
            {destination.bestTime && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <Calendar size={15} color="var(--cd-forest-600)" /> Best time: {destination.bestTime}
              </span>
            )}
          </div>
          <p style={{ color: 'var(--cd-text-secondary)', lineHeight: 1.72, marginBottom: 20 }}>
            {destination.description}
          </p>

          {selectedTrip ? (
            <div className="cd-info-box" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <span style={{ fontSize: '0.73rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--cd-forest-600)' }}>
                    Selected Package
                  </span>
                  <h3 style={{ fontSize: '1.16rem', marginTop: 2 }}>{selectedTrip.title}</h3>
                  <div style={{ fontSize: '0.84rem', color: 'var(--cd-text-secondary)', marginTop: 4 }}>
                    {selectedTrip.duration} · {selectedTrip.availableSeats} / {selectedTrip.totalSeats} seats left
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--cd-text-muted)', display: 'block' }}>Price per person</span>
                  <strong style={{ fontSize: '1.8rem', color: 'var(--cd-forest-900)', lineHeight: 1.1 }}>
                    ₹{Number(selectedTrip.basePrice || 0).toLocaleString('en-IN')}
                  </strong>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginTop: 16 }}>
                {onAddToMyTrips && (
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedTripIds.has(selectedTrip.id)) {
                        onGoToMyTrips?.();
                      } else {
                        onAddToMyTrips(selectedTrip);
                      }
                    }}
                    className="btn btn-outline"
                    style={{ width: '100%', padding: '12px 16px' }}
                  >
                    {selectedTripIds.has(selectedTrip.id) ? (
                      <><CheckCircle2 size={16} /> Added · Add Another</>
                    ) : (
                      <><Plus size={16} /> Add to My Trips</>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onBookTrip(selectedTrip, trips, destination)}
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '12px 16px' }}
                >
                  Book This Trip
                </button>
              </div>
            </div>
          ) : (
            <div className="cd-info-box" style={{ color: 'var(--cd-text-muted)' }}>
              No trip packages have been published for this destination yet.
            </div>
          )}
        </div>
      </div>

      {/* Package Selector */}
      {trips.length > 0 && (
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontSize: '1.3rem', marginBottom: 14 }}>Available Trip Packages ({trips.length})</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12 }}>
            {trips.map((t) => {
              const active = selectedTrip?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTripId(t.id)}
                  style={{
                    textAlign: 'left',
                    padding: 15,
                    borderRadius: 14,
                    cursor: 'pointer',
                    border: active ? '2px solid var(--cd-forest-800)' : '1.5px solid var(--cd-beige-border)',
                    background: active ? 'var(--cd-forest-50)' : '#fff',
                    transition: 'var(--transition)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <StatusBadge status={t.computedStatus || t.status} />
                    <strong style={{ color: 'var(--cd-forest-900)' }}>₹{Number(t.basePrice || 0).toLocaleString('en-IN')}/person</strong>
                  </div>
                  <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 700, fontSize: '1.05rem', color: 'var(--cd-forest-900)' }}>
                    {t.title}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--cd-text-secondary)', marginTop: 4 }}>
                    {t.duration} · {t.startDate || 'TBD'} to {t.endDate || 'TBD'}
                  </div>
                </button>
              );
            })}
          </div>
          {selectedTrip?.description && (
            <p style={{ color: 'var(--cd-text-secondary)', marginTop: 14, lineHeight: 1.7 }}>{selectedTrip.description}</p>
          )}
        </div>
      )}

      {/* Transport Options (Bus / Car) */}
      {selectedTrip && (selectedTrip.transportOptions?.bus?.enabled || selectedTrip.transportOptions?.car?.enabled) && (
        <div>
          <h3 style={{ fontSize: '1.3rem', marginBottom: 12 }}>Transport Options (Bus &amp; Car)</h3>
          <div className="form-row">
            {selectedTrip.transportOptions?.bus?.enabled && (
              <div className="card" style={{ padding: 22 }}>
                <h4 style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 10 }}>
                  <span style={{ width: 34, height: 34, borderRadius: 10, background: 'var(--cd-beige-100)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--cd-forest-800)' }}>
                    <Bus size={18} />
                  </span>
                  Bus Transport
                </h4>
                <div style={{ display: 'grid', gap: 6, fontSize: '0.9rem', color: 'var(--cd-text-secondary)' }}>
                  <div><strong>Type:</strong> {selectedTrip.transportOptions.bus.acType || 'AC Bus'} {selectedTrip.transportOptions.bus.vehicleDetails ? `— ${selectedTrip.transportOptions.bus.vehicleDetails}` : ''}</div>
                  {selectedTrip.transportOptions.bus.pickupLocation && <div><strong>Pickup:</strong> {selectedTrip.transportOptions.bus.pickupLocation}</div>}
                  {selectedTrip.transportOptions.bus.departureTime && <div><strong>Departure:</strong> {selectedTrip.transportOptions.bus.departureTime}</div>}
                  <div><strong>Fare:</strong> ₹{Number(selectedTrip.transportOptions.bus.price || 0).toLocaleString('en-IN')} / person ({selectedTrip.transportOptions.bus.availableSeats ?? 0} seats left)</div>
                </div>
              </div>
            )}
            {selectedTrip.transportOptions?.car?.enabled && (
              <div className="card" style={{ padding: 22 }}>
                <h4 style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 10 }}>
                  <span style={{ width: 34, height: 34, borderRadius: 10, background: 'var(--cd-beige-100)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--cd-forest-800)' }}>
                    <Car size={18} />
                  </span>
                  Car Transport
                </h4>
                <div style={{ display: 'grid', gap: 6, fontSize: '0.9rem', color: 'var(--cd-text-secondary)' }}>
                  <div><strong>Vehicle:</strong> {selectedTrip.transportOptions.car.vehicleType || 'AC SUV'} {selectedTrip.transportOptions.car.seatingCapacity ? `(${selectedTrip.transportOptions.car.seatingCapacity} seater)` : ''}</div>
                  {selectedTrip.transportOptions.car.pickupLocation && <div><strong>Pickup:</strong> {selectedTrip.transportOptions.car.pickupLocation}</div>}
                  {selectedTrip.transportOptions.car.departureTime && <div><strong>Departure:</strong> {selectedTrip.transportOptions.car.departureTime}</div>}
                  <div><strong>Fare:</strong> ₹{Number(selectedTrip.transportOptions.car.price || 0).toLocaleString('en-IN')} / person ({selectedTrip.transportOptions.car.availableSeats ?? 0} seats left)</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {detailsLoading ? (
        <div className="cd-loading" style={{ padding: 32 }}>
          <div className="cd-spinner" />
          <span>Loading itinerary, stay &amp; travel guidelines...</span>
        </div>
      ) : (
        <>
          {/* Day-wise Itinerary & Activities */}
          {itinerary.length > 0 && (
            <div className="card" style={{ padding: 24 }}>
              <h3 style={{ fontSize: '1.3rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={19} color="var(--cd-forest-600)" /> Day-Wise Itinerary &amp; Activities
              </h3>
              <div style={{ display: 'grid', gap: 12 }}>
                {itinerary.map((day, idx) => (
                  <div
                    key={idx}
                    className="cd-forest-box"
                    style={{ borderLeft: '4px solid var(--cd-forest-800)' }}
                  >
                    <strong style={{ color: 'var(--cd-forest-900)', fontSize: '0.98rem' }}>
                      Day {day.dayNumber}: {day.title}
                    </strong>
                    <p style={{ color: 'var(--cd-text-secondary)', fontSize: '0.9rem', marginTop: 5, lineHeight: 1.65 }}>
                      {day.activities}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Accommodation & Group Info */}
          <div className="form-row">
            <div className="card" style={{ padding: 24 }}>
              <h3 style={{ fontSize: '1.25rem', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Hotel size={19} color="var(--cd-forest-600)" /> Accommodation Details
              </h3>
              {accommodation ? (
                <div style={{ display: 'grid', gap: 8, fontSize: '0.9rem', color: 'var(--cd-text-secondary)' }}>
                  <div><strong>Hotel Name:</strong> {accommodation.hotelName || '—'}</div>
                  <div><strong>Address:</strong> {accommodation.address || '—'}</div>
                  <div><strong>Room Details:</strong> {accommodation.roomDetails || '—'}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={14} color="var(--cd-forest-600)" />
                    <span>Check-in: {accommodation.checkInTime || 'TBD'} · Check-out: {accommodation.checkOutTime || 'TBD'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--cd-forest-800)', fontWeight: 600 }}>
                    <CheckCircle2 size={15} />
                    {accommodation.includedInPrice ? 'Included in Package Price' : 'Charged Separately'}
                  </div>
                </div>
              ) : (
                <p style={{ color: 'var(--cd-text-muted)', fontSize: '0.9rem' }}>Accommodation details not published yet.</p>
              )}
            </div>

            {selectedTrip && (
              <div className="card" style={{ padding: 24 }}>
                <h3 style={{ fontSize: '1.25rem', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Users size={19} color="var(--cd-forest-600)" /> Group Travel Information
                </h3>
                <div style={{ display: 'grid', gap: 8, fontSize: '0.9rem', color: 'var(--cd-text-secondary)' }}>
                  <div><strong>Group Name:</strong> {activeGroup?.groupName || `${selectedTrip.title} Explorers`}</div>
                  <div><strong>Travel Dates:</strong> {selectedTrip.startDate || 'TBD'} to {selectedTrip.endDate || 'TBD'}</div>
                  <div><strong>Group Capacity:</strong> {activeGroup?.capacity || selectedTrip.totalSeats} travellers</div>
                  <div><strong>Confirmed Members:</strong> {memberCount} traveller(s)</div>
                  <div><strong>Available Seats:</strong> {selectedTrip.availableSeats} open spot(s)</div>
                  <div><strong>Pickup / Drop:</strong> {selectedTrip.pickupLocation || 'TBD'}</div>
                </div>
              </div>
            )}
          </div>

          {/* Travel Guidelines */}
          {safety && (
            <div className="card" style={{ padding: 24 }}>
              <h3 style={{ fontSize: '1.25rem', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={19} color="var(--cd-forest-600)" /> Travel Guidelines &amp; Safety Info
              </h3>
              <p style={{ color: 'var(--cd-text-secondary)', lineHeight: 1.7, marginBottom: 14 }}>
                {safety.guidelines || 'Please follow group safety instructions and carry a valid government photo ID.'}
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12, fontSize: '0.87rem' }}>
                <div className="cd-info-box">
                  <strong style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 3 }}><Phone size={14} /> Emergency Helpline</strong>
                  <span style={{ color: 'var(--cd-text-secondary)' }}>{safety.emergencyContact || '112'}</span>
                </div>
                <div className="cd-info-box">
                  <strong style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 3 }}><Phone size={14} /> Trip Organizer</strong>
                  <span style={{ color: 'var(--cd-text-secondary)' }}>{safety.organizerContact || 'Shared on confirmation'}</span>
                </div>
                <div className="cd-info-box">
                  <strong style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 3 }}><MapPin size={14} /> Pickup &amp; Drop Info</strong>
                  <span style={{ color: 'var(--cd-text-secondary)' }}>{safety.pickupDropInfo || selectedTrip?.pickupLocation || 'Shared prior to departure'}</span>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Bottom CTA */}
      {selectedTrip && (
        <div className="cd-hero" style={{ padding: 26 }}>
          <div>
            <h2 style={{ color: '#fff', fontSize: '1.45rem', marginBottom: 4 }}>Ready to join {destination.name}?</h2>
            <p style={{ color: '#e3ece6', fontSize: '0.92rem' }}>
              Request your seat on <strong>{selectedTrip.title}</strong> — ₹{Number(selectedTrip.basePrice || 0).toLocaleString('en-IN')} / person.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onBookTrip(selectedTrip, trips, destination)}
            className="btn cd-btn-beige"
            style={{ padding: '12px 26px', fontSize: '0.96rem' }}
          >
            Book This Trip
          </button>
        </div>
      )}
    </div>
  );
}
