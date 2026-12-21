import { supabase } from '../config/supabase';

const REMEMBERED_ADMIN_KEY = 'tripmate_remembered_admin';

export function saveRememberedAdmin({ name, email }) {
  try {
    if (!email) return;
    localStorage.setItem(
      REMEMBERED_ADMIN_KEY,
      JSON.stringify({ name: (name || '').trim(), email: email.trim().toLowerCase() })
    );
  } catch {
    // ignore storage errors
  }
}

export function getRememberedAdmin() {
  try {
    const raw = localStorage.getItem(REMEMBERED_ADMIN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.email !== 'string') return null;
    return { name: parsed.name || '', email: parsed.email };
  } catch {
    return null;
  }
}

export function clearRememberedAdmin() {
  try {
    localStorage.removeItem(REMEMBERED_ADMIN_KEY);
  } catch {
    // ignore storage errors
  }
}

function formatAuthError(error, role = 'customer') {
  const code = error?.code || '';
  const msg = (error?.message || '').toLowerCase();

  if (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('load failed') ||
    msg.includes('network request failed')
  ) {
    return 'Unable to reach the TripMate server. Please check your internet connection and try again.';
  }
  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
    return 'Your email address has not been confirmed yet. Please check your inbox for the verification link.';
  }
  if (code === 'over_request_rate_limit' || msg.includes('rate limit') || msg.includes('too many')) {
    return 'Too many login attempts. Please wait a minute and try again.';
  }
  if (code === 'invalid_credentials' || msg.includes('invalid login credentials')) {
    return role === 'admin'
      ? 'Incorrect Admin email or password. Please verify your credentials.'
      : 'Incorrect email or password. Please double-check your details, use Forgot Password, or create a new account.';
  }
  return error?.message || (role === 'admin' ? 'Admin login failed.' : 'Login failed.');
}

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data?.session || null;
}

export async function getUserById(uid) {
  if (!uid) return null;
  const { data, error } = await supabase.from('profiles').select('*').eq('id', uid).single();
  if (error) {
    if (error.code === 'PGRST205') {
      throw new Error('Database table "profiles" is missing. Please run supabase/schema.sql in your Supabase SQL Editor.');
    }
    return null;
  }
  if (!data) return null;
  return { ...data, uid: data.id, photoUrl: data.photo_url };
}

export async function registerCustomer({ name, email, phone, password, interests = '' }) {
  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        name: name.trim(),
        phone: phone.trim(),
        interests: interests.trim(),
        role: 'customer'
      }
    }
  });
  if (error) {
    console.error('Supabase signUp error:', error);
    throw new Error(error.message || 'Registration failed.');
  }
  if (!data.user) throw new Error('Registration failed.');

  const profile = {
    id: data.user.id,
    name: name.trim(),
    email: cleanEmail,
    phone: phone.trim(),
    interests: interests.trim(),
    photo_url: '',
    role: 'customer'
  };

  if (data.session) {
    const existing = await getUserById(data.user.id);
    if (!existing) {
      const { error: profileError } = await supabase.from('profiles').upsert(profile);
      if (profileError) {
        throw new Error(
          profileError.code === 'PGRST205'
            ? 'Database table "profiles" is missing. Please run supabase/schema.sql in your Supabase SQL Editor.'
            : profileError.message
        );
      }
    }
  }

  return {
    user: data.user,
    session: data.session,
    needsEmailConfirmation: !data.session,
    profile: { ...profile, uid: profile.id }
  };
}

export async function loginCustomer(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password
  });
  if (error) throw new Error(formatAuthError(error, 'customer'));

  const profile = await getUserById(data.user.id);
  if (!profile) {
    await supabase.auth.signOut();
    throw new Error('Your account profile could not be found. Please contact support or register again.');
  }
  if (profile.role !== 'customer') {
    await supabase.auth.signOut();
    throw new Error('Please use the Admin Portal to sign in as an Administrator.');
  }
  return { user: data.user, profile };
}

export async function registerAdmin({ name, email, phone = '', password }) {
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPhone = (phone || '').trim();

  if (!cleanName) throw new Error('Full name is required.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (!/^\+?[\d\s-]{8,15}$/.test(cleanPhone)) {
    throw new Error('Please enter a valid phone number.');
  }
  if (!password || password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        name: cleanName,
        phone: cleanPhone,
        role: 'admin'
      }
    }
  });

  if (error) {
    const msg = (error.message || '').toLowerCase();
    if (error.code === 'user_already_exists' || msg.includes('already registered') || msg.includes('already exists')) {
      throw new Error('An account with this email address is already registered. Please sign in instead.');
    }
    throw new Error(error.message || 'Admin registration failed.');
  }

  if (!data.user) {
    throw new Error('Admin registration failed.');
  }

  // Supabase returns an empty identities array when email confirmation is on and email already exists
  if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error('An account with this email address is already registered. Please sign in instead.');
  }

  const profile = {
    id: data.user.id,
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    role: 'admin'
  };

  if (data.session) {
    const existing = await getUserById(data.user.id);
    if (!existing) {
      const { error: profileError } = await supabase.from('profiles').upsert(profile);
      if (profileError) {
        throw new Error(
          profileError.code === 'PGRST205'
            ? 'Database table "profiles" is missing. Please run supabase/schema.sql in your Supabase SQL Editor.'
            : profileError.message
        );
      }
    } else if ((!existing.phone && cleanPhone) || (!existing.name && cleanName)) {
      await supabase
        .from('profiles')
        .update({ name: cleanName || existing.name, phone: cleanPhone || existing.phone })
        .eq('id', data.user.id);
    }

    // Sign out auto-created session so Admin is redirected to the Admin Login page to sign in explicitly
    await supabase.auth.signOut();
  }

  // Store only non-sensitive display details (never passwords)
  saveRememberedAdmin({ name: cleanName, email: cleanEmail });

  return {
    user: data.user,
    needsEmailConfirmation: !data.session,
    profile: { ...profile, uid: profile.id }
  };
}

export async function loginAdmin(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password
  });
  if (error) throw new Error(formatAuthError(error, 'admin'));

  const profile = await getUserById(data.user.id);
  if (!profile || profile.role !== 'admin') {
    await supabase.auth.signOut();
    throw new Error('This account does not have Administrator access. Please use Customer Login.');
  }
  return { user: data.user, profile };
}

export async function resetPassword(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
  if (error) throw new Error(error.message);
  return true;
}

export async function logoutUser() {
  await supabase.auth.signOut();
}

export async function updateCustomerProfile(uid, updates) {
  const corePayload = {
    name: updates.name,
    phone: updates.phone,
    interests: updates.interests
  };
  if (updates.photoUrl !== undefined) {
    corePayload.photo_url = updates.photoUrl;
  }

  const hasExtended =
    updates.city !== undefined ||
    updates.dateOfBirth !== undefined ||
    updates.emergencyContact !== undefined ||
    updates.bio !== undefined;

  if (hasExtended) {
    const extPayload = {
      ...corePayload,
      ...(updates.city !== undefined ? { city: updates.city } : {}),
      ...(updates.dateOfBirth !== undefined ? { date_of_birth: updates.dateOfBirth } : {}),
      ...(updates.emergencyContact !== undefined ? { emergency_contact: updates.emergencyContact } : {}),
      ...(updates.bio !== undefined ? { bio: updates.bio } : {})
    };
    const { error } = await supabase.from('profiles').update(extPayload).eq('id', uid);
    if (!error) return { extendedSaved: true };
    // Fall back to core profile columns if additive migration SQL hasn't been run yet
    if (error.code === 'PGRST204' || error.code === '42703') {
      const { error: coreError } = await supabase.from('profiles').update(corePayload).eq('id', uid);
      if (coreError) throw new Error(coreError.message);
      return { extendedSaved: false };
    }
    throw new Error(error.message);
  }

  const { error } = await supabase.from('profiles').update(corePayload).eq('id', uid);
  if (error) throw new Error(error.message);
  return { extendedSaved: true };
}

export async function changeCustomerPassword(newPassword) {
  if (!newPassword || newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters long.');
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw new Error(error.message);
  return true;
}

export async function updateUserEmail(newEmail) {
  const cleanEmail = (newEmail || '').trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  const { error } = await supabase.auth.updateUser({ email: cleanEmail });
  if (error) throw new Error(error.message);
  return true;
}

export async function getAllCustomers() {
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'customer')
    .order('created_at', { ascending: false });
  return (data || []).map((u) => ({
    ...u,
    uid: u.id,
    photoUrl: u.photo_url,
    accountStatus: u.account_status || 'Active',
    createdAt: u.created_at
  }));
}
