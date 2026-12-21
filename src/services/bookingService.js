import { supabase, createRealtimeChannel } from '../config/supabase';
import { sendNotification, notifyAllAdmins } from './notificationService';
import { clearSelectedTrips } from './tripCartService';

function generateBookingCode() {
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `TM-${new Date().getFullYear()}-${rand}`;
}

const mapBooking = (b) => ({
  ...b,
  bookingCode: b.booking_code,
  customerId: b.customer_id,
  customerName: b.customer_name,
  customerEmail: b.customer_email,
  tripId: b.trip_id,
  tripTitle: b.trip_title,
  destinationId: b.destination_id,
  startDate: b.start_date,
  endDate: b.end_date,
  transportType: b.transport_type,
  numTravellers: Number(b.num_travellers),
  baseAmount: Number(b.base_amount),
  transportAmount: Number(b.transport_amount),
  additionalCharges: Number(b.additional_charges),
  finalAmount: Number(b.final_amount),
  selectedTrips: Array.isArray(b.selected_trips) ? b.selected_trips : [],
  adminInstructions: b.admin_instructions,
  rejectionReason: b.rejection_reason,
  createdAt: b.created_at,
  updatedAt: b.updated_at
});

export async function submitBookingRequest({
  customerId,
  customerName,
  customerEmail,
  trip,
  transportType,
  numTravellers,
  travellers,
  startDate,
  endDate
}) {
  const count = Number(numTravellers);
  if (count < 1) throw new Error('At least 1 traveller is required.');
  if (count > Number(trip.availableSeats)) {
    throw new Error(`Only ${trip.availableSeats} seats available for this trip.`);
  }

  const transportOption = trip.transportOptions?.[transportType];
  if (!transportOption || !transportOption.enabled) {
    throw new Error(`Selected transportation (${transportType}) is not available for this trip.`);
  }
  if (count > Number(transportOption.availableSeats)) {
    throw new Error(`Only ${transportOption.availableSeats} ${transportType} seats available.`);
  }

  const baseAmount = Number(trip.basePrice) * count;
  const transportAmount = Number(transportOption.price || 0) * count;
  const finalAmount = baseAmount + transportAmount;
  const bookingCode = generateBookingCode();

  const { data: row, error } = await supabase
    .from('bookings')
    .insert({
      booking_code: bookingCode,
      customer_id: customerId,
      customer_name: customerName,
      customer_email: customerEmail,
      trip_id: trip.id,
      trip_title: trip.title,
      destination_id: trip.destinationId,
      start_date: startDate || trip.startDate || null,
      end_date: endDate || trip.endDate || null,
      transport_type: transportType,
      num_travellers: count,
      travellers,
      base_amount: baseAmount,
      transport_amount: transportAmount,
      additional_charges: 0,
      final_amount: finalAmount,
      status: 'Pending'
    })
    .select()
    .single();
  if (error) throw new Error(error.message);

  await sendNotification(customerId, {
    title: 'Booking Request Submitted',
    message: `Your booking request ${bookingCode} for "${trip.title}" is now Pending admin review.`,
    type: 'info'
  });

  await notifyAllAdmins({
    title: 'New Booking Request',
    message: `${customerName} requested ${count} seat(s) on "${trip.title}" (${bookingCode}).`,
    type: 'info'
  });

  return mapBooking(row);
}

export async function submitMultiTripBooking({
  customerId,
  customerName,
  customerEmail,
  selectedTrips = [],
  travellerNote = ''
}) {
  if (!customerId) throw new Error('Please sign in to submit a booking request.');
  if (!Array.isArray(selectedTrips) || selectedTrips.length === 0) {
    throw new Error('Please add at least one trip before submitting.');
  }

  const baseAmount = selectedTrips.reduce((sum, t) => sum + Number(t.baseTotal || 0), 0);
  const transportAmount = selectedTrips.reduce((sum, t) => sum + Number(t.transportTotal || 0), 0);
  const finalAmount = selectedTrips.reduce((sum, t) => sum + Number(t.totalPrice || 0), 0);
  const maxTravellers = Math.max(...selectedTrips.map((t) => Number(t.numTravellers || 1)));

  const uniqueDestNames = Array.from(new Set(selectedTrips.map((t) => t.destinationName || t.tripTitle).filter(Boolean)));
  const combinedTitle =
    selectedTrips.length === 1
      ? selectedTrips[0].tripTitle
      : `${uniqueDestNames.join(' + ')} (${selectedTrips.length} Trips)`;

  const startDates = selectedTrips.map((t) => t.travelDate).filter(Boolean).sort();
  const endDates = selectedTrips.map((t) => t.endDate || t.travelDate).filter(Boolean).sort();
  const transportModes = Array.from(new Set(selectedTrips.map((t) => t.transportType).filter(Boolean)));
  const combinedTransport = transportModes.length === 1 ? transportModes[0] : 'mixed';

  // Duplicate submission guard: prevent submitting the exact same multi-trip request twice within 2 minutes
  const twoMinAgo = new Date(Date.now() - 2 * 60 * 1000).toISOString();
  const { data: recent } = await supabase
    .from('bookings')
    .select('id, booking_code')
    .eq('customer_id', customerId)
    .eq('status', 'Pending')
    .eq('trip_title', combinedTitle)
    .eq('final_amount', finalAmount)
    .gte('created_at', twoMinAgo)
    .limit(1);

  if (recent && recent.length > 0) {
    throw new Error(`This trip request was already submitted (${recent[0].booking_code}). Check My Booking Status.`);
  }

  const bookingCode = generateBookingCode();

  // Store readable breakdown inside travellers array too so it renders even if selected_trips column isn't migrated yet
  const summaryLines = selectedTrips.map(
    (t, idx) =>
      `Trip ${idx + 1}: ${t.destinationName || 'Trip'} — ${t.tripTitle} | ${t.duration || 'TBD'} | ${t.travelDate || 'TBD'}${t.endDate ? ` to ${t.endDate}` : ''} | ${t.numTravellers} traveller(s) | ${(t.transportType || 'bus').toUpperCase()} | ₹${Number(t.totalPrice || 0).toLocaleString('en-IN')}${t.notes ? ` | Note: ${t.notes}` : ''}`
  );
  if (travellerNote.trim()) summaryLines.push(`Customer Note: ${travellerNote.trim()}`);

  const baseInsert = {
    booking_code: bookingCode,
    customer_id: customerId,
    customer_name: customerName,
    customer_email: customerEmail,
    trip_id: selectedTrips[0].tripId || null,
    trip_title: combinedTitle,
    destination_id: selectedTrips[0].destinationId || null,
    start_date: startDates[0] || null,
    end_date: endDates[endDates.length - 1] || null,
    transport_type: combinedTransport,
    num_travellers: maxTravellers,
    travellers: summaryLines,
    base_amount: baseAmount,
    transport_amount: transportAmount,
    additional_charges: 0,
    final_amount: finalAmount,
    status: 'Pending'
  };

  let { data: row, error } = await supabase
    .from('bookings')
    .insert({ ...baseInsert, selected_trips: selectedTrips })
    .select()
    .single();

  // Graceful fallback if bookings.selected_trips column hasn't been added yet
  if (error && (error.code === 'PGRST204' || error.code === '42703')) {
    ({ data: row, error } = await supabase.from('bookings').insert(baseInsert).select().single());
  }
  if (error) throw new Error(error.message);

  // Clear saved cart items only AFTER the booking is safely stored
  await clearSelectedTrips(customerId);

  await sendNotification(customerId, {
    title: 'Multi-Trip Booking Request Submitted',
    message: `Your request ${bookingCode} for ${selectedTrips.length} trip(s) (${uniqueDestNames.join(', ')}) — Total ₹${finalAmount.toLocaleString('en-IN')} is Pending Admin review.`,
    type: 'info'
  });

  await notifyAllAdmins({
    title: `New ${selectedTrips.length > 1 ? 'Multi-Trip ' : ''}Booking Request`,
    message: `${customerName} requested ${uniqueDestNames.join(', ')} (${bookingCode}) — ₹${finalAmount.toLocaleString('en-IN')}.`,
    type: 'info'
  });

  return mapBooking(row);
}

export async function adminAcceptBooking(booking, { finalAmount, additionalCharges, adminInstructions }) {
  const { error } = await supabase
    .from('bookings')
    .update({
      status: 'Awaiting Payment',
      additional_charges: Number(additionalCharges || 0),
      final_amount: Number(finalAmount),
      admin_instructions: adminInstructions || '',
      updated_at: new Date().toISOString()
    })
    .eq('id', booking.id);
  if (error) throw new Error(error.message);

  await sendNotification(booking.customerId, {
    title: 'Booking Accepted — Payment Required',
    message: `Your booking ${booking.bookingCode} for "${booking.tripTitle}" was accepted! Final amount: ₹${finalAmount}.`,
    type: 'success'
  });
}

export async function adminRejectBooking(booking, rejectionReason) {
  const { error } = await supabase
    .from('bookings')
    .update({
      status: 'Rejected',
      rejection_reason: rejectionReason || 'No reason provided.',
      updated_at: new Date().toISOString()
    })
    .eq('id', booking.id);
  if (error) throw new Error(error.message);

  await sendNotification(booking.customerId, {
    title: 'Booking Request Rejected',
    message: `Your booking ${booking.bookingCode} was rejected. Reason: ${rejectionReason || 'Not specified'}`,
    type: 'danger'
  });
}

export async function adminCancelBooking(booking, reason = '') {
  const { error } = await supabase
    .from('bookings')
    .update({
      status: 'Cancelled',
      rejection_reason: reason || 'Cancelled by Admin.',
      updated_at: new Date().toISOString()
    })
    .eq('id', booking.id);
  if (error) throw new Error(error.message);

  if (booking.customerId) {
    await sendNotification(booking.customerId, {
      title: 'Booking Cancelled',
      message: `Your booking ${booking.bookingCode} for "${booking.tripTitle}" was cancelled by Admin.${reason ? ` Reason: ${reason}` : ''}`,
      type: 'warning'
    });
  }
}

export async function customerCancelBooking(booking) {
  if (['Confirmed', 'Completed'].includes(booking.status)) {
    throw new Error('Confirmed bookings cannot be cancelled directly. Please contact Admin via Help & Support.');
  }
  if (['Cancelled', 'Rejected'].includes(booking.status)) {
    throw new Error('This booking is already closed.');
  }
  const { error } = await supabase
    .from('bookings')
    .update({ status: 'Cancelled', updated_at: new Date().toISOString() })
    .eq('id', booking.id);
  if (error) throw new Error(error.message);

  await notifyAllAdmins({
    title: 'Booking Cancelled by Customer',
    message: `${booking.customerName} cancelled booking ${booking.bookingCode}.`,
    type: 'warning'
  });
}

export function subscribeAllBookings(callback) {
  let active = true;
  const load = async () => {
    const { data } = await supabase.from('bookings').select('*').order('created_at', { ascending: false });
    if (active) callback((data || []).map(mapBooking));
  };
  load();
  const channel = createRealtimeChannel('bookings-all')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, load)
    .subscribe();
  return () => { active = false; supabase.removeChannel(channel); };
}

export function subscribeCustomerBookings(customerId, callback) {
  let active = true;
  const load = async () => {
    if (!customerId) {
      if (active) callback([]);
      return;
    }
    const { data } = await supabase
      .from('bookings')
      .select('*')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });
    if (active) callback((data || []).map(mapBooking));
  };
  load();
  const channel = createRealtimeChannel(`bookings-${customerId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings', filter: `customer_id=eq.${customerId}` }, load)
    .subscribe();
  return () => { active = false; supabase.removeChannel(channel); };
}
