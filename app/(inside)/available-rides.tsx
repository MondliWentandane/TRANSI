import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, ScrollView, Alert, RefreshControl, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppSelector } from '@/store/hooks';
import ThemedView from '@/components/ThemedView';
import ThemedText from '@/components/ThemedText';
import ThemedButton from '@/components/ThemedButton';
import { Ionicons } from '@expo/vector-icons';
import { driverRouteService } from '@/lib/driverRouteService';
import { rideRequestService } from '@/lib/rideRequestService';
import { useUser } from '@/hooks/useUser';
import { useLocation } from '@/hooks/useLocation';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { Coordinate } from '@/types/ride';

interface AvailableDriver {
  $id: string;
  driverId: string;
  driverName: string;
  vehicleType: string;
  vehicleNumber: string;
  capacity: number;
  availableSeats: number;
  currentLocation: {
    latitude: number;
    longitude: number;
  };
  destination: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
  };
  route: Coordinate[];
  estimatedArrival: number;
  fare: number;
}

const AvailableRides = () => {
  const router = useRouter();
  const { user } = useUser();
  const { location: userLocation } = useLocation();
  const { destination } = useAppSelector(state => state.rideBooking);
  
  const [drivers, setDrivers] = useState<AvailableDriver[]>([]);
  const [selectedDriver, setSelectedDriver] = useState<AvailableDriver | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [requestingRide, setRequestingRide] = useState(false);
  
  // New state for pickup point selection
  const [showRouteMap, setShowRouteMap] = useState(false);
  const [selectedPickupPoint, setSelectedPickupPoint] = useState<Coordinate | null>(null);
  const [mapRegion, setMapRegion] = useState<any>(null);
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    if (destination) {
      fetchAvailableDrivers();
    }
  }, [destination]);

  const fetchAvailableDrivers = async () => {
    if (!destination) return;

    try {
      setLoading(true);
      const routes = await driverRouteService.getRoutesByDestination(
        { latitude: destination.latitude, longitude: destination.longitude },
        50
      );

      const driversWithFare = routes.map(route => ({
        $id: route.driverId,
        driverId: route.driverId,
        driverName: route.driverName,
        vehicleType: route.vehicleType,
        vehicleNumber: route.vehicleNumber,
        capacity: route.capacity,
        availableSeats: route.availableSeats,
        currentLocation: route.currentLocation,
        destination: route.destination,
        route: route.route,
        estimatedArrival: route.estimatedArrival || 15,
        fare: calculateFare(route.currentLocation, destination),
      }));

      setDrivers(driversWithFare);
      console.log('✅ Found', driversWithFare.length, 'available drivers');
    } catch (error) {
      console.error('❌ Error fetching drivers:', error);
      Alert.alert('Error', 'Failed to load available drivers');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAvailableDrivers();
    setRefreshing(false);
  };

  const calculateFare = (driverLocation: { latitude: number; longitude: number }, dest: any): number => {
    const distance = calculateDistance(
      driverLocation.latitude,
      driverLocation.longitude,
      dest.latitude,
      dest.longitude
    );
    
    const baseFare = 15;
    const perKmRate = 8;
    return Math.round(baseFare + (distance * perKmRate));
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const handleSelectDriver = (driver: AvailableDriver) => {
    setSelectedDriver(driver);
    setShowRouteMap(false);
    setSelectedPickupPoint(null);
  };

  const handleViewRoute = () => {
    if (!selectedDriver) return;
    
    setShowRouteMap(true);
    
    // Calculate map region to fit the route
    const coordinates = selectedDriver.route;
    if (coordinates.length > 0) {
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
      
      // Animate to region after a short delay
      setTimeout(() => {
        mapRef.current?.animateToRegion(region, 1000);
      }, 100);
    }
  };

  const handleMapPress = (event: any) => {
    const { coordinate } = event.nativeEvent;
    
    // Find the closest point on the route
    if (selectedDriver) {
      const closestPoint = findClosestPointOnRoute(coordinate, selectedDriver.route);
      setSelectedPickupPoint(closestPoint);
      
      Alert.alert(
        'Pickup Point Selected',
        'This is where the driver will pick you up along their route.',
        [{ text: 'OK' }]
      );
    }
  };

  const findClosestPointOnRoute = (
    point: Coordinate, 
    route: Coordinate[]
  ): Coordinate => {
    let closestPoint = route[0];
    let minDistance = calculateDistance(
      point.latitude, 
      point.longitude, 
      route[0].latitude, 
      route[0].longitude
    );

    route.forEach(routePoint => {
      const distance = calculateDistance(
        point.latitude,
        point.longitude,
        routePoint.latitude,
        routePoint.longitude
      );
      
      if (distance < minDistance) {
        minDistance = distance;
        closestPoint = routePoint;
      }
    });

    return closestPoint;
  };

  const calculateETAToPickup = (
    driverLocation: Coordinate,
    pickupPoint: Coordinate
  ): number => {
    const distance = calculateDistance(
      driverLocation.latitude,
      driverLocation.longitude,
      pickupPoint.latitude,
      pickupPoint.longitude
    );
    
    // Assume average speed of 40 km/h
    const timeInMinutes = Math.round((distance / 40) * 60);
    return Math.max(5, timeInMinutes);
  };

  const handleConfirmRide = async () => {
    if (!selectedDriver || !user || !userLocation || !destination) {
      Alert.alert('Error', 'Please ensure all information is available');
      return;
    }

    if (!selectedPickupPoint) {
      Alert.alert(
        'Select Pickup Point',
        'Please tap on the map to select where you want to be picked up along the driver\'s route.',
        [{ text: 'OK' }]
      );
      return;
    }

    const eta = calculateETAToPickup(selectedDriver.currentLocation, selectedPickupPoint);

    Alert.alert(
      'Confirm Ride Request',
      `Driver: ${selectedDriver.driverName}\nVehicle: ${selectedDriver.vehicleType} (${selectedDriver.vehicleNumber})\nFare: R${selectedDriver.fare.toFixed(2)}\nEstimated pickup time: ${eta} minutes\n\nSend this ride request?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              setRequestingRide(true);

              await rideRequestService.createRideRequest({
                passengerId: user.id,
                passengerName: user.name,
                driverId: selectedDriver.driverId,
                pickupLocation: {
                  name: 'Pickup Point',
                  address: 'On route',
                  latitude: selectedPickupPoint.latitude,
                  longitude: selectedPickupPoint.longitude,
                },
                destination: destination,
                fare: selectedDriver.fare,
              });

              Alert.alert(
                'Request Sent!',
                'Your ride request has been sent to the driver. You will be notified once they respond.',
                [
                  {
                    text: 'View Status',
                    onPress: () => router.push('/(inside)/ride-tracking'),
                  },
                ]
              );
            } catch (error) {
              console.error('❌ Error creating ride request:', error);
              Alert.alert('Error', 'Failed to send ride request. Please try again.');
            } finally {
              setRequestingRide(false);
            }
          },
        },
      ]
    );
  };

  const formatETA = (minutes: number) => {
    if (minutes < 1) return 'Now';
    if (minutes === 1) return '1 min';
    return `${minutes} mins`;
  };

  if (loading && !refreshing) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </Pressable>
          <ThemedText style={styles.headerTitle}>Available Rides</ThemedText>
        </View>
        <View style={styles.loadingContainer}>
          <ThemedText>Loading available drivers...</ThemedText>
        </View>
      </ThemedView>
    );
  }

  // Show route map when driver is selected and view route is clicked
  if (showRouteMap && selectedDriver) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => setShowRouteMap(false)} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </Pressable>
          <ThemedText style={styles.headerTitle}>Select Pickup Point</ThemedText>
        </View>

        <View style={styles.instructionsContainer}>
          <Ionicons name="information-circle" size={20} color="#3045bdff" />
          <ThemedText style={styles.instructionsText}>
            Tap anywhere on the route to select your pickup point
          </ThemedText>
        </View>

        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={mapRegion}
          onPress={handleMapPress}
          provider={PROVIDER_GOOGLE}
        >
          {/* Driver's Route */}
          <Polyline
            coordinates={selectedDriver.route}
            strokeColor="#3045bdff"
            strokeWidth={4}
            lineCap="round"
            lineJoin="round"
          />

          {/* Driver's Current Location */}
          <Marker
            coordinate={selectedDriver.currentLocation}
            title="Driver Location"
            description={selectedDriver.driverName}
          >
            <View style={styles.driverMarker}>
              <Ionicons name="car" size={20} color="white" />
            </View>
          </Marker>

          {/* Driver's Destination */}
          <Marker
            coordinate={{
              latitude: selectedDriver.destination.latitude,
              longitude: selectedDriver.destination.longitude,
            }}
            title="Driver's Destination"
            description={selectedDriver.destination.name}
          >
            <View style={styles.destinationMarker}>
              <Ionicons name="flag" size={16} color="white" />
            </View>
          </Marker>

          {/* Selected Pickup Point */}
          {selectedPickupPoint && (
            <Marker
              coordinate={selectedPickupPoint}
              title="Your Pickup Point"
              description="Driver will pick you up here"
            >
              <View style={styles.pickupMarker}>
                <Ionicons name="person" size={20} color="white" />
              </View>
            </Marker>
          )}
        </MapView>

        {/* Pickup Point Info */}
        {selectedPickupPoint && (
          <View style={styles.pickupInfoContainer}>
            <View style={styles.pickupInfoRow}>
              <Ionicons name="location" size={20} color="#4CAF50" />
              <ThemedText style={styles.pickupInfoText}>
                Pickup point selected on route
              </ThemedText>
            </View>
            <View style={styles.pickupInfoRow}>
              <Ionicons name="time" size={20} color="#3045bdff" />
              <ThemedText style={styles.pickupInfoText}>
                ETA: {formatETA(calculateETAToPickup(selectedDriver.currentLocation, selectedPickupPoint))}
              </ThemedText>
            </View>
          </View>
        )}

        {/* Confirm Button */}
        <View style={styles.confirmContainer}>
          <ThemedButton 
            style={[
              styles.confirmButton, 
              (!selectedPickupPoint || requestingRide) && styles.confirmButtonDisabled
            ]} 
            onPress={handleConfirmRide}
            disabled={!selectedPickupPoint || requestingRide}
          >
            <ThemedText style={styles.confirmButtonText}>
              {requestingRide 
                ? 'Sending Request...' 
                : selectedPickupPoint 
                  ? `Confirm Ride - R${selectedDriver.fare.toFixed(2)}` 
                  : 'Select Pickup Point First'
              }
            </ThemedText>
          </ThemedButton>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </Pressable>
        <ThemedText style={styles.headerTitle}>Available Rides</ThemedText>
      </View>

      {/* Destination Info */}
      {destination && (
        <View style={styles.destinationInfo}>
          <Ionicons name="location" size={20} color="#3045bdff" />
          <ThemedText style={styles.destinationText} numberOfLines={1}>
            To: {destination.address}
          </ThemedText>
        </View>
      )}

      {/* Available Drivers List */}
      <ScrollView 
        style={styles.ridesList} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {drivers.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="car-outline" size={64} color="#ccc" />
            <ThemedText style={styles.emptyStateText}>
              No drivers available for this destination
            </ThemedText>
            <ThemedText style={styles.emptyStateSubtext}>
              Try selecting a different destination or check back later
            </ThemedText>
          </View>
        ) : (
          drivers.map((driver) => (
            <Pressable
              key={driver.driverId}
              style={[
                styles.rideCard,
                selectedDriver?.driverId === driver.driverId && styles.rideCardSelected
              ]}
              onPress={() => handleSelectDriver(driver)}
            >
              <View style={styles.rideHeader}>
                <View style={styles.driverInfo}>
                  <View style={styles.avatar}>
                    <ThemedText style={styles.avatarText}>
                      {driver.driverName.charAt(0).toUpperCase()}
                    </ThemedText>
                  </View>
                  <View>
                    <ThemedText style={styles.driverName}>
                      {driver.driverName}
                    </ThemedText>
                    <View style={styles.ratingContainer}>
                      <Ionicons name="star" size={16} color="#FFD700" />
                      <ThemedText style={styles.rating}>4.8</ThemedText>
                      <ThemedText style={styles.vehicleInfo}>
                        • {driver.vehicleType} • {driver.vehicleNumber}
                      </ThemedText>
                    </View>
                  </View>
                </View>
                <View style={styles.etaContainer}>
                  <ThemedText style={styles.eta}>{formatETA(driver.estimatedArrival)}</ThemedText>
                </View>
              </View>

              <View style={styles.rideDetails}>
                <View style={styles.detailItem}>
                  <Ionicons name="people-outline" size={16} color="#666" />
                  <ThemedText style={styles.detailText}>
                    {driver.availableSeats} seats available
                  </ThemedText>
                </View>
                <View style={styles.detailItem}>
                  <Ionicons name="cash-outline" size={16} color="#666" />
                  <ThemedText style={styles.detailText}>R{driver.fare.toFixed(2)}</ThemedText>
                </View>
                <View style={styles.detailItem}>
                  <Ionicons name="navigate-outline" size={16} color="#666" />
                  <ThemedText style={styles.detailText}>Going to {driver.destination.name}</ThemedText>
                </View>
              </View>

              {selectedDriver?.driverId === driver.driverId && (
                <View style={styles.selectedIndicator}>
                  <Ionicons name="checkmark-circle" size={20} color="#3045bdff" />
                  <ThemedText style={styles.selectedText}>Selected</ThemedText>
                </View>
              )}
            </Pressable>
          ))
        )}
      </ScrollView>

      {/* View Route Button */}
      {selectedDriver && (
        <View style={styles.confirmContainer}>
          <ThemedButton 
            style={styles.viewRouteButton} 
            onPress={handleViewRoute}
          >
            <Ionicons name="map" size={20} color="white" />
            <ThemedText style={styles.confirmButtonText}>
              View Route & Select Pickup Point
            </ThemedText>
          </ThemedButton>
        </View>
      )}
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
    color: '#333',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  instructionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    padding: 12,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
    gap: 8,
  },
  instructionsText: {
    flex: 1,
    fontSize: 14,
    color: '#1976D2',
    fontWeight: '500',
  },
  map: {
    flex: 1,
    margin: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  driverMarker: {
    backgroundColor: '#4CAF50',
    padding: 8,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: 'white',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  destinationMarker: {
    backgroundColor: '#ff4444',
    padding: 8,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: 'white',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  pickupMarker: {
    backgroundColor: '#FFA500',
    padding: 10,
    borderRadius: 25,
    borderWidth: 3,
    borderColor: 'white',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  pickupInfoContainer: {
    backgroundColor: 'white',
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  pickupInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  pickupInfoText: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  destinationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  destinationText: {
    fontSize: 16,
    marginLeft: 8,
    color: '#333',
    flex: 1,
  },
  ridesList: {
    flex: 1,
    padding: 16,
  },
  rideCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  rideCardSelected: {
    borderWidth: 2,
    borderColor: '#3045bdff',
  },
  rideHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3045bdff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  driverName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  rating: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
    marginRight: 8,
  },
  vehicleInfo: {
    fontSize: 14,
    color: '#666',
  },
  etaContainer: {
    alignItems: 'flex-end',
  },
  eta: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#3045bdff',
  },
  rideDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: '45%',
  },
  detailText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  selectedIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  selectedText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#3045bdff',
    marginLeft: 4,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    marginTop: 60,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 16,
    textAlign: 'center',
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  confirmContainer: {
    padding: 16,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  confirmButton: {
    backgroundColor: '#3045bdff',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  viewRouteButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  confirmButtonDisabled: {
    backgroundColor: '#999',
    opacity: 0.6,
  },
  confirmButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});

export default AvailableRides;