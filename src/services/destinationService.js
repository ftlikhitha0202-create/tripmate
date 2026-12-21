import { supabase, createRealtimeChannel } from '../config/supabase';

const mapDest = (d) => ({
  ...d,
  bestTime: d.best_time,
  startingPrice: d.starting_price != null ? Number(d.starting_price) : null,
  createdAt: d.created_at
});

export async function createDestination(data) {
  const basePayload = {
    name: data.name.trim(),
    location: data.location.trim(),
    country: data.country?.trim() || 'India',
    description: data.description?.trim() || '',
    category: data.category || 'Nature',
    best_time: data.bestTime?.trim() || '',
    images: data.images || [],
    status: data.status || 'published'
  };
  const withPrice =
    data.startingPrice !== undefined && data.startingPrice !== '' && data.startingPrice !== null
      ? { ...basePayload, starting_price: Number(data.startingPrice) }
      : basePayload;

  let { data: row, error } = await supabase.from('destinations').insert(withPrice).select().single();
  if (error && (error.code === 'PGRST204' || error.code === '42703')) {
    ({ data: row, error } = await supabase.from('destinations').insert(basePayload).select().single());
  }
  if (error) throw new Error(error.message);
  return mapDest(row);
}

export async function updateDestination(id, updates) {
  const payload = { ...updates };
  if (updates.bestTime !== undefined) {
    payload.best_time = updates.bestTime;
    delete payload.bestTime;
  }
  if (updates.startingPrice !== undefined) {
    payload.starting_price =
      updates.startingPrice === '' || updates.startingPrice === null ? null : Number(updates.startingPrice);
    delete payload.startingPrice;
  }
  let { error } = await supabase.from('destinations').update(payload).eq('id', id);
  if (error && (error.code === 'PGRST204' || error.code === '42703') && 'starting_price' in payload) {
    delete payload.starting_price;
    ({ error } = await supabase.from('destinations').update(payload).eq('id', id));
  }
  if (error) throw new Error(error.message);
}

export async function deleteDestination(id) {
  const { error } = await supabase.from('destinations').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function getDestinations(onlyPublished = false) {
  try {
    let q = supabase.from('destinations').select('*').order('created_at', { ascending: false });
    if (onlyPublished) q = q.eq('status', 'published');
    const { data, error } = await q;
    if (error) return [];
    return (data || []).map(mapDest);
  } catch {
    return [];
  }
}

export async function getDestinationById(id) {
  if (!id) return null;
  const { data, error } = await supabase.from('destinations').select('*').eq('id', id).single();
  if (error || !data) return null;
  return mapDest(data);
}

export function subscribeDestinations(callback, onlyPublished = false) {
  let active = true;
  const load = () => getDestinations(onlyPublished).then((rows) => { if (active) callback(rows); }).catch(() => {});
  load();
  const channel = createRealtimeChannel('destinations-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'destinations' }, load)
    .subscribe();
  return () => { active = false; supabase.removeChannel(channel); };
}
