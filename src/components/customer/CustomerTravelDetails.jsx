import { useMemo, useState } from 'react';
import {
  Phone, MessageCircle, Navigation, MapPin, Car, Bus, Calendar, Clock,
  ClipboardList, CheckCircle2, AlertTriangle, AlertCircle
} from 'lucide-react';
import {
  TRAVEL_STAGES,
  buildTelUrl,
  buildWhatsAppUrl,
  buildGoogleMapsDirectionsUrl,
  getTravelStageInfo
} from '../../utils/travelLinks';
import StatusBadge from '../common/StatusBadge';

export default function CustomerTravelDetails({
  bookings,
  payments,
  assignments,
  destMap,
  tableMissing,
  onGoToBookings,
  onExploreTrips
}) {
  const [sectionTab, setSectionTab] = useState('bookings');

  const verifiedBookingIds = useMemo(
    () => new Set(payments.filter((p) => p.status === 'Verified').map((p) => p.bookingId)),
    [payments]
  );

  // Expand every booking into individual trip travel entries (supports both single-trip & multi-trip!)
  const travelEntries = useMemo(() => {
    const entries = [];
    bookings.forEach((b) => {
      const payment =
        payments.find((p) => p.bookingId === b.id && p.status === 'Verified') ||
        payments.find((p) => p.bookingId === b.id && p.status === 'Pending Verification') ||
        payments.find((p) => p.bookingId === b.id) ||
        null;
      const isConfirmed = ['Confirmed', 'Completed'].includes(b.status) && verifiedBookingIds.has(b.id);

      if (Array.isArray(b.selectedTrips) && b.selectedTrips.length > 0) {
        b.selectedTrips.forEach((st) => {
          const assignment = assignments.find((a) => a.bookingId === b.id && a.tripId === st.tripId) || null;
          const stageInfo = getTravelStageInfo(b, payment, assignment);
          entries.push({
            key: `${b.id}-${st.tripId}`,
            booking: b,
            payment,
            isConfirmed,
            tripId: st.tripId,
            tripTitle: st.tripTitle || b.tripTitle,
            destinationName: st.destinationName || destMap[st.destinationId] || '—',
            travelDate: st.travelDate || b.startDate || '',
            endDate: st.endDate || b.endDate || '',
            numTravellers: Number(st.numTravellers || b.numTravellers || 1),
            transportType: assignment?.transportType || (st.transportType === 'bus' ? 'bus' : 'car'),
            assignment,
            stageInfo
          });
        });
      } else {
        const assignment = assignments.find((a) => a.bookingId === b.id && (a.tripId === b.tripId || !a.tripId)) || null;
        const stageInfo = getTravelStageInfo(b, payment, assignment);
        entries.push({
          key: `${b.id}-${b.tripId || 'single'}`,
          booking: b,
          payment,
          isConfirmed,
          tripId: b.tripId,
          tripTitle: b.tripTitle,
          destinationName: destMap[b.destinationId] || '—',
          travelDate: b.startDate || '',
          endDate: b.endDate || '',
          numTravellers: Number(b.numTravellers || 1),
          transportType: assignment?.transportType || (b.transportType === 'bus' ? 'bus' : 'car'),
          assignment,
          stageInfo
        });
      }
    });
    return entries;
  }, [bookings, payments, assignments, verifiedBookingIds, destMap]);

  // Strict security rule: ONLY confirmed bookings (payment verified) WITH an assigned driver!
  const driverAssignedEntries = travelEntries.filter((e) => e.isConfirmed && Boolean(e.assignment?.driver));
  const confirmedEntries = travelEntries.filter((e) => e.isConfirmed);

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="cd-section-head" style={{ marginBottom: 0 }}>
        <div>
          <h3>My Travel Details</h3>
          <p>Connected view of your bookings, assigned driver contact details, and Google Maps pickup navigation.</p>
        </div>
      </div>

      {tableMissing && (
        <div className="cd-notice">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Database Setup Note:</strong> Run <code>supabase/driver_travel_migration.sql</code> in your Supabase SQL Editor to enable real-time driver assignments and pickup navigation.
          </div>
        </div>
      )}

      {/* 3 Connected Stage Tabs */}
      <div className="cd-tabs-wrap" role="tablist">
        <button type="button" onClick={() => setSectionTab('bookings')} className={`cd-tab-btn ${sectionTab === 'bookings' ? 'active' : ''}`}>
          <ClipboardList size={15} />
          <span>1. My Bookings</span>
          <span className="cd-tab-count">{travelEntries.length}</span>
        </button>
        <button type="button" onClick={() => setSectionTab('driver')} className={`cd-tab-btn ${sectionTab === 'driver' ? 'active' : ''}`}>
          <Phone size={15} />
          <span>2. Contact Driver</span>
          <span className="cd-tab-count">{driverAssignedEntries.length}</span>
        </button>
        <button type="button" onClick={() => setSectionTab('navigation')} className={`cd-tab-btn ${sectionTab === 'navigation' ? 'active' : ''}`}>
          <Navigation size={15} />
          <span>3. Pickup Navigation</span>
          <span className="cd-tab-count">{confirmedEntries.length}</span>
        </button>
      </div>

      {/* STAGE 1: MY BOOKINGS + 7-STAGE LIVE TRACKER */}
      {sectionTab === 'bookings' && (
        travelEntries.length === 0 ? (
          <div className="cd-empty">
            <div className="cd-empty-icon"><ClipboardList size={26} /></div>
            <h3>No Trips Booked Yet</h3>
            <p style={{ color: 'var(--cd-text-muted)', maxWidth: 420 }}>
              Book a destination (or multiple trips!) to track every stage from approval to driver assignment and travel day.
            </p>
            <button type="button" onClick={onExploreTrips} className="btn btn-primary btn-sm">
              Book a Trip
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 16 }}>
            {travelEntries.map((entry) => {
              const { stageInfo } = entry;
              return (
                <div key={entry.key} className="card" style={{ padding: 22, display: 'grid', gap: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 6 }}>
                        <span className="badge badge-sage">{entry.booking.bookingCode}</span>
                        <span className="badge badge-sage" style={{ textTransform: 'capitalize' }}>
                          {entry.transportType === 'bus' ? <Bus size={12} /> : <Car size={12} />} {entry.transportType}
                        </span>
                        <StatusBadge
                          status={
                            stageInfo.closed
                              ? stageInfo.label
                              : stageInfo.stageIndex >= 6
                                ? 'Completed'
                                : stageInfo.stageIndex >= 3
                                  ? 'Confirmed'
                                  : 'Pending'
                          }
                        />
                      </div>
                      <h3 style={{ fontSize: '1.22rem' }}>{entry.destinationName} — {entry.tripTitle}</h3>
                      <div style={{ fontSize: '0.84rem', color: 'var(--cd-text-secondary)', marginTop: 3 }}>
                        {entry.travelDate || 'TBD'}{entry.endDate ? ` to ${entry.endDate}` : ''} · {entry.numTravellers} traveller(s)
                      </div>
                    </div>
                    <strong style={{ color: 'var(--cd-forest-800)', fontSize: '0.88rem' }}>{stageInfo.label}</strong>
                  </div>

                  {/* 7-Stage Progress Bar */}
                  {!stageInfo.closed && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(105px, 1fr))', gap: 6 }}>
                      {TRAVEL_STAGES.map((label, idx) => {
                        const done = idx <= stageInfo.stageIndex;
                        const active = idx === stageInfo.stageIndex;
                        return (
                          <div
                            key={label}
                            style={{
                              padding: '7px 8px',
                              borderRadius: 9,
                              fontSize: '0.7rem',
                              fontWeight: done ? 700 : 500,
                              textAlign: 'center',
                              background: active ? 'var(--cd-forest-800)' : done ? 'var(--cd-forest-100)' : 'var(--cd-beige-50)',
                              color: active ? '#fff' : done ? 'var(--cd-forest-900)' : 'var(--cd-text-muted)',
                              border: `1px solid ${active ? 'var(--cd-forest-800)' : done ? '#bdd4c5' : '#ebe1ce'}`
                            }}
                          >
                            {done && !active ? '✓ ' : ''}{label}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {entry.isConfirmed && entry.assignment?.driver && (
                      <button type="button" onClick={() => setSectionTab('driver')} className="btn btn-primary btn-sm">
                        <Phone size={14} /> Contact Driver
                      </button>
                    )}
                    {entry.isConfirmed && (
                      <button type="button" onClick={() => setSectionTab('navigation')} className="btn btn-outline btn-sm">
                        <Navigation size={14} /> Navigate to Pickup Point
                      </button>
                    )}
                    {!entry.isConfirmed && (
                      <button type="button" onClick={onGoToBookings} className="btn btn-ghost btn-sm">
                        Check Booking / Payment Status
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* STAGE 2: MY TRAVEL & DRIVER DETAILS (CALL + WHATSAPP) */}
      {sectionTab === 'driver' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="cd-info-box" style={{ fontSize: '0.86rem', color: 'var(--cd-text-secondary)' }}>
            <strong>My Travel &amp; Driver Details:</strong> Driver contact details are shown <strong>only</strong> for confirmed bookings after Admin assigns your Car or Bus driver.
          </div>

          {driverAssignedEntries.length === 0 ? (
            <div className="cd-empty">
              <div className="cd-empty-icon"><Car size={26} /></div>
              <h3>No Driver Assigned Yet</h3>
              <p style={{ color: 'var(--cd-text-muted)', maxWidth: 440 }}>
                Once your booking is confirmed (payment verified) and Admin assigns your Car or Bus driver, their name, phone, vehicle number, Call &amp; WhatsApp buttons will appear here automatically.
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
              {driverAssignedEntries.map((entry) => {
                const { assignment } = entry;
                const driver = assignment.driver;
                const vehicle = assignment.vehicle;
                const isBus = entry.transportType === 'bus';
                const pickupAddr = assignment.pickupLocation || assignment.pickupRef?.address || '';
                const pickupLandmark = assignment.pickupLandmark || assignment.pickupRef?.landmark || '';
                const telUrl = buildTelUrl(driver?.phone);
                const waUrl = buildWhatsAppUrl(
                  driver?.phone,
                  `Hi ${driver?.name || ''}, I am travelling with TripMate (Booking ${entry.booking.bookingCode}) for ${entry.destinationName} — ${entry.tripTitle}.`
                );
                const mapsUrl = buildGoogleMapsDirectionsUrl(pickupAddr, pickupLandmark);

                return (
                  <div key={entry.key} className="card" style={{ padding: 24, display: 'grid', gap: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <span className="badge badge-sage" style={{ textTransform: 'uppercase' }}>
                        {isBus ? <Bus size={13} /> : <Car size={13} />} {isBus ? 'Bus Details' : 'Car Details'}
                      </span>
                      <StatusBadge status={assignment.travelStage === 'Trip Completed' ? 'Completed' : assignment.travelStage === 'Ready to Travel' ? 'Confirmed' : 'Ongoing'} />
                    </div>

                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--cd-forest-600)', textTransform: 'uppercase' }}>
                        {entry.destinationName} · {entry.booking.bookingCode}
                      </div>
                      <h3 style={{ fontSize: '1.22rem', marginTop: 2 }}>{entry.tripTitle}</h3>
                    </div>

                    {/* Driver Info */}
                    <div className="cd-forest-box" style={{ display: 'grid', gap: 6, fontSize: '0.89rem' }}>
                      <div><strong>Driver Name:</strong> {driver?.name}</div>
                      <div><strong>Driver Phone:</strong> {driver?.phone}</div>
                      {!isBus ? (
                        <>
                          <div><strong>Car Model:</strong> {vehicle?.carModel || 'Assigned by Admin'}</div>
                          <div><strong>Car Registration Number:</strong> {vehicle?.carRegNumber || 'Will be shared shortly'}</div>
                        </>
                      ) : (
                        <>
                          <div><strong>Bus Operator:</strong> {vehicle?.busOperator || 'Assigned by Admin'}</div>
                          <div><strong>Bus Number:</strong> {vehicle?.busNumber || 'Will be shared shortly'}</div>
                          <div><strong>Bus Type:</strong> {vehicle?.busType || 'AC Coach'}</div>
                        </>
                      )}
                    </div>

                    {/* Pickup / Boarding Info */}
                    <div className="cd-info-box" style={{ display: 'grid', gap: 6, fontSize: '0.87rem' }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                        <MapPin size={15} color="var(--cd-forest-600)" style={{ flexShrink: 0, marginTop: 2 }} />
                        <span>
                          <strong>{isBus ? 'Boarding Point:' : 'Pickup Location:'}</strong>{' '}
                          {pickupAddr || 'Not added yet by Admin'}
                          {pickupLandmark ? ` (${pickupLandmark})` : ''}
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, color: 'var(--cd-text-secondary)' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <Calendar size={14} color="var(--cd-forest-600)" /> {assignment.pickupDate || entry.travelDate || 'TBD'}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <Clock size={14} color="var(--cd-forest-600)" /> {assignment.pickupTime || 'TBD'}
                        </span>
                      </div>
                    </div>

                    {/* Call, WhatsApp & Navigate Buttons */}
                    <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap' }}>
                      {telUrl && (
                        <a href={telUrl} className="btn btn-primary btn-sm" style={{ flex: '1 1 120px' }}>
                          <Phone size={15} /> Call Driver
                        </a>
                      )}
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-sm"
                          style={{ flex: '1 1 140px', background: '#1e7e46', color: '#fff', borderColor: '#1e7e46' }}
                        >
                          <MessageCircle size={15} /> WhatsApp Driver
                        </a>
                      )}
                      {mapsUrl && (
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-outline btn-sm"
                          style={{ width: '100%' }}
                        >
                          <Navigation size={15} /> Navigate to Pickup Point
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* STAGE 3: PICKUP NAVIGATION (GOOGLE MAPS DIRECTIONS) */}
      {sectionTab === 'navigation' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="cd-info-box" style={{ fontSize: '0.86rem', color: 'var(--cd-text-secondary)' }}>
            Clicking <strong>Navigate to Pickup Point</strong> opens Google Maps with turn-by-turn driving directions from your current location to the exact Car pickup location or Bus boarding point saved by Admin.
          </div>

          {confirmedEntries.length === 0 ? (
            <div className="cd-empty">
              <div className="cd-empty-icon"><Navigation size={26} /></div>
              <h3>No Confirmed Trips for Navigation</h3>
              <p style={{ color: 'var(--cd-text-muted)', maxWidth: 420 }}>
                Once your trip booking is confirmed and Admin saves the pickup or boarding address, directions will appear here.
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 14 }}>
              {confirmedEntries.map((entry) => {
                const isBus = entry.transportType === 'bus';
                const address = entry.assignment?.pickupLocation || entry.assignment?.pickupRef?.address || '';
                const landmark = entry.assignment?.pickupLandmark || entry.assignment?.pickupRef?.landmark || '';
                const mapsUrl = buildGoogleMapsDirectionsUrl(address, landmark);

                return (
                  <div key={entry.key} className="card" style={{ padding: 22, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                    <div style={{ flex: '1 1 280px' }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
                        <span className="badge badge-sage" style={{ textTransform: 'uppercase' }}>
                          {isBus ? <Bus size={12} /> : <Car size={12} />} {isBus ? 'Bus Boarding Point' : 'Car Pickup Location'}
                        </span>
                        <span className="badge badge-success">{entry.booking.bookingCode}</span>
                      </div>
                      <h3 style={{ fontSize: '1.18rem' }}>{entry.destinationName} — {entry.tripTitle}</h3>
                      {address ? (
                        <p style={{ display: 'flex', alignItems: 'flex-start', gap: 6, color: 'var(--cd-text-secondary)', fontSize: '0.9rem', marginTop: 6 }}>
                          <MapPin size={16} color="var(--cd-forest-600)" style={{ flexShrink: 0, marginTop: 2 }} />
                          <span>
                            {address}{landmark ? ` (${landmark})` : ''}
                          </span>
                        </p>
                      ) : (
                        <p style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#8a5a00', fontSize: '0.86rem', marginTop: 6 }}>
                          <AlertCircle size={16} style={{ flexShrink: 0 }} />
                          <span>Pickup address has not been added by Admin yet. Please check back soon or contact Help &amp; Support.</span>
                        </p>
                      )}
                      {entry.assignment && (
                        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.82rem', color: 'var(--cd-text-muted)', marginTop: 6 }}>
                          <span><Calendar size={12} style={{ verticalAlign: 'middle' }} /> {entry.assignment.pickupDate || entry.travelDate || 'TBD'}</span>
                          <span><Clock size={12} style={{ verticalAlign: 'middle' }} /> {entry.assignment.pickupTime || 'TBD'}</span>
                          {entry.assignment.driver && (
                            <span><CheckCircle2 size={12} style={{ verticalAlign: 'middle' }} /> Driver: {entry.assignment.driver.name}</span>
                          )}
                        </div>
                      )}
                    </div>

                    {mapsUrl ? (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary"
                      >
                        <Navigation size={16} /> Navigate to Pickup Point
                      </a>
                    ) : (
                      <button type="button" disabled className="btn btn-ghost">
                        Location Pending
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
