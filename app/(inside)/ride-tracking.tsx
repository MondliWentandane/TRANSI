import React, { useEffect, useState, useRef } from 'react';
import { StyleSheet, View, ScrollView, Pressable, Alert, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import ThemedView from '@/components/ThemedView';
import ThemedText from '@/components/ThemedText';
import ThemedButton from '@/components/ThemedButton';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '@/hooks/useUser';
import { rideRequestService, RideRequestDocument } from '@/lib/rideRequestService';
import { driverRouteService } from '@/lib/driverRouteService';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { Coordinate } from '@/types/ride';

type IoniconsName = keyof typeof Ionicons.glyphMap;

interface DriverTrackingInfo {
  currentLocation: Coordinate;
  route: Coordinate[];
  destination: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
  };
  estimatedArrival: number;
}

const RideTracking = () => {
  const router = useRouter();
  const { user } = useUser();
  const [rideRequests, setRideRequests] = useState<RideRequestDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<RideRequestDocument | null>(null);
  const [driverTracking, setDriverTracking] = useState<DriverTrackingInfo | null>(null);
  const [showTrackingMap, setShowTrackingMap] = useState(false);
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    if (user?.id) {
      fetchRideRequests();
    }
  }, [user]);

  // Auto-refresh tracking every 10 seconds when viewing accepted ride
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    
    if (showTrackingMap && selectedRequest && selectedRequest.status === 'accepted') {
      interval = setInterval(() => {
        fetchDriverLocation(selectedRequest.driverId);
      }, 10000); // Update every 10 seconds
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [showTrackingMap, selectedRequest]);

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

  const fetchDriverLocation = async (driverId: string) => {
    try {
      const routes = await driverRouteService.getRoutesByDestination(
        { latitude: 0, longitude: 0 },
        100000 // Large radius to get all routes
      );
      
      const driverRoute = routes.find(route => route.driverId === driverId);
      
      if (driverRoute) {
        setDriverTracking({
          currentLocation: driverRoute.currentLocation,
          route: driverRoute.route,
          destination: driverRoute.destination,
          estimatedArrival: driverRoute.estimatedArrival || 0,
        });
        
        console.log('📍 Updated driver location');
      }
    } catch (error) {
      console.error('❌ Error fetching driver location:', error);
    }
  };

  const handleViewTracking = async (request: RideRequestDocument) => {
    setSelectedRequest(request);
    
    if (request.status === 'accepted') {
      setShowTrackingMap(true);
      await fetchDriverLocation(request.driverId);
    } else {
      Alert.alert(
        'Ride Not Active',
        'You can only track rides that have been accepted by the driver.',
        [{ text: 'OK' }]
      );
    }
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

  const calculateDistanceToPickup = (
    driverLocation: Coordinate,
    pickupLocation: Coordinate
  ): number => {
    const R = 6371;
    const dLat = (pickupLocation.latitude - driverLocation.latitude) * Math.PI / 180;
    const dLon = (pickupLocation.longitude - driverLocation.longitude) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(driverLocation.latitude * Math.PI / 180) * 
      Math.cos(pickupLocation.latitude * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const calculateETA = (): number => {
    if (!driverTracking || !selectedRequest) return 0;
    
    const distance = calculateDistanceToPickup(
      driverTracking.currentLocation,
      {
        latitude: selectedRequest.pickupLocation.latitude,
        longitude: selectedRequest.pickupLocation.longitude,
      }
    );
    
    // Assume average speed of 40 km/h
    const timeInMinutes = Math.round((distance / 40) * 60);
    return Math.max(1, timeInMinutes);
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

  const formatETA = (minutes: number) => {
    if (minutes < 1) return 'Arriving now';
    if (minutes === 1) return '1 minute';
    if (minutes < 60) return `${minutes} minutes`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours} hour${hours > 1 ? 's' : ''}`;
  };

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

  // Show tracking map when viewing accepted ride
  if (showTrackingMap && selectedRequest && driverTracking) {
    const pickupCoord = {
      latitude: selectedRequest.pickupLocation.latitude,
      longitude: selectedRequest.pickupLocation.longitude,
    };

    const allCoordinates = [
      driverTracking.currentLocation,
      pickupCoord,
      ...driverTracking.route,
    ];

    const latitudes = allCoordinates.map(coord => coord.latitude);
    const longitudes = allCoordinates.map(coord => coord.longitude);
    
    const minLat = Math.min(...latitudes);
    const maxLat = Math.max(...latitudes);
    const minLng = Math.min(...longitudes);
    const maxLng = Math.max(...longitudes);

    const mapRegion = {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLng + maxLng) / 2,
      latitudeDelta: Math.max((maxLat - minLat) * 1.5, 0.05),
      longitudeDelta: Math.max((maxLng - minLng) * 1.5, 0.05),
    };

    const eta = calculateETA();
    const distance = calculateDistanceToPickup(
      driverTracking.currentLocation,
      pickupCoord
    );

    return (
      <ThemedView style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => setShowTrackingMap(false)} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </Pressable>
          <ThemedText style={styles.headerTitle}>Track Your Ride</ThemedText>
        </View>

        {/* ETA Banner */}
        <View style={styles.etaBanner}>
          <View style={styles.etaContent}>
            <Ionicons name="time" size={24} color="white" />
            <View style={styles.etaTextContainer}>
              <ThemedText style={styles.etaTitle}>Driver arriving in</ThemedText>
              <ThemedText style={styles.etaTime}>{formatETA(eta)}</ThemedText>
            </View>
          </View>
          <View style={styles.distanceContainer}>
            <Ionicons name="navigate" size={16} color="white" />
            <ThemedText style={styles.distanceText}>
              {distance.toFixed(1)} km away
            </ThemedText>
          </View>
        </View>

        {/* Map */}
        <MapView
          ref={mapRef}
          style={styles.trackingMap}
          initialRegion={mapRegion}
          provider={PROVIDER_GOOGLE}
          showsUserLocation={false}
        >
          {/* Driver's Route */}
          <Polyline
            coordinates={driverTracking.route}
            strokeColor="#3045bdff"
            strokeWidth={4}
            lineCap="round"
            lineJoin="round"
          />

          {/* Driver's Current Location */}
          <Marker
            coordinate={driverTracking.currentLocation}
            title="Driver Location"
            description="Your driver is here"
          >
            <View style={styles.driverMarker}>
              <Ionicons name="car" size={24} color="white" />
            </View>
          </Marker>

          {/* Your Pickup Point */}
          <Marker
            coordinate={pickupCoord}
            title="Your Pickup Point"
            description="You will be picked up here"
          >
            <View style={styles.pickupMarker}>
              <Ionicons name="person" size={24} color="white" />
            </View>
          </Marker>

          {/* Final Destination */}
          <Marker
            coordinate={{
              latitude: selectedRequest.destination.latitude,
              longitude: selectedRequest.destination.longitude,
            }}
            title="Destination"
            description={selectedRequest.destination.name}
          >
            <View style={styles.destinationMarker}>
              <Ionicons name="flag" size={20} color="white" />
            </View>
          </Marker>
        </MapView>

        {/* Driver Info Card */}
        <View style={styles.driverInfoCard}>
          <View style={styles.driverInfoHeader}>
            <View style={styles.driverAvatar}>
              <ThemedText style={styles.driverAvatarText}>
                {selectedRequest.driverId.charAt(0).toUpperCase()}
              </ThemedText>
            </View>
            <View style={styles.driverInfoText}>
              <ThemedText style={styles.driverInfoName}>
                Driver on the way
              </ThemedText>
              <View style={styles.driverInfoRow}>
                <Ionicons name="star" size={16} color="#FFD700" />
                <ThemedText style={styles.driverInfoRating}>4.8</ThemedText>
              </View>
            </View>
            <View style={styles.driverInfoActions}>
              <Pressable style={styles.actionButton}>
                <Ionicons name="call" size={24} color="#3045bdff" />
              </Pressable>
              <Pressable style={styles.actionButton}>
                <Ionicons name="chatbubble" size={24} color="#3045bdff" />
              </Pressable>
            </View>
          </View>

          <View style={styles.tripInfoContainer}>
            <View style={styles.tripInfoRow}>
              <Ionicons name="location" size={18} color="#666" />
              <ThemedText style={styles.tripInfoText} numberOfLines={1}>
                Pickup: {selectedRequest.pickupLocation.address || 'On route'}
              </ThemedText>
            </View>
            <View style={styles.tripInfoRow}>
              <Ionicons name="flag" size={18} color="#666" />
              <ThemedText style={styles.tripInfoText} numberOfLines={1}>
                Drop-off: {selectedRequest.destination.name}
              </ThemedText>
            </View>
            <View style={styles.tripInfoRow}>
              <Ionicons name="cash" size={18} color="#4CAF50" />
              <ThemedText style={styles.tripInfoFare}>
                Fare: R{selectedRequest.fare.toFixed(2)}
              </ThemedText>
            </View>
          </View>

          <ThemedButton
            onPress={() => handleCancelRequest(selectedRequest)}
            style={styles.cancelTrackingButton}
          >
            <Ionicons name="close-circle" size={20} color="#ff4444" />
            <ThemedText style={styles.cancelTrackingButtonText}>
              Cancel Ride
            </ThemedText>
          </ThemedButton>
        </View>
      </ThemedView>
    );
  }

  const pendingRequests = rideRequests.filter(r => r.status === 'pending');
  const acceptedRequests = rideRequests.filter(r => r.status === 'accepted');
  const otherRequests = rideRequests.filter(r => r.status !== 'pending' && r.status !== 'accepted');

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

                  <ThemedButton
                    onPress={() => handleViewTracking(request)}
                    style={styles.trackButton}
                  >
                    <Ionicons name="navigate" size={18} color="white" />
                    <ThemedText style={styles.trackButtonText}>
                      Track Driver
                    </ThemedText>
                  </ThemedButton>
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
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
    color: '#333',
  },
  backButton: {
    position: 'absolute',
    left: 16,
    top: 20,
    zIndex: 10,
    padding: 4,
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
  etaBanner: {
    backgroundColor: '#4CAF50',
    padding: 16,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  etaContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  etaTextContainer: {
    flex: 1,
  },
  etaTitle: {
    color: 'white',
    fontSize: 14,
    opacity: 0.9,
  },
  etaTime: {
    color: 'white',
    fontSize: 28,
    fontWeight: 'bold',
  },
  distanceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 4,
  },
  distanceText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  trackingMap: {
    flex: 1,
    margin: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  driverMarker: {
    backgroundColor: '#4CAF50',
    padding: 12,
    borderRadius: 30,
    borderWidth: 4,
    borderColor: 'white',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  pickupMarker: {
    backgroundColor: '#FFA500',
    padding: 12,
    borderRadius: 30,
    borderWidth: 4,
    borderColor: 'white',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  destinationMarker: {
    backgroundColor: '#ff4444',
    padding: 10,
    borderRadius: 25,
    borderWidth: 4,
    borderColor: 'white',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  driverInfoCard: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    padding: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  driverInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  driverAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3045bdff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  driverAvatarText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  driverInfoText: {
    flex: 1,
  },
  driverInfoName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  driverInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  driverInfoRating: {
    fontSize: 14,
    color: '#666',
  },
  driverInfoActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tripInfoContainer: {
    gap: 10,
    marginBottom: 16,
  },
  tripInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tripInfoText: {
    flex: 1,
    fontSize: 14,
    color: '#666',
  },
  tripInfoFare: {
    flex: 1,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  cancelTrackingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#ff4444',
    borderRadius: 8,
    paddingVertical: 12,
    gap: 8,
  },
  cancelTrackingButtonText: {
    color: '#ff4444',
    fontSize: 16,
    fontWeight: '600',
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
  trackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3045bdff',
    borderRadius: 8,
    paddingVertical: 12,
    gap: 8,
  },
  trackButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  acceptedMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4CAF5010',
    padding: 10,
    borderRadius: 8,
    gap: 8,
    marginBottom: 12,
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