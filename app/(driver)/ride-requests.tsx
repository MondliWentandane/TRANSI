import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, Alert, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import ThemedView from '@/components/ThemedView';
import ThemedText from '@/components/ThemedText';
import ThemedButton from '@/components/ThemedButton';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '@/hooks/useUser';
import { rideRequestService } from '@/lib/rideRequestService';
import { driverRouteService } from '@/lib/driverRouteService'; // ✅ ADDED
import { useAppDispatch } from '@/store/hooks';
import { addPickupPoint } from '@/store/slices/driverRouteSlice';

interface RideRequest {
  $id: string;
  passengerId: string;
  passengerName: string;
  driverId: string;
  pickupLocation: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
  };
  destination: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
  };
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  fare: number;
  $createdAt: string;
}

const RideRequests = () => {
  const router = useRouter();
  const { user } = useUser();
  const dispatch = useAppDispatch();
  const [requests, setRequests] = useState<RideRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (user?.id) {
      fetchRideRequests();
    }
  }, [user]);

  const fetchRideRequests = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      const fetchedRequests = await rideRequestService.getDriverRideRequests(user.id);
      setRequests(fetchedRequests);
      console.log('📋 Fetched ride requests:', fetchedRequests.length);
    } catch (error) {
      console.error('❌ Error fetching ride requests:', error);
      Alert.alert('Error', 'Failed to load ride requests');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchRideRequests();
    setRefreshing(false);
  };

  const handleAcceptRequest = async (request: RideRequest) => {
    Alert.alert(
      'Accept Ride Request',
      `Accept ride request from ${request.passengerName}?\n\nPickup: ${request.pickupLocation.address}\nFare: R${request.fare.toFixed(2)}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Accept',
          onPress: async () => {
            try {
              // Update request status to accepted
              await rideRequestService.updateRequestStatus(request.$id, 'accepted');

              // ✅ Add pickup point to driver's route in AppWrite
              await driverRouteService.addPickupPointToRoute(user?.id || '', {
                location: {
                  latitude: request.pickupLocation.latitude,
                  longitude: request.pickupLocation.longitude,
                },
                passengerId: request.passengerId,
                passengerName: request.passengerName,
                passengersCount: 1,
              });

              // Add pickup point to Redux store
              dispatch(addPickupPoint({
                location: {
                  latitude: request.pickupLocation.latitude,
                  longitude: request.pickupLocation.longitude,
                },
                passengerId: request.passengerId,
                passengerName: request.passengerName,
                passengersCount: 1,
              }));

              Alert.alert(
                'Request Accepted',
                'The passenger has been notified. Check your active rides page for pickup details.',
                [
                  {
                    text: 'View Active Rides',
                    onPress: () => router.push('/(driver)/active-rides'),
                  },
                ]
              );

              // Refresh the list
              await fetchRideRequests();
            } catch (error) {
              console.error('❌ Error accepting request:', error);
              Alert.alert('Error', 'Failed to accept ride request. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleRejectRequest = async (request: RideRequest) => {
    Alert.alert(
      'Reject Ride Request',
      `Are you sure you want to reject ${request.passengerName}'s request?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            try {
              await rideRequestService.updateRequestStatus(request.$id, 'rejected');
              Alert.alert('Request Rejected', 'The passenger has been notified.');
              await fetchRideRequests();
            } catch (error) {
              console.error('❌ Error rejecting request:', error);
              Alert.alert('Error', 'Failed to reject ride request. Please try again.');
            }
          },
        },
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return '#FFA500';
      case 'accepted':
        return '#4CAF50';
      case 'rejected':
        return '#ff4444';
      case 'cancelled':
        return '#999';
      default:
        return '#666';
    }
  };

  const getStatusIcon = (status: string): keyof typeof Ionicons.glyphMap => {
    switch (status) {
      case 'pending':
        return 'time-outline';
      case 'accepted':
        return 'checkmark-circle-outline';
      case 'rejected':
        return 'close-circle-outline';
      case 'cancelled':
        return 'ban-outline';
      default:
        return 'help-circle-outline';
    }
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const created = new Date(timestamp);
    const diffMs = now.getTime() - created.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  };

  const pendingRequests = requests.filter(r => r.status === 'pending');
  const otherRequests = requests.filter(r => r.status !== 'pending');

  if (loading && !refreshing) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <ThemedText style={styles.title}>Ride Requests</ThemedText>
        </View>
        <View style={styles.loadingContainer}>
          <ThemedText>Loading requests...</ThemedText>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <ThemedText style={styles.title}>Ride Requests</ThemedText>
        <ThemedText style={styles.subtitle}>
          {pendingRequests.length} pending request{pendingRequests.length !== 1 ? 's' : ''}
        </ThemedText>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Pending Requests */}
        {pendingRequests.length > 0 && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Pending Requests</ThemedText>
            {pendingRequests.map((request) => (
              <View key={request.$id} style={styles.requestCard}>
                <View style={styles.requestHeader}>
                  <View style={styles.passengerInfo}>
                    <View style={styles.avatar}>
                      <ThemedText style={styles.avatarText}>
                        {request.passengerName.charAt(0).toUpperCase()}
                      </ThemedText>
                    </View>
                    <View>
                      <ThemedText style={styles.passengerName}>
                        {request.passengerName}
                      </ThemedText>
                      <ThemedText style={styles.timeAgo}>
                        {formatTimeAgo(request.$createdAt)}
                      </ThemedText>
                    </View>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(request.status) + '20' }]}>
                    <Ionicons
                      name={getStatusIcon(request.status)}
                      size={16}
                      color={getStatusColor(request.status)}
                    />
                    <ThemedText style={[styles.statusText, { color: getStatusColor(request.status) }]}>
                      {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                    </ThemedText>
                  </View>
                </View>

                <View style={styles.requestDetails}>
                  <View style={styles.locationRow}>
                    <Ionicons name="location" size={20} color="#3045bdff" />
                    <View style={styles.locationInfo}>
                      <ThemedText style={styles.locationLabel}>Pickup</ThemedText>
                      <ThemedText style={styles.locationText} numberOfLines={2}>
                        {request.pickupLocation.address}
                      </ThemedText>
                    </View>
                  </View>

                  <View style={styles.locationRow}>
                    <Ionicons name="flag" size={20} color="#ff4444" />
                    <View style={styles.locationInfo}>
                      <ThemedText style={styles.locationLabel}>Destination</ThemedText>
                      <ThemedText style={styles.locationText} numberOfLines={2}>
                        {request.destination.address}
                      </ThemedText>
                    </View>
                  </View>

                  <View style={styles.fareRow}>
                    <Ionicons name="cash-outline" size={20} color="#4CAF50" />
                    <ThemedText style={styles.fareText}>R{request.fare.toFixed(2)}</ThemedText>
                  </View>
                </View>

                <View style={styles.actionButtons}>
                  <ThemedButton
                    onPress={() => handleRejectRequest(request)}
                    style={styles.rejectButton}
                  >
                    <Ionicons name="close" size={20} color="#ff4444" />
                    <ThemedText style={styles.rejectButtonText}>Reject</ThemedText>
                  </ThemedButton>

                  <ThemedButton
                    onPress={() => handleAcceptRequest(request)}
                    style={styles.acceptButton}
                  >
                    <Ionicons name="checkmark" size={20} color="white" />
                    <ThemedText style={styles.acceptButtonText}>Accept</ThemedText>
                  </ThemedButton>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Other Requests (Accepted/Rejected/Cancelled) */}
        {otherRequests.length > 0 && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Recent Activity</ThemedText>
            {otherRequests.map((request) => (
              <View key={request.$id} style={[styles.requestCard, styles.inactiveCard]}>
                <View style={styles.requestHeader}>
                  <View style={styles.passengerInfo}>
                    <View style={[styles.avatar, styles.inactiveAvatar]}>
                      <ThemedText style={styles.avatarText}>
                        {request.passengerName.charAt(0).toUpperCase()}
                      </ThemedText>
                    </View>
                    <View>
                      <ThemedText style={styles.passengerName}>
                        {request.passengerName}
                      </ThemedText>
                      <ThemedText style={styles.timeAgo}>
                        {formatTimeAgo(request.$createdAt)}
                      </ThemedText>
                    </View>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(request.status) + '20' }]}>
                    <Ionicons
                      name={getStatusIcon(request.status)}
                      size={16}
                      color={getStatusColor(request.status)}
                    />
                    <ThemedText style={[styles.statusText, { color: getStatusColor(request.status) }]}>
                      {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                    </ThemedText>
                  </View>
                </View>

                <View style={styles.requestDetails}>
                  <View style={styles.locationRow}>
                    <Ionicons name="location" size={18} color="#999" />
                    <View style={styles.locationInfo}>
                      <ThemedText style={styles.locationText} numberOfLines={1}>
                        {request.pickupLocation.address}
                      </ThemedText>
                    </View>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Empty State */}
        {requests.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="notifications-off-outline" size={64} color="#ccc" />
            <ThemedText style={styles.emptyStateTitle}>No Ride Requests</ThemedText>
            <ThemedText style={styles.emptyStateText}>
              When passengers request rides on your route, they'll appear here
            </ThemedText>
          </View>
        )}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  requestCard: {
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
  inactiveCard: {
    opacity: 0.7,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  passengerInfo: {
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
  inactiveAvatar: {
    backgroundColor: '#999',
  },
  avatarText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  passengerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  timeAgo: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  requestDetails: {
    marginBottom: 16,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  locationInfo: {
    marginLeft: 12,
    flex: 1,
  },
  locationLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
  locationText: {
    fontSize: 14,
    color: '#333',
  },
  fareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  fareText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginLeft: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  rejectButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#ff4444',
    borderRadius: 8,
    gap: 6,
  },
  rejectButtonText: {
    color: '#ff4444',
    fontSize: 16,
    fontWeight: '600',
  },
  acceptButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    gap: 6,
  },
  acceptButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});

export default RideRequests;