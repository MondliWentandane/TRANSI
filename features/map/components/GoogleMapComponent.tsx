// components/GoogleMapComponent.tsx
import React, { useRef, useEffect } from 'react';
import { StyleSheet, View, ActivityIndicator, Alert } from 'react-native';
import MapView, { Region } from 'react-native-maps';
import { useLocation, LocationRegion } from '@/hooks/useLocation';
import { Ionicons, MaterialIcons, FontAwesome, AntDesign } from '@expo/vector-icons';
import { CONFIG } from '@/constants/Config';
import ThemedView from '@/components/ThemedView';
import ThemedText from '@/components/ThemedText';


interface GoogleMapComponentProps {
  style?: any;
  onRegionChange?: (region: Region) => void;
  showUserLocation?: boolean;
  showsMyLocationButton?: boolean;
}

const GoogleMapComponent: React.FC<GoogleMapComponentProps> = ({
  style,
  onRegionChange,
  showUserLocation = true,
  showsMyLocationButton = true,
}) => {
  const mapRef = useRef<MapView>(null);
  const { 
    location, 
    region, 
    loading, 
    error, 
    permissionGranted, 
    refreshLocation 
  } = useLocation();

  // Auto-focus map on user location when it becomes available
  useEffect(() => {
    if (region && mapRef.current && permissionGranted) {
      mapRef.current.animateToRegion(region, 1000);
    }
  }, [region, permissionGranted]);

  const handleRegionChangeComplete = (newRegion: Region) => {
    onRegionChange?.(newRegion);
  };

  const handleMyLocationPress = async () => {
    if (!permissionGranted) {
      Alert.alert(
        'Location Permission Required',
        'Please enable location permissions to use this feature.',
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      await refreshLocation();
      
      if (region && mapRef.current) {
        mapRef.current.animateToRegion(region, 1000);
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to get your location. Please try again.');
    }
  };

  // Show loading spinner while getting location
  if (loading) {
    return (
      <ThemedView style={[styles.container, style]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <ThemedText style={styles.loadingText}>Getting your location...</ThemedText>
        </View>
      </ThemedView>
    );
  }

  // Show error message if location failed and no fallback
  if (error && !region) {
    return (
      <ThemedView style={[styles.container, style]}>
        <View style={styles.errorContainer}>
          <ThemedText style={styles.errorText}>📍 Location Unavailable</ThemedText>
          <ThemedText style={styles.errorSubtext}>
            Using default map view. Enable location permissions for better experience.
          </ThemedText>
        </View>
        
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={CONFIG.DEFAULT_LOCATION}
          showsUserLocation={false}
          showsMyLocationButton={false}
          showsCompass={CONFIG.MAP_SETTINGS.showsCompass}
          showsScale={CONFIG.MAP_SETTINGS.showsScale}
          zoomEnabled={CONFIG.MAP_SETTINGS.zoomEnabled}
          scrollEnabled={CONFIG.MAP_SETTINGS.scrollEnabled}
          onRegionChangeComplete={handleRegionChangeComplete}
        />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={[styles.container, style]}>
      {/* Location status indicator */}
      {permissionGranted && location && (
        <View style={styles.statusContainer}>
          <ThemedText style={styles.statusText}>
            Current Location: {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
          </ThemedText>
        </View>
      )}

      {/* Map View */}
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={region || CONFIG.DEFAULT_LOCATION}
        showsUserLocation={showUserLocation && permissionGranted}
        showsMyLocationButton={showsMyLocationButton && permissionGranted}
        showsCompass={CONFIG.MAP_SETTINGS.showsCompass}
        showsScale={CONFIG.MAP_SETTINGS.showsScale}
        zoomEnabled={CONFIG.MAP_SETTINGS.zoomEnabled}
        scrollEnabled={CONFIG.MAP_SETTINGS.scrollEnabled}
        onRegionChangeComplete={handleRegionChangeComplete}
        userLocationPriority="high"
        userLocationUpdateInterval={5000} // Update every 5 seconds
      />

      {/* Refresh location button */}
      {permissionGranted && (
        <View style={styles.refreshButtonContainer}>
          <ThemedText 
            style={styles.refreshButton}
            onPress={handleMyLocationPress}
          >
            <Ionicons name='locate' size={33} />
          </ThemedText>
        </View>
      )}
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f0f0',
  },
  map: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9faff',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    padding: 20,
    backgroundColor: '#fff3cd',
    borderBottomWidth: 1,
    borderBottomColor: '#ffeaa7',
  },
  errorText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#856404',
    textAlign: 'center',
  },
  errorSubtext: {
    fontSize: 14,
    color: '#856404',
    textAlign: 'center',
    marginTop: 5,
  },
  statusContainer: {
    position: 'absolute',
    top: 7,
    left: 5,
    right: 5,
    zIndex: 1000,
    backgroundColor: '#0e5caf9d',
    padding: 8,
    borderRadius: 8,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    textAlign: 'center',
  },
  refreshButtonContainer: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    zIndex: 1000,
  },
  refreshButton: {
    backgroundColor: '#127df09d',
    color: 'white',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 25,
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    overflow: 'hidden',
  },
});

export default GoogleMapComponent;