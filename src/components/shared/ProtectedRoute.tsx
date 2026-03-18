"use client"

import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { PageLoading } from '@/components/shared/LoadingSpinner';
import type { UserRole } from '@/types/database';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, profile, loading, profileLoaded, signOut } = useAuth();
  const router = useRouter();
  const handledMissingProfileRef = useRef(false);

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace('/login');
      return;
    }

    if (!profileLoaded) {
      return;
    }

    if (!profile) {
      if (handledMissingProfileRef.current) {
        return;
      }

      handledMissingProfileRef.current = true;
      void (async () => {
        await signOut();
        router.replace('/login');
      })();
      return;
    }

    if (allowedRoles && (!profile || !allowedRoles.includes(profile.role))) {
      router.replace('/dashboard');
    }
  }, [allowedRoles, loading, profile, profileLoaded, router, signOut, user]);

  if (loading || (user && !profileLoaded)) return <PageLoading />;
  if (!user) return null;
  if (!profile) return null;
  if (allowedRoles && (!profile || !allowedRoles.includes(profile.role))) return null;

  return <>{children}</>;
}
