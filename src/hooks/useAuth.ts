"use client"

// Re-export useAuth from AuthContext — single source of truth
// Auth state is shared via AuthProvider in the root layout,
// so all components share the same user/profile data without duplicate fetches.
export { useAuth } from '@/contexts/AuthContext';
