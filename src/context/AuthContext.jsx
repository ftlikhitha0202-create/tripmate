import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../config/supabase';
import { logoutUser, getUserById } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = async (uid) => {
    if (!uid) return null;
    try {
      const profile = await getUserById(uid);
      if (profile) {
        setCurrentUser({ uid: profile.uid, email: profile.email, displayName: profile.name });
        setUserProfile(profile);
        setRole(profile.role);
        return profile;
      }
    } catch (err) {
      console.error('Failed to refresh user profile:', err);
    }
    return null;
  };

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      try {
        if (data?.session?.user && mounted) {
          await refreshProfile(data.session.user.id);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        refreshProfile(session.user.id);
      } else {
        setCurrentUser(null);
        setUserProfile(null);
        setRole(null);
      }
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const logout = async () => {
    await logoutUser();
    setCurrentUser(null);
    setUserProfile(null);
    setRole(null);
  };

  return (
    <AuthContext.Provider value={{ currentUser, userProfile, role, loading, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
