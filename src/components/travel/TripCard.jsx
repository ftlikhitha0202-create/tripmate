import { Calendar, Users, Bus, Car, ArrowRight } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { getDestinationImage, DEFAULT_TRAVEL_FALLBACK } from '../../constants/travelImages';

export default function TripCard({ trip, destinationName, onAction, actionLabel = 'View & Book' }) {
  const image = getDestinationImage(destinationName || trip.title, trip.images);
  const hasBus = trip.transportOptions?.bus?.enabled;
  const hasCar = trip.transportOptions?.car?.enabled;

  return (
    <div className="card card-hover" style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ position: 'relative', height: 200, overflow: 'hidden' }}>
        <img
          src={image}
          alt={trip.title}
          onError={(e) => { e.currentTarget.src = DEFAULT_TRAVEL_FALLBACK; }}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
        <div style={{ position: 'absolute', top: 14, right: 14 }}>
          <StatusBadge status={trip.computedStatus || trip.status} />
        </div>
      </div>

      <div className="card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {destinationName && (
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--sage-primary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {destinationName}
          </span>
        )}
        <h3 style={{ fontSize: '1.22rem' }}>{trip.title}</h3>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Calendar size={14} color="var(--sage-primary)" /> {trip.duration}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Users size={14} color="var(--sage-primary)" /> {trip.availableSeats} seats left
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {hasBus && (
            <span className="badge badge-sage">
              <Bus size={13} /> Bus (₹{trip.transportOptions.bus.price})
            </span>
          )}
          {hasCar && (
            <span className="badge badge-sage">
              <Car size={13} /> Car (₹{trip.transportOptions.car.price})
            </span>
          )}
        </div>

        <div style={{ marginTop: 'auto', paddingTop: 12, borderTop: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Base Price</span>
            <strong style={{ fontSize: '1.2rem', color: 'var(--forest-dark)' }}>₹{trip.basePrice}</strong>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}> / person</span>
          </div>
          {onAction && (
            <button onClick={() => onAction(trip)} className="btn btn-primary btn-sm">
              {actionLabel} <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
