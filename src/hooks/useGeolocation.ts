"use client"

import { useState, useCallback } from 'react';
import {
  getCurrentPosition,
  isWithinRadius,
  OFFICE_LOCATION,
  type GPSPosition,
} from '@/utils/gps-validator';
import { TESTING_MODE } from '@/lib/constants';

interface GeolocationState {
  position: GPSPosition | null;
  isValid: boolean;
  distance: number;
  error: string | null;
  loading: boolean;
}

export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>({
    position: null,
    isValid: false,
    distance: 0,
    error: null,
    loading: false,
  });

  const checkLocation = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const position = await getCurrentPosition({ purpose: 'attendance' });
      const result = isWithinRadius(
        position.latitude,
        position.longitude,
        OFFICE_LOCATION.latitude,
        OFFICE_LOCATION.longitude,
        OFFICE_LOCATION.radius
      );

      // In testing mode, always valid — show warning instead of error
      const effectiveValid = TESTING_MODE ? true : result.valid;

      setState({
        position,
        isValid: effectiveValid,
        distance: result.distance,
        error: effectiveValid
          ? null
          : `Anda berada ${result.distance}m dari kantor. Maksimal ${OFFICE_LOCATION.radius}m.`,
        loading: false,
      });

      return { position, valid: effectiveValid, distance: result.distance };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Gagal mendapatkan lokasi';
      setState({
        position: null,
        isValid: false,
        distance: 0,
        error: errorMessage,
        loading: false,
      });
      throw err;
    }
  }, []);

  return { ...state, checkLocation };
}
