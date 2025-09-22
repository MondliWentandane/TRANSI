// hooks/useLocation.ts
import { useState, useEffect } from 'react';
import * as Location from 'expo-location';
import { Alert } from 'react-native';

export interface LocationCoords {
  latitude: number;
  longitude: number;
}

export interface LocationRegion extends LocationCoords {
  latitudeDelta: number;
  longitudeDelta: number;
}

export interface UseLocationReturn {
  location: LocationCoords | null;
  region: LocationRegion | null;
  loading: boolean;
  error: string | null;
  permissionGranted: boolean;
  refreshLocation: () => Promise<void>;
  requestPermission: () => Promise<boolean>;
}

export const useLocation = (): UseLocationReturn => {
  const [location, setLocation] = useState<LocationCoords | null>(null);
  const [region, setRegion] = useState<LocationRegion | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(false);

  const requestPermission = async (): Promise<boolean> => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status === 'granted') {
        setPermissionGranted(true);
        setError(null);
        return true;
      } else {
        setPermissionGranted(false);
        setError('Location permission denied');
        
        Alert.alert(
          'Location Permission Required',
          'This app needs location access to show your position on the map.',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Open Settings', 
              onPress: () => {
                // You can add logic to open device settings here
                console.log('Open device settings for location permission');
              }
            }
          ]
        );
        
        return false;
      }
    } catch (err) {
      setError('Failed to request location permission');
      setPermissionGranted(false);
      return false;
    }
  };

  const getCurrentLocation = async (): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      // Check if permission is granted first
      const hasPermission = await requestPermission();
      
      if (!hasPermission) {
        setLoading(false);
        return;
      }

      // ✅ FIXED: Removed timeout option that doesn't exist in Expo LocationOptions
      // Get current position with proper Expo location options
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        // ✅ REMOVED: timeout option - not supported by Expo
      });

      const coords: LocationCoords = {
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      };

      const newRegion: LocationRegion = {
        ...coords,
        latitudeDelta: 0.01, // Zoom level for the map
        longitudeDelta: 0.01,
      };

      setLocation(coords);
      setRegion(newRegion);
      setError(null);

    } catch (err: any) {
      console.error('Location error:', err);
      
      // ✅ UPDATED: Handle Expo-specific error codes
      if (err.code === 'E_LOCATION_SERVICES_DISABLED') {
        setError('Location services are disabled. Please enable them in settings.');
      } else if (err.code === 'E_LOCATION_UNAVAILABLE') {
        setError('Location services are not available.');
      } else if (err.message?.includes('timeout')) {
        setError('Location request timed out. Please try again.');
      } else {
        setError('Failed to get current location. Please try again.');
      }
      
      // Show user-friendly alert
      Alert.alert(
        'Location Error',
        'Unable to get your current location. Please make sure location services are enabled.',
        [{ text: 'OK' }]
      );
    } finally {
      setLoading(false);
    }
  };

  const refreshLocation = async (): Promise<void> => {
    await getCurrentLocation();
  };

  // Auto-fetch location on hook initialization
  useEffect(() => {
    getCurrentLocation();
  }, []);

  return {
    location,
    region,
    loading,
    error,
    permissionGranted,
    refreshLocation,
    requestPermission,
  };
};