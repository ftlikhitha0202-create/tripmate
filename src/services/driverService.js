import { supabase, createRealtimeChannel } from '../config/supabase';
import { sendNotification } from './notificationService';

const isTableMissing = (error) =>
  Boolean(error && (error.code === 'PGRST205' || error.code === '42P01'));

const missingMsg = (table) =>
  `The "${table}" table is not created yet. Please run supabase/driver_travel_migration.sql in your Supabase SQL Editor.`;

const mapDriver = (d) => ({
  id: d.id,
  name: d.name,
  phone: d.phone,
  transportType: d.transport_type,
  licenseNumber: d.license_number || '',
  status: d.status || 'Active',
  notes: d.notes || '',
  createdAt: d.created_at,
  updatedAt: d.updated_at
});

const mapVehicle = (v) => ({
  id: v.id,
  driverId: v.driver_id,
  transportType: v.transport_type,
  carModel: v.car_model || '',
  carRegNumber: v.car_reg_number || '',
  busOperator: v.bus_operator || '',
  busNumber: v.bus_number || '',
  busType: v.bus_type || '',
  seatingCapacity: Number(v.seating_capacity || 0),
  status: v.status || 'Active',
  createdAt: v.created_at,
  updatedAt: v.updated_at
});

const mapPickup = (p) => ({
  id: p.id,
  destinationId: p.destination_id,
  tripId: p.trip_id,
  transportType: p.transport_type,
  label: p.label,
  address: p.address,
  city: p.city || '',
  landmark: p.landmark || '',
  createdAt: p.created_at
});

const mapAssignment = (a) => ({
  id: a.id,
  bookingId: a.booking_id,
  tripId: a.trip_id,
  customerId: a.customer_id,
  driverId: a.driver_id,
  vehicleId: a.vehicle_id,
  pickupLocationId: a.pickup_location_id,
  transportType: a.transport_type,
  pickupLocation: a.pickup_location || '',
  pickupLandmark: a.pickup_landmark || '',
  pickupDate: a.pickup_date || '',
  pickupTime: a.pickup_time || '',
  travelStage: a.travel_stage || 'Driver Assigned',
  notes: a.notes || '',
  assignedAt: a.assigned_at,
  updatedAt: a.updated_at,
  driver: a.driver ? mapDriver(a.driver) : null,
  vehicle: a.vehicle ? mapVehicle(a.vehicle) : null,
  pickupRef: a.pickup_ref ? mapPickup(a.pickup_ref) : null
});

/* ---------------- DRIVERS ---------------- */

export function subscribeDrivers(callback, onStatus) {
  let active = true;
  const load = async () => {
    try {
      const { data, error } = await supabase.from('drivers').select('*').order('created_at', { ascending: false });
      if (!active) return;
      if (error) {
        if (isTableMissing(error)) {
          callback([]);
          onStatus?.({ loading: false, tableMissing: true, error: null });
          return;
        }
        onStatus?.({ loading: false, tableMissing: false, error: error.message });
        return;
      }
      callback((data || []).map(mapDriver));
      onStatus?.({ loading: false, tableMissing: false, error: null });
    } catch (err) {
      if (active) onStatus?.({ loading: false, tableMissing: false, error: err.message });
    }
  };
  load();
  const channel = createRealtimeChannel('drivers-all')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'drivers' }, load)
    .subscribe();
  return () => { active = false; supabase.removeChannel(channel); };
}

export async function createDriver(payload) {
  const { data, error } = await supabase
    .from('drivers')
    .insert({
      name: payload.name.trim(),
      phone: payload.phone.trim(),
      transport_type: payload.transportType,
      license_number: payload.licenseNumber?.trim() || '',
      status: payload.status || 'Active',
      notes: payload.notes?.trim() || ''
    })
    .select()
    .single();
  if (error) throw new Error(isTableMissing(error) ? missingMsg('drivers') : error.message);
  return mapDriver(data);
}

export async function updateDriver(id, payload) {
  const { error } = await supabase
    .from('drivers')
    .update({
      name: payload.name.trim(),
      phone: payload.phone.trim(),
      transport_type: payload.transportType,
      license_number: payload.licenseNumber?.trim() || '',
      status: payload.status || 'Active',
      notes: payload.notes?.trim() || '',
      updated_at: new Date().toISOString()
    })
    .eq('id', id);
  if (error) throw new Error(isTableMissing(error) ? missingMsg('drivers') : error.message);
}

export async function deleteDriver(id) {
  const { error } = await supabase.from('drivers').delete().eq('id', id);
  if (error) throw new Error(isTableMissing(error) ? missingMsg('drivers') : error.message);
}

/* ---------------- VEHICLES ---------------- */

export function subscribeVehicles(callback) {
  let active = true;
  const load = async () => {
    try {
      const { data, error } = await supabase.from('vehicles').select('*').order('created_at', { ascending: false });
      if (!active || error) return;
      callback((data || []).map(mapVehicle));
    } catch {
      // ignore transient network failure
    }
  };
  load();
  const channel = createRealtimeChannel('vehicles-all')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'vehicles' }, load)
    .subscribe();
  return () => { active = false; supabase.removeChannel(channel); };
}

export async function createVehicle(payload) {
  const { data, error } = await supabase
    .from('vehicles')
    .insert({
      driver_id: payload.driverId || null,
      transport_type: payload.transportType,
      car_model: payload.carModel?.trim() || '',
      car_reg_number: payload.carRegNumber?.trim().toUpperCase() || '',
      bus_operator: payload.busOperator?.trim() || '',
      bus_number: payload.busNumber?.trim().toUpperCase() || '',
      bus_type: payload.busType?.trim() || '',
      seating_capacity: Number(payload.seatingCapacity || 0),
      status: payload.status || 'Active'
    })
    .select()
    .single();
  if (error) throw new Error(isTableMissing(error) ? missingMsg('vehicles') : error.message);
  return mapVehicle(data);
}

export async function updateVehicle(id, payload) {
  const { error } = await supabase
    .from('vehicles')
    .update({
      driver_id: payload.driverId || null,
      transport_type: payload.transportType,
      car_model: payload.carModel?.trim() || '',
      car_reg_number: payload.carRegNumber?.trim().toUpperCase() || '',
      bus_operator: payload.busOperator?.trim() || '',
      bus_number: payload.busNumber?.trim().toUpperCase() || '',
      bus_type: payload.busType?.trim() || '',
      seating_capacity: Number(payload.seatingCapacity || 0),
      status: payload.status || 'Active',
      updated_at: new Date().toISOString()
    })
    .eq('id', id);
  if (error) throw new Error(isTableMissing(error) ? missingMsg('vehicles') : error.message);
}

export async function deleteVehicle(id) {
  const { error } = await supabase.from('vehicles').delete().eq('id', id);
  if (error) throw new Error(isTableMissing(error) ? missingMsg('vehicles') : error.message);
}

/* ---------------- PICKUP LOCATIONS ---------------- */

export function subscribePickupLocations(callback) {
  let active = true;
  const load = async () => {
    try {
      const { data, error } = await supabase.from('pickup_locations').select('*').order('created_at', { ascending: false });
      if (!active || error) return;
      callback((data || []).map(mapPickup));
    } catch {
      // ignore transient network failure
    }
  };
  load();
  const channel = createRealtimeChannel('pickup-locations-all')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pickup_locations' }, load)
    .subscribe();
  return () => { active = false; supabase.removeChannel(channel); };
}

export async function createPickupLocation(payload) {
  const { data, error } = await supabase
    .from('pickup_locations')
    .insert({
      destination_id: payload.destinationId || null,
      trip_id: payload.tripId || null,
      transport_type: payload.transportType,
      label: payload.label.trim(),
      address: payload.address.trim(),
      city: payload.city?.trim() || '',
      landmark: payload.landmark?.trim() || ''
    })
    .select()
    .single();
  if (error) throw new Error(isTableMissing(error) ? missingMsg('pickup_locations') : error.message);
  return mapPickup(data);
}

export async function deletePickupLocation(id) {
  const { error } = await supabase.from('pickup_locations').delete().eq('id', id);
  if (error) throw new Error(isTableMissing(error) ? missingMsg('pickup_locations') : error.message);
}

/* ---------------- DRIVER ASSIGNMENTS ---------------- */

const ASSIGNMENT_SELECT = `
  *,
  driver:drivers(*),
  vehicle:vehicles(*),
  pickup_ref:pickup_locations(*)
`;

export function subscribeAllAssignments(callback, onStatus) {
  let active = true;
  const load = async () => {
    try {
      const { data, error } = await supabase
        .from('driver_assignments')
        .select(ASSIGNMENT_SELECT)
        .order('updated_at', { ascending: false });
      if (!active) return;
      if (error) {
        if (isTableMissing(error)) {
          callback([]);
          onStatus?.({ loading: false, tableMissing: true, error: null });
          return;
        }
        onStatus?.({ loading: false, tableMissing: false, error: error.message });
        return;
      }
      callback((data || []).map(mapAssignment));
      onStatus?.({ loading: false, tableMissing: false, error: null });
    } catch (err) {
      if (active) onStatus?.({ loading: false, tableMissing: false, error: err.message });
    }
  };
  load();
  const channel = createRealtimeChannel('driver-assignments-all')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'driver_assignments' }, load)
    .subscribe();
  return () => { active = false; supabase.removeChannel(channel); };
}

export function subscribeCustomerAssignments(customerId, callback, onStatus) {
  let active = true;
  const load = async () => {
    if (!customerId) {
      if (active) {
        callback([]);
        onStatus?.({ loading: false, tableMissing: false, error: null });
      }
      return;
    }
    try {
      const { data, error } = await supabase
        .from('driver_assignments')
        .select(ASSIGNMENT_SELECT)
        .eq('customer_id', customerId)
        .order('updated_at', { ascending: false });
      if (!active) return;
      if (error) {
        if (isTableMissing(error)) {
          callback([]);
          onStatus?.({ loading: false, tableMissing: true, error: null });
          return;
        }
        onStatus?.({ loading: false, tableMissing: false, error: error.message });
        return;
      }
      callback((data || []).map(mapAssignment));
      onStatus?.({ loading: false, tableMissing: false, error: null });
    } catch (err) {
      if (active) onStatus?.({ loading: false, tableMissing: false, error: err.message });
    }
  };
  load();
  const channel = createRealtimeChannel(`driver-assignments-${customerId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'driver_assignments', filter: `customer_id=eq.${customerId}` },
      load
    )
    .subscribe();
  return () => { active = false; supabase.removeChannel(channel); };
}

export async function upsertDriverAssignment({
  booking,
  tripId,
  tripTitle,
  driver,
  vehicleId,
  pickupLocationId,
  transportType,
  pickupLocation,
  pickupLandmark,
  pickupDate,
  pickupTime,
  travelStage = 'Driver Assigned',
  notes = ''
}) {
  if (!booking?.id || !booking?.customerId) throw new Error('Invalid booking record.');
  if (!driver?.id) throw new Error('Please select a driver to assign.');

  const payload = {
    booking_id: booking.id,
    trip_id: tripId || booking.tripId || null,
    customer_id: booking.customerId,
    driver_id: driver.id,
    vehicle_id: vehicleId || null,
    pickup_location_id: pickupLocationId || null,
    transport_type: transportType || driver.transportType || 'car',
    pickup_location: (pickupLocation || '').trim(),
    pickup_landmark: (pickupLandmark || '').trim(),
    pickup_date: pickupDate || booking.startDate || '',
    pickup_time: (pickupTime || '').trim(),
    travel_stage: travelStage,
    notes: (notes || '').trim(),
    updated_at: new Date().toISOString()
  };

  const { data, error } = await supabase
    .from('driver_assignments')
    .upsert(payload, { onConflict: 'booking_id,trip_id' })
    .select(ASSIGNMENT_SELECT)
    .single();

  if (error) throw new Error(isTableMissing(error) ? missingMsg('driver_assignments') : error.message);

  // Notify customer automatically
  const label = tripTitle || booking.tripTitle;
  const stageTitle =
    travelStage === 'Ready to Travel'
      ? `Ready to Travel: ${label}`
      : travelStage === 'Trip Completed'
        ? `Trip Completed: ${label}`
        : `Driver Assigned for ${label}`;

  await sendNotification(booking.customerId, {
    title: stageTitle,
    message:
      travelStage === 'Trip Completed'
        ? `Hope you enjoyed "${label}"! Your trip status is now marked Trip Completed.`
        : `${driver.name} (${payload.transport_type.toUpperCase()}) has been assigned to booking ${booking.bookingCode}.${payload.pickup_location ? ` Pickup: ${payload.pickup_location}` : ''}${payload.pickup_date ? ` on ${payload.pickup_date}` : ''}${payload.pickup_time ? ` at ${payload.pickup_time}` : ''}. Open My Travel Details to call, WhatsApp, or navigate.`,
    type: travelStage === 'Trip Completed' ? 'success' : 'info'
  });

  return mapAssignment(data);
}

export async function updateAssignmentStage(assignment, nextStage) {
  const { error } = await supabase
    .from('driver_assignments')
    .update({ travel_stage: nextStage, updated_at: new Date().toISOString() })
    .eq('id', assignment.id);
  if (error) throw new Error(isTableMissing(error) ? missingMsg('driver_assignments') : error.message);

  if (assignment.customerId) {
    await sendNotification(assignment.customerId, {
      title: `Travel Update: ${nextStage}`,
      message: `Your trip status has been updated to "${nextStage}". Check My Travel Details for the latest information.`,
      type: nextStage === 'Trip Completed' ? 'success' : 'info'
    });
  }
}

export async function removeDriverAssignment(assignment) {
  const { error } = await supabase.from('driver_assignments').delete().eq('id', assignment.id);
  if (error) throw new Error(isTableMissing(error) ? missingMsg('driver_assignments') : error.message);

  if (assignment.customerId) {
    await sendNotification(assignment.customerId, {
      title: 'Driver Assignment Updated',
      message: 'Your previous driver assignment was removed by Admin. A new driver will be assigned shortly.',
      type: 'warning'
    });
  }
}
