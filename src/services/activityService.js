import { supabase, createRealtimeChannel } from '../config/supabase';

const isTableMissing = (error) =>
  Boolean(error && (error.code === 'PGRST205' || error.code === '42P01'));

const mapActivity = (a) => ({
  id: a.id,
  destinationId: a.destination_id,
  name: a.name,
  description: a.description || '',
  duration: a.duration || '',
  imageUrl: a.image_url || '',
  cost: Number(a.cost || 0),
  status: a.status || 'active',
  createdAt: a.created_at,
  updatedAt: a.updated_at
});

export function subscribeActivities(callback, onStatus) {
  let active = true;

  const load = async () => {
    const { data, error } = await supabase
      .from('activities')
      .select('*')
      .order('created_at', { ascending: false });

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

    callback((data || []).map(mapActivity));
    onStatus?.({ loading: false, tableMissing: false, error: null });
  };

  load();

  const channel = createRealtimeChannel('activities-all')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'activities' }, load)
    .subscribe();

  return () => {
    active = false;
    supabase.removeChannel(channel);
  };
}

export async function createActivity(payload) {
  const { data, error } = await supabase
    .from('activities')
    .insert({
      destination_id: payload.destinationId || null,
      name: payload.name.trim(),
      description: payload.description?.trim() || '',
      duration: payload.duration?.trim() || '',
      image_url: payload.imageUrl?.trim() || '',
      cost: Number(payload.cost || 0),
      status: payload.status || 'active'
    })
    .select()
    .single();

  if (error) {
    if (isTableMissing(error)) {
      throw new Error('The activities table is not created yet. Run supabase/admin_dashboard_migration.sql in your Supabase SQL Editor.');
    }
    throw new Error(error.message);
  }
  return mapActivity(data);
}

export async function updateActivity(id, payload) {
  const { error } = await supabase
    .from('activities')
    .update({
      destination_id: payload.destinationId || null,
      name: payload.name.trim(),
      description: payload.description?.trim() || '',
      duration: payload.duration?.trim() || '',
      image_url: payload.imageUrl?.trim() || '',
      cost: Number(payload.cost || 0),
      status: payload.status || 'active',
      updated_at: new Date().toISOString()
    })
    .eq('id', id);

  if (error) {
    if (isTableMissing(error)) {
      throw new Error('The activities table is not created yet. Run supabase/admin_dashboard_migration.sql in your Supabase SQL Editor.');
    }
    throw new Error(error.message);
  }
}

export async function deleteActivity(id) {
  const { error } = await supabase.from('activities').delete().eq('id', id);
  if (error) {
    if (isTableMissing(error)) {
      throw new Error('The activities table is not created yet. Run supabase/admin_dashboard_migration.sql in your Supabase SQL Editor.');
    }
    throw new Error(error.message);
  }
}
