// store/slices/rideBookingSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Location, AvailableRide } from '@/types/ride';

interface RideBookingState {
  pickupLocation: Location | null;
  destination: Location | null;
  selectedRideType: 'taxi' | 'bus' | 'any';
  fareEstimate: number;
  searchHistory: Location[];
  isLoading: boolean;
  error: string | null;
}

const initialState: RideBookingState = {
  pickupLocation: null,
  destination: null,
  selectedRideType: 'any',
  fareEstimate: 0,
  searchHistory: [],
  isLoading: false,
  error: null,
};

const rideBookingSlice = createSlice({
  name: 'rideBooking',
  initialState,
  reducers: {
    setPickupLocation: (state, action: PayloadAction<Location>) => {
      state.pickupLocation = action.payload;
    },
    setDestination: (state, action: PayloadAction<Location>) => {
      state.destination = action.payload;
      // Add to search history
      if (!state.searchHistory.some(loc => loc.address === action.payload.address)) {
        state.searchHistory.unshift(action.payload);
        // Keep only last 5 searches
        state.searchHistory = state.searchHistory.slice(0, 5);
      }
    },
    setRideType: (state, action: PayloadAction<'taxi' | 'bus' | 'any'>) => {
      state.selectedRideType = action.payload;
    },
    setFareEstimate: (state, action: PayloadAction<number>) => {
      state.fareEstimate = action.payload;
    },
    
    // ✅ ADDED: Missing addRecentSearch action
    addRecentSearch: (state, action: PayloadAction<string>) => {
      // Create a temporary location object from the search string
      const searchLocation: Location = {
        name: action.payload.split(',')[0] || action.payload,
        address: action.payload,
        latitude: 0, // These will be filled when the location is actually selected
        longitude: 0,
      };
      
      // Remove if already exists
      state.searchHistory = state.searchHistory.filter(loc => loc.address !== action.payload);
      
      // Add to beginning of array
      state.searchHistory.unshift(searchLocation);
      
      // Keep only last 5 searches
      state.searchHistory = state.searchHistory.slice(0, 5);
    },
    
    clearBooking: (state) => {
      state.destination = null;
      state.fareEstimate = 0;
      state.error = null;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    removeFromHistory: (state, action: PayloadAction<string>) => {
      state.searchHistory = state.searchHistory.filter(loc => loc.address !== action.payload);
    },
    
    // ✅ ADDED: Clear entire search history
    clearSearchHistory: (state) => {
      state.searchHistory = [];
    },
  },
});

export const {
  setPickupLocation,
  setDestination,
  setRideType,
  setFareEstimate,
  addRecentSearch, // ✅ ADDED: Export the new action
  clearBooking,
  setLoading,
  setError,
  removeFromHistory,
  clearSearchHistory, // ✅ ADDED: Export clear history action
} = rideBookingSlice.actions;
export default rideBookingSlice.reducer;