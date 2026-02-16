"use client"

import { useState, useCallback } from 'react';
import {
  getCurrentPosition,
  isWithinRadius,
  OFFICE_LOCATION,
  type GPSPosition,
} from '@/utils/gps-validator';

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
      const position = await getCurrentPosition();
      const result = isWithinRadius(
        position.latitude,
        position.longitude,
        OFFICE_LOCATION.latitude,
        OFFICE_LOCATION.longitude,
        OFFICE_LOCATION.radius
      );

      setState({
        position,
        isValid: result.valid,
        distance: result.distance,
        error: result.valid
          ? null
          : `Anda berada ${result.distance}m dari kantor. Maksimal ${OFFICE_LOCATION.radius}m.`,
        loading: false,
      });

      return { position, ...result };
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
