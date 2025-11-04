// app/(driver)/dashboard.tsx
import ThemedButton from '@/components/ThemedButton';
import ThemedText from '@/components/ThemedText';
import ThemedView from '@/components/ThemedView';
import { useUser } from '@/hooks/useUser';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet } from 'react-native';

const DriverDashboard = () => {
  const { user } = useUser(); 
  const router = useRouter();

  const handleSwitchToPassenger = () => {
    router.replace('/(driver)/driver-booking');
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
        <ThemedText style={styles.textSt}>Rides Completed: 0</ThemedText>
        <ThemedText style={styles.textSt}>Earnings: R0.00</ThemedText>
        <ThemedText style={styles.textSt}>Rating: N/A</ThemedText>
      </ThemedView>

      <ThemedButton 
        onPress={() => router.push('/(driver)/active-rides')}
        style={styles.actionButton}
      >
        <ThemedText style={{fontSize: 16}}>View Active Rides</ThemedText>
      </ThemedButton>

      <ThemedButton 
        onPress={handleSwitchToPassenger}
        style={styles.switchButton}
      >
        <ThemedText style={{fontSize: 16}}>Book a Ride as Passenger</ThemedText>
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
    color: '#000000ff',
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
    backgroundColor: '#2641da9a',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    
  },
  textSt:{
    fontSize: 18,
  },
  statsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  actionButton: {
    marginBottom: 10,
    alignItems: "center",
    fontSize: 18,
  },
  switchButton: {
    backgroundColor: '#6c757d',
    alignItems: "center",
    fontSize: 18,
  },
});

export default DriverDashboard;