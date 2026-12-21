import { useMemo, useState } from 'react';
import {
  Search, RotateCcw, Calendar, Clock, Users, Bus, Car, Hotel, Compass, ArrowRight, Plus, CheckCircle2
} from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import MultiTripPlanner from './MultiTripPlanner';
import { getDestinationImage, DEFAULT_TRAVEL_FALLBACK } from '../../constants/travelImages';

export default function CustomerTrips({
  currentUser,
  userProfile,
  trips,
  destinations,
  destMap,
  accommodationsMap,
  groups,
  loading,
  selectedItems = [],
  selectedTripsTableMissing = false,
  onAddToMyTrips,
  onMultiTripSubmitted,
  onBookTrip,
  onViewDestination
}) {
  const [search, setSearch] = useState('');
  const [destFilter, setDestFilter] = useState('All');
  const [transportFilter, setTransportFilter] = useState('All');
  const [priceFilter, setPriceFilter] = useState('all');
  const [addingId, setAddingId] = useState('');

  const selectedTripIds = useMemo(() => new Set(selectedItems.map((i) => i.tripId)), [selectedItems]);

  const groupByTrip = useMemo(() => {
    const map = {};
    (groups || []).forEach((g) => { map[g.tripId] = g; });
    return map;
  }, [groups]);

  const filteredTrips = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trips.filter((t) => {
      const destName = destMap[t.destinationId] || '';
      const acc = accommodationsMap[t.id];
      const matchSearch =
        !q ||
        (t.title || '').toLowerCase().includes(q) ||
        destName.toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (acc?.hotelName || '').toLowerCase().includes(q);
      const matchDest = destFilter === 'All' || t.destinationId === destFilter;
      const matchTransport =
        transportFilter === 'All' ||
        (transportFilter === 'bus' && t.transportOptions?.bus?.enabled) ||
        (transportFilter === 'car' && t.transportOptions?.car?.enabled);
      const price = Number(t.basePrice || 0);
      let matchPrice = true;
      if (priceFilter === 'under6k') matchPrice = price < 6000;
      else if (priceFilter === '6kto8k') matchPrice = price >= 6000 && price <= 8000;
      else if (priceFilter === 'above8k') matchPrice = price > 8000;
      return matchSearch && matchDest && matchTransport && matchPrice;
    });
  }, [trips, destMap, accommodationsMap, search, destFilter, transportFilter, priceFilter]);

  const hasFilters = search.trim() !== '' || destFilter !== 'All' || transportFilter !== 'All' || priceFilter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setDestFilter('All');
    setTransportFilter('All');
    setPriceFilter('all');
  };

  if (loading) {
    return (
      <div className="cd-loading">
        <div className="cd-spinner" />
        <span>Loading available trip packages...</span>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <div className="cd-section-head" style={{ marginBottom: 0 }}>
        <div>
          <h3>Available Trips &amp; Multi-Trip Planner</h3>
          <p>Add one or multiple destinations to <strong>My Selected Trips</strong> and submit them together under one booking request.</p>
        </div>
        <span className="badge badge-sage">{filteredTrips.length} packages</span>
      </div>

      {/* Persistent Multi-Trip Selection & Booking Summary Section */}
      <MultiTripPlanner
        currentUser={currentUser}
        userProfile={userProfile}
        selectedItems={selectedItems}
        tableMissing={selectedTripsTableMissing}
        trips={trips}
        destinations={destinations}
        destMap={destMap}
        onSubmitted={onMultiTripSubmitted}
      />

      {/* Filters */}
      <div className="cd-filter-bar">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} color="var(--cd-text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              className="form-control"
              style={{ paddingLeft: 38 }}
              placeholder="Search packages or hotels..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="form-control" value={destFilter} onChange={(e) => setDestFilter(e.target.value)} aria-label="Filter by destination">
            <option value="All">All Destinations</option>
            {destinations.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <select className="form-control" value={transportFilter} onChange={(e) => setTransportFilter(e.target.value)} aria-label="Filter by transport">
            <option value="All">Bus or Car</option>
            <option value="bus">Bus Available</option>
            <option value="car">Car Available</option>
          </select>
          <select className="form-control" value={priceFilter} onChange={(e) => setPriceFilter(e.target.value)} aria-label="Filter by price">
            <option value="all">Any Price</option>
            <option value="under6k">Under ₹6,000</option>
            <option value="6kto8k">₹6,000 – ₹8,000</option>
            <option value="above8k">Above ₹8,000</option>
          </select>
          {hasFilters && (
            <button type="button" onClick={resetFilters} className="btn btn-outline">
              <RotateCcw size={15} /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Trip Package Cards */}
      {filteredTrips.length === 0 ? (
        <div className="cd-empty">
          <div className="cd-empty-icon"><Compass size={26} /></div>
          <h3>No Trip Packages Match</h3>
          <p style={{ color: 'var(--cd-text-muted)', maxWidth: 420 }}>
            {trips.length === 0
              ? 'No trip packages have been published by Admin yet. Please check back shortly.'
              : 'Try adjusting your search or filter selections.'}
          </p>
          {hasFilters && (
            <button type="button" onClick={resetFilters} className="btn btn-primary btn-sm">
              <RotateCcw size={14} /> Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid-3">
          {filteredTrips.map((trip) => {
            const destName = destMap[trip.destinationId] || 'TripMate Destination';
            const image = getDestinationImage(destName || trip.title, trip.images);
            const acc = accommodationsMap[trip.id];
            const group = groupByTrip[trip.id];
            const memberCount = group?.members ? Object.keys(group.members).length : 0;
            const hasBus = trip.transportOptions?.bus?.enabled;
            const hasCar = trip.transportOptions?.car?.enabled;
            const status = trip.computedStatus || trip.status;
            const unavailable = ['Fully Booked', 'Cancelled', 'Paused', 'Completed'].includes(status);

            return (
              <div key={trip.id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ position: 'relative', height: 205, overflow: 'hidden' }}>
                  <img
                    src={image}
                    alt={trip.title}
                    onError={(e) => { e.currentTarget.src = DEFAULT_TRAVEL_FALLBACK; }}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div style={{ position: 'absolute', top: 14, right: 14 }}>
                    <StatusBadge status={status} />
                  </div>
                  <span
                    className="badge"
                    style={{ position: 'absolute', bottom: 12, left: 12, background: 'rgba(22,48,32,0.86)', color: '#f5efe3' }}
                  >
                    {destName}
                  </span>
                </div>

                <div className="card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <h3 style={{ fontSize: '1.22rem', color: 'var(--cd-forest-900)' }}>{trip.title}</h3>

                  <div style={{ display: 'grid', gap: 6, fontSize: '0.84rem', color: 'var(--cd-text-secondary)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <Clock size={14} color="var(--cd-forest-600)" />
                      <span><strong>Duration:</strong> {trip.duration || 'Flexible'}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <Calendar size={14} color="var(--cd-forest-600)" />
                      <span>
                        <strong>Dates:</strong> {trip.startDate ? `${trip.startDate}${trip.endDate ? ` to ${trip.endDate}` : ''}` : 'TBD'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <Hotel size={14} color="var(--cd-forest-600)" />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <strong>Stay:</strong> {acc?.hotelName || 'Stay details on request'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <Users size={14} color="var(--cd-forest-600)" />
                      <span>
                        <strong>Group:</strong> {group?.groupName || `${trip.title} Group`} ({memberCount}/{group?.capacity || trip.totalSeats} joined · {trip.availableSeats} left)
                      </span>
                    </div>
                  </div>

                  {/* Transport options */}
                  <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginTop: 2 }}>
                    {hasBus && (
                      <span className="badge badge-sage">
                        <Bus size={12} /> Bus +₹{Number(trip.transportOptions.bus.price || 0).toLocaleString('en-IN')}
                      </span>
                    )}
                    {hasCar && (
                      <span className="badge badge-sage">
                        <Car size={12} /> Car +₹{Number(trip.transportOptions.car.price || 0).toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: 12,
                      borderTop: '1px solid #f0e8da',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      flexWrap: 'wrap'
                    }}
                  >
                    <div>
                      <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--cd-text-muted)', textTransform: 'uppercase' }}>
                        Per Person
                      </span>
                      <strong style={{ fontSize: '1.25rem', color: 'var(--cd-forest-900)' }}>
                        ₹{Number(trip.basePrice || 0).toLocaleString('en-IN')}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                      {trip.destinationId && (
                        <button
                          type="button"
                          onClick={() => onViewDestination(trip.destinationId)}
                          className="btn btn-ghost btn-sm"
                        >
                          Details
                        </button>
                      )}
                      {onAddToMyTrips && (
                        <button
                          type="button"
                          disabled={unavailable || selectedTripIds.has(trip.id) || addingId === trip.id}
                          onClick={async () => {
                            setAddingId(trip.id);
                            try {
                              await onAddToMyTrips(trip);
                            } finally {
                              setAddingId('');
                            }
                          }}
                          className={`btn btn-sm ${selectedTripIds.has(trip.id) ? 'btn-ghost' : 'btn-outline'}`}
                        >
                          {selectedTripIds.has(trip.id) ? (
                            <><CheckCircle2 size={14} /> Added</>
                          ) : addingId === trip.id ? (
                            'Adding...'
                          ) : (
                            <><Plus size={14} /> Add to My Trips</>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={unavailable}
                        onClick={() => onBookTrip(trip)}
                        className="btn btn-primary btn-sm"
                      >
                        {unavailable ? status : 'Book Now'} {!unavailable && <ArrowRight size={14} />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
