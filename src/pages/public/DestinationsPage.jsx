import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, RotateCcw, Compass, Info } from 'lucide-react';
import { subscribeDestinations } from '../../services/destinationService';
import { subscribeTrips } from '../../services/tripService';
import { STARTER_DESTINATIONS } from '../../constants/seedDestinations';
import { TRIP_CATEGORIES, DURATION_FILTERS } from '../../constants/tripOptions';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import DestinationCard from '../../components/travel/DestinationCard';
import TripCard from '../../components/travel/TripCard';

const PRICE_RANGES = [
  { id: 'all', label: 'Any Price' },
  { id: 'under6k', label: 'Under ₹6,000' },
  { id: '6kto8k', label: '₹6,000 – ₹8,000' },
  { id: 'above8k', label: 'Above ₹8,000' }
];

export default function DestinationsPage() {
  const [dbDestinations, setDbDestinations] = useState([]);
  const [dbTrips, setDbTrips] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [priceFilter, setPriceFilter] = useState('all');
  const [durationFilter, setDurationFilter] = useState('all');
  const [transportFilter, setTransportFilter] = useState('all');
  const [sortBy, setSortBy] = useState('featured');

  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    let destReady = false;
    let tripReady = false;
    const markReady = () => {
      if (destReady && tripReady) setLoaded(true);
    };
    const u1 = subscribeDestinations((rows) => {
      setDbDestinations(rows || []);
      destReady = true;
      markReady();
    }, true);
    const u2 = subscribeTrips((rows) => {
      setDbTrips(rows || []);
      tripReady = true;
      markReady();
    });
    return () => { u1(); u2(); };
  }, []);

  // Use live Supabase records whenever available; show starter preview only when DB is empty.
  const usingStarterPreview = loaded && dbDestinations.length === 0;
  const destinations = usingStarterPreview ? STARTER_DESTINATIONS : dbDestinations;
  const trips = useMemo(() => {
    if (usingStarterPreview) {
      return STARTER_DESTINATIONS.flatMap((d) => d.trips || []);
    }
    return dbTrips;
  }, [usingStarterPreview, dbTrips]);

  // Compute starting price & package count per destination
  const destStats = useMemo(() => {
    const map = {};
    for (const d of destinations) {
      const destTrips = trips.filter((t) => t.destinationId === d.id);
      const prices = destTrips.map((t) => Number(t.basePrice || 0)).filter((p) => p > 0);
      map[d.id] = {
        packageCount: destTrips.length,
        startingPrice: prices.length > 0 ? Math.min(...prices) : null
      };
    }
    return map;
  }, [destinations, trips]);

  // Build unique categories from shared options + any custom categories from Supabase
  const categories = useMemo(() => {
    const set = new Set(TRIP_CATEGORIES);
    destinations.forEach((d) => {
      if (d.category) set.add(d.category);
    });
    return Array.from(set);
  }, [destinations]);

  const toggleCategory = (cat) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const parseDurationDays = (duration = '') => {
    const match = String(duration).match(/(\d+)/);
    return match ? Number(match[1]) : 0;
  };

  // Filter & sort destinations
  const filteredDestinations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = destinations.filter((d) => {
      const destTrips = trips.filter((t) => t.destinationId === d.id);
      const matchesSearch =
        !q ||
        (d.name || '').toLowerCase().includes(q) ||
        (d.location || '').toLowerCase().includes(q) ||
        (d.category || '').toLowerCase().includes(q) ||
        (d.description || '').toLowerCase().includes(q);
      const matchesCategory =
        selectedCategories.length === 0 || selectedCategories.includes(d.category);

      const startPrice = destStats[d.id]?.startingPrice;
      let matchesPrice = true;
      if (priceFilter === 'under6k') matchesPrice = startPrice != null && startPrice < 6000;
      else if (priceFilter === '6kto8k') matchesPrice = startPrice != null && startPrice >= 6000 && startPrice <= 8000;
      else if (priceFilter === 'above8k') matchesPrice = startPrice != null && startPrice > 8000;

      let matchesDuration = true;
      if (durationFilter !== 'all') {
        matchesDuration = destTrips.some((t) => {
          const days = parseDurationDays(t.duration);
          if (durationFilter === 'short') return days > 0 && days <= 2;
          if (durationFilter === 'medium') return days >= 3 && days <= 4;
          if (durationFilter === 'long') return days >= 5;
          return true;
        });
      }

      let matchesTransport = true;
      if (transportFilter === 'bus') {
        matchesTransport = destTrips.some((t) => t.transportOptions?.bus?.enabled);
      } else if (transportFilter === 'car') {
        matchesTransport = destTrips.some((t) => t.transportOptions?.car?.enabled);
      }

      return matchesSearch && matchesCategory && matchesPrice && matchesDuration && matchesTransport;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => (destStats[a.id]?.startingPrice ?? Infinity) - (destStats[b.id]?.startingPrice ?? Infinity));
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => (destStats[b.id]?.startingPrice ?? -1) - (destStats[a.id]?.startingPrice ?? -1));
    }
    if (sortBy === 'name') {
      return [...list].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }
    return list;
  }, [destinations, trips, searchQuery, selectedCategories, priceFilter, durationFilter, transportFilter, sortBy, destStats]);

  const destMap = useMemo(() => Object.fromEntries(destinations.map((d) => [d.id, d.name])), [destinations]);

  const filteredTrips = useMemo(() => {
    const allowedDestIds = new Set(filteredDestinations.map((d) => d.id));
    return trips.filter((t) => {
      if (!allowedDestIds.has(t.destinationId)) return false;
      if (transportFilter === 'bus' && !t.transportOptions?.bus?.enabled) return false;
      if (transportFilter === 'car' && !t.transportOptions?.car?.enabled) return false;
      if (durationFilter !== 'all') {
        const days = parseDurationDays(t.duration);
        if (durationFilter === 'short' && !(days > 0 && days <= 2)) return false;
        if (durationFilter === 'medium' && !(days >= 3 && days <= 4)) return false;
        if (durationFilter === 'long' && !(days >= 5)) return false;
      }
      return true;
    });
  }, [trips, filteredDestinations, transportFilter, durationFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategories.length > 0 ||
    priceFilter !== 'all' ||
    durationFilter !== 'all' ||
    transportFilter !== 'all' ||
    sortBy !== 'featured';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategories([]);
    setPriceFilter('all');
    setDurationFilter('all');
    setTransportFilter('all');
    setSortBy('featured');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-page)' }}>
      <PublicNavbar />

      {/* Page Banner */}
      <section
        style={{
          background: 'linear-gradient(135deg, var(--forest-dark) 0%, var(--forest-primary) 65%, var(--sage-primary) 100%)',
          color: '#ffffff',
          padding: '54px 0 46px'
        }}
      >
        <div className="container" style={{ textAlign: 'center', maxWidth: 760 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 14px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.14)',
              color: '#d4e9da',
              fontSize: '0.78rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              marginBottom: 14
            }}
          >
            <Compass size={14} /> Explore Destinations
          </span>
          <h1 style={{ color: '#ffffff', fontSize: 'clamp(2rem, 3.8vw, 2.85rem)', marginBottom: 12 }}>
            Discover Your Next Group Adventure
          </h1>
          <p style={{ color: '#e2eee5', fontSize: '1.02rem' }}>
            Handpicked Indian destinations with curated itineraries, comfortable Bus &amp; Car transport, verified stays, and friendly group departures.
          </p>
        </div>
      </section>

      <main className="page-fade-in" style={{ flex: 1, padding: '44px 0 80px' }}>
        <div className="container">
          {usingStarterPreview && (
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
                marginBottom: 24,
                border: '1px solid rgba(29, 92, 110, 0.16)'
              }}
            >
              <Info size={18} style={{ flexShrink: 0 }} />
              <span>
                Showing starter destinations while your Supabase database is empty. Run <strong>supabase/seed_destinations.sql</strong> in your Supabase SQL Editor (or add destinations from Admin Dashboard) to switch to live database records.
              </span>
            </div>
          )}

          {/* Search & Filters Bar */}
          <div className="card" style={{ padding: 20, marginBottom: 32 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: 14,
                alignItems: 'end'
              }}
            >
              <div style={{ gridColumn: 'span 1' }}>
                <label className="form-label" style={{ display: 'block', marginBottom: 6 }}>Search Destination</label>
                <div style={{ position: 'relative' }}>
                  <Search
                    size={17}
                    color="var(--text-muted)"
                    style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
                  />
                  <input
                    className="form-control"
                    style={{ paddingLeft: 40 }}
                    placeholder="Goa, Pondicherry, beaches, hills..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 6 }}>
                  <SlidersHorizontal size={14} color="var(--sage-primary)" /> Price Range
                </label>
                <select className="form-control" value={priceFilter} onChange={(e) => setPriceFilter(e.target.value)}>
                  {PRICE_RANGES.map((r) => (
                    <option key={r.id} value={r.id}>{r.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: 6 }}>Duration</label>
                <select className="form-control" value={durationFilter} onChange={(e) => setDurationFilter(e.target.value)}>
                  {DURATION_FILTERS.map((d) => (
                    <option key={d.id} value={d.id}>{d.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: 6 }}>Transport</label>
                <select className="form-control" value={transportFilter} onChange={(e) => setTransportFilter(e.target.value)}>
                  <option value="all">Bus or Car</option>
                  <option value="bus">Bus Available</option>
                  <option value="car">Car Available</option>
                </select>
              </div>

              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: 6 }}>Sort By</label>
                <select className="form-control" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                  <option value="featured">Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="name">Name (A – Z)</option>
                </select>
              </div>
            </div>

            <div
              style={{
                marginTop: 16,
                paddingTop: 14,
                borderTop: '1px solid var(--border-light)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                <span className="form-label" style={{ margin: 0 }}>
                  Trip Categories {selectedCategories.length > 0 ? `(${selectedCategories.length} selected)` : '(Select one or more)'}
                </span>
                {hasActiveFilters && (
                  <button type="button" onClick={resetFilters} className="btn btn-outline btn-sm">
                    <RotateCcw size={14} /> Reset Filters
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setSelectedCategories([])}
                  className={`btn btn-sm ${selectedCategories.length === 0 ? 'btn-primary' : 'btn-ghost'}`}
                >
                  All Categories
                </button>
                {categories.map((cat) => {
                  const active = selectedCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`btn btn-sm ${active ? 'btn-primary' : 'btn-ghost'}`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Destinations Grid */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
            <h2 style={{ fontSize: '1.6rem' }}>All Destinations</h2>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Showing {filteredDestinations.length} of {destinations.length} destinations
            </span>
          </div>

          {!loaded ? (
            <div className="card" style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading destinations...
            </div>
          ) : filteredDestinations.length === 0 ? (
            <div className="card" style={{ padding: 48, textAlign: 'center' }}>
              <h3 style={{ marginBottom: 8 }}>No destinations match your filters</h3>
              <p style={{ color: 'var(--text-muted)', marginBottom: 18 }}>
                Try clearing your search or choosing a different category or price range.
              </p>
              <button type="button" onClick={resetFilters} className="btn btn-primary btn-sm">
                <RotateCcw size={14} /> Show All Destinations
              </button>
            </div>
          ) : (
            <div className="grid-3" style={{ marginBottom: 56 }}>
              {filteredDestinations.map((d) => (
                <DestinationCard
                  key={d.id}
                  destination={d}
                  startingPrice={destStats[d.id]?.startingPrice}
                  packageCount={destStats[d.id]?.packageCount || 0}
                  onSelect={(dest) => navigate(`/destinations/${dest.id}`)}
                  actionLabel="View Details"
                />
              ))}
            </div>
          )}

          {/* Available Group Trip Packages */}
          {filteredTrips.length > 0 && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
                <h2 style={{ fontSize: '1.6rem' }}>Available Trip Packages</h2>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  {filteredTrips.length} {filteredTrips.length === 1 ? 'package' : 'packages'} open for booking
                </span>
              </div>
              <div className="grid-3">
                {filteredTrips.map((trip) => (
                  <TripCard
                    key={trip.id}
                    trip={trip}
                    destinationName={destMap[trip.destinationId]}
                    actionLabel="View Package"
                    onAction={() =>
                      trip.isStarterPreview
                        ? navigate(`/destinations/${trip.destinationId}`)
                        : navigate(`/trips/${trip.id}`)
                    }
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
