// app/(inside)/available-rides.tsx
// app/(inside)/available-rides.tsx
import React, { useEffect, useState } from 'react';
import { StyleSheet, View, ScrollView, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { setSelectedRide, filterRidesByType } from '@/store/slices/availableRidesSlice';
import ThemedView from '@/components/ThemedView';
import ThemedText from '@/components/ThemedText';
import ThemedButton from '@/components/ThemedButton';
import { Ionicons } from '@expo/vector-icons';
import { AvailableRide } from '@/types/ride';

const AvailableRides = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { filteredRides, selectedRide, loading } = useAppSelector(state => state.availableRides);
  const { destination } = useAppSelector(state => state.rideBooking);
  
  const [selectedType, setSelectedType] = useState<'all' | 'taxi' | 'bus'>('all');

  useEffect(() => {
    // In a real app, you would fetch available rides from your backend here
    dispatch(filterRidesByType(selectedType));
  }, [selectedType]);

  // ✅ FIXED: Add proper typing to the ride parameter
  const handleSelectRide = (ride: AvailableRide) => {
    dispatch(setSelectedRide(ride));
  };

  const handleConfirmRide = () => {
    if (!selectedRide) {
      Alert.alert('Error', 'Please select a ride first');
      return;
    }

    Alert.alert(
      'Confirm Ride',
      `Confirm booking with ${selectedRide.driverName} for R${selectedRide.fare}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Confirm', 
          onPress: () => router.push('/(inside)/ride-tracking') 
        }
      ]
    );
  };

  const formatETA = (minutes: number) => {
    if (minutes < 1) return 'Now';
    if (minutes === 1) return '1 min';
    return `${minutes} mins`;
  };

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

      {/* Ride Type Filter */}
      <View style={styles.filterContainer}>
        <Pressable
          style={[styles.filterButton, selectedType === 'all' && styles.filterButtonActive]}
          onPress={() => setSelectedType('all')}
        >
          <ThemedText style={[styles.filterText, selectedType === 'all' && styles.filterTextActive]}>
            All
          </ThemedText>
        </Pressable>
        <Pressable
          style={[styles.filterButton, selectedType === 'taxi' && styles.filterButtonActive]}
          onPress={() => setSelectedType('taxi')}
        >
          <ThemedText style={[styles.filterText, selectedType === 'taxi' && styles.filterTextActive]}>
            Taxi
          </ThemedText>
        </Pressable>
        <Pressable
          style={[styles.filterButton, selectedType === 'bus' && styles.filterButtonActive]}
          onPress={() => setSelectedType('bus')}
        >
          <ThemedText style={[styles.filterText, selectedType === 'bus' && styles.filterTextActive]}>
            Bus
          </ThemedText>
        </Pressable>
      </View>

      {/* Available Rides List */}
      <ScrollView style={styles.ridesList} showsVerticalScrollIndicator={false}>
        {filteredRides.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="car-outline" size={64} color="#ccc" />
            <ThemedText style={styles.emptyStateText}>
              No rides available at the moment
            </ThemedText>
            <ThemedText style={styles.emptyStateSubtext}>
              Try changing your filters or check back later
            </ThemedText>
          </View>
        ) : (
          filteredRides.map((ride: AvailableRide) => ( // ✅ FIXED: Add typing here too
            <Pressable
              key={ride.id}
              style={[
                styles.rideCard,
                selectedRide?.id === ride.id && styles.rideCardSelected
              ]}
              onPress={() => handleSelectRide(ride)}
            >
              <View style={styles.rideHeader}>
                <View style={styles.driverInfo}>
                  <View style={styles.avatar}>
                    <ThemedText style={styles.avatarText}>
                      {ride.driverName.charAt(0)}
                    </ThemedText>
                  </View>
                  <View>
                    <ThemedText style={styles.driverName}>
                      {ride.driverName}
                    </ThemedText>
                    <View style={styles.ratingContainer}>
                      <Ionicons name="star" size={16} color="#FFD700" />
                      <ThemedText style={styles.rating}>{ride.rating}</ThemedText>
                      <ThemedText style={styles.vehicleInfo}>
                        • {ride.vehicleType} • {ride.vehicleNumber}
                      </ThemedText>
                    </View>
                  </View>
                </View>
                <View style={styles.etaContainer}>
                  <ThemedText style={styles.eta}>{formatETA(ride.eta)}</ThemedText>
                </View>
              </View>

              <View style={styles.rideDetails}>
                <View style={styles.detailItem}>
                  <Ionicons name="people-outline" size={16} color="#666" />
                  <ThemedText style={styles.detailText}>
                    {ride.availableSeats} seats available
                  </ThemedText>
                </View>
                <View style={styles.detailItem}>
                  <Ionicons name="cash-outline" size={16} color="#666" />
                  <ThemedText style={styles.detailText}>R{ride.fare}</ThemedText>
                </View>
                {ride.isShared && (
                  <View style={styles.detailItem}>
                    <Ionicons name="git-merge-outline" size={16} color="#666" />
                    <ThemedText style={styles.detailText}>Shared ride</ThemedText>
                  </View>
                )}
              </View>

              {selectedRide?.id === ride.id && (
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
      {selectedRide && (
        <View style={styles.confirmContainer}>
          <ThemedButton style={styles.confirmButton} onPress={handleConfirmRide}>
            <ThemedText style={styles.confirmButtonText}>
              Confirm Ride - R{selectedRide.fare}
            </ThemedText>
          </ThemedButton>
        </View>
      )}
    </ThemedView>
  );
};

// ... rest of your styles remain the same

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
  filterContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: 'white',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#3045bdff',
    borderColor: '#3045bdff',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  filterTextActive: {
    color: 'white',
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
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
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
    paddingVertical: 16,
  },
  confirmButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});

export default AvailableRides;