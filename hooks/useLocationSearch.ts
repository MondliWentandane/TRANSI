// hooks/useLocationSearch.ts
import { useState, useEffect, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setDestination, addRecentSearch } from '@/store/slices/rideBookingSlice';
import { GooglePlacesService, GooglePlacePrediction } from '@/services/googlePlaces';
import { Location } from '@/types/ride';
import { useLocation } from './useLocation';

export const useLocationSearch = () => {
  const dispatch = useAppDispatch();
  const { location: userLocation } = useLocation();
  const { searchHistory } = useAppSelector(state => state.rideBooking);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GooglePlacePrediction[]>([]);
  const [nearbyPlaces, setNearbyPlaces] = useState<Location[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Load nearby places when user location is available
  useEffect(() => {
    if (userLocation) {
      loadNearbyPlaces();
    }
  }, [userLocation]);

  const loadNearbyPlaces = async () => {
    if (!userLocation) return;
    
    try {
      const places = await GooglePlacesService.getNearbyPlaces(
        userLocation.latitude,
        userLocation.longitude
      );
      setNearbyPlaces(places.slice(0, 6));
    } catch (error) {
      console.error('Error loading nearby places:', error);
    }
  };

  const handleSearch = useCallback(async (query: string) => {
    setSearchQuery(query);
    
    if (query.length < 1) {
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
      setSuggestions(predictions.slice(0, 8));
    } catch (error) {
      console.error('Search error:', error);
      setSuggestions([]);
    } finally {
      setIsSearching(false);
    }
  }, [userLocation]);

  // ✅ ADDED: Missing handleSelectSuggestion function
  const handleSelectSuggestion = async (prediction: GooglePlacePrediction) => {
    setIsSearching(true);
    setShowSuggestions(false);
    setSearchQuery(prediction.description);

    try {
      const location = await GooglePlacesService.getPlaceDetails(prediction.place_id);
      if (location) {
        dispatch(setDestination(location));
        dispatch(addRecentSearch(prediction.description));
      }
    } catch (error) {
      console.error('Error getting place details:', error);
    } finally {
      setIsSearching(false);
    }
  };

  // ✅ ADDED: Missing handleSelectPlace function
  const handleSelectPlace = (place: Location) => {
    setSearchQuery(place.address);
    setShowSuggestions(false);
    dispatch(setDestination(place));
    dispatch(addRecentSearch(place.address));
  };

  // ✅ ADDED: Missing handleSelectRecent function
  const handleSelectRecent = (location: Location) => {
    setSearchQuery(location.address);
    setShowSuggestions(false);
    dispatch(setDestination(location));
  };

  // ✅ ADDED: Missing clearSearch function
  const clearSearch = () => {
    setSearchQuery('');
    setSuggestions([]);
    setShowSuggestions(false);
  };

  return {
    searchQuery,
    setSearchQuery: handleSearch,
    suggestions,
    nearbyPlaces,
    searchHistory,
    isSearching,
    showSuggestions,
    setShowSuggestions,
    handleSelectSuggestion, // ✅ ADDED: Now exported
    handleSelectPlace, // ✅ ADDED: Now exported
    handleSelectRecent, // ✅ ADDED: Now exported
    clearSearch, // ✅ ADDED: Now exported
  };
};