import React, { useState, useEffect } from 'react'
import { StyleSheet, Alert, Pressable, View, ScrollView, ActivityIndicator } from 'react-native'
import { useRouter } from 'expo-router'
import ThemedView from '@/components/ThemedView'
import { useUser } from '@/hooks/useUser'
import ThemedText from '@/components/ThemedText'
import ThemedButton from '@/components/ThemedButton'
import { Ionicons } from '@expo/vector-icons';
import { useAppSelector } from '@/store/hooks';

import GoogleMapComponent from '@/features/map/components/GoogleMapComponent';
import ThemedTextInput from '@/components/ThemedTextInput'
import { useLocationSearch } from '@/hooks/useLocationSearch';

const BookingPg = () => {
  const { logOut } = useUser();
  const router = useRouter();
  const { destination } = useAppSelector(state => state.rideBooking);
  
  const {
    searchQuery,
    setSearchQuery,
    suggestions,
    nearbyPlaces,
    searchHistory,
    isSearching,
    showSuggestions,
    setShowSuggestions,
    handleSelectSuggestion,
    handleSelectPlace,
    handleSelectRecent,
  } = useLocationSearch();

  // ✅ ADDED: Navigate to available rides when destination is set
  useEffect(() => {
    if (destination) {
      console.log('Destination set:', destination);
      // You can auto-navigate or show a button to proceed
      // For now, we'll just log it. You can add auto-navigation later if needed
    }
  }, [destination]);

  const handleLogout = async () => {
    try {
      await logOut();
      
      Alert.alert(
        "Logged Out",
        "You have been successfully logged out.",
        [{
          text: "OK",
          onPress: () => router.replace('/(auth)/login')
        }]
      );
    } catch (error: any) {
      Alert.alert(
        "Logout Failed",
        "There was an error logging out. Please try again.",
        [{ text: "OK" }]
      );
    }
  };

  const handleMapRegionChange = (region: any) => {
    console.log('Map region changed:', region);
  };

  // ✅ ADDED: Navigate to available rides page
  const handleFindRides = () => {
    if (!destination) {
      Alert.alert('Select Destination', 'Please select a destination first');
      return;
    }
    router.push('/(inside)/available-rides');
  };

  // ✅ ADDED: Handle when user presses enter/return on keyboard
  const handleSearchSubmit = () => {
    if (searchQuery.trim() && suggestions.length > 0) {
      // Auto-select the first suggestion when user presses enter
      handleSelectSuggestion(suggestions[0]);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedButton onPress={handleLogout} style={styles.logoutBtn}>
        <ThemedText style={styles.logoutText}>Logout</ThemedText>
      </ThemedButton>
      
      <GoogleMapComponent 
        style={styles.mapContainer}
        onRegionChange={handleMapRegionChange}
        showUserLocation={true}
        showsMyLocationButton={true}
      />
      
      <ThemedView style={styles.destSection}>
        <ThemedView style={styles.rowOne}>
          <ThemedText style={[{fontSize: 26, marginTop: 3}]}>Distance</ThemedText>
          <ThemedText style={[{fontSize: 17, marginTop: 11}]}>
            {destination ? 'Calculating...' : '-- km'}
          </ThemedText>
        </ThemedView>
        
        {/* Search Section */}
        <ThemedView style={styles.rowTwo}>
          <View style={styles.SearchSect}>
            <Ionicons name='search' size={26} style={styles.searchIcon}/>
            <ThemedTextInput 
              style={styles.searchInput}
              placeholder='Where to?'
              value={searchQuery}
              onChangeText={setSearchQuery}
              onFocus={() => setShowSuggestions(true)}
              onSubmitEditing={handleSearchSubmit} // ✅ ADDED: Handle enter key press
              returnKeyType="search"
            />
            {isSearching && (
              <ActivityIndicator size="small" color="#3045bdff" style={styles.loadingIndicator} />
            )}
          </View>
        </ThemedView>

        {/* Search Suggestions Dropdown */}
        {showSuggestions && searchQuery.length > 0 && (
          <View style={styles.suggestionsContainer}>
            <ScrollView style={styles.suggestionsList}>
              {suggestions.map((suggestion, index) => (
                <Pressable
                  key={suggestion.place_id}
                  style={[
                    styles.suggestionItem,
                    index === suggestions.length - 1 && styles.lastSuggestionItem
                  ]}
                  onPress={() => handleSelectSuggestion(suggestion)}
                >
                  <Ionicons name="location-outline" size={20} color="#666" />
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

        {/* Recent Searches */}
        {showSuggestions && searchQuery.length === 0 && searchHistory.length > 0 && (
          <View style={styles.suggestionsContainer}>
            <ThemedText style={styles.sectionHeader}>Recent Searches</ThemedText>
            <ScrollView style={styles.suggestionsList}>
              {searchHistory.slice(0, 3).map((location, index) => (
                <Pressable
                  key={location.address}
                  style={[
                    styles.suggestionItem,
                    index === searchHistory.length - 1 && styles.lastSuggestionItem
                  ]}
                  onPress={() => handleSelectRecent(location)}
                >
                  <Ionicons name="time-outline" size={20} color="#666" />
                  <View style={styles.suggestionText}>
                    <ThemedText style={styles.suggestionMainText}>
                      {location.name}
                    </ThemedText>
                    <ThemedText style={styles.suggestionSecondaryText}>
                      {location.address}
                    </ThemedText>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Selected Destination Display - Shows immediately when destination is selected */}
        {destination ? (
          <ThemedView style={styles.selectedDestination}>
            <ThemedView style={styles.cicrle}>
              <Ionicons name='location-sharp' size={31} color="#3045bdff"/>
            </ThemedView>
            <ThemedView style={styles.destWords}>
              <ThemedText style={[{fontSize: 20, marginTop: 1}]}>Selected Destination</ThemedText>
              <ThemedText style={[{fontSize: 14, marginTop: 1}]}>{destination.address}</ThemedText>
            </ThemedView>
            
            {/* ✅ ADDED: Find Rides Button */}
            <ThemedButton onPress={handleFindRides} style={styles.findRidesButton}>
              <ThemedText style={styles.findRidesText}>Find Rides</ThemedText>
            </ThemedButton>
          </ThemedView>
        ) : (
          /* Original Last Destination Section - Only show when no destination is selected */
          <ThemedView style={styles.rowThree}>
            <ThemedView style={styles.cicrle}>
              <Ionicons name='location-sharp' size={31} color="#3045bdff"/>
            </ThemedView>
            <ThemedView style={styles.destWords}>
              <ThemedText style={[{fontSize: 20, marginTop: 1}]}>Last Destination</ThemedText>
              <ThemedText style={[{fontSize: 14, marginTop: 1}]}>109 Bicard Street, Pol</ThemedText>
            </ThemedView>
          </ThemedView>
        )}

        {/* ✅ CHANGED: Suggested Destinations (based on user's current location) */}
        <ThemedView style={styles.rowFour}>
          <ThemedText style={[{fontSize: 22, marginTop: 3}]}>Suggested Destinations</ThemedText>
        </ThemedView>
        <ThemedView style={styles.horizontalLine} />
        <ThemedView style={styles.rowFive}>
          {nearbyPlaces.length > 0 ? (
            nearbyPlaces.map((place, index) => (
              <Pressable 
                key={place.address} 
                style={[
                  styles.optionsBtns,
                  index % 2 !== 0 && { marginLeft: 10 }
                ]}
                onPress={() => handleSelectPlace(place)}
              >
                <Ionicons name='location' size={26} color={"#ebf3fcff"}/>
                <ThemedText style={{fontSize: 14}} numberOfLines={1}>
                  {place.name}
                </ThemedText>
              </Pressable>
            ))
          ) : (
            <ThemedView style={styles.loadingPlaces}>
              <ActivityIndicator size="small" color="#3045bdff" />
              <ThemedText style={styles.loadingPlacesText}>
                Loading nearby places...
              </ThemedText>
            </ThemedView>
          )}
        </ThemedView>
      </ThemedView>
    </ThemedView>
  )
}

export default BookingPg

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: "#3045bdff",
    display: "flex",
    flexDirection: "column"
  },
  horizontalLine: {
    backgroundColor: '#E0E0E0', 
    width: '100%',
    textAlign: "left",
    flex: 0.01,
    paddingVertical: "-1%",
    marginBottom: "3%",
    marginLeft: 12
  },
  logoutBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 1000, 
    marginTop: 0, 
    borderRadius: 8,
    width: "20%",
    backgroundColor: '#ff4444',
  },
  logoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  mapContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  destSection: {
    backgroundColor: "#347cdaff",
    display: "flex",
    flexDirection: "column",
    flex: 1.3
  },
  rowOne:{
    display: "flex",
    flexDirection: 'row',
    flex: -0.1,
    justifyContent: "space-between",
    width: "94%",
    marginLeft: 9
  },
  rowTwo:{
    display: "flex",
    flexDirection: 'row',
    gap: 9,
    flex: 0.2,
    alignItems: "center",
    paddingHorizontal: 5
  },
  rowThree:{
    display: "flex",
    flexDirection: 'row',
    gap: 9,
    flex: 0.1,
    alignItems: "center",
    paddingHorizontal: 5,
    marginTop: 4
  },
  rowFour:{
    display: "flex",
    flexDirection: "row",
    textAlign: "left",
    flex: 0.1,
    paddingHorizontal: 5,
    marginTop: 6,
    marginLeft: 10
  },
  rowFive:{
    display: "flex",
    flexDirection: 'row',
    gap: 3,
    flexWrap: 'wrap',
    flex: 0.19,
    alignItems: "center",
    paddingHorizontal: 5,
    marginLeft: 10
  },
  SearchSect: {
    backgroundColor: "#fdfdfdff",
    marginRight: 29,
    marginLeft: 10,
    borderRadius: 10,
    display: "flex",
    flexDirection: "row",
  },
  searchIcon: {
    alignSelf: "center",
    marginRight: 7,
  },
  searchInput: {
    flex: 1,
    fontSize: 17,
    backgroundColor: "#fdfdfdff",
  },
  loadingIndicator: {
    marginLeft: 10,
  },
  suggestionsContainer: {
    position: 'absolute',
    top: 60,
    left: 10,
    right: 10,
    backgroundColor: 'white',
    borderRadius: 10,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    zIndex: 2000,
    maxHeight: 200,
  },
  suggestionsList: {
    maxHeight: 200,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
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
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  suggestionSecondaryText: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  noResultsText: {
    padding: 12,
    textAlign: 'center',
    color: '#666',
    fontStyle: 'italic',
  },
  sectionHeader: {
    padding: 12,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    backgroundColor: '#f8f8f8',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  selectedDestination: {
    display: "flex",
    flexDirection: 'row',
    alignItems: "center",
    marginBottom: 5,
    backgroundColor: '#e8f4ff',
    padding: 10,
    borderRadius: 10,
    flexWrap: 'wrap',
    width: "95%",
    flex: 0.25,
    marginLeft: 10
  },
  cicrle: {
    backgroundColor: "#e0eaffff",
    width: 20,         
    height: 50,          
    borderRadius: 20, 
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
  },
  destWords: {
    flex: 1,
    justifyContent: "center",
    minWidth: 150,
  },
  findRidesButton: {
    backgroundColor: '#3045bdff',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginLeft: 'auto',
  },
  findRidesText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  optionsBtns: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: "#fff8f8ff",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flex: 1,
    minWidth: '45%',
    maxWidth: '48%',
  },
  loadingPlaces: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    width: '100%',
  },
  loadingPlacesText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
  }
})