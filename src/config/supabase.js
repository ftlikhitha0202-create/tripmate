import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase = createClient(supabaseUrl, supabaseKey);

let channelSeq = 0;

/**
 * Always creates a brand-new RealtimeChannel instance with a unique topic name.
 * Prevents "cannot add postgres_changes callbacks ... after subscribe()" when
 * multiple components subscribe to the same table or React StrictMode remounts effects.
 */
export function createRealtimeChannel(prefix) {
  channelSeq += 1;
  return supabase.channel(`${prefix}-${channelSeq}-${Math.random().toString(36).slice(2, 7)}`);
}
