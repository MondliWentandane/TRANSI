import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Location, AvailableRide } from '@/types/ride';

interface RideBookingState {
  pickupLocation: Location | null;
  destination: Location | null;
  fareEstimate: number;
  searchHistory: Location[];
  isLoading: boolean;
  error: string | null;
}

const initialState: RideBookingState = {
  pickupLocation: null,
  destination: null,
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
    setFareEstimate: (state, action: PayloadAction<number>) => {
      state.fareEstimate = action.payload;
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
  },
});

export const {
  setPickupLocation,
  setDestination,
  setFareEstimate,
  clearBooking,
  setLoading,
  setError,
  removeFromHistory,
} = rideBookingSlice.actions;
export default rideBookingSlice.reducer;