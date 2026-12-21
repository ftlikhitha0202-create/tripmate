import { useMemo, useState } from 'react';
import { Search, Heart, RotateCcw, SlidersHorizontal, MapPin } from 'lucide-react';
import { TRIP_CATEGORIES } from '../../constants/tripOptions';
import DestinationCard from '../travel/DestinationCard';

const PRICE_FILTERS = [
  { id: 'all', label: 'Any Price' },
  { id: 'under6k', label: 'Under ₹6,000' },
  { id: '6kto8k', label: '₹6,000 – ₹8,000' },
  { id: 'above8k', label: 'Above ₹8,000' }
];

export default function CustomerExplore({
  destinations,
  destStats,
  wishlistIds,
  onToggleWishlist,
  onViewDestination,
  loading
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [priceFilter, setPriceFilter] = useState('all');
  const [sortBy, setSortBy] = useState('featured');

  const categories = useMemo(() => {
    const dynamic = destinations.map((d) => d.category).filter(Boolean);
    return Array.from(new Set([...dynamic, ...TRIP_CATEGORIES.slice(0, 8)]));
  }, [destinations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = destinations.filter((d) => {
      const matchSearch =
        !q ||
        (d.name || '').toLowerCase().includes(q) ||
        (d.location || '').toLowerCase().includes(q) ||
        (d.category || '').toLowerCase().includes(q) ||
        (d.description || '').toLowerCase().includes(q);
      const matchCat = category === 'All' || d.category === category;
      const minPrice = destStats[d.id]?.minPrice;
      let matchPrice = true;
      if (priceFilter === 'under6k') matchPrice = minPrice != null && minPrice < 6000;
      else if (priceFilter === '6kto8k') matchPrice = minPrice != null && minPrice >= 6000 && minPrice <= 8000;
      else if (priceFilter === 'above8k') matchPrice = minPrice != null && minPrice > 8000;
      return matchSearch && matchCat && matchPrice;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => (destStats[a.id]?.minPrice ?? Infinity) - (destStats[b.id]?.minPrice ?? Infinity));
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => (destStats[b.id]?.minPrice ?? -1) - (destStats[a.id]?.minPrice ?? -1));
    }
    if (sortBy === 'name') {
      return [...list].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }
    return list;
  }, [destinations, destStats, search, category, priceFilter, sortBy]);

  const hasFilters = search.trim() !== '' || category !== 'All' || priceFilter !== 'all' || sortBy !== 'featured';

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setPriceFilter('all');
    setSortBy('featured');
  };

  if (loading) {
    return (
      <div className="cd-loading">
        <div className="cd-spinner" />
        <span>Loading destinations from TripMate database...</span>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <div className="cd-section-head" style={{ marginBottom: 0 }}>
        <div>
          <h3>Explore Destinations</h3>
          <p>Discover curated destinations added by TripMate Admin — click View Details for full itineraries &amp; packages.</p>
        </div>
        <span className="badge badge-sage">
          {filtered.length} of {destinations.length} destinations
        </span>
      </div>

      {/* Search, Category, Price & Sort */}
      <div className="cd-filter-bar" style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} color="var(--cd-text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              className="form-control"
              style={{ paddingLeft: 38 }}
              placeholder="Search Goa, Ooty, Jaipur..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="form-control" value={priceFilter} onChange={(e) => setPriceFilter(e.target.value)} aria-label="Filter by price">
            {PRICE_FILTERS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
          <select className="form-control" value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort destinations">
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>
          {hasFilters && (
            <button type="button" onClick={resetFilters} className="btn btn-outline">
              <RotateCcw size={15} /> Reset Filters
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', paddingTop: 10, borderTop: '1px solid #f0e8da' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.8rem', fontWeight: 700, color: 'var(--cd-text-muted)', marginRight: 4 }}>
            <SlidersHorizontal size={14} /> Category:
          </span>
          <button type="button" className={`cd-chip ${category === 'All' ? 'active' : ''}`} onClick={() => setCategory('All')}>
            All
          </button>
          {categories.map((c) => (
            <button key={c} type="button" className={`cd-chip ${category === c ? 'active' : ''}`} onClick={() => setCategory(c)}>
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="cd-empty">
          <div className="cd-empty-icon"><MapPin size={26} /></div>
          <h3>No Destinations Found</h3>
          <p style={{ color: 'var(--cd-text-muted)', maxWidth: 420 }}>
            {destinations.length === 0
              ? 'No destinations have been published by Admin yet.'
              : 'No destinations match your current search, category, or price filters.'}
          </p>
          {hasFilters && (
            <button type="button" onClick={resetFilters} className="btn btn-primary btn-sm">
              <RotateCcw size={14} /> Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid-3">
          {filtered.map((d) => {
            const saved = wishlistIds.includes(d.id);
            return (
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
                  className="cd-wish-btn"
                  onClick={() => onToggleWishlist(d)}
                  title={saved ? 'Remove from Wishlist' : 'Save to Wishlist'}
                  aria-label={saved ? 'Remove from Wishlist' : 'Save to Wishlist'}
                >
                  <Heart size={16} fill={saved ? '#b91c1c' : 'none'} color={saved ? '#b91c1c' : '#163020'} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
