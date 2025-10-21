// app/(inside)/ride-tracking.tsx
import React, { useEffect, useState } from 'react';
import { StyleSheet, View, ScrollView, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { updateRideStatus, updateDriverLocation, updateETA } from '@/store/slices/rideTrackingSlice';
import ThemedView from '@/components/ThemedView';
import ThemedText from '@/components/ThemedText';
import ThemedButton from '@/components/ThemedButton';
import { Ionicons } from '@expo/vector-icons';
import GoogleMapComponent from '@/features/map/components/GoogleMapComponent';

// ✅ ADDED: Define proper type for Ionicons names
type IoniconsName = keyof typeof Ionicons.glyphMap;

const RideTracking = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { activeRide, driverLocation, eta, rideStatus } = useAppSelector(state => state.rideTracking);
  const { selectedRide } = useAppSelector(state => state.availableRides);
  
  const [timeElapsed, setTimeElapsed] = useState(0);

  useEffect(() => {
    // Simulate ride tracking
    const timer = setInterval(() => {
      setTimeElapsed(prev => prev + 1);
      
      // Simulate status updates
      if (timeElapsed === 10) {
        dispatch(updateRideStatus('driver_en_route'));
        dispatch(updateETA(5));
      } else if (timeElapsed === 15) {
        dispatch(updateRideStatus('picked_up'));
        dispatch(updateETA(12));
      } else if (timeElapsed === 27) {
        dispatch(updateRideStatus('completed'));
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [timeElapsed, dispatch]);

  const handleCancelRide = () => {
    Alert.alert(
      'Cancel Ride',
      'Are you sure you want to cancel this ride?',
      [
        { text: 'No', style: 'cancel' },
        { 
          text: 'Yes, Cancel', 
          style: 'destructive',
          onPress: () => router.replace('/(inside)/bookingPg')
        }
      ]
    );
  };

  const handleContactDriver = () => {
    Alert.alert('Contact Driver', 'Call driver at +27 12 345 6789?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Call', onPress: () => console.log('Calling driver...') }
    ]);
  };

  // ✅ FIXED: Use proper Ionicons names
  const getStatusConfig = (status: string) => {
    const configs = {
      searching: { icon: 'search-outline' as IoniconsName, color: '#FFA500', text: 'Finding a driver...' },
      matched: { icon: 'checkmark-circle-outline' as IoniconsName, color: '#3045bdff', text: 'Driver assigned' },
      driver_en_route: { icon: 'car-outline' as IoniconsName, color: '#3045bdff', text: 'Driver on the way' },
      picked_up: { icon: 'person-outline' as IoniconsName, color: '#3045bdff', text: 'Picked up' },
      in_progress: { icon: 'navigate-outline' as IoniconsName, color: '#3045bdff', text: 'On the way' },
      completed: { icon: 'flag-outline' as IoniconsName, color: '#4CAF50', text: 'Completed' },
    };
    return configs[status as keyof typeof configs] || configs.searching;
  };

  const statusConfig = getStatusConfig(rideStatus);

  return (
    <ThemedView style={styles.container}>
      {/* Map */}
      <View style={styles.mapContainer}>
        <GoogleMapComponent 
          style={styles.map}
          showUserLocation={true}
          showsMyLocationButton={true}
        />
      </View>

      {/* Ride Info Card */}
      <View style={styles.rideCard}>
        {/* Status Header */}
        <View style={styles.statusHeader}>
          <Ionicons name={statusConfig.icon} size={24} color={statusConfig.color} />
          <ThemedText style={styles.statusText}>{statusConfig.text}</ThemedText>
          <ThemedText style={styles.etaText}>
            {rideStatus !== 'completed' ? `${eta} min` : 'Arrived'}
          </ThemedText>
        </View>

        {/* Driver Info */}
        {selectedRide && (
          <View style={styles.driverInfo}>
            <View style={styles.avatar}>
              <ThemedText style={styles.avatarText}>
                {selectedRide.driverName.charAt(0)}
              </ThemedText>
            </View>
            <View style={styles.driverDetails}>
              <ThemedText style={styles.driverName}>{selectedRide.driverName}</ThemedText>
              <View style={styles.ratingContainer}>
                <Ionicons name="star" size={16} color="#FFD700" />
                <ThemedText style={styles.rating}>{selectedRide.rating}</ThemedText>
                <ThemedText style={styles.vehicleInfo}>
                  {selectedRide.vehicleType} • {selectedRide.vehicleNumber}
                </ThemedText>
              </View>
            </View>
          </View>
        )}

        {/* Ride Details */}
        <View style={styles.rideDetails}>
          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={20} color="#666" />
            <ThemedText style={styles.detailText} numberOfLines={2}>
              Pickup: Your current location
            </ThemedText>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="flag-outline" size={20} color="#666" />
            <ThemedText style={styles.detailText} numberOfLines={2}>
              Destination: {activeRide?.destination.address}
            </ThemedText>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="cash-outline" size={20} color="#666" />
            <ThemedText style={styles.detailText}>
              Fare: R{selectedRide?.fare}
            </ThemedText>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <Pressable style={styles.actionButton} onPress={handleContactDriver}>
            <Ionicons name="call-outline" size={20} color="#3045bdff" />
            <ThemedText style={styles.actionButtonText}>Call</ThemedText>
          </Pressable>
          
          <Pressable style={styles.actionButton} onPress={handleContactDriver}>
            <Ionicons name="chatbubble-outline" size={20} color="#3045bdff" />
            <ThemedText style={styles.actionButtonText}>Message</ThemedText>
          </Pressable>
          
          <Pressable style={styles.actionButton} onPress={handleCancelRide}>
            <Ionicons name="close-circle-outline" size={20} color="#ff4444" />
            <ThemedText style={[styles.actionButtonText, { color: '#ff4444' }]}>
              Cancel
            </ThemedText>
          </Pressable>
        </View>

        {/* Safety Features */}
        <View style={styles.safetyFeatures}>
          <ThemedText style={styles.safetyTitle}>Safety Features</ThemedText>
          <View style={styles.safetyButtons}>
            <Pressable style={styles.safetyButton}>
              <Ionicons name="shield-checkmark-outline" size={20} color="#3045bdff" />
              <ThemedText style={styles.safetyButtonText}>Share Trip</ThemedText>
            </Pressable>
            <Pressable style={styles.safetyButton}>
              <Ionicons name="warning-outline" size={20} color="#ff4444" />
              <ThemedText style={styles.safetyButtonText}>Emergency</ThemedText>
            </Pressable>
          </View>
        </View>
      </View>
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  mapContainer: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  rideCard: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statusText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    marginLeft: 8,
  },
  etaText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#3045bdff',
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3045bdff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 20,
  },
  driverDetails: {
    flex: 1,
  },
  driverName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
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
  rideDetails: {
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  detailText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
    flex: 1,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  actionButton: {
    alignItems: 'center',
    padding: 12,
  },
  actionButtonText: {
    fontSize: 14,
    color: '#3045bdff',
    marginTop: 4,
    fontWeight: '500',
  },
  safetyFeatures: {
    marginBottom: 10,
  },
  safetyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  safetyButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  safetyButton: {
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    flex: 1,
    marginHorizontal: 6,
  },
  safetyButtonText: {
    fontSize: 14,
    color: '#333',
    marginTop: 4,
    fontWeight: '500',
  },
});

export default RideTracking;