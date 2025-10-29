import React, { useEffect, useState } from 'react';
import { StyleSheet, View, ScrollView, Pressable, Alert, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import ThemedView from '@/components/ThemedView';
import ThemedText from '@/components/ThemedText';
import ThemedButton from '@/components/ThemedButton';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '@/hooks/useUser';
import { rideRequestService, RideRequestDocument } from '@/lib/rideRequestService';

type IoniconsName = keyof typeof Ionicons.glyphMap;

const RideTracking = () => {
  const router = useRouter();
  const { user } = useUser();
  const [rideRequests, setRideRequests] = useState<RideRequestDocument[]>([]);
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
      const requests = await rideRequestService.getPassengerRideRequests(user.id);
      setRideRequests(requests);
      console.log('📋 Fetched', requests.length, 'ride requests for passenger');
    } catch (error) {
      console.error('❌ Error fetching ride requests:', error);
      Alert.alert('Error', 'Failed to load your ride requests');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchRideRequests();
    setRefreshing(false);
  };

  const handleCancelRequest = async (request: RideRequestDocument) => {
    Alert.alert(
      'Cancel Ride Request',
      'Are you sure you want to cancel this ride request?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await rideRequestService.updateRequestStatus(request.$id, 'cancelled');
              Alert.alert('Request Cancelled', 'Your ride request has been cancelled.');
              await fetchRideRequests();
            } catch (error) {
              console.error('❌ Error cancelling request:', error);
              Alert.alert('Error', 'Failed to cancel ride request. Please try again.');
            }
          },
        },
      ]
    );
  };

  const getStatusConfig = (status: string) => {
    const configs = {
      pending: { icon: 'time-outline' as IoniconsName, color: '#FFA500', text: 'Pending' },
      accepted: { icon: 'checkmark-circle-outline' as IoniconsName, color: '#4CAF50', text: 'Accepted' },
      rejected: { icon: 'close-circle-outline' as IoniconsName, color: '#ff4444', text: 'Rejected' },
      cancelled: { icon: 'ban-outline' as IoniconsName, color: '#999', text: 'Cancelled' },
    };
    return configs[status as keyof typeof configs] || configs.pending;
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

  const pendingRequests = rideRequests.filter(r => r.status === 'pending');
  const acceptedRequests = rideRequests.filter(r => r.status === 'accepted');
  const otherRequests = rideRequests.filter(r => r.status !== 'pending' && r.status !== 'accepted');

  if (loading && !refreshing) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <ThemedText style={styles.title}>My Ride Requests</ThemedText>
        </View>
        <View style={styles.loadingContainer}>
          <ThemedText>Loading your requests...</ThemedText>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <ThemedText style={styles.title}>My Ride Requests</ThemedText>
        <ThemedText style={styles.subtitle}>
          {pendingRequests.length} pending • {acceptedRequests.length} accepted
        </ThemedText>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Accepted Requests */}
        {acceptedRequests.length > 0 && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>✅ Accepted Rides</ThemedText>
            {acceptedRequests.map((request) => {
              const statusConfig = getStatusConfig(request.status);
              return (
                <View key={request.$id} style={[styles.requestCard, styles.acceptedCard]}>
                  <View style={styles.requestHeader}>
                    <View>
                      <ThemedText style={styles.driverName}>
                        Driver: {request.driverId || 'Unknown Driver'}
                      </ThemedText>
                      <ThemedText style={styles.timeAgo}>
                        {formatTimeAgo(request.$createdAt)}
                      </ThemedText>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: statusConfig.color + '20' }]}>
                      <Ionicons name={statusConfig.icon} size={16} color={statusConfig.color} />
                      <ThemedText style={[styles.statusText, { color: statusConfig.color }]}>
                        {statusConfig.text}
                      </ThemedText>
                    </View>
                  </View>

                  <View style={styles.requestDetails}>
                    <View style={styles.locationRow}>
                      <Ionicons name="location" size={18} color="#3045bdff" />
                      <View style={styles.locationInfo}>
                        <ThemedText style={styles.locationLabel}>Pickup</ThemedText>
                        <ThemedText style={styles.locationText} numberOfLines={2}>
                          {request.pickupLocation.address}
                        </ThemedText>
                      </View>
                    </View>

                    <View style={styles.locationRow}>
                      <Ionicons name="flag" size={18} color="#ff4444" />
                      <View style={styles.locationInfo}>
                        <ThemedText style={styles.locationLabel}>Destination</ThemedText>
                        <ThemedText style={styles.locationText} numberOfLines={2}>
                          {request.destination.address}
                        </ThemedText>
                      </View>
                    </View>

                    <View style={styles.fareRow}>
                      <Ionicons name="cash-outline" size={18} color="#4CAF50" />
                      <ThemedText style={styles.fareText}>R{request.fare.toFixed(2)}</ThemedText>
                    </View>
                  </View>

                  <View style={styles.acceptedMessage}>
                    <Ionicons name="information-circle" size={16} color="#4CAF50" />
                    <ThemedText style={styles.acceptedMessageText}>
                      Your ride has been accepted! The driver will pick you up soon.
                    </ThemedText>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Pending Requests */}
        {pendingRequests.length > 0 && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>⏳ Pending Requests</ThemedText>
            {pendingRequests.map((request) => {
              const statusConfig = getStatusConfig(request.status);
              return (
                <View key={request.$id} style={styles.requestCard}>
                  <View style={styles.requestHeader}>
                    <View>
                      <ThemedText style={styles.driverName}>
                        Waiting for {request.driverId || 'driver'} to respond
                      </ThemedText>
                      <ThemedText style={styles.timeAgo}>
                        {formatTimeAgo(request.$createdAt)}
                      </ThemedText>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: statusConfig.color + '20' }]}>
                      <Ionicons name={statusConfig.icon} size={16} color={statusConfig.color} />
                      <ThemedText style={[styles.statusText, { color: statusConfig.color }]}>
                        {statusConfig.text}
                      </ThemedText>
                    </View>
                  </View>

                  <View style={styles.requestDetails}>
                    <View style={styles.locationRow}>
                      <Ionicons name="location" size={18} color="#3045bdff" />
                      <View style={styles.locationInfo}>
                        <ThemedText style={styles.locationLabel}>Pickup</ThemedText>
                        <ThemedText style={styles.locationText} numberOfLines={2}>
                          {request.pickupLocation.address}
                        </ThemedText>
                      </View>
                    </View>

                    <View style={styles.locationRow}>
                      <Ionicons name="flag" size={18} color="#ff4444" />
                      <View style={styles.locationInfo}>
                        <ThemedText style={styles.locationLabel}>Destination</ThemedText>
                        <ThemedText style={styles.locationText} numberOfLines={2}>
                          {request.destination.address}
                        </ThemedText>
                      </View>
                    </View>

                    <View style={styles.fareRow}>
                      <Ionicons name="cash-outline" size={18} color="#4CAF50" />
                      <ThemedText style={styles.fareText}>R{request.fare.toFixed(2)}</ThemedText>
                    </View>
                  </View>

                  <ThemedButton
                    onPress={() => handleCancelRequest(request)}
                    style={styles.cancelButton}
                  >
                    <Ionicons name="close-circle" size={18} color="#ff4444" />
                    <ThemedText style={styles.cancelButtonText}>Cancel Request</ThemedText>
                  </ThemedButton>
                </View>
              );
            })}
          </View>
        )}

        {/* Other Requests (Rejected/Cancelled) */}
        {otherRequests.length > 0 && (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Recent Activity</ThemedText>
            {otherRequests.map((request) => {
              const statusConfig = getStatusConfig(request.status);
              return (
                <View key={request.$id} style={[styles.requestCard, styles.inactiveCard]}>
                  <View style={styles.requestHeader}>
                    <View>
                      <ThemedText style={styles.driverName}>
                        {request.driverId || 'Unknown Driver'}
                      </ThemedText>
                      <ThemedText style={styles.timeAgo}>
                        {formatTimeAgo(request.$createdAt)}
                      </ThemedText>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: statusConfig.color + '20' }]}>
                      <Ionicons name={statusConfig.icon} size={16} color={statusConfig.color} />
                      <ThemedText style={[styles.statusText, { color: statusConfig.color }]}>
                        {statusConfig.text}
                      </ThemedText>
                    </View>
                  </View>

                  <View style={styles.requestDetails}>
                    <View style={styles.locationRow}>
                      <Ionicons name="location" size={16} color="#999" />
                      <View style={styles.locationInfo}>
                        <ThemedText style={styles.locationTextInactive} numberOfLines={1}>
                          {request.destination.address}
                        </ThemedText>
                      </View>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Empty State */}
        {rideRequests.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="car-outline" size={64} color="#ccc" />
            <ThemedText style={styles.emptyStateTitle}>No Ride Requests</ThemedText>
            <ThemedText style={styles.emptyStateText}>
              When you request a ride, it will appear here
            </ThemedText>
            <ThemedButton
              onPress={() => router.push('/(inside)/bookingPg')}
              style={styles.bookRideButton}
            >
              <ThemedText style={styles.bookRideButtonText}>Book a Ride</ThemedText>
            </ThemedButton>
          </View>
        )}
      </ScrollView>
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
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
    padding: 16,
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
  acceptedCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  inactiveCard: {
    opacity: 0.7,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  driverName: {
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
    marginBottom: 12,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  locationInfo: {
    marginLeft: 10,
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
  locationTextInactive: {
    fontSize: 14,
    color: '#999',
  },
  fareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  fareText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginLeft: 8,
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#ff4444',
    borderRadius: 8,
    paddingVertical: 10,
    gap: 6,
  },
  cancelButtonText: {
    color: '#ff4444',
    fontSize: 14,
    fontWeight: '600',
  },
  acceptedMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4CAF5010',
    padding: 10,
    borderRadius: 8,
    gap: 8,
  },
  acceptedMessageText: {
    flex: 1,
    fontSize: 13,
    color: '#4CAF50',
    fontWeight: '500',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    marginTop: 80,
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
    marginBottom: 20,
  },
  bookRideButton: {
    backgroundColor: '#3045bdff',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 32,
  },
  bookRideButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default RideTracking;