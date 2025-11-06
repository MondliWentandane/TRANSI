import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import ThemedView from '@/components/ThemedView';
import ThemedText from '@/components/ThemedText';
import ThemedButton from '@/components/ThemedButton';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '@/hooks/useUser';
import { updateAvailableSeats } from '@/store/slices/driverRouteSlice';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useLocation } from '@/hooks/useLocation';
import { driverRouteService } from '@/lib/driverRouteService';

const ActiveRides = () => {
  const router = useRouter();
  const { user } = useUser();
  const dispatch = useAppDispatch();
  const { location: userLocation, refreshLocation } = useLocation();
  
  const { 
    plannedRoute, 
    isRouteActive, 
    availableSeats, 
    vehicleCapacity,
    finalDestination,
    pickupPoints
  } = useAppSelector(state => state.driverRoute);

  const [mapRegion, setMapRegion] = useState<any>(null);
  const [isSavingToAppWrite, setIsSavingToAppWrite] = useState(false);
  const [appWriteRouteId, setAppWriteRouteId] = useState<string | null>(null);

  const vehicleType = user?.vehicleInfo?.type || 'Not specified';
  const vehicleNumber = user?.vehicleInfo?.number || 'Not specified';
  const currentPassengers = vehicleCapacity - availableSeats;

  useEffect(() => {
    if (isRouteActive && user && userLocation && finalDestination && plannedRoute.length > 0) {
      saveRouteToAppWrite();
    }
  }, [isRouteActive, user, userLocation, finalDestination, plannedRoute, availableSeats, vehicleCapacity]);

  const saveRouteToAppWrite = async () => {
    if (!user || !userLocation || !finalDestination) return;
    
    setIsSavingToAppWrite(true);
    try {
      const routeData = {
        driverId: user.id,
        driverName: user.name,
        vehicleType: vehicleType,
        vehicleNumber: vehicleNumber,
        capacity: vehicleCapacity,
        availableSeats: availableSeats,
        route: plannedRoute,
        currentLocation: userLocation,
        destination: finalDestination,
        isActive: isRouteActive,
        estimatedArrival: calculateETA(),
      };

      console.log('Attempting to save to AppWrite...', {
        driverId: user.id,
        driverName: user.name,
        vehicleType: vehicleType,
        vehicleNumber: vehicleNumber
      });

      const result = await driverRouteService.createOrUpdateRoute(routeData);
      setAppWriteRouteId(result.$id);
      
      console.log('Successfully saved to AppWrite! Route ID:', result.$id);
      
    } catch (error) {
      console.error('Failed to save to AppWrite:', error);
      Alert.alert(
        'Error', 
        'Please check your connection.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsSavingToAppWrite(false);
    }
  };

  const calculateETA = (): number => {
    if (plannedRoute.length < 2) return 0;
    
    const start = plannedRoute[0];
    const end = plannedRoute[plannedRoute.length - 1];
    const distance = calculateDistance(start.latitude, start.longitude, end.latitude, end.longitude);
    
    const timeInMinutes = Math.round((distance / 40) * 60);
    return Math.max(5, timeInMinutes);
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  useEffect(() => {
    console.log('=== ACTIVE RIDES PAGE DATA ===');
    console.log('Driver User:', {
      id: user?.id,
      name: user?.name,
      email: user?.email,
      role: user?.role,
      isDriverApproved: user?.isDriverApproved,
      vehicleInfo: user?.vehicleInfo
    });
    
    console.log('Route Data for Appwrite (active_routes table):', {
      driverId: user?.id || 'N/A',
      driverName: user?.name || 'N/A',
      vehicleType: vehicleType,
      vehicleNumber: vehicleNumber,
      capacity: vehicleCapacity,
      availableSeats: availableSeats,
      route: plannedRoute,
      currentLocation: userLocation,
      destination: finalDestination,
      isActive: isRouteActive,
      estimatedArrival: calculateETA(),
    });

    console.log('Final Destination:', finalDestination);
    console.log('Planned Route Coordinates:', plannedRoute);
    console.log('Available Seats:', availableSeats, '/', vehicleCapacity);
    console.log('Pickup Points:', pickupPoints);
    console.log('User Location:', userLocation);
    console.log('Vehicle Type:', vehicleType);
    console.log('Vehicle Number:', vehicleNumber);
    console.log('AppWrite Route ID:', appWriteRouteId);
    console.log('=== END ACTIVE RIDES DATA ===');
  }, [user, plannedRoute, isRouteActive, availableSeats, vehicleCapacity, finalDestination, pickupPoints, userLocation, vehicleType, vehicleNumber, appWriteRouteId]);

  useEffect(() => {
    if (isRouteActive && plannedRoute.length > 0 && userLocation) {
      const coordinates = plannedRoute;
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
      
      setMapRegion(region);
    }
  }, [isRouteActive, plannedRoute, userLocation]);

  const handleIncreaseSeats = () => {
    if (availableSeats < vehicleCapacity) {
      dispatch(updateAvailableSeats(availableSeats + 1));
    }
  };

  const handleDecreaseSeats = () => {
    if (availableSeats > 0) {
      dispatch(updateAvailableSeats(availableSeats - 1));
    }
  };

  const handleRefreshLocation = async () => {
    await refreshLocation();
    Alert.alert('Location Updated', 'Your current location has been refreshed.');
  };

  const handleManualSync = async () => {
    if (isRouteActive) {
      await saveRouteToAppWrite();
      Alert.alert('Complete', 'All your routes are safely saved online and up-to-date.');
    }
  };

  if (!isRouteActive || plannedRoute.length === 0) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <ThemedText style={styles.title}>Active Rides</ThemedText>
          <ThemedText style={styles.subtitle}>
            Available Seats: {availableSeats}/{vehicleCapacity}
          </ThemedText>
        </View>

        <View style={styles.setupContainer}>
          <Ionicons name="car-outline" size={64} color="#585757ff" />
          <ThemedText style={styles.setupTitle}>No Active Ride</ThemedText>
          <ThemedText style={styles.setupText}>
            Set up your route and start accepting passengers
          </ThemedText>
          
          <ThemedButton 
            onPress={() => router.push('/(driver)/route-setup')}
            style={styles.setupButton}
          >
            <ThemedText style={{fontSize: 17}}>Set Up Route</ThemedText>
          </ThemedButton>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <ThemedText style={styles.title}>Active Ride</ThemedText>
        <ThemedText style={styles.subtitle}>
          Available Seats: {availableSeats}/{vehicleCapacity}
          {appWriteRouteId && ` • Successfully`}
          {isSavingToAppWrite && ` • Loading...`}
        </ThemedText>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Tab Navigation for Ride Requests */}
        <View style={styles.tabContainer}>
          <ThemedButton 
            onPress={() => router.push('/(driver)/ride-requests')}
            style={styles.requestsTab}
          >
            <Ionicons name="notifications" size={20} color="white" />
            <ThemedText style={styles.requestsTabText}>View Ride Requests</ThemedText>
            {/* You can add a badge for pending requests count here */}
          </ThemedButton>
        </View>

        {/* AppWrite Status */}
        <View style={styles.appWriteStatus}>
          <Ionicons 
            name={appWriteRouteId ? "cloud-done" : "cloud-offline"} 
            size={20} 
            color={appWriteRouteId ? "#4CAF50" : "#ff9800"} 
          />
          <ThemedText style={styles.appWriteStatusText}>
            {appWriteRouteId ? 'Route successfully saved' : 'Connecting to server...'}
          </ThemedText>
          <ThemedButton 
            onPress={handleManualSync}
            style={styles.syncButton}
            disabled={isSavingToAppWrite}
          >
            <Ionicons name="refresh" size={16} color="white" />
            <ThemedText style={styles.syncButtonText}>Refresh</ThemedText>
          </ThemedButton>
        </View>

        {/* Route Map */}
        <View style={styles.mapContainer}>
          <ThemedText style={styles.sectionTitle}>Current Route</ThemedText>
          {mapRegion ? (
            <MapView
              style={styles.map}
              region={mapRegion}
              showsUserLocation={true}
              showsMyLocationButton={false}
            >
              {/* Route Polyline */}
              <Polyline
                coordinates={plannedRoute}
                strokeColor="#3045bdff"
                strokeWidth={4}
                lineCap="round"
                lineJoin="round"
              />

              {/* Start Marker - Current Location */}
              {userLocation && (
                <Marker
                  coordinate={userLocation}
                  title="Your Location"
                  description="Driver current position"
                >
                  <View style={styles.markerCurrent}>
                    <Ionicons name="navigate" size={16} color="white" />
                  </View>
                </Marker>
              )}

              {/* Destination Marker */}
              {finalDestination && (
                <Marker
                  coordinate={{
                    latitude: finalDestination.latitude,
                    longitude: finalDestination.longitude
                  }}
                  title={finalDestination.name}
                  description={finalDestination.address}
                >
                  <View style={styles.markerDestination}>
                    <Ionicons name="flag" size={16} color="white" />
                  </View>
                </Marker>
              )}

              {/* Pickup Points with Yellow Markers */}
            {pickupPoints.map((point, index) => (
              <Marker
                key={`pickup-${index}-${point.passengerId}`}
                coordinate={point.location}
                title={`Pickup: ${point.passengerName}`}
                description={`${point.passengersCount} passenger(s)`}
                anchor={{ x: 0.5, y: 0.5 }}
              >
                <View style={styles.pickupMarker}>
                  <Ionicons name="person" size={12} color="white" />
                  <ThemedText style={styles.pickupMarkerText}>
                    {point.passengersCount}
                  </ThemedText>
                </View>
              </Marker>
            ))}
            </MapView>
          ) : (
            <View style={styles.mapPlaceholder}>
              <ThemedText>Loading map...</ThemedText>
            </View>
          )}
        </View>

        {/* Vehicle Information */}
        <View style={styles.vehicleInfo}>
          <ThemedText style={styles.sectionTitle}>Vehicle Information</ThemedText>
          <View style={styles.infoItem}>
            <Ionicons name="car-sport" size={20} color="#3045bdff" />
            <View style={styles.infoText}>
              <ThemedText style={styles.infoLabel}>Vehicle Type</ThemedText>
              <ThemedText style={styles.infoValue}>{vehicleType}</ThemedText>
            </View>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="document-text" size={20} color="#3045bdff" />
            <View style={styles.infoText}>
              <ThemedText style={styles.infoLabel}>Vehicle Number</ThemedText>
              <ThemedText style={styles.infoValue}>{vehicleNumber}</ThemedText>
            </View>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="people" size={20} color="#3045bdff" />
            <View style={styles.infoText}>
              <ThemedText style={styles.infoLabel}>Vehicle Capacity</ThemedText>
              <ThemedText style={styles.infoValue}>{vehicleCapacity} passengers</ThemedText>
            </View>
          </View>
        </View>

        {/* Pickup Points List */}
        {pickupPoints.length > 0 && (
          <View style={styles.pickupPointsSection}>
            <ThemedText style={styles.sectionTitle}>Scheduled Pickups</ThemedText>
            {pickupPoints.map((point, index) => (
              <View key={index} style={styles.pickupPointItem}>
                <View style={styles.pickupMarkerSmall}>
                  <ThemedText style={styles.pickupIndexText}>{index + 1}</ThemedText>
                </View>
                <View style={styles.pickupPointInfo}>
                  <ThemedText style={styles.passengerName}>
                    {point.passengerName}
                  </ThemedText>
                  <ThemedText style={styles.passengerCount}>
                    {point.passengersCount} passenger(s)
                  </ThemedText>
                  <ThemedText style={styles.pickupLocationText}>
                    📍 Lat: {point.location.latitude.toFixed(4)}, Lng: {point.location.longitude.toFixed(4)}
                  </ThemedText>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Seat Management */}
        <View style={styles.seatManagement}>
          <ThemedText style={styles.sectionTitle}>Manage Available Seats</ThemedText>
          <View style={styles.seatControls}>
            <ThemedButton 
              onPress={handleDecreaseSeats}
              style={[styles.seatButton, availableSeats === 0 && styles.seatButtonDisabled]}
              disabled={availableSeats === 0}
            >
              <Ionicons name="remove" size={24} color="white" />
            </ThemedButton>
            
            <View style={styles.seatDisplay}>
              <ThemedText style={styles.seatCount}>{availableSeats}</ThemedText>
              <ThemedText style={styles.seatLabel}>Available Seats</ThemedText>
            </View>
            
            <ThemedButton 
              onPress={handleIncreaseSeats}
              style={[styles.seatButton, availableSeats === vehicleCapacity && styles.seatButtonDisabled]}
              disabled={availableSeats === vehicleCapacity}
            >
              <Ionicons name="add" size={24} color="white" />
            </ThemedButton>
          </View>
          <ThemedText style={styles.seatNote}>
            Passengers will only see your ride if you have available seats
          </ThemedText>
        </View>

        {/* Route Information */}
        <View style={styles.routeInfo}>
          <ThemedText style={styles.sectionTitle}>Route Information</ThemedText>
          
          {finalDestination && (
            <View style={styles.infoItem}>
              <Ionicons name="location" size={20} color="#3045bdff" />
              <View style={styles.infoText}>
                <ThemedText style={styles.infoLabel}>Destination</ThemedText>
                <ThemedText style={styles.infoValue}>{finalDestination.name}</ThemedText>
                <ThemedText style={styles.infoAddress}>{finalDestination.address}</ThemedText>
              </View>
            </View>
          )}

          <View style={styles.infoItem}>
            <Ionicons name="people" size={20} color="#3045bdff" />
            <View style={styles.infoText}>
              <ThemedText style={styles.infoLabel}>Current Passengers</ThemedText>
              <ThemedText style={styles.infoValue}>
                {currentPassengers} / {vehicleCapacity}
              </ThemedText>
              <ThemedText style={styles.passengerStatus}>
                {currentPassengers === 0 
                  ? "No passengers yet" 
                  : currentPassengers === vehicleCapacity 
                    ? "Vehicle is full" 
                    : `${availableSeats} seats available`
                }
              </ThemedText>
            </View>
          </View>

          <View style={styles.infoItem}>
            <Ionicons name="car" size={20} color="#3045bdff" />
            <View style={styles.infoText}>
              <ThemedText style={styles.infoLabel}>Vehicle Status</ThemedText>
              <ThemedText style={styles.infoValue}>Active - Accepting Rides</ThemedText>
              <ThemedText style={styles.availabilityStatus}>
                {availableSeats > 0 ? "🟢 Available for bookings" : "🔴 Fully booked"}
              </ThemedText>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <ThemedButton 
            onPress={handleRefreshLocation}
            style={styles.actionButton}
          >
            <Ionicons name="refresh" size={20} color="white" />
            <ThemedText style={styles.actionButtonText}>Refresh Location</ThemedText>
          </ThemedButton>

          <ThemedButton 
            onPress={() => router.push('/(driver)/route-setup')}
            style={[styles.actionButton, styles.secondaryButton]}
          >
            <Ionicons name="create-outline" size={20} color="#3045bdff" />
            <ThemedText style={[styles.actionButtonText, styles.secondaryButtonText]}>
              Edit Route
            </ThemedText>
          </ThemedButton>
        </View>
      </ScrollView>
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c2c2cff',
  },
  subtitle: {
    fontSize: 16,
    color: '#2c2c2cff',
    marginTop: 5,
  },
  content: {
    flex: 1,
  },
  tabContainer: {
    marginBottom: 16,
  },
  requestsTab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF9800',
    borderRadius: 12,
    gap: 8,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
  requestsTabText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  appWriteStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  appWriteStatusText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: '#333',
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3045bdff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  syncButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '500',
  },
  setupContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  setupTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
    color: '#333',
  },
  setupText: {
    fontSize: 16,
    color: '#030303ff',
    textAlign: 'center',
    marginBottom: 20,
  },
  setupButton: {
    padding: 8,
    width: "50%",
    alignItems: "center"
  },
  mapContainer: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  map: {
    height: 250,
    borderRadius: 12,
    overflow: 'hidden',
  },
  mapPlaceholder: {
    height: 250,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  markerCurrent: {
    backgroundColor: '#0f189cff',
    padding: 8,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  markerDestination: {
    backgroundColor: '#03c212ff',
    padding: 8,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickupMarker: {
    backgroundColor: '#fcd00cff',
    padding: 8,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 2,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  pickupMarkerText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  vehicleInfo: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  pickupPointsSection: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  pickupPointItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  pickupMarkerSmall: {
    backgroundColor: '#FFA500',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  pickupIndexText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  pickupPointInfo: {
    flex: 1,
  },
  passengerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  passengerCount: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  pickupLocationText: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  seatManagement: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  seatControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  seatButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3045bdff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  seatButtonDisabled: {
    backgroundColor: '#ccc',
  },
  seatDisplay: {
    alignItems: 'center',
  },
  seatCount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#3045bdff',
  },
  seatLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  seatNote: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  routeInfo: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  infoText: {
    marginLeft: 12,
    flex: 1,
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  infoAddress: {
    fontSize: 14,
    color: '#888',
    marginTop: 2,
  },
  passengerStatus: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
    fontStyle: 'italic',
  },
  availabilityStatus: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
    fontWeight: '500',
  },
  actionButtons: {
    gap: 10,
    marginBottom: 25,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3045bdff',
    borderRadius: 12,
    gap: 8,
  },
  secondaryButton: {
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#3045bdff',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: '#3045bdff',
  },
});

export default ActiveRides;