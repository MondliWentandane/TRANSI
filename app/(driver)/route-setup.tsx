// app/(driver)/route-setup.tsx
import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  ScrollView, 
  Alert, 
  Pressable,
  ActivityIndicator,
  Keyboard 
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAppDispatch } from '@/store/hooks';
import { setPlannedRoute, setVehicleCapacity } from '@/store/slices/driverRouteSlice';
import ThemedView from '@/components/ThemedView';
import ThemedText from '@/components/ThemedText';
import ThemedButton from '@/components/ThemedButton';
import ThemedTextInput from '@/components/ThemedTextInput';
import { Ionicons } from '@expo/vector-icons';
import { useLocation } from '@/hooks/useLocation';
import { GooglePlacesService, GooglePlacePrediction } from '@/services/googlePlaces';
import { Location } from '@/types/ride';
import RouteMapPreview from '@/features/map/components/RouteMapPreview';

const RouteSetup = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { location: userLocation } = useLocation();
  
  const [capacity, setCapacity] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GooglePlacePrediction[]>([]);
  const [quickSuggestions, setQuickSuggestions] = useState<Location[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedDestination, setSelectedDestination] = useState<Location | null>(null);

  // Load quick suggestions when user location is available
  useEffect(() => {
    if (userLocation) {
      loadQuickSuggestions();
    }
  }, [userLocation]);

  const loadQuickSuggestions = async () => {
    if (!userLocation) return;
    
    try {
      const destinations = await GooglePlacesService.getProvinceDestinations(
        userLocation.latitude,
        userLocation.longitude
      );
      // Only show 2 quick suggestions
      setQuickSuggestions(destinations.slice(0, 2));
    } catch (error) {
      console.error('Error loading quick suggestions:', error);
    }
  };

  // Handle destination search with autocomplete
  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    
    if (query.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    setIsSearching(true);
    setShowSuggestions(true);

    try {
      const predictions = await GooglePlacesService.getPlacePredictions(
        query,
        userLocation || undefined
      );
      setSuggestions(predictions.slice(0, 6));
    } catch (error) {
      console.error('Search error:', error);
      setSuggestions([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectSuggestion = async (prediction: GooglePlacePrediction) => {
    setIsSearching(true);
    setShowSuggestions(false);
    setSearchQuery(prediction.description);
    Keyboard.dismiss(); // Hide keyboard when suggestion is selected

    try {
      const location = await GooglePlacesService.getPlaceDetails(prediction.place_id);
      if (location) {
        setSelectedDestination(location);
      }
    } catch (error) {
      console.error('Error getting place details:', error);
      Alert.alert('Error', 'Could not get destination details. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectQuickSuggestion = (place: Location) => {
    setSelectedDestination(place);
    setSearchQuery(place.address);
    setShowSuggestions(false);
    Keyboard.dismiss(); // Hide keyboard
  };

  const handleSaveRoute = () => {
    if (!capacity || !selectedDestination) {
      Alert.alert('Missing Information', 'Please select a valid destination and enter vehicle capacity');
      return;
    }

    const capacityNum = parseInt(capacity);
    if (capacityNum < 1 || capacityNum > 20) {
      Alert.alert('Invalid Capacity', 'Vehicle capacity must be between 1 and 20');
      return;
    }

    // Save the route with actual coordinates
    if (userLocation && selectedDestination) {
      dispatch(setVehicleCapacity(capacityNum));
      // In a real app, you would also save the route coordinates here
      
      Alert.alert(
        'Route Saved',
        `Your route to ${selectedDestination.name} has been set up. You can now start accepting passengers.`,
        [
          {
            text: 'OK',
            onPress: () => router.back()
          }
        ]
      );
    }
  };

  const clearSelection = () => {
    setSelectedDestination(null);
    setSearchQuery('');
    setSuggestions([]);
  };

  // ✅ FIXED: Enable button when destination is selected
  const isFormValid = capacity && selectedDestination;

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <ThemedText style={styles.title}>Set Up Your Route</ThemedText>
        <ThemedText style={styles.subtitle}>
          Configure your vehicle and route to start accepting passengers
        </ThemedText>
      </View>

      <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
        <View style={styles.inputGroup}>
          <ThemedText style={styles.label}>Vehicle Capacity</ThemedText>
          <ThemedTextInput
            style={styles.input}
            placeholder="Number of passengers (1-20)"
            keyboardType="numeric"
            value={capacity}
            onChangeText={setCapacity}
            maxLength={2}
          />
        </View>

        <View style={styles.inputGroup}>
          <ThemedText style={styles.label}>Final Destination</ThemedText>
          
          {/* Search Input with Autocomplete */}
          <View style={styles.searchContainer}>
            <ThemedTextInput
              style={styles.searchInput}
              placeholder="Where are you going?"
              value={searchQuery}
              onChangeText={handleSearch}
              onFocus={() => searchQuery.length >= 2 && setShowSuggestions(true)}
            />
            {isSearching && (
              <ActivityIndicator size="small" color="#3045bdff" style={styles.loadingIndicator} />
            )}
            {selectedDestination && (
              <Pressable onPress={clearSelection} style={styles.clearButton}>
                <Ionicons name="close-circle" size={20} color="#666" />
              </Pressable>
            )}
          </View>

          {/* Autocomplete Suggestions Dropdown */}
          {showSuggestions && searchQuery.length > 0 && (
            <View style={styles.suggestionsContainer}>
              <ScrollView 
                style={styles.suggestionsList}
                nestedScrollEnabled={true}
                keyboardShouldPersistTaps="handled"
              >
                {suggestions.map((suggestion, index) => (
                  <Pressable
                    key={suggestion.place_id}
                    style={[
                      styles.suggestionItem,
                      index === suggestions.length - 1 && styles.lastSuggestionItem
                    ]}
                    onPress={() => handleSelectSuggestion(suggestion)}
                  >
                    <Ionicons name="location-outline" size={18} color="#666" />
                    <View style={styles.suggestionText}>
                      <ThemedText style={styles.suggestionMainText}>
                        {suggestion.structured_formatting.main_text}
                      </ThemedText>
                      <ThemedText style={styles.suggestionSecondaryText}>
                        {suggestion.structured_formatting.secondary_text}
                      </ThemedText>
                    </View>
                  </Pressable>
                ))}
                {suggestions.length === 0 && !isSearching && (
                  <ThemedText style={styles.noResultsText}>
                    No results found for "{searchQuery}"
                  </ThemedText>
                )}
              </ScrollView>
            </View>
          )}

          {/* Quick Suggestions - Only 2 items */}
          {!selectedDestination && quickSuggestions.length > 0 && (
            <View style={styles.quickSuggestions}>
              <ThemedText style={styles.quickSuggestionsLabel}>
                Quick suggestions:
              </ThemedText>
              <View style={styles.quickSuggestionsRow}>
                {quickSuggestions.map((destination) => (
                  <Pressable
                    key={destination.address}
                    style={styles.quickSuggestionItem}
                    onPress={() => handleSelectQuickSuggestion(destination)}
                  >
                    <Ionicons name="location" size={14} color="#3045bdff" />
                    <ThemedText style={styles.quickSuggestionText} numberOfLines={1}>
                      {destination.name}
                    </ThemedText>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {/* Selected Destination Display */}
          {selectedDestination && (
            <View style={styles.selectedDestination}>
              <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
              <View style={styles.selectedDestinationText}>
                <ThemedText style={styles.selectedDestinationName}>
                  {selectedDestination.name}
                </ThemedText>
                <ThemedText style={styles.selectedDestinationAddress}>
                  {selectedDestination.address}
                </ThemedText>
              </View>
            </View>
          )}
        </View>

        {/* Route Map Preview */}
        <View style={styles.mapSection}>
          <ThemedText style={styles.sectionTitle}>Route Preview</ThemedText>
          <RouteMapPreview
            startLocation={userLocation || { latitude: -23.9045, longitude: 29.4689 }} // Fallback to Polokwane
            destination={selectedDestination}
            style={styles.mapPreview}
          />
          <ThemedText style={styles.mapNote}>
            {selectedDestination 
              ? "Preview of your route from current location to destination"
              : "Enter a destination to see the route preview"
            }
          </ThemedText>
        </View>

        <View style={styles.note}>
          <Ionicons name="information-circle-outline" size={20} color="#666" />
          <ThemedText style={styles.noteText}>
            Once saved, passengers will be able to book rides along your route to this destination.
          </ThemedText>
        </View>
      </ScrollView>

      {/* ✅ FIXED: Button is now properly enabled when form is valid */}
      <ThemedButton 
        onPress={handleSaveRoute}
        style={[
          styles.saveButton,
          !isFormValid && styles.saveButtonDisabled
        ]}
        disabled={!isFormValid}
      >
        <ThemedText style={styles.saveButtonText}>
          {selectedDestination ? `Save Route to ${selectedDestination.name}` : 'Save Route'}
        </ThemedText>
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
    marginBottom: 25,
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
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  searchContainer: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    paddingRight: 40,
  },
  loadingIndicator: {
    position: 'absolute',
    right: 35,
  },
  clearButton: {
    position: 'absolute',
    right: 10,
    padding: 4,
  },
  suggestionsContainer: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    zIndex: 1000,
    maxHeight: 200,
  },
  suggestionsList: {
    maxHeight: 200,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  lastSuggestionItem: {
    borderBottomWidth: 0,
  },
  suggestionText: {
    marginLeft: 10,
    flex: 1,
  },
  suggestionMainText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  suggestionSecondaryText: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  noResultsText: {
    padding: 12,
    textAlign: 'center',
    color: '#666',
    fontStyle: 'italic',
    fontSize: 14,
  },
  quickSuggestions: {
    marginTop: 10,
  },
  quickSuggestionsLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
  },
  quickSuggestionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickSuggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f7ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#3045bd40',
    flex: 1,
  },
  quickSuggestionText: {
    fontSize: 12,
    color: '#3045bdff',
    marginLeft: 4,
    fontWeight: '500',
  },
  selectedDestination: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f7ff',
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#3045bd20',
  },
  selectedDestinationText: {
    marginLeft: 10,
    flex: 1,
  },
  selectedDestinationName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3045bdff',
  },
  selectedDestinationAddress: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  mapSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  mapPreview: {
    height: 200,
  },
  mapNote: {
    fontSize: 12,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
  },
  noteText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 10,
    flex: 1,
    lineHeight: 20,
  },
  saveButton: {
    padding: 16,
    width: "100%",
    alignItems: "center",
    backgroundColor: '#3045bdff',
    borderRadius: 8,
  },
  saveButtonDisabled: {
    backgroundColor: '#ccc',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});

export default RouteSetup;