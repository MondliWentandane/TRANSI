import React, { useEffect, useState } from 'react';
import { StyleSheet, View, ScrollView, Pressable, Alert, RefreshControl } from 'react-native';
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
        50 // 50km radius
      );

      // Calculate fare for each driver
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
    // Simple fare calculation based on distance
    const distance = calculateDistance(
      driverLocation.latitude,
      driverLocation.longitude,
      dest.latitude,
      dest.longitude
    );
    
    const baseFare = 15; // R15 base fare
    const perKmRate = 8; // R8 per km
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
  };

  const handleConfirmRide = async () => {
    if (!selectedDriver || !user || !userLocation || !destination) {
      Alert.alert('Error', 'Please ensure all information is available');
      return;
    }

    Alert.alert(
      'Confirm Ride Request',
      `Send ride request to ${selectedDriver.driverName}?\n\nVehicle: ${selectedDriver.vehicleType} (${selectedDriver.vehicleNumber})\nFare: R${selectedDriver.fare.toFixed(2)}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              setRequestingRide(true);

              // Create ride request
              await rideRequestService.createRideRequest({
                passengerId: user.id,
                passengerName: user.name,
                driverId: selectedDriver.driverId,
                pickupLocation: {
                  name: 'Your Location',
                  address: 'Current Location',
                  latitude: userLocation.latitude,
                  longitude: userLocation.longitude,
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

  if (loading) {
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

      {/* Confirm Ride Button */}
      {selectedDriver && (
        <View style={styles.confirmContainer}>
          <ThemedButton 
            style={[styles.confirmButton, requestingRide && styles.confirmButtonDisabled]} 
            onPress={handleConfirmRide}
            disabled={requestingRide}
          >
            <ThemedText style={styles.confirmButtonText}>
              {requestingRide ? 'Sending Request...' : `Request Ride - R${selectedDriver.fare.toFixed(2)}`}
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
  },
  confirmButtonDisabled: {
    backgroundColor: '#999',
    opacity: 0.6,
  },
  confirmButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});

export default AvailableRides;