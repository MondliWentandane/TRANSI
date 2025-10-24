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
  const [provinceDestinations, setProvinceDestinations] = useState<Location[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingDestinations, setLoadingDestinations] = useState(true);

  // Load province-specific destinations when user location is available
  useEffect(() => {
    if (userLocation) {
      loadProvinceDestinations();
    }
  }, [userLocation]);

  const loadProvinceDestinations = async () => {
    if (!userLocation) return;
    
    setLoadingDestinations(true);
    try {
      const destinations = await GooglePlacesService.getProvinceDestinations(
        userLocation.latitude,
        userLocation.longitude
      );
      setProvinceDestinations(destinations.slice(0, 6));
    } catch (error) {
      console.error('Error loading province destinations:', error);
    } finally {
      setLoadingDestinations(false);
    }
  };

  // ✅ SEARCH ALL OF SOUTH AFRICA - For search input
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
      // ✅ This searches ALL of South Africa, not restricted to province
      const predictions = await GooglePlacesService.getPlacePredictions(
        query,
        userLocation || undefined // Only used for bias, not restriction
      );
      setSuggestions(predictions.slice(0, 8));
    } catch (error) {
      console.error('Search error:', error);
      setSuggestions([]);
    } finally {
      setIsSearching(false);
    }
  }, [userLocation]);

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

  const handleSelectPlace = (place: Location) => {
    setSearchQuery(place.address);
    setShowSuggestions(false);
    dispatch(setDestination(place));
    dispatch(addRecentSearch(place.address));
  };

  const handleSelectRecent = (location: Location) => {
    setSearchQuery(location.address);
    setShowSuggestions(false);
    dispatch(setDestination(location));
    // ✅ ADDED: This line to track the recent search properly
    dispatch(addRecentSearch(location.address));
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSuggestions([]);
    setShowSuggestions(false);
  };

  return {
    searchQuery,
    setSearchQuery: handleSearch,
    suggestions,
    provinceDestinations,
    searchHistory,
    isSearching,
    showSuggestions,
    setShowSuggestions,
    handleSelectSuggestion,
    handleSelectPlace,
    handleSelectRecent,
    clearSearch,
    loadingDestinations,
  };
};