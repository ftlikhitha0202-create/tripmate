import { MapPin, Calendar, ArrowRight } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { getDestinationImage, DEFAULT_TRAVEL_FALLBACK } from '../../constants/travelImages';

export default function DestinationCard({ destination, startingPrice, packageCount = 0, onSelect, actionLabel = 'View Details' }) {
  const image = getDestinationImage(destination.name, destination.images);

  return (
    <div className="card card-hover dest-card" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="dest-card-media" style={{ position: 'relative', height: 220, overflow: 'hidden' }}>
        <img
          src={image}
          alt={destination.name}
          onError={(e) => { e.currentTarget.src = DEFAULT_TRAVEL_FALLBACK; }}
          className="dest-card-img"
          style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
        <span
          className="badge badge-sage"
          style={{ position: 'absolute', top: 14, left: 14, background: 'rgba(255,255,255,0.94)', boxShadow: 'var(--shadow-xs)' }}
        >
          {destination.category || 'Nature'}
        </span>
        {packageCount > 0 && (
          <span
            className="badge"
            style={{ position: 'absolute', top: 14, right: 14, background: 'rgba(22,48,32,0.82)', color: '#fff' }}
          >
            {packageCount} {packageCount === 1 ? 'Package' : 'Packages'}
          </span>
        )}
      </div>

      <div className="card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 9 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <h3 style={{ fontSize: '1.28rem' }}>{destination.name}</h3>
          {destination.status && destination.status !== 'published' && <StatusBadge status={destination.status} />}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: '0.86rem' }}>
          <MapPin size={14} color="var(--sage-primary)" /> {destination.location}{destination.country ? `, ${destination.country}` : ''}
        </div>

        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.55, flex: 1 }}>
          {(destination.description || '').slice(0, 120)}
          {destination.description?.length > 120 ? '...' : ''}
        </p>

        {destination.bestTime && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: 'var(--sage-primary)', fontWeight: 600 }}>
            <Calendar size={14} /> Best time: {destination.bestTime}
          </div>
        )}

        <div
          style={{
            marginTop: 8,
            paddingTop: 12,
            borderTop: '1px solid var(--border-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10
          }}
        >
          <div>
            <span style={{ display: 'block', fontSize: '0.73rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Starting from
            </span>
            {startingPrice != null ? (
              <strong style={{ fontSize: '1.18rem', color: 'var(--forest-dark)' }}>
                ₹{Number(startingPrice).toLocaleString('en-IN')}
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 400 }}> /person</span>
              </strong>
            ) : (
              <strong style={{ fontSize: '0.92rem', color: 'var(--text-muted)' }}>On Request</strong>
            )}
          </div>
          {onSelect && (
            <button onClick={() => onSelect(destination)} className="btn btn-primary btn-sm">
              {actionLabel} <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
