// components/RouteMapPreview.tsx
import React, { useEffect, useState } from 'react';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { Location, Coordinate } from '@/types/ride';
import { CONFIG } from '@/constants/Config';
import ThemedText from '@/components/ThemedText';
import { Ionicons } from '@expo/vector-icons';

interface RouteMapPreviewProps {
  startLocation: { latitude: number; longitude: number };
  destination: Location | null;
  style?: any;
}

interface RouteInfo {
  distance: string;
  duration: string;
}

const RouteMapPreview: React.FC<RouteMapPreviewProps> = ({
  startLocation,
  destination,
  style,
}) => {
  const [routeCoordinates, setRouteCoordinates] = useState<Coordinate[]>([]);
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (destination) {
      calculateShortestRoute();
    } else {
      setRouteCoordinates([]);
      setRouteInfo(null);
    }
  }, [destination, startLocation]);

  const calculateShortestRoute = async () => {
    if (!destination) return;

    setLoading(true);
    setError(null);

    try {
      const origin = `${startLocation.latitude},${startLocation.longitude}`;
      const destinationCoords = `${destination.latitude},${destination.longitude}`;
      
      // Use Directions API to get the actual road route
      const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin}&destination=${destinationCoords}&key=${CONFIG.GOOGLE_MAPS_API_KEY}&alternatives=true&mode=driving`;
      
      console.log('Fetching route from:', url.replace(CONFIG.GOOGLE_MAPS_API_KEY, 'API_KEY_HIDDEN'));
      
      const response = await fetch(url);
      const data = await response.json();

      console.log('Directions API response status:', data.status);
      
      // Check for API errors
      if (data.status === 'REQUEST_DENIED') {
        setError('API key error. Please check your Google Maps API configuration.');
        console.error('API Error:', data.error_message);
        // Show straight line as fallback
        createStraightLineRoute();
        return;
      }

      if (data.status === 'ZERO_RESULTS') {
        setError('No route found between these locations.');
        createStraightLineRoute();
        return;
      }

      if (data.status === 'OVER_QUERY_LIMIT') {
        setError('API quota exceeded. Showing straight line.');
        createStraightLineRoute();
        return;
      }

      if (data.status === 'OK' && data.routes && data.routes.length > 0) {
        // Find the shortest route by distance
        let shortestRoute = data.routes[0];
        let shortestDistance = getRouteDistance(shortestRoute);
        
        for (let i = 1; i < data.routes.length; i++) {
          const routeDistance = getRouteDistance(data.routes[i]);
          if (routeDistance < shortestDistance) {
            shortestRoute = data.routes[i];
            shortestDistance = routeDistance;
          }
        }

        // Decode the polyline for the shortest route
        const points = shortestRoute.overview_polyline?.points;
        if (points) {
          const coordinates = decodePolyline(points);
          setRouteCoordinates(coordinates);

          // Extract route information
          const leg = shortestRoute.legs[0];
          const distance = leg?.distance?.text || 'Unknown';
          const duration = leg?.duration?.text || 'Unknown';
          
          setRouteInfo({
            distance,
            duration
          });
        } else {
          throw new Error('No polyline data in response');
        }
      } else {
        console.error('Unexpected API response:', data);
        setError('Could not calculate route. Showing straight line.');
        createStraightLineRoute();
      }
    } catch (err) {
      console.error('Route calculation error:', err);
      setError('Network error. Showing straight line route.');
      createStraightLineRoute();
    } finally {
      setLoading(false);
    }
  };

  // Fallback: Create a straight line route when API fails
  const createStraightLineRoute = () => {
    if (!destination) return;

    const straightLine: Coordinate[] = [
      { latitude: startLocation.latitude, longitude: startLocation.longitude },
      { latitude: destination.latitude, longitude: destination.longitude }
    ];
    
    setRouteCoordinates(straightLine);

    // Calculate approximate distance and duration
    const distance = calculateDistance(
      startLocation.latitude,
      startLocation.longitude,
      destination.latitude,
      destination.longitude
    );

    const durationMinutes = Math.round((distance / 60) * 60); // Assume 60 km/h average
    
    setRouteInfo({
      distance: `${distance.toFixed(1)} km (approx)`,
      duration: `${durationMinutes} min (approx)`
    });
  };

  // Calculate straight-line distance using Haversine formula
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const toRad = (deg: number): number => {
    return deg * (Math.PI / 180);
  };

  // Helper function to calculate total route distance
  const getRouteDistance = (route: any): number => {
    if (!route.legs || route.legs.length === 0) return Infinity;
    
    let totalDistance = 0;
    route.legs.forEach((leg: any) => {
      if (leg.distance && leg.distance.value) {
        totalDistance += leg.distance.value;
      }
    });
    
    return totalDistance;
  };

  // Helper function to decode Google Maps polyline
  const decodePolyline = (encoded: string): Coordinate[] => {
    const points: Coordinate[] = [];
    let index = 0;
    const len = encoded.length;
    let lat = 0;
    let lng = 0;

    while (index < len) {
      let b: number;
      let shift = 0;
      let result = 0;
      
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      
      const dlat = ((result & 1) !== 0 ? ~(result >> 1) : (result >> 1));
      lat += dlat;

      shift = 0;
      result = 0;
      
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      
      const dlng = ((result & 1) !== 0 ? ~(result >> 1) : (result >> 1));
      lng += dlng;

      points.push({
        latitude: lat * 1e-5,
        longitude: lng * 1e-5,
      });
    }

    return points;
  };

  if (!destination) {
    return (
      <View style={[styles.container, style, styles.placeholder]}>
        <Ionicons name="map-outline" size={48} color="#ccc" />
        <ThemedText style={styles.placeholderText}>
          Enter a destination to see the route
        </ThemedText>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={[styles.container, style, styles.placeholder]}>
        <ActivityIndicator size="large" color="#3045bdff" />
        <ThemedText style={styles.placeholderText}>
          Calculating route...
        </ThemedText>
      </View>
    );
  }

  // Calculate map region to fit the route
  const coordinates = routeCoordinates.length > 0 ? routeCoordinates : [
    { latitude: startLocation.latitude, longitude: startLocation.longitude },
    { latitude: destination.latitude, longitude: destination.longitude }
  ];

  const latitudes = coordinates.map(coord => coord.latitude);
  const longitudes = coordinates.map(coord => coord.longitude);
  
  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);
  const minLng = Math.min(...longitudes);
  const maxLng = Math.max(...longitudes);

  const region = {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.5, 0.05),
    longitudeDelta: Math.max((maxLng - minLng) * 1.5, 0.05),
  };

  return (
    <View style={[styles.container, style]}>
      <MapView
        style={styles.map}
        region={region}
        showsUserLocation={true}
        showsMyLocationButton={false}
        showsTraffic={false}
        showsCompass={true}
        zoomEnabled={true}
        scrollEnabled={true}
      >
        {/* Start Marker - Driver Location */}
        <Marker
          coordinate={startLocation}
          title="Your Location"
          description="Driver starting point"
        >
          <View style={styles.markerStart}>
            <Ionicons name="navigate" size={14} color="white" />
          </View>
        </Marker>

        {/* Destination Marker */}
        <Marker
          coordinate={{ latitude: destination.latitude, longitude: destination.longitude }}
          title={destination.name}
          description={destination.address}
        >
          <View style={styles.markerEnd}>
            <Ionicons name="flag" size={14} color="white" />
          </View>
        </Marker>

        {/* Route Polyline */}
        {routeCoordinates.length > 0 && (
          <Polyline
            coordinates={routeCoordinates}
            strokeColor="#3045bdff"
            strokeWidth={4}
            lineCap="round"
            lineJoin="round"
          />
        )}
      </MapView>

      {/* Route Information Overlay */}
      {routeInfo && (
        <View style={styles.routeInfoContainer}>
          <View style={styles.routeInfoItem}>
            <Ionicons name="location" size={16} color="#3045bdff" />
            <ThemedText style={styles.routeInfoText}>
              {routeInfo.distance}
            </ThemedText>
          </View>
          <View style={styles.routeInfoItem}>
            <Ionicons name="time" size={16} color="#3045bdff" />
            <ThemedText style={styles.routeInfoText}>
              {routeInfo.duration}
            </ThemedText>
          </View>
        </View>
      )}

      {/* Error Message */}
      {error && (
        <View style={styles.errorContainer}>
          <Ionicons name="information-circle" size={16} color="white" />
          <ThemedText style={styles.errorText}>{error}</ThemedText>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 220,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  map: {
    flex: 1,
  },
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  placeholderText: {
    marginTop: 8,
    color: '#666',
    textAlign: 'center',
    fontSize: 14,
  },
  markerStart: {
    backgroundColor: '#4CAF50',
    padding: 8,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  markerEnd: {
    backgroundColor: '#ff4444',
    padding: 8,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  routeInfoContainer: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 8,
    padding: 8,
    flexDirection: 'row',
    justifyContent: 'space-around',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  routeInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  routeInfoText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
  },
  errorContainer: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    backgroundColor: 'rgba(255, 152, 0, 0.95)',
    padding: 10,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    color: 'white',
    fontSize: 11,
    fontWeight: '500',
    flex: 1,
  },
});

export default RouteMapPreview;