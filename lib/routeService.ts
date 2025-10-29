// lib/routeService.ts
import { databases, DATABASE_ID, COLLECTIONS } from './appwrite';
import { Location, Coordinate } from '@/types/ride';

export interface ActiveRoute {
  $id?: string;
  driverId: string;
  driverName: string;
  vehicleType: string;
  vehicleNumber: string;
  capacity: number;
  availableSeats: number;
  route: Coordinate[];
  currentLocation: { latitude: number; longitude: number };
  destination: Location;
  isActive: boolean;
  estimatedArrival?: number;
  pickupPoints?: Array<{
    location: Coordinate;
    passengerId: string;
    passengerName: string;
    passengersCount: number;
  }>;
}

export interface RideRequest {
  $id?: string;
  passengerId: string;
  passengerName: string;
  driverId: string;
  pickupLocation: Location;
  destination: Location;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  fare: number;
  passengersCount: number;
}

export const routeService = {
  // Create or update driver route
  async createOrUpdateRoute(routeData: ActiveRoute): Promise<ActiveRoute> {
    try {
      console.log('💾 Creating/updating route for driver:', routeData.driverName);
      
      // Check if route already exists for this driver
      const existingRoutes = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.ACTIVE_ROUTES,
        [`driverId=${routeData.driverId}`]
      );

      if (existingRoutes.documents.length > 0) {
        console.log('🔄 Updating existing route');
        // Update existing route
        const existingRoute = existingRoutes.documents[0];
        const updatedRoute = await databases.updateDocument(
          DATABASE_ID,
          COLLECTIONS.ACTIVE_ROUTES,
          existingRoute.$id,
          {
            ...routeData,
            route: JSON.stringify(routeData.route),
            currentLocation: JSON.stringify(routeData.currentLocation),
            destination: JSON.stringify(routeData.destination),
            pickupPoints: routeData.pickupPoints ? JSON.stringify(routeData.pickupPoints) : '[]'
          }
        );
        console.log('✅ Route updated successfully');
        return this.parseRouteDocument(updatedRoute);
      } else {
        console.log('🆕 Creating new route');
        // Create new route
        const newRoute = await databases.createDocument(
          DATABASE_ID,
          COLLECTIONS.ACTIVE_ROUTES,
          'unique()',
          {
            ...routeData,
            route: JSON.stringify(routeData.route),
            currentLocation: JSON.stringify(routeData.currentLocation),
            destination: JSON.stringify(routeData.destination),
            pickupPoints: routeData.pickupPoints ? JSON.stringify(routeData.pickupPoints) : '[]'
          }
        );
        console.log('✅ Route created successfully with ID:', newRoute.$id);
        return this.parseRouteDocument(newRoute);
      }
    } catch (error) {
      console.error('❌ Error creating/updating route:', error);
      throw error;
    }
  },

  // Get active routes by destination (for passengers)
  async getRoutesByDestination(destinationCoords: { latitude: number; longitude: number }, maxDistance: number = 50): Promise<ActiveRoute[]> {
    try {
      console.log('🔍 Fetching routes for destination coordinates:', destinationCoords);
      
      // Get all active routes
      const routes = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.ACTIVE_ROUTES,
        ['isActive=true']
      );

      console.log('📋 Total active routes found:', routes.documents.length);
      
      const parsedRoutes = routes.documents.map(doc => this.parseRouteDocument(doc));
      
      // Filter routes by destination proximity
      const filteredRoutes = parsedRoutes.filter(route => {
        const distance = this.calculateDistance(
          route.destination.latitude,
          route.destination.longitude,
          destinationCoords.latitude,
          destinationCoords.longitude
        );
        
        console.log(`📍 Route ${route.driverName}: ${distance.toFixed(2)}km from destination, ${route.availableSeats} seats available`);
        
        return distance <= maxDistance && route.availableSeats > 0;
      });

      console.log('✅ Filtered routes that match:', filteredRoutes.length);
      return filteredRoutes;
    } catch (error) {
      console.error('❌ Error fetching routes by destination:', error);
      throw error;
    }
  },

  // Create ride request
  async createRideRequest(requestData: Omit<RideRequest, '$id'>): Promise<RideRequest> {
    try {
      console.log('📝 Creating ride request for passenger:', requestData.passengerName);
      const request = await databases.createDocument(
        DATABASE_ID,
        COLLECTIONS.RIDE_REQUESTS,
        'unique()',
        {
          ...requestData,
          pickupLocation: JSON.stringify(requestData.pickupLocation),
          destination: JSON.stringify(requestData.destination),
          status: 'pending'
        }
      );
      console.log('✅ Ride request created successfully');
      return this.parseRequestDocument(request);
    } catch (error) {
      console.error('❌ Error creating ride request:', error);
      throw error;
    }
  },

  // Add pickup point to driver route
  async addPickupPoint(driverId: string, pickupPoint: {
    location: Coordinate;
    passengerId: string;
    passengerName: string;
    passengersCount: number;
  }): Promise<ActiveRoute> {
    try {
      console.log('📍 Adding pickup point to route for driver:', driverId);
      
      // First, get the driver's route
      const routes = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.ACTIVE_ROUTES,
        [`driverId=${driverId}`]
      );

      if (routes.documents.length === 0) {
        throw new Error('Driver route not found');
      }

      const route = routes.documents[0];
      const currentRoute = this.parseRouteDocument(route);
      
      const updatedPickupPoints = [
        ...(currentRoute.pickupPoints || []),
        pickupPoint
      ];

      // Update available seats
      const updatedAvailableSeats = currentRoute.availableSeats - pickupPoint.passengersCount;

      const updatedRoute = await databases.updateDocument(
        DATABASE_ID,
        COLLECTIONS.ACTIVE_ROUTES,
        route.$id,
        {
          pickupPoints: JSON.stringify(updatedPickupPoints),
          availableSeats: updatedAvailableSeats
        }
      );

      console.log('✅ Pickup point added, available seats now:', updatedAvailableSeats);
      return this.parseRouteDocument(updatedRoute);
    } catch (error) {
      console.error('❌ Error adding pickup point:', error);
      throw error;
    }
  },

  // Get ride requests for driver
  async getDriverRideRequests(driverId: string): Promise<RideRequest[]> {
    try {
      const requests = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.RIDE_REQUESTS,
        [`driverId=${driverId}`]
      );
      return requests.documents.map(doc => this.parseRequestDocument(doc));
    } catch (error) {
      console.error('Error fetching driver requests:', error);
      throw error;
    }
  },

  // Update ride request status
  async updateRideRequestStatus(requestId: string, status: RideRequest['status']): Promise<RideRequest> {
    try {
      const updatedRequest = await databases.updateDocument(
        DATABASE_ID,
        COLLECTIONS.RIDE_REQUESTS,
        requestId,
        { status }
      );
      return this.parseRequestDocument(updatedRequest);
    } catch (error) {
      console.error('Error updating ride request status:', error);
      throw error;
    }
  },

  // Helper function to parse route document
  parseRouteDocument(doc: any): ActiveRoute {
    return {
      $id: doc.$id,
      driverId: doc.driverId,
      driverName: doc.driverName,
      vehicleType: doc.vehicleType,
      vehicleNumber: doc.vehicleNumber,
      capacity: doc.capacity,
      availableSeats: doc.availableSeats,
      route: typeof doc.route === 'string' ? JSON.parse(doc.route) : doc.route,
      currentLocation: typeof doc.currentLocation === 'string' ? JSON.parse(doc.currentLocation) : doc.currentLocation,
      destination: typeof doc.destination === 'string' ? JSON.parse(doc.destination) : doc.destination,
      isActive: doc.isActive,
      estimatedArrival: doc.estimatedArrival,
      pickupPoints: doc.pickupPoints ? (typeof doc.pickupPoints === 'string' ? JSON.parse(doc.pickupPoints) : doc.pickupPoints) : []
    };
  },

  // Helper function to parse request document
  parseRequestDocument(doc: any): RideRequest {
    return {
      $id: doc.$id,
      passengerId: doc.passengerId,
      passengerName: doc.passengerName,
      driverId: doc.driverId,
      pickupLocation: typeof doc.pickupLocation === 'string' ? JSON.parse(doc.pickupLocation) : doc.pickupLocation,
      destination: typeof doc.destination === 'string' ? JSON.parse(doc.destination) : doc.destination,
      status: doc.status,
      fare: doc.fare,
      passengersCount: doc.passengersCount || 1
    };
  },

  // Calculate distance between two coordinates (Haversine formula)
  calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  },

  deg2rad(deg: number): number {
    return deg * (Math.PI/180);
  }
};