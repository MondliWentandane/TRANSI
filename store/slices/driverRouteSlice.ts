// store/slices/driverRouteSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Location, Coordinate } from '@/types/ride';

interface RouteStop {
  location: Location;
  passengers: string[];
  type: 'pickup' | 'dropoff';
  estimatedTime: number; 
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
};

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
    clearRoute: (state) => {
      state.plannedRoute = [];
      state.stops = [];
      state.finalDestination = null;
      state.currentStopIndex = 0;
      state.isRouteActive = false;
      state.totalPassengers = 0;
      state.availableSeats = state.vehicleCapacity; 
    },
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
  clearRoute,
} = driverRouteSlice.actions;
export default driverRouteSlice.reducer;