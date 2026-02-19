"use client"

import { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/types/database';
import type { User, AuthChangeEvent, Session } from '@supabase/supabase-js';
import { capitalizeWords } from '@/utils/text-transform';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refetchProfile: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  signOut: async () => {},
  refetchProfile: () => {},
});

// Cache profile data to avoid refetching on every mount
const profileCache = new Map<string, { data: Profile; timestamp: number }>();
const PROFILE_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const initRef = useRef(false);

  const supabase = useMemo(() => createClient(), []);

  const fetchProfile = useCallback(async (userId: string, forceRefresh = false) => {
    // Check cache first
    if (!forceRefresh) {
      const cached = profileCache.get(userId);
      if (cached && Date.now() - cached.timestamp < PROFILE_CACHE_TTL) {
        setProfile(cached.data);
        return;
      }
    }

    try {
      const { data } = await supabase
        .from('profiles')
        .select('id,full_name,username,university,semester,major,birth_place,birth_date,gender,phone,address,division,position,role,avatar_url,instagram_username,password_changed_at,created_at')
        .eq('id', userId)
        .single();
      if (data) {
        // Auto-capitalize display names for consistency
        const normalizedData = {
          ...data,
          full_name: capitalizeWords(data.full_name || ''),
        } as Profile;
        profileCache.set(userId, { data: normalizedData, timestamp: Date.now() });
        setProfile(normalizedData);
      } else {
        setProfile(null);
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      setProfile(null);
    }
  }, [supabase]);

  useEffect(() => {
    // Prevent double initialization in strict mode
    if (initRef.current) return;
    initRef.current = true;

    let mounted = true;

    const getUser = async () => {
      try {
        // Use getSession first (fast, no network call), then verify with getUser
        const { data: { session } } = await supabase.auth.getSession();
        if (!mounted) return;

        if (session?.user) {
          setUser(session.user);
          await fetchProfile(session.user.id);
          if (mounted) setLoading(false);

          // Verify session in background (non-blocking)
          void (async () => {
            const { data: userData } = await supabase.auth.getUser();
            if (!mounted) return;
            if (!userData.user) {
              // Session expired
              setUser(null);
              setProfile(null);
            }
          })();
        } else {
          setUser(null);
          setLoading(false);
        }
      } catch (error) {
        console.error('Failed to get user:', error);
        if (!mounted) return;
        setUser(null);
        setLoading(false);
      }
    };

    getUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event: AuthChangeEvent, session: Session | null) => {
        if (!mounted) return;
        const newUser = session?.user ?? null;
        setUser(newUser);
        if (newUser) {
          await fetchProfile(newUser.id);
        } else {
          setProfile(null);
        }
        setLoading(false);
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, fetchProfile]);

  const signOut = useCallback(async () => {
    profileCache.clear();
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  }, [supabase]);

  const refetchProfile = useCallback(() => {
    if (user) fetchProfile(user.id, true);
  }, [user, fetchProfile]);

  const value = useMemo(() => ({
    user, profile, loading, signOut, refetchProfile,
  }), [user, profile, loading, signOut, refetchProfile]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
