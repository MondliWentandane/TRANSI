// store/slices/driverRouteSlice.ts
import { createSlice, PayloadAction, createAsyncThunk } from '@reduxjs/toolkit';
import { Location, Coordinate } from '@/types/ride';
import { databases, DATABASE_ID, COLLECTIONS } from '@/lib/appwrite';
import { routeService } from '@/lib/routeService';

interface RouteStop {
  location: Location;
  passengers: string[];
  type: 'pickup' | 'dropoff';
  estimatedTime: number; 
}

interface PickupPoint {
  location: Coordinate;
  passengerId: string;
  passengerName: string;
  passengersCount: number;
}

interface DriverRouteState {
  plannedRoute: Coordinate[];
  stops: RouteStop[];
  finalDestination: Location | null;
  currentStopIndex: number;
  isRouteActive: boolean;
  totalPassengers: number;
  availableSeats: number;
  vehicleCapacity: number;
  pickupPoints: PickupPoint[];
  currentRoute: any | null;
  error: string | null;
}

const initialState: DriverRouteState = {
  plannedRoute: [],
  stops: [],
  finalDestination: null,
  currentStopIndex: 0,
  isRouteActive: false,
  totalPassengers: 0,
  availableSeats: 0,
  vehicleCapacity: 0,
  pickupPoints: [],
  currentRoute: null,
  error: null,
};

// Async thunk to fetch driver route
export const fetchDriverRoute = createAsyncThunk(
  'driverRoute/fetchDriverRoute',
  async (driverId: string, { rejectWithValue }) => {
    try {
      console.log('🔍 Fetching route for driver:', driverId);
      
      // Get all active routes and find the one for this driver
      const routes = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.ACTIVE_ROUTES,
        [`driverId=${driverId}`]
      );
      
      if (routes.documents.length > 0) {
        const driverRoute = routeService.parseRouteDocument(routes.documents[0]);
        console.log('✅ Found driver route:', driverRoute.driverName);
        return driverRoute;
      }
      
      console.log('❌ No active route found for driver');
      return null;
    } catch (error: any) {
      console.error('❌ Error fetching driver route:', error);
      return rejectWithValue(error.message || 'Failed to fetch driver route');
    }
  }
);

const driverRouteSlice = createSlice({
  name: 'driverRoute',
  initialState,
  reducers: {
    setPlannedRoute: (state, action: PayloadAction<{ route: Coordinate[]; destination: Location; capacity: number }>) => {
      state.plannedRoute = action.payload.route;
      state.finalDestination = action.payload.destination;
      state.vehicleCapacity = action.payload.capacity; 
      state.availableSeats = action.payload.capacity; 
    },
    addRouteStop: (state, action: PayloadAction<RouteStop>) => {
      state.stops.push(action.payload);
      state.stops.sort((a, b) => a.estimatedTime - b.estimatedTime);
    },
    removeRouteStop: (state, action: PayloadAction<string>) => {
      state.stops = state.stops.filter(stop => stop.location.id !== action.payload);
    },
    setCurrentStopIndex: (state, action: PayloadAction<number>) => {
      state.currentStopIndex = action.payload;
    },
    startRoute: (state) => {
      state.isRouteActive = true;
      state.currentStopIndex = 0;
      if (state.finalDestination) {
        const hasFinalDestination = state.stops.some(stop => 
          stop.location.address === state.finalDestination?.address
        );
        if (!hasFinalDestination) {
          state.stops.push({
            location: state.finalDestination,
            passengers: [],
            type: 'dropoff',
            estimatedTime: state.stops.length > 0 ? state.stops[state.stops.length - 1].estimatedTime + 10 : 0,
          });
        }
      }
    },
    completeCurrentStop: (state) => {
      if (state.currentStopIndex < state.stops.length - 1) {
        state.currentStopIndex += 1;
      } else {
        state.isRouteActive = false;
      }
    },
    updateAvailableSeats: (state, action: PayloadAction<number>) => {
      state.availableSeats = action.payload;
      state.totalPassengers = state.vehicleCapacity - action.payload; 
    },
    addPassengerToStop: (state, action: PayloadAction<{ stopId: string; passengerId: string }>) => {
      const stop = state.stops.find(s => s.location.id === action.payload.stopId);
      if (stop && !stop.passengers.includes(action.payload.passengerId)) {
        stop.passengers.push(action.payload.passengerId);
        state.availableSeats = Math.max(0, state.availableSeats - 1);
        state.totalPassengers = state.vehicleCapacity - state.availableSeats;
      }
    },
    removePassengerFromStop: (state, action: PayloadAction<{ stopId: string; passengerId: string }>) => {
      const stop = state.stops.find(s => s.location.id === action.payload.stopId);
      if (stop) {
        stop.passengers = stop.passengers.filter(id => id !== action.payload.passengerId);
        state.availableSeats = Math.min(state.vehicleCapacity, state.availableSeats + 1); 
        state.totalPassengers = state.vehicleCapacity - state.availableSeats; 
      }
    },
    setVehicleCapacity: (state, action: PayloadAction<number>) => { 
      state.vehicleCapacity = action.payload;
      state.availableSeats = action.payload;
    },
    setPickupPoints: (state, action: PayloadAction<PickupPoint[]>) => {
      state.pickupPoints = action.payload;
      // Update available seats based on pickup points
      const totalRequestedSeats = action.payload.reduce((sum, point) => sum + point.passengersCount, 0);
      state.availableSeats = Math.max(0, state.vehicleCapacity - totalRequestedSeats);
      state.totalPassengers = totalRequestedSeats;
    },
    addPickupPoint: (state, action: PayloadAction<PickupPoint>) => {
      state.pickupPoints.push(action.payload);
      state.availableSeats = Math.max(0, state.availableSeats - action.payload.passengersCount);
      state.totalPassengers = state.vehicleCapacity - state.availableSeats;
    },
    removePickupPoint: (state, action: PayloadAction<string>) => {
      const pointToRemove = state.pickupPoints.find(point => point.passengerId === action.payload);
      if (pointToRemove) {
        state.pickupPoints = state.pickupPoints.filter(point => point.passengerId !== action.payload);
        state.availableSeats = Math.min(state.vehicleCapacity, state.availableSeats + pointToRemove.passengersCount);
        state.totalPassengers = state.vehicleCapacity - state.availableSeats;
      }
    },
    setCurrentRoute: (state, action: PayloadAction<any>) => {
      state.currentRoute = action.payload;
    },
    clearRoute: (state) => {
      state.plannedRoute = [];
      state.stops = [];
      state.finalDestination = null;
      state.currentStopIndex = 0;
      state.isRouteActive = false;
      state.totalPassengers = 0;
      state.availableSeats = state.vehicleCapacity;
      state.pickupPoints = [];
      state.currentRoute = null;
      state.error = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDriverRoute.fulfilled, (state, action) => {
        if (action.payload) {
          state.currentRoute = action.payload;
          state.plannedRoute = action.payload.route;
          state.finalDestination = action.payload.destination;
          state.vehicleCapacity = action.payload.capacity;
          state.availableSeats = action.payload.availableSeats;
          state.totalPassengers = action.payload.capacity - action.payload.availableSeats;
          state.pickupPoints = action.payload.pickupPoints || [];
          state.isRouteActive = action.payload.isActive;
          state.error = null;
        }
      })
      .addCase(fetchDriverRoute.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const {
  setPlannedRoute,
  addRouteStop,
  removeRouteStop,
  setCurrentStopIndex,
  startRoute,
  completeCurrentStop,
  updateAvailableSeats,
  addPassengerToStop,
  removePassengerFromStop,
  setVehicleCapacity,
  setPickupPoints,
  addPickupPoint,
  removePickupPoint,
  setCurrentRoute,
  clearRoute,
  clearError,
} = driverRouteSlice.actions;
export default driverRouteSlice.reducer;