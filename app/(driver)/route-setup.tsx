// app/(driver)/route-setup.tsx
import React, { useState } from 'react';
import { StyleSheet, View, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppDispatch } from '@/store/hooks';
import { setPlannedRoute, setVehicleCapacity } from '@/store/slices/driverRouteSlice';
import ThemedView from '@/components/ThemedView';
import ThemedText from '@/components/ThemedText';
import ThemedButton from '@/components/ThemedButton';
import ThemedTextInput from '@/components/ThemedTextInput';
import { Ionicons } from '@expo/vector-icons';

const RouteSetup = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  
  const [capacity, setCapacity] = useState('');
  const [destination, setDestination] = useState('');

  const handleSaveRoute = () => {
    if (!capacity || !destination) {
      Alert.alert('Missing Information', 'Please fill in all fields');
      return;
    }

    const capacityNum = parseInt(capacity);
    if (capacityNum < 1 || capacityNum > 20) {
      Alert.alert('Invalid Capacity', 'Vehicle capacity must be between 1 and 20');
      return;
    }

    // In a real app, you would:
    // 1. Geocode the destination
    // 2. Calculate the route
    // 3. Set up the route in Redux
    
    dispatch(setVehicleCapacity(capacityNum));
    
    Alert.alert(
      'Route Saved',
      'Your route has been set up. You can now start accepting passengers.',
      [
        {
          text: 'OK',
          onPress: () => router.back()
        }
      ]
    );
  };

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <ThemedText style={styles.title}>Set Up Your Route</ThemedText>
        <ThemedText style={styles.subtitle}>
          Configure your vehicle and route details
        </ThemedText>
      </View>

      <ScrollView style={styles.form}>
        <View style={styles.inputGroup}>
          <ThemedText style={styles.label}>Vehicle Capacity</ThemedText>
          <ThemedTextInput
            style={styles.input}
            placeholder="Number of passengers"
            keyboardType="numeric"
            value={capacity}
            onChangeText={setCapacity}
          />
        </View>

        <View style={styles.inputGroup}>
          <ThemedText style={styles.label}>Final Destination</ThemedText>
          <ThemedTextInput
            style={styles.input}
            placeholder="Where are you going?"
            value={destination}
            onChangeText={setDestination}
          />
        </View>

        <View style={styles.note}>
          <Ionicons name="information-circle-outline" size={20} color="#666" />
          <ThemedText style={styles.noteText}>
            Passengers will be able to book rides along your route to this destination
          </ThemedText>
        </View>
      </ScrollView>

      <ThemedButton 
        onPress={handleSaveRoute}
        style={styles.saveButton}
      >
        <ThemedText style={styles.saveButtonText}>Save Route</ThemedText>
      </ThemedButton>
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    marginBottom: 30,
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
  form: {
    flex: 1,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    marginTop: 20,
  },
  noteText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 10,
    flex: 1,
  },
  saveButton: {
    padding: 8,
    width: "100%",
    alignItems: "center",
    backgroundColor: '#3045bdff',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});

export default RouteSetup;