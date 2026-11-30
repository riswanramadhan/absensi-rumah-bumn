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
  profileLoaded: boolean;
  signOut: () => Promise<void>;
  refetchProfile: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  profileLoaded: false,
  signOut: async () => {},
  refetchProfile: () => {},
});

// Cache profile data to avoid refetching on every mount
const profileCache = new Map<string, { data: Profile; timestamp: number }>();
const PROFILE_CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const PROFILE_FETCH_TIMEOUT_MS = 8000;
type ProfileQueryResult = { data: Profile | null; error: Error | null };

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return await Promise.race<T>([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => {
        reject(new Error('Profile fetch timed out'));
      }, timeoutMs);
    }),
  ]);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const profileRequestRef = useRef(0);

  const supabase = useMemo(() => createClient(), []);

  const fetchProfile = useCallback(async (userId: string, forceRefresh = false) => {
    const requestId = ++profileRequestRef.current;
    setProfileLoaded(false);

    // Check cache first
    if (!forceRefresh) {
      const cached = profileCache.get(userId);
      if (cached && Date.now() - cached.timestamp < PROFILE_CACHE_TTL) {
        if (profileRequestRef.current === requestId) {
          setProfile(cached.data);
          setProfileLoaded(true);
        }
        return cached.data;
      }
    }

    try {
      const { data, error } = await withTimeout(
        supabase
          .from('profiles')
          .select('id,full_name,username,university,semester,major,birth_place,birth_date,gender,phone,address,division,position,role,avatar_url,instagram_username,password_changed_at,created_at')
          .eq('id', userId)
          .single() as Promise<ProfileQueryResult>,
        PROFILE_FETCH_TIMEOUT_MS
      );

      if (profileRequestRef.current !== requestId) {
        return null;
      }

      if (error) throw error;

      if (data) {
        // Auto-capitalize display names for consistency
        const normalizedData = {
          ...data,
          full_name: capitalizeWords(data.full_name || ''),
        } as Profile;
        profileCache.set(userId, { data: normalizedData, timestamp: Date.now() });
        setProfile(normalizedData);
        return normalizedData;
      } else {
        setProfile(null);
        return null;
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      if (profileRequestRef.current === requestId) {
        setProfile(null);
      }
      return null;
    } finally {
      if (profileRequestRef.current === requestId) {
        setProfileLoaded(true);
      }
    }
  }, [supabase]);

  useEffect(() => {
    // No "already initialised" ref guard: under React StrictMode (dev) the
    // effect runs, is cleaned up (mounted = false, subscription removed) and
    // runs again. A ref guard would skip the second run, leaving no auth
    // subscription and discarding the first getSession result. Production runs
    // this once because supabase and fetchProfile are stable.
    let mounted = true;

    const getUser = async () => {
      try {
        // Use getSession first (fast, no network call), then verify with getUser
        const { data: { session } } = await supabase.auth.getSession();
        if (!mounted) return;

        if (session?.user) {
          setUser(session.user);
          setProfile(null);
          setLoading(false);
          void fetchProfile(session.user.id);

          // Verify session in background (non-blocking)
          void (async () => {
            const { data: userData } = await supabase.auth.getUser();
            if (!mounted) return;
            if (!userData.user) {
              // Session expired
              profileRequestRef.current += 1;
              setUser(null);
              setProfile(null);
              setProfileLoaded(true);
            }
          })();
        } else {
          setUser(null);
          setProfile(null);
          setProfileLoaded(true);
          setLoading(false);
        }
      } catch (error) {
        console.error('Failed to get user:', error);
        if (!mounted) return;
        profileRequestRef.current += 1;
        setUser(null);
        setProfile(null);
        setProfileLoaded(true);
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
          setProfile(null);
          setLoading(false);
          void fetchProfile(newUser.id);
        } else {
          profileRequestRef.current += 1;
          setProfile(null);
          setProfileLoaded(true);
          setLoading(false);
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, fetchProfile]);

  const signOut = useCallback(async () => {
    profileRequestRef.current += 1;
    profileCache.clear();
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setProfileLoaded(true);
  }, [supabase]);

  const refetchProfile = useCallback(() => {
    if (user) fetchProfile(user.id, true);
  }, [user, fetchProfile]);

  const value = useMemo(() => ({
    user, profile, loading, profileLoaded, signOut, refetchProfile,
  }), [user, profile, loading, profileLoaded, signOut, refetchProfile]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
