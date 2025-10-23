// hooks/useLocationSearch.ts
import { useState, useEffect, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setDestination, addRecentSearch } from '@/store/slices/rideBookingSlice';
import { GooglePlacesService, GooglePlacePrediction } from '../services/googlePlaces';
import { Location } from '@/types/ride';
import { useLocation } from './useLocation';

export const useLocationSearch = () => {
  const dispatch = useAppDispatch();
  const { location: userLocation } = useLocation();
  const { searchHistory } = useAppSelector(state => state.rideBooking);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GooglePlacePrediction[]>([]);
  const [nearbyCities, setNearbyCities] = useState<Location[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Load nearby cities when user location is available
  useEffect(() => {
    if (userLocation) {
      loadNearbyCities();
    }
  }, [userLocation]);

  const loadNearbyCities = async () => {
    if (!userLocation) return;
    
    try {
      const cities = await GooglePlacesService.getNearbyCities(
        userLocation.latitude,
        userLocation.longitude
      );
      setNearbyCities(cities.slice(0, 4)); // Get top 4 nearby cities
    } catch (error) {
      console.error('Error loading nearby cities:', error);
    }
  };

  const handleSearch = useCallback(async (query: string) => {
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
      setSuggestions(predictions.slice(0, 5)); // Show top 5 predictions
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

  const handleSelectCity = (city: Location) => {
    setSearchQuery(city.address);
    setShowSuggestions(false);
    dispatch(setDestination(city));
    dispatch(addRecentSearch(city.address));
  };

  const handleSelectRecent = (location: Location) => {
    setSearchQuery(location.address);
    setShowSuggestions(false);
    dispatch(setDestination(location));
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
    nearbyCities,
    searchHistory,
    isSearching,
    showSuggestions,
    setShowSuggestions,
    handleSelectSuggestion,
    handleSelectCity,
    handleSelectRecent,
    clearSearch,
  };
};