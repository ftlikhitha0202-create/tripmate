import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, MapPin, Calendar, Users, Bus, Car, Hotel, Clock,
  ShieldCheck, Phone, CheckCircle2, Sparkles, Info
} from 'lucide-react';
import { getDestinationById } from '../../services/destinationService';
import { subscribeTripsByDestination, getItinerary, getAccommodation, getSafetyInfo } from '../../services/tripService';
import { subscribeGroups } from '../../services/groupService';
import { STARTER_DESTINATIONS } from '../../constants/seedDestinations';
import { getDestinationGallery, DEFAULT_TRAVEL_FALLBACK } from '../../constants/travelImages';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import StatusBadge from '../../components/common/StatusBadge';
import BookingRequestModal from '../../components/travel/BookingRequestModal';

export default function DestinationDetailsPage() {
  const { destinationId } = useParams();
  const navigate = useNavigate();
  const { currentUser, role } = useAuth();
  const { addToast } = useToast();

  const [destination, setDestination] = useState(null);
  const [trips, setTrips] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState('');
  const [itinerary, setItinerary] = useState([]);
  const [accommodation, setAccommodation] = useState(null);
  const [safety, setSafety] = useState(null);
  const [groups, setGroups] = useState([]);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setActiveImageIdx(0);

    // Handle starter preview destination when DB is empty
    const starter = STARTER_DESTINATIONS.find((d) => d.id === destinationId);
    if (starter) {
      setDestination(starter);
      setTrips(starter.trips || []);
      setSelectedTripId(starter.trips?.[0]?.id || '');
      setLoading(false);
      return;
    }

    let unsubTrips = () => {};
    let unsubGroups = () => {};
    setLoading(true);

    getDestinationById(destinationId).then((dest) => {
      setDestination(dest);
      setLoading(false);
    });

    unsubTrips = subscribeTripsByDestination(destinationId, (rows) => {
      setTrips(rows || []);
      setSelectedTripId((prev) => {
        if (prev && rows.some((t) => t.id === prev)) return prev;
        return rows[0]?.id || '';
      });
    });

    unsubGroups = subscribeGroups(setGroups);

    return () => {
      unsubTrips();
      unsubGroups();
    };
  }, [destinationId]);

  const selectedTrip = trips.find((t) => t.id === selectedTripId) || trips[0] || null;

  useEffect(() => {
    if (!selectedTrip) {
      setItinerary([]);
      setAccommodation(null);
      setSafety(null);
      return;
    }
    if (selectedTrip.isStarterPreview) {
      setItinerary(selectedTrip.itinerary || []);
      setAccommodation(selectedTrip.accommodation || null);
      setSafety(selectedTrip.safety || null);
      return;
    }
    Promise.all([
      getItinerary(selectedTrip.id),
      getAccommodation(selectedTrip.id),
      getSafetyInfo(selectedTrip.id)
    ]).then(([it, acc, saf]) => {
      setItinerary(it || []);
      setAccommodation(acc || null);
      setSafety(saf || null);
    });
  }, [selectedTrip?.id, selectedTrip?.isStarterPreview]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <PublicNavbar />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60, color: 'var(--text-muted)' }}>
          Loading destination details...
        </div>
        <Footer />
      </div>
    );
  }

  if (!destination) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <PublicNavbar />
        <div className="container" style={{ flex: 1, padding: '80px 24px', textAlign: 'center' }}>
          <h2 style={{ marginBottom: 12 }}>Destination Not Found</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>
            This destination may have been removed or unpublished by Admin.
          </p>
          <Link to="/destinations" className="btn btn-primary">
            <ArrowLeft size={16} /> Back to Explore Trips
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const gallery = getDestinationGallery(destination.name, [
    ...(destination.images || []),
    ...(selectedTrip?.images || [])
  ]);
  const activeGroup = selectedTrip ? groups.find((g) => g.tripId === selectedTrip.id) : null;
  const groupMemberCount = activeGroup?.members ? Object.keys(activeGroup.members).length : 0;

  const handleBookClick = () => {
    if (!selectedTrip) return;
    if (!currentUser) {
      addToast('Please sign in to book this trip.', 'info');
      navigate('/customer-login');
      return;
    }
    if (role !== 'customer') {
      addToast('Please use a customer account to submit a booking request.', 'warning');
      navigate('/admin');
      return;
    }
    setBookingModalOpen(true);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-page)' }}>
      <PublicNavbar />

      <main className="page-fade-in" style={{ flex: 1, padding: '32px 0 80px' }}>
        <div className="container">
          <Link
            to="/destinations"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: 'var(--forest-primary)',
              fontWeight: 600,
              fontSize: '0.9rem',
              marginBottom: 20
            }}
          >
            <ArrowLeft size={16} /> Back to Explore Destinations
          </Link>

          {destination.isStarterPreview && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '12px 16px',
                borderRadius: 12,
                background: 'var(--status-info-bg)',
                color: 'var(--status-info-text)',
                fontSize: '0.88rem',
                marginBottom: 20
              }}
            >
              <Info size={18} style={{ flexShrink: 0 }} />
              <span>
                Starter preview mode: run <strong>supabase/seed_destinations.sql</strong> in Supabase SQL Editor to store this destination and enable live booking submissions.
              </span>
            </div>
          )}

          {/* Top Overview + Gallery Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: 28,
              alignItems: 'start',
              marginBottom: 32
            }}
          >
            {/* Interactive Image Gallery */}
            <div>
              <div className="card" style={{ overflow: 'hidden', borderRadius: 20, marginBottom: 12 }}>
                <img
                  src={gallery[activeImageIdx] || DEFAULT_TRAVEL_FALLBACK}
                  alt={destination.name}
                  onError={(e) => { e.currentTarget.src = DEFAULT_TRAVEL_FALLBACK; }}
                  style={{ width: '100%', height: 390, objectFit: 'cover' }}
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
                        alt={`${destination.name} view ${idx + 1}`}
                        onError={(e) => { e.currentTarget.src = DEFAULT_TRAVEL_FALLBACK; }}
                        style={{ width: '100%', height: 78, objectFit: 'cover', display: 'block' }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Destination Overview Card */}
            <div className="card" style={{ padding: 28 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                <span className="badge badge-sage">{destination.category || 'Nature'}</span>
                {selectedTrip && <StatusBadge status={selectedTrip.computedStatus || selectedTrip.status} />}
              </div>

              <h1 style={{ fontSize: 'clamp(1.9rem, 3.2vw, 2.5rem)', marginBottom: 8 }}>{destination.name}</h1>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: 16 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={16} color="var(--sage-primary)" /> {destination.location}, {destination.country || 'India'}
                </span>
                {destination.bestTime && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Calendar size={16} color="var(--sage-primary)" /> Best Time: {destination.bestTime}
                  </span>
                )}
              </div>

              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.72, marginBottom: 22 }}>
                {destination.description}
              </p>

              {selectedTrip ? (
                <div
                  style={{
                    background: 'var(--bg-sage-soft)',
                    border: '1px solid var(--border-light)',
                    borderRadius: 14,
                    padding: 18
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--sage-primary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        Selected Package
                      </span>
                      <h3 style={{ fontSize: '1.2rem', marginTop: 2 }}>{selectedTrip.title}</h3>
                      <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                        {selectedTrip.duration} · {selectedTrip.availableSeats} / {selectedTrip.totalSeats} seats left
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Price Per Person</span>
                      <div style={{ fontSize: '1.9rem', fontWeight: 700, color: 'var(--forest-dark)', lineHeight: 1.1 }}>
                        ₹{Number(selectedTrip.basePrice).toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleBookClick}
                    className="btn btn-primary"
                    style={{ width: '100%', marginTop: 16, padding: '13px 22px', fontSize: '0.98rem' }}
                  >
                    Book This Trip
                  </button>
                </div>
              ) : (
                <div style={{ padding: 16, borderRadius: 12, background: 'var(--bg-sage-soft)', color: 'var(--text-muted)' }}>
                  No trip packages published for this destination yet. Check back soon!
                </div>
              )}
            </div>
          </div>

          {/* Available Trip Packages Selector (when multiple packages exist) */}
          {trips.length > 0 && (
            <div className="card" style={{ padding: 26, marginBottom: 28 }}>
              <h2 style={{ fontSize: '1.45rem', marginBottom: 14 }}>Available Trip Packages</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
                {trips.map((t) => {
                  const isSelected = selectedTrip?.id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTripId(t.id)}
                      style={{
                        textAlign: 'left',
                        padding: 16,
                        borderRadius: 14,
                        cursor: 'pointer',
                        border: isSelected ? '2px solid var(--forest-primary)' : '1.5px solid var(--border-light)',
                        background: isSelected ? 'var(--bg-sage-soft)' : '#ffffff',
                        transition: 'var(--transition)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <StatusBadge status={t.computedStatus || t.status} />
                        <strong style={{ color: 'var(--forest-dark)', fontSize: '1.1rem' }}>
                          ₹{Number(t.basePrice).toLocaleString('en-IN')}/person
                        </strong>
                      </div>
                      <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 700, fontSize: '1.08rem', color: 'var(--forest-dark)', marginBottom: 4 }}>
                        {t.title}
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                        <span>{t.duration}</span>
                        <span>{t.startDate} to {t.endDate}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
              {selectedTrip?.description && (
                <p style={{ color: 'var(--text-secondary)', marginTop: 16, lineHeight: 1.7 }}>
                  {selectedTrip.description}
                </p>
              )}
            </div>
          )}

          {/* Bus & Car Transport Options */}
          {selectedTrip && (selectedTrip.transportOptions?.bus?.enabled || selectedTrip.transportOptions?.car?.enabled) && (
            <div style={{ marginBottom: 28 }}>
              <h2 style={{ fontSize: '1.45rem', marginBottom: 14 }}>Available Transport (Bus &amp; Car)</h2>
              <div className="form-row">
                {selectedTrip.transportOptions?.bus?.enabled && (
                  <div className="card" style={{ padding: 24 }}>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 12, fontSize: '1.2rem' }}>
                      <span style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--bg-sage-soft)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--forest-primary)' }}>
                        <Bus size={19} />
                      </span>
                      Bus Transportation
                    </h3>
                    <div style={{ display: 'grid', gap: 6, fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                      <div><strong>Type:</strong> {selectedTrip.transportOptions.bus.acType} — {selectedTrip.transportOptions.bus.vehicleDetails}</div>
                      <div><strong>Pickup:</strong> {selectedTrip.transportOptions.bus.pickupLocation}</div>
                      <div><strong>Departure:</strong> {selectedTrip.transportOptions.bus.departureTime}</div>
                      <div><strong>Price:</strong> ₹{Number(selectedTrip.transportOptions.bus.price).toLocaleString('en-IN')} / person ({selectedTrip.transportOptions.bus.availableSeats} seats left)</div>
                    </div>
                  </div>
                )}

                {selectedTrip.transportOptions?.car?.enabled && (
                  <div className="card" style={{ padding: 24 }}>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 12, fontSize: '1.2rem' }}>
                      <span style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--bg-sage-soft)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--forest-primary)' }}>
                        <Car size={19} />
                      </span>
                      Car Transportation
                    </h3>
                    <div style={{ display: 'grid', gap: 6, fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                      <div><strong>Vehicle:</strong> {selectedTrip.transportOptions.car.vehicleType} (Seats: {selectedTrip.transportOptions.car.seatingCapacity})</div>
                      <div><strong>Pickup:</strong> {selectedTrip.transportOptions.car.pickupLocation}</div>
                      <div><strong>Departure:</strong> {selectedTrip.transportOptions.car.departureTime}</div>
                      <div><strong>Price:</strong> ₹{Number(selectedTrip.transportOptions.car.price).toLocaleString('en-IN')} / person ({selectedTrip.transportOptions.car.availableSeats} seats left)</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Day-Wise Itinerary & Activities */}
          {itinerary.length > 0 && (
            <div className="card" style={{ padding: 26, marginBottom: 28 }}>
              <h2 style={{ fontSize: '1.45rem', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={20} color="var(--sage-primary)" /> Day-Wise Itinerary &amp; Activities
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {itinerary.map((day, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: 16,
                      background: 'var(--bg-sage-soft)',
                      borderRadius: 12,
                      borderLeft: '4px solid var(--forest-primary)'
                    }}
                  >
                    <strong style={{ fontSize: '1rem', color: 'var(--forest-dark)' }}>
                      Day {day.dayNumber}: {day.title}
                    </strong>
                    <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', marginTop: 6, lineHeight: 1.65 }}>
                      {day.activities}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Accommodation & Group Travel Information */}
          <div className="form-row" style={{ marginBottom: 28 }}>
            {accommodation && (
              <div className="card" style={{ padding: 26 }}>
                <h2 style={{ fontSize: '1.38rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Hotel size={20} color="var(--sage-primary)" /> Accommodation &amp; Room Details
                </h2>
                <div style={{ display: 'grid', gap: 8, fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                  <div><strong>Hotel:</strong> {accommodation.hotelName}</div>
                  <div><strong>Address:</strong> {accommodation.address}</div>
                  <div><strong>Room Details:</strong> {accommodation.roomDetails}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={15} color="var(--sage-primary)" />
                    <span><strong>Check-in:</strong> {accommodation.checkInTime} · <strong>Check-out:</strong> {accommodation.checkOutTime}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--forest-primary)', fontWeight: 600 }}>
                    <CheckCircle2 size={16} />
                    <span>{accommodation.includedInPrice ? 'Included in Package Price' : 'Charged Separately'}</span>
                  </div>
                </div>
              </div>
            )}

            {selectedTrip && (
              <div className="card" style={{ padding: 26 }}>
                <h2 style={{ fontSize: '1.38rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Users size={20} color="var(--sage-primary)" /> Group Travel Information
                </h2>
                <div style={{ display: 'grid', gap: 8, fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                  <div><strong>Group Name:</strong> {activeGroup?.groupName || selectedTrip.groupName || `${selectedTrip.title} Explorers`}</div>
                  <div><strong>Departure Window:</strong> {selectedTrip.startDate} to {selectedTrip.endDate}</div>
                  <div><strong>Group Capacity:</strong> {activeGroup?.capacity || selectedTrip.totalSeats} travellers</div>
                  <div><strong>Available Spots:</strong> {selectedTrip.availableSeats} seats open</div>
                  <div><strong>Confirmed Members:</strong> {groupMemberCount} traveller(s)</div>
                  <div><strong>Pickup / Drop:</strong> {selectedTrip.pickupLocation}</div>
                </div>
              </div>
            )}
          </div>

          {/* Travel Guidelines & Safety */}
          {safety && (
            <div className="card" style={{ padding: 26, marginBottom: 32 }}>
              <h2 style={{ fontSize: '1.38rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={20} color="var(--sage-primary)" /> Travel Guidelines &amp; Safety Info
              </h2>
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 14 }}>
                {safety.guidelines}
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, fontSize: '0.88rem' }}>
                <div style={{ padding: 12, borderRadius: 10, background: 'var(--bg-sage-soft)' }}>
                  <strong style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}><Phone size={14} /> Emergency Helpline</strong>
                  <span style={{ color: 'var(--text-secondary)' }}>{safety.emergencyContact}</span>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: 'var(--bg-sage-soft)' }}>
                  <strong style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}><Phone size={14} /> Trip Organizer</strong>
                  <span style={{ color: 'var(--text-secondary)' }}>{safety.organizerContact}</span>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: 'var(--bg-sage-soft)' }}>
                  <strong style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}><MapPin size={14} /> Pickup &amp; Drop Info</strong>
                  <span style={{ color: 'var(--text-secondary)' }}>{safety.pickupDropInfo}</span>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Call-to-Action Banner */}
          {selectedTrip && (
            <div
              className="card"
              style={{
                padding: 28,
                background: 'linear-gradient(135deg, var(--forest-dark) 0%, var(--forest-primary) 100%)',
                color: '#fff',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 20
              }}
            >
              <div>
                <h2 style={{ color: '#fff', fontSize: '1.55rem', marginBottom: 4 }}>Ready to explore {destination.name}?</h2>
                <p style={{ color: '#d4e6d9', fontSize: '0.94rem' }}>
                  Reserve your seat in <strong>{selectedTrip.title}</strong> — ₹{Number(selectedTrip.basePrice).toLocaleString('en-IN')} / person.
                </p>
              </div>
              <button type="button" onClick={handleBookClick} className="btn btn-sage" style={{ padding: '13px 28px', fontSize: '0.98rem' }}>
                Book This Trip
              </button>
            </div>
          )}
        </div>
      </main>

      <BookingRequestModal
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        trip={selectedTrip}
        availableTrips={trips}
        defaultCategory={destination.category}
        destinationName={destination.name}
      />

      <Footer />
    </div>
  );
}
