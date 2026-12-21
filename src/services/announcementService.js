import { supabase, createRealtimeChannel } from '../config/supabase';

const isTableMissing = (error) =>
  Boolean(error && (error.code === 'PGRST205' || error.code === '42P01'));

const mapAnnouncement = (a) => ({
  id: a.id,
  title: a.title,
  message: a.message,
  category: a.category || 'Travel Update',
  destinationId: a.destination_id,
  tripId: a.trip_id,
  published: Boolean(a.published),
  createdBy: a.created_by,
  createdAt: a.created_at,
  updatedAt: a.updated_at
});

export function subscribeAnnouncements(callback, onStatus, onlyPublished = false) {
  let active = true;

  const load = async () => {
    let q = supabase.from('announcements').select('*').order('created_at', { ascending: false });
    if (onlyPublished) q = q.eq('published', true);
    const { data, error } = await q;

    if (!active) return;

    if (error) {
      if (isTableMissing(error)) {
        callback([]);
        onStatus?.({ loading: false, tableMissing: true, error: null });
        return;
      }
      callback([]);
      onStatus?.({ loading: false, tableMissing: false, error: error.message });
      return;
    }

    callback((data || []).map(mapAnnouncement));
    onStatus?.({ loading: false, tableMissing: false, error: null });
  };

  load();

  const channel = createRealtimeChannel('announcements-all')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, load)
    .subscribe();

  return () => {
    active = false;
    supabase.removeChannel(channel);
  };
}

export async function createAnnouncement(payload, adminId) {
  const { data, error } = await supabase
    .from('announcements')
    .insert({
      title: payload.title.trim(),
      message: payload.message.trim(),
      category: payload.category || 'Travel Update',
      destination_id: payload.destinationId || null,
      trip_id: payload.tripId || null,
      published: payload.published !== false,
      created_by: adminId || null
    })
    .select()
    .single();

  if (error) {
    if (isTableMissing(error)) {
      throw new Error('The announcements table is not created yet. Run supabase/admin_dashboard_migration.sql in your Supabase SQL Editor.');
    }
    throw new Error(error.message);
  }
  return mapAnnouncement(data);
}

export async function updateAnnouncement(id, payload) {
  const updates = { updated_at: new Date().toISOString() };
  if (payload.title !== undefined) updates.title = payload.title.trim();
  if (payload.message !== undefined) updates.message = payload.message.trim();
  if (payload.category !== undefined) updates.category = payload.category;
  if (payload.destinationId !== undefined) updates.destination_id = payload.destinationId || null;
  if (payload.tripId !== undefined) updates.trip_id = payload.tripId || null;
  if (payload.published !== undefined) updates.published = Boolean(payload.published);

  const { error } = await supabase.from('announcements').update(updates).eq('id', id);
  if (error) {
    if (isTableMissing(error)) {
      throw new Error('The announcements table is not created yet. Run supabase/admin_dashboard_migration.sql in your Supabase SQL Editor.');
    }
    throw new Error(error.message);
  }
}

export async function deleteAnnouncement(id) {
  const { error } = await supabase.from('announcements').delete().eq('id', id);
  if (error) {
    if (isTableMissing(error)) {
      throw new Error('The announcements table is not created yet. Run supabase/admin_dashboard_migration.sql in your Supabase SQL Editor.');
    }
    throw new Error(error.message);
  }
}
