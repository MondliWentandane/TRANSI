// app/(driver)/active-rides.tsx
import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import ThemedView from '@/components/ThemedView';
import ThemedText from '@/components/ThemedText';
import ThemedButton from '@/components/ThemedButton';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '@/hooks/useUser';

const ActiveRides = () => {
  const router = useRouter();
  const { user } = useUser();
  const { plannedRoute, stops, isRouteActive, availableSeats, vehicleCapacity } = useAppSelector(state => state.driverRoute);

  const handleStartRide = () => {
    if (stops.length === 0) {
      Alert.alert('No Stops', 'Please add stops to your route before starting');
      return;
    }
    
    Alert.alert(
      'Start Ride',
      'Are you ready to start this ride? Passengers will be notified.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Start Ride', 
          onPress: () => {
            // Dispatch start route action
            // Navigate to ride tracking
            router.push('/(inside)/ride-tracking');
          }
        }
      ]
    );
  };

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <ThemedText style={styles.title}>Active Rides</ThemedText>
        <ThemedText style={styles.subtitle}>
          Available Seats: {availableSeats}/{vehicleCapacity}
        </ThemedText>
      </View>

      {!isRouteActive ? (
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
      ) : (
        <ScrollView style={styles.activeRideContainer}>
          <ThemedText style={styles.rideStatus}>Ride in Progress</ThemedText>
          
          {/* Current ride details would go here */}
          <ThemedButton 
            onPress={() => router.push('/(inside)/ride-tracking')}
            style={styles.trackButton}
          >
            <ThemedText>Track Current Ride</ThemedText>
          </ThemedButton>
        </ScrollView>
      )}

      {/* Ride Requests Section */}
      <View style={styles.requestsSection}>
        <ThemedText style={styles.sectionTitle}>Ride Requests</ThemedText>
        {/* Ride requests list would go here */}
      </View>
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
  activeRideContainer: {
    flex: 1,
  },
  rideStatus: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#3045bdff',
    marginBottom: 15,
  },
  trackButton: {
    padding: 15,
    marginBottom: 20,
  },
  requestsSection: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
});

export default ActiveRides;