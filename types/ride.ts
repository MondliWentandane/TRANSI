// types/ride.ts
export interface Location {
  id?: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
}

export interface Coordinate {
  latitude: number;
  longitude: number;
}

export interface AvailableRide {
  id: string;
  driverId: string;
  driverName: string;
  vehicleType: 'taxi' | 'bus';
  vehicleNumber: string;
  capacity: number;
  availableSeats: number;
  currentLocation: Location;
  destination: Location;
  route: Coordinate[];
  eta: number; // in minutes
  fare: number;
  rating: number;
  isShared: boolean;
}

export interface Ride {
  id: string;
  userId: string;
  driverId: string;
  pickupLocation: Location;
  destination: Location;
  status: 'searching' | 'matched' | 'driver_en_route' | 'picked_up' | 'in_progress' | 'completed' | 'cancelled';
  fare: number;
  distance: number;
  driverLocation?: Location;
  userLocation?: Location;
  routePolyline: Coordinate[];
  estimatedArrival: number;
  startedAt?: string;
  completedAt?: string;
}

export interface RideRequest {
  id: string;
  passengerId: string;
  passengerName: string;
  pickupLocation: Location;
  destination: Location;
  fare: number;
  distance: number;
  requestedAt: string;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
  isOnRoute: boolean;
}