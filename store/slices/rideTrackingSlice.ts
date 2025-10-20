
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Ride, Coordinate } from '@/types/ride';

interface RideTrackingState {
  activeRide: Ride | null;
  driverLocation: { latitude: number; longitude: number } | null;
  routePolyline: Coordinate[];
  eta: number;
  rideStatus: 'searching' | 'matched' | 'driver_en_route' | 'picked_up' | 'in_progress' | 'completed'| 'cancelled';
  trackingInterval: number | null;
}

const initialState: RideTrackingState = {
  activeRide: null,
  driverLocation: null,
  routePolyline: [],
  eta: 0,
  rideStatus: 'searching',
  trackingInterval: null,
};

const rideTrackingSlice = createSlice({
  name: 'rideTracking',
  initialState,
  reducers: {
    setActiveRide: (state, action: PayloadAction<Ride>) => {
      state.activeRide = action.payload;
      state.rideStatus = action.payload.status;
    },
    updateDriverLocation: (state, action: PayloadAction<{ latitude: number; longitude: number }>) => {
      state.driverLocation = action.payload;
    },
    updateRoutePolyline: (state, action: PayloadAction<Coordinate[]>) => {
      state.routePolyline = action.payload;
    },
    updateETA: (state, action: PayloadAction<number>) => {
      state.eta = action.payload;
    },
    updateRideStatus: (state, action: PayloadAction<RideTrackingState['rideStatus']>) => {
      state.rideStatus = action.payload;
      if (state.activeRide) {
        state.activeRide.status = action.payload;
      }
    },
    setTrackingInterval: (state, action: PayloadAction<number | null>) => {
      state.trackingInterval = action.payload;
    },
    clearRideTracking: (state) => {
      state.activeRide = null;
      state.driverLocation = null;
      state.routePolyline = [];
      state.eta = 0;
      state.rideStatus = 'searching';
      state.trackingInterval = null;
    },
  },
});

export const {
  setActiveRide,
  updateDriverLocation,
  updateRoutePolyline,
  updateETA,
  updateRideStatus,
  setTrackingInterval,
  clearRideTracking,
} = rideTrackingSlice.actions;
export default rideTrackingSlice.reducer;