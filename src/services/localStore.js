// Central localStorage store with reactive subscriber support

const listeners = new Map();

export const KEYS = {
  USERS: 'tripmate_users',
  SESSION: 'tripmate_session',
  DESTINATIONS: 'tripmate_destinations',
  TRIPS: 'tripmate_trips',
  BOOKINGS: 'tripmate_bookings',
  PAYMENTS: 'tripmate_payments',
  GROUPS: 'tripmate_groups',
  NOTIFICATIONS: 'tripmate_notifications',
  ITINERARIES: 'tripmate_itineraries',
  ACCOMMODATIONS: 'tripmate_accommodations',
  SAFETY: 'tripmate_safety',
  REVIEWS: 'tripmate_reviews',
  QUERIES: 'tripmate_queries'
};

export function readStore(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStore(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  const subs = listeners.get(key);
  if (subs) {
    subs.forEach((cb) => cb(value));
  }
}

export function subscribeStore(key, callback, fallback = []) {
  if (!listeners.has(key)) {
    listeners.set(key, new Set());
  }
  listeners.get(key).add(callback);
  callback(readStore(key, fallback));
  return () => {
    listeners.get(key)?.delete(callback);
  };
}

export function genId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
