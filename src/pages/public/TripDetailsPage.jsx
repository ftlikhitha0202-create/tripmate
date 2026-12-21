import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Calendar, Users, MapPin, Bus, Car, ArrowLeft, Hotel, ShieldCheck, Phone, Sparkles } from 'lucide-react';
import { getTripById, getItinerary, getAccommodation, getSafetyInfo } from '../../services/tripService';
import { getDestinationById } from '../../services/destinationService';
import { getDestinationGallery, DEFAULT_TRAVEL_FALLBACK } from '../../constants/travelImages';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import StatusBadge from '../../components/common/StatusBadge';
import BookingRequestModal from '../../components/travel/BookingRequestModal';

export default function TripDetailsPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const { currentUser, role } = useAuth();
  const { addToast } = useToast();

  const [trip, setTrip] = useState(null);
  const [destination, setDestination] = useState(null);
  const [itinerary, setItinerary] = useState([]);
  const [accommodation, setAccommodation] = useState(null);
  const [safety, setSafety] = useState(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    async function load() {
      const [t, it, acc, saf] = await Promise.all([
        getTripById(tripId),
        getItinerary(tripId),
        getAccommodation(tripId),
        getSafetyInfo(tripId)
      ]);
      setTrip(t);
      setItinerary(it || []);
      setAccommodation(acc || null);
      setSafety(saf || null);
      if (t?.destinationId) {
        const d = await getDestinationById(t.destinationId);
        setDestination(d);
      }
      setLoading(false);
    }
    load();
  }, [tripId]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <PublicNavbar />
        <div style={{ flex: 1, padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>Loading trip details...</div>
        <Footer />
      </div>
    );
  }
  if (!trip) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <PublicNavbar />
        <div style={{ flex: 1, padding: 60, textAlign: 'center' }}>
          <h2 style={{ marginBottom: 10 }}>Trip not found</h2>
          <Link to="/destinations" className="btn btn-primary">Explore Destinations</Link>
        </div>
        <Footer />
      </div>
    );
  }

  const gallery = getDestinationGallery(destination?.name || trip.title, [
    ...(trip.images || []),
    ...(destination?.images || [])
  ]);

  const handleBookClick = () => {
    if (!currentUser) {
      addToast('Please sign in to book this trip.', 'info');
      navigate('/customer-login');
    } else if (role === 'customer') {
      setBookingModalOpen(true);
    } else {
      addToast('Please use a customer account to submit a booking request.', 'warning');
      navigate('/admin');
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-page)' }}>
      <PublicNavbar />
      <section className="page-fade-in" style={{ flex: 1, padding: '36px 0 80px' }}>
        <div className="container">
          <Link
            to={destination ? `/destinations/${destination.id}` : '/destinations'}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--forest-primary)', fontWeight: 600, fontSize: '0.9rem', marginBottom: 20 }}
          >
            <ArrowLeft size={16} /> Back to {destination ? destination.name : 'Explore Destinations'}
          </Link>

          <div className="card" style={{ padding: 28, marginBottom: 28 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 28, alignItems: 'center' }}>
              <div>
                <img
                  src={gallery[activeImageIdx] || DEFAULT_TRAVEL_FALLBACK}
                  alt={trip.title}
                  onError={(e) => { e.currentTarget.src = DEFAULT_TRAVEL_FALLBACK; }}
                  style={{ width: '100%', height: 290, objectFit: 'cover', borderRadius: 14, marginBottom: 10 }}
                />
                {gallery.length > 1 && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    {gallery.slice(0, 4).map((url, idx) => (
                      <button
                        key={url + idx}
                        type="button"
                        onClick={() => setActiveImageIdx(idx)}
                        className={`gallery-thumb ${activeImageIdx === idx ? 'active' : ''}`}
                        style={{ padding: 0, background: 'none', flex: 1 }}
                      >
                        <img
                          src={url}
                          alt={`${trip.title} ${idx + 1}`}
                          onError={(e) => { e.currentTarget.src = DEFAULT_TRAVEL_FALLBACK; }}
                          style={{ width: '100%', height: 60, objectFit: 'cover', display: 'block' }}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <StatusBadge status={trip.computedStatus || trip.status} />
                {destination && (
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--sage-primary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 10 }}>
                    {destination.name}
                  </div>
                )}
                <h1 style={{ fontSize: '2.1rem', marginTop: 4, marginBottom: 12 }}>{trip.title}</h1>
                <p style={{ color: 'var(--text-secondary)', marginBottom: 18, lineHeight: 1.7 }}>{trip.description}</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.92rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}><Calendar size={16} color="var(--sage-primary)" /> {trip.duration} ({trip.startDate} to {trip.endDate})</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}><Users size={16} color="var(--sage-primary)" /> {trip.availableSeats} / {trip.totalSeats} seats available</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}><MapPin size={16} color="var(--sage-primary)" /> Pickup: {trip.pickupLocation}</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14, paddingTop: 16, borderTop: '1px solid var(--border-light)' }}>
                  <div>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block' }}>Base Price Per Person</span>
                    <div style={{ fontSize: '1.9rem', fontWeight: 700, color: 'var(--forest-dark)' }}>₹{Number(trip.basePrice).toLocaleString('en-IN')}</div>
                  </div>
                  <button onClick={handleBookClick} className="btn btn-primary" style={{ padding: '13px 26px' }}>
                    Book This Trip
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="form-row" style={{ marginBottom: 28 }}>
            {trip.transportOptions?.bus?.enabled && (
              <div className="card" style={{ padding: 22 }}>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}><Bus size={20} color="var(--sage-primary)" /> Bus Transportation</h3>
                <p><strong>Type:</strong> {trip.transportOptions.bus.acType} — {trip.transportOptions.bus.vehicleDetails}</p>
                <p><strong>Pickup:</strong> {trip.transportOptions.bus.pickupLocation} at {trip.transportOptions.bus.departureTime}</p>
                <p><strong>Price:</strong> ₹{Number(trip.transportOptions.bus.price).toLocaleString('en-IN')} / person ({trip.transportOptions.bus.availableSeats} seats left)</p>
              </div>
            )}
            {trip.transportOptions?.car?.enabled && (
              <div className="card" style={{ padding: 22 }}>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}><Car size={20} color="var(--sage-primary)" /> Car Transportation</h3>
                <p><strong>Vehicle:</strong> {trip.transportOptions.car.vehicleType} (Seats: {trip.transportOptions.car.seatingCapacity})</p>
                <p><strong>Pickup:</strong> {trip.transportOptions.car.pickupLocation} at {trip.transportOptions.car.departureTime}</p>
                <p><strong>Price:</strong> ₹{Number(trip.transportOptions.car.price).toLocaleString('en-IN')} / person ({trip.transportOptions.car.availableSeats} seats left)</p>
              </div>
            )}
          </div>

          {itinerary.length > 0 && (
            <div className="card" style={{ padding: 26, marginBottom: 28 }}>
              <h2 style={{ fontSize: '1.4rem', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={20} color="var(--sage-primary)" /> Day-Wise Itinerary &amp; Activities
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {itinerary.map((day, idx) => (
                  <div key={idx} style={{ padding: 14, background: 'var(--bg-sage-soft)', borderRadius: 10, borderLeft: '4px solid var(--forest-primary)' }}>
                    <strong>Day {day.dayNumber}: {day.title}</strong>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 4 }}>{day.activities}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="form-row">
            {accommodation && (
              <div className="card" style={{ padding: 26 }}>
                <h2 style={{ fontSize: '1.35rem', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Hotel size={20} color="var(--sage-primary)" /> Accommodation &amp; Room Details
                </h2>
                <p><strong>Hotel:</strong> {accommodation.hotelName}</p>
                <p><strong>Address:</strong> {accommodation.address}</p>
                <p><strong>Room Details:</strong> {accommodation.roomDetails}</p>
                <p><strong>Check-in / Check-out:</strong> {accommodation.checkInTime} / {accommodation.checkOutTime}</p>
                <p><strong>Included in Trip Price:</strong> {accommodation.includedInPrice ? 'Yes' : 'Charged Separately'}</p>
              </div>
            )}
            {safety && (
              <div className="card" style={{ padding: 26 }}>
                <h2 style={{ fontSize: '1.35rem', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={20} color="var(--sage-primary)" /> Travel Guidelines &amp; Safety
                </h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: 10 }}>{safety.guidelines}</p>
                <p style={{ fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 6 }}><Phone size={14} /> <strong>Emergency:</strong> {safety.emergencyContact}</p>
                <p style={{ fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 6 }}><Phone size={14} /> <strong>Organizer:</strong> {safety.organizerContact}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      <BookingRequestModal
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        trip={trip}
        defaultCategory={destination?.category}
        destinationName={destination?.name}
      />

      <Footer />
    </div>
  );
}
