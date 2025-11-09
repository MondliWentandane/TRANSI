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
import MapView, { Marker, Polyline, Circle } from 'react-native-maps';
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
        pickupPoints: pickupPoints,
      };

      console.log('💾 Attempting to save to AppWrite...', {
        driverId: user.id,
        driverName: user.name,
        vehicleType: vehicleType,
        vehicleNumber: vehicleNumber,
        pickupPointsCount: pickupPoints.length
      });

      const result = await driverRouteService.createOrUpdateRoute(routeData);
      setAppWriteRouteId(result.$id);
      
      console.log('✅ Successfully saved to AppWrite! Route ID:', result.$id);
      
    } catch (error) {
      console.error('❌ Failed to save to AppWrite:', error);
      Alert.alert(
        'Sync Error', 
        'Could not sync route data with server. Please check your connection.',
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
    if (isRouteActive && plannedRoute.length > 0 && userLocation) {
      const coordinates = [
        userLocation,
        ...plannedRoute,
        ...(pickupPoints.map(p => p.location) || [])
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
      
      setMapRegion(region);
    }
  }, [isRouteActive, plannedRoute, userLocation, pickupPoints]);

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
      Alert.alert('Sync Complete', 'Route data synced with server.');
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
          <Ionicons name="car-outline" size={64} color="#ccc" />
          <ThemedText style={styles.setupTitle}>No Active Ride</ThemedText>
          <ThemedText style={styles.setupText}>
            Set up your route and start accepting passengers
          </ThemedText>
          
          <ThemedButton 
            onPress={() => router.push('/(driver)/route-setup')}
            style={styles.setupButton}
          >
            <ThemedText>Set Up Route</ThemedText>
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
          {appWriteRouteId && ` • Synced ✅`}
          {isSavingToAppWrite && ` • Syncing...`}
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
            {appWriteRouteId ? 'Route synced with server' : 'Connecting to server...'}
          </ThemedText>
          <ThemedButton 
            onPress={handleManualSync}
            style={styles.syncButton}
            disabled={isSavingToAppWrite}
          >
            <Ionicons name="refresh" size={16} color="white" />
            <ThemedText style={styles.syncButtonText}>Sync</ThemedText>
          </ThemedButton>
        </View>

        {/* Route Map */}
        <View style={styles.mapContainer}>
          <ThemedText style={styles.sectionTitle}>Current Route & Passengers</ThemedText>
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

              {/* Pickup Points - Shows BOTH passenger location AND pickup point */}
              {pickupPoints.map((point, index) => (
                <React.Fragment key={`passenger-${index}-${point.passengerId}`}>
                  {/* Pickup Point Marker (Orange - where driver will pick them up) */}
                  <Marker
                    coordinate={point.location}
                    title={`Pickup: ${point.passengerName}`}
                    description={`${point.passengersCount} passenger(s) - Pickup Point`}
                    anchor={{ x: 0.5, y: 0.5 }}
                  >
                    <View style={styles.pickupMarker}>
                      <Ionicons name="hand-left" size={14} color="white" />
                      <ThemedText style={styles.pickupMarkerText}>
                        {index + 1}
                      </ThemedText>
                    </View>
                  </Marker>

                  {/* Passenger Current Location Circle (Blue - where passenger actually is) */}
                  <Circle
                    center={point.location}
                    radius={50}
                    strokeColor="rgba(48, 69, 189, 0.5)"
                    fillColor="rgba(48, 69, 189, 0.2)"
                  />
                  
                  {/* Small marker for passenger's actual location */}
                  <Marker
                    coordinate={point.location}
                    title={point.passengerName}
                    description="Passenger location"
                    anchor={{ x: 0.5, y: 0.5 }}
                  >
                    <View style={styles.passengerLocationMarker}>
                      <Ionicons name="person" size={10} color="white" />
                    </View>
                  </Marker>
                </React.Fragment>
              ))}
            </MapView>
          ) : (
            <View style={styles.mapPlaceholder}>
              <ThemedText>Loading map...</ThemedText>
            </View>
          )}
          
          {/* Map Legend */}
          <View style={styles.mapLegend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendIcon, { backgroundColor: '#FFA500' }]}>
                <Ionicons name="hand-left" size={12} color="white" />
              </View>
              <ThemedText style={styles.legendText}>Pickup Point</ThemedText>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendIcon, { backgroundColor: '#3045bdff' }]}>
                <Ionicons name="person" size={12} color="white" />
              </View>
              <ThemedText style={styles.legendText}>Passenger Location</ThemedText>
            </View>
          </View>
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
            <View style={styles.pickupInfoNote}>
              <Ionicons name="information-circle" size={16} color="#3045bdff" />
              <ThemedText style={styles.pickupInfoNoteText}>
                Orange markers show pickup points. Blue circles show passenger's current location.
              </ThemedText>
            </View>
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
                  <View style={styles.locationDetails}>
                    <Ionicons name="location" size={14} color="#FFA500" />
                    <ThemedText style={styles.pickupLocationText}>
                      Pickup: Lat {point.location.latitude.toFixed(4)}, Lng {point.location.longitude.toFixed(4)}
                    </ThemedText>
                  </View>
                  <View style={styles.locationDetails}>
                    <Ionicons name="person" size={14} color="#3045bdff" />
                    <ThemedText style={styles.currentLocationText}>
                      Passenger may be nearby this pickup point
                    </ThemedText>
                  </View>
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
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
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
  },
  setupText: {
    fontSize: 16,
    color: '#666',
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
    height: 300,
    borderRadius: 12,
    overflow: 'hidden',
  },
  mapPlaceholder: {
    height: 300,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapLegend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  legendText: {
    fontSize: 12,
    color: '#666',
  },
  markerCurrent: {
    backgroundColor: '#4CAF50',
    padding: 8,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  markerDestination: {
    backgroundColor: '#ff4444',
    padding: 8,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickupMarker: {
    backgroundColor: '#FFA500',
    padding: 8,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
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
  passengerLocationMarker: {
    backgroundColor: '#3045bdff',
    padding: 6,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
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
  pickupInfoNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    gap: 8,
  },
  pickupInfoNoteText: {
    flex: 1,
    fontSize: 12,
    color: '#1976D2',
    lineHeight: 16,
  },
  pickupPointItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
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
  locationDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 6,
  },
  pickupLocationText: {
    fontSize: 12,
    color: '#FFA500',
    fontWeight: '500',
  },
  currentLocationText: {
    fontSize: 12,
    color: '#3045bdff',
    fontStyle: 'italic',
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