import { Heart, Trash2, AlertTriangle } from 'lucide-react';
import DestinationCard from '../travel/DestinationCard';

export default function CustomerWishlist({
  destinations,
  wishlistIds,
  destStats,
  tableMissing,
  loading,
  error,
  onToggleWishlist,
  onViewDestination,
  onExplore
}) {
  const savedDestinations = destinations.filter((d) => wishlistIds.includes(d.id));

  if (loading) {
    return (
      <div className="cd-loading">
        <div className="cd-spinner" />
        <span>Loading your saved destinations...</span>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="cd-section-head" style={{ marginBottom: 0 }}>
        <div>
          <h3>My Wishlist</h3>
          <p>Your favourite TripMate destinations saved directly to your account.</p>
        </div>
        <span className="badge badge-sage">{savedDestinations.length} saved</span>
      </div>

      {tableMissing && (
        <div className="cd-notice">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Database Setup Required:</strong> The <code>public.wishlists</code> table is not created in Supabase yet. Run <code>supabase/customer_dashboard_migration.sql</code> in your Supabase SQL Editor to enable account-synced wishlists with Row Level Security.
          </div>
        </div>
      )}

      {error && (
        <div className="cd-error-banner">
          <AlertTriangle size={18} style={{ flexShrink: 0 }} />
          <span>Could not load wishlist: {error}</span>
        </div>
      )}

      {savedDestinations.length === 0 ? (
        <div className="cd-empty">
          <div className="cd-empty-icon"><Heart size={26} /></div>
          <h3>Your Wishlist is Empty</h3>
          <p style={{ color: 'var(--cd-text-muted)', maxWidth: 420 }}>
            Tap the heart icon on any destination card to save it here for quick comparison and booking later.
          </p>
          <button type="button" onClick={onExplore} className="btn btn-primary btn-sm">
            Explore Destinations
          </button>
        </div>
      ) : (
        <div className="grid-3">
          {savedDestinations.map((d) => (
            <div key={d.id} style={{ position: 'relative' }}>
              <DestinationCard
                destination={d}
                startingPrice={destStats[d.id]?.minPrice}
                packageCount={destStats[d.id]?.count || 0}
                actionLabel="View Details"
                onSelect={() => onViewDestination(d.id)}
              />
              <button
                type="button"
                onClick={() => onToggleWishlist(d)}
                className="btn btn-danger btn-sm"
                style={{ position: 'absolute', top: 14, right: 14, padding: '7px 10px', zIndex: 3 }}
                title="Remove from Wishlist"
                aria-label={`Remove ${d.name} from Wishlist`}
              >
                <Trash2 size={14} /> Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
