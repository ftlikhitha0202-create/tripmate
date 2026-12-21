import { supabase, createRealtimeChannel } from '../config/supabase';
import { getUserById } from './authService';

export async function assignCustomerToGroup(trip, booking) {
  const user = (await getUserById(booking.customerId)) || {};
  const publicMember = {
    uid: booking.customerId,
    displayName: user.name || booking.customerName,
    photoUrl: user.photoUrl || '',
    interests: user.interests || 'Group Travel',
    transportType: booking.transportType,
    bookingId: booking.id,
    joinedAt: Date.now()
  };

  const { data: existing } = await supabase.from('travel_groups').select('*').eq('trip_id', trip.id).single();
  const members = { ...(existing?.members || {}), [booking.customerId]: publicMember };

  await supabase.from('travel_groups').upsert({
    trip_id: trip.id,
    group_name: existing?.group_name || `${trip.title} Explorers`,
    destination_id: trip.destinationId,
    trip_dates: existing?.trip_dates || `${trip.startDate} to ${trip.endDate}`,
    capacity: Number(trip.totalSeats || 20),
    status: trip.status || 'Booking Open',
    members
  });
}

export function subscribeGroups(callback) {
  let active = true;
  const load = async () => {
    const { data } = await supabase.from('travel_groups').select('*');
    if (active) {
      callback((data || []).map((g) => ({
        ...g,
        tripId: g.trip_id,
        groupName: g.group_name,
        destinationId: g.destination_id,
        tripDates: g.trip_dates
      })));
    }
  };
  load();
  const channel = createRealtimeChannel('groups-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'travel_groups' }, load)
    .subscribe();
  return () => { active = false; supabase.removeChannel(channel); };
}
