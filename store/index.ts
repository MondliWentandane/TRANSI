// store/index.ts
import { configureStore } from '@reduxjs/toolkit';
import rideBookingReducer from './slices/rideBookingSlice';
import availableRidesReducer from './slices/availableRidesSlice';
import rideTrackingReducer from './slices/rideTrackingSlice';
import userLocationReducer from './slices/userLocationSlice';
import driverReducer from './slices/driverRouteSlice';
import rideRequestsReducer from './slices/rideRequestsSlice';
import driverRouteReducer from './slices/driverRouteSlice';

export const store = configureStore({
  reducer: {
    rideBooking: rideBookingReducer,
    availableRides: availableRidesReducer,
    rideTracking: rideTrackingReducer,
    userLocation: userLocationReducer,
    driver: driverReducer,
    rideRequests: rideRequestsReducer,
    driverRoute: driverRouteReducer,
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