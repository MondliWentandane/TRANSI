// app/(driver)/dashboard.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useUser } from '@/hooks/useUser';
import ThemedView from '@/components/ThemedView';
import ThemedText from '@/components/ThemedText';
import ThemedButton from '@/components/ThemedButton';
import { useRouter } from 'expo-router';

const DriverDashboard = () => {
  const { user, switchRole } = useUser();
  const router = useRouter();

  const handleSwitchToPassenger = () => {
    switchRole('passenger');
    router.replace('/(inside)/bookingPg');
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedText style={styles.title}>Driver Dashboard</ThemedText>
      
      {!user?.isDriverApproved && (
        <ThemedView style={styles.pendingApproval}>
          <ThemedText style={styles.pendingText}>
            Your driver account is pending approval
          </ThemedText>
        </ThemedView>
      )}

      <ThemedView style={styles.statsContainer}>
        <ThemedText style={styles.statsTitle}>Today's Stats</ThemedText>
        <ThemedText>Rides Completed: 0</ThemedText>
        <ThemedText>Earnings: R0.00</ThemedText>
        <ThemedText>Rating: N/A</ThemedText>
      </ThemedView>

      <ThemedButton 
        onPress={() => router.push('/(driver)/active-rides')}
        style={styles.actionButton}
      >
        <ThemedText>View Active Rides</ThemedText>
      </ThemedButton>

      <ThemedButton 
        onPress={handleSwitchToPassenger}
        style={styles.switchButton}
      >
        <ThemedText>Switch to Passenger Mode</ThemedText>
      </ThemedButton>
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  pendingApproval: {
    backgroundColor: '#fff3cd',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ffeaa7',
  },
  pendingText: {
    color: '#856404',
    textAlign: 'center',
  },
  statsContainer: {
    backgroundColor: '#2641da5b',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  actionButton: {
    marginBottom: 10,
    alignItems: "center"
  },
  switchButton: {
    backgroundColor: '#6c757d',
    alignItems: "center"
  },
});

export default DriverDashboard;