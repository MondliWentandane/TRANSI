// store/slices/availableRidesSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { AvailableRide } from '@/types/ride';

interface AvailableRidesState {
  rides: AvailableRide[];
  filteredRides: AvailableRide[];
  selectedRide: AvailableRide | null;
  loading: boolean;
  lastUpdated: string | null;
  error: string | null;
}

const initialState: AvailableRidesState = {
  rides: [],
  filteredRides: [],
  selectedRide: null,
  loading: false,
  lastUpdated: null,
  error: null,
};

const availableRidesSlice = createSlice({
  name: 'availableRides',
  initialState,
  reducers: {
    setAvailableRides: (state, action: PayloadAction<AvailableRide[]>) => {
      state.rides = action.payload;
      state.filteredRides = action.payload;
      state.lastUpdated = new Date().toISOString();
    },
    setSelectedRide: (state, action: PayloadAction<AvailableRide | null>) => {
      state.selectedRide = action.payload;
    },
    filterRidesByType: (state, action: PayloadAction<'taxi' | 'bus' | 'all'>) => {
      if (action.payload === 'all') {
        state.filteredRides = state.rides;
      } else {
        state.filteredRides = state.rides.filter(ride => ride.vehicleType === action.payload);
      }
    },
    filterRidesBySeats: (state, action: PayloadAction<number>) => {
      state.filteredRides = state.rides.filter(ride => ride.availableSeats >= action.payload);
    },
    updateRideLocation: (state, action: PayloadAction<{ rideId: string; location: { latitude: number; longitude: number } }>) => {
      const ride = state.rides.find(r => r.id === action.payload.rideId);
      if (ride) {
        ride.currentLocation = { ...ride.currentLocation, ...action.payload.location };
      }
      if (state.selectedRide?.id === action.payload.rideId) {
        state.selectedRide = { ...state.selectedRide, currentLocation: { ...state.selectedRide.currentLocation, ...action.payload.location } };
      }
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    clearAvailableRides: (state) => {
      state.rides = [];
      state.filteredRides = [];
      state.selectedRide = null;
    },
  },
});

export const {
  setAvailableRides,
  setSelectedRide,
  filterRidesByType,
  filterRidesBySeats,
  updateRideLocation,
  setLoading,
  setError,
  clearAvailableRides,
} = availableRidesSlice.actions;
export default availableRidesSlice.reducer;