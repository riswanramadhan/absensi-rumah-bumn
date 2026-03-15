"use client"

import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { PageLoading } from '@/components/shared/LoadingSpinner';
import type { UserRole } from '@/types/database';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, profile, loading, profileLoaded } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace('/login');
      return;
    }

    if (allowedRoles && !profileLoaded) {
      return;
    }

    if (allowedRoles && (!profile || !allowedRoles.includes(profile.role))) {
      router.replace('/dashboard');
    }
  }, [user, profile, loading, profileLoaded, router, allowedRoles]);

  if (loading) return <PageLoading />;
  if (!user) return null;
  if (allowedRoles && !profileLoaded) return <PageLoading />;
  if (allowedRoles && (!profile || !allowedRoles.includes(profile.role))) return null;

  return <>{children}</>;
}
