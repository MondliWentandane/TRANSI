import { configureStore } from '@reduxjs/toolkit';
import rideBookingReducer from './slices/rideBookingSlice';
import availableRidesReducer from './slices/availableRidesSlice';
import rideTrackingReducer from './slices/rideTrackingSlice';
import userLocationReducer from './slices/userLocationSlice';

export const store = configureStore({
  reducer: {
    rideBooking: rideBookingReducer,
    availableRides: availableRidesReducer,
    rideTracking: rideTrackingReducer,
    userLocation: userLocationReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['rideTracking/setTrackingInterval'],
        ignoredPaths: ['rideTracking.trackingInterval'],
      },
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;