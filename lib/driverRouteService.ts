import { ID, Databases, Query } from 'appwrite';
import { client, DATABASE_ID, COLLECTIONS } from './appwrite';
import { Location, Coordinate } from '@/types/ride';
import { account } from './appwrite';

const databases = new Databases(client);

export interface ActiveRouteData {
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
}

export const driverRouteService = {
  // Create or update driver route in AppWrite
  async createOrUpdateRoute(routeData: ActiveRouteData): Promise<any> {
    try {
      console.log('💾 Saving route to AppWrite...', {
        driverId: routeData.driverId,
        driverName: routeData.driverName,
        vehicleType: routeData.vehicleType,
        vehicleNumber: routeData.vehicleNumber
      });

      // Verify we have an active session
      try {
        const session = await account.getSession('current');
        console.log('🔐 Active session found for user:', session.userId);
      } catch (sessionError) {
        console.error('❌ No active session found. User needs to login.');
        throw new Error('User not authenticated. Please login again.');
      }

      // ✅ FIX: Convert route array to array of JSON strings for AppWrite
      const routeAsStringArray = routeData.route.map(coord => JSON.stringify(coord));

      // Prepare data for AppWrite
      const routeDataForAppWrite = {
        driverId: routeData.driverId,
        driverName: routeData.driverName,
        vehicleType: routeData.vehicleType,
        vehicleNumber: routeData.vehicleNumber,
        capacity: routeData.capacity,
        availableSeats: routeData.availableSeats,
        // ✅ FIX: Send route as array of JSON strings, not objects
        route: routeAsStringArray,
        // currentLocation and destination are string columns
        currentLocation: JSON.stringify(routeData.currentLocation),
        destination: JSON.stringify(routeData.destination),
        isActive: routeData.isActive,
        estimatedArrival: routeData.estimatedArrival || 0,
      };

      console.log('📤 Sending to AppWrite:', {
        routeType: typeof routeDataForAppWrite.route,
        routeIsArray: Array.isArray(routeDataForAppWrite.route),
        routeLength: routeDataForAppWrite.route?.length,
        routeFirstItem: routeDataForAppWrite.route[0], // Should be a string now
        currentLocationType: typeof routeDataForAppWrite.currentLocation,
        destinationType: typeof routeDataForAppWrite.destination
      });

      // Try to find existing route first
      let existingRouteId: string | null = null;
      try {
        const existingRoutes = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.ACTIVE_ROUTES,
          [Query.equal('driverId', routeData.driverId)]
        );

        if (existingRoutes.documents.length > 0) {
          existingRouteId = existingRoutes.documents[0].$id;
          console.log('📋 Found existing route:', existingRouteId);
        }
      } catch (listError) {
        console.log('ℹ️ No existing route found or cannot read routes, will create new one');
      }

      if (existingRouteId) {
        // Update existing route
        console.log('🔄 Updating existing route in AppWrite:', existingRouteId);
        
        const updatedRoute = await databases.updateDocument(
          DATABASE_ID,
          COLLECTIONS.ACTIVE_ROUTES,
          existingRouteId,
          routeDataForAppWrite
        );
        
        console.log('✅ Route updated successfully in AppWrite');
        return updatedRoute;
      } else {
        // Create new route
        console.log('🆕 Creating new route in AppWrite');
        const newRoute = await databases.createDocument(
          DATABASE_ID,
          COLLECTIONS.ACTIVE_ROUTES,
          ID.unique(),
          routeDataForAppWrite
        );
        
        console.log('✅ Route created successfully in AppWrite with ID:', newRoute.$id);
        return newRoute;
      }
    } catch (error: any) {
      console.error('❌ Error saving route to AppWrite:', error);
      
      // More detailed error information
      if (error.code === 401 || error.code === 403) {
        console.error('🔐 Permission denied. Check:');
        console.error('1. Database permissions in AppWrite Console');
        console.error('2. User is properly authenticated');
        console.error('3. Table has correct read/write permissions');
      }
      
      if (error.message?.includes('must be an array')) {
        console.error('🔧 Array type error. The route column expects an array of strings.');
        console.error('Route data being sent:', {
          route: routeData.route,
          routeType: typeof routeData.route,
          isArray: Array.isArray(routeData.route)
        });
      }
      
      throw error;
    }
  },

  // Get active routes by destination
  async getRoutesByDestination(destinationCoords: { latitude: number; longitude: number }, maxDistance: number = 50): Promise<ActiveRouteData[]> {
    try {
      console.log('🔍 Fetching routes from AppWrite for destination:', destinationCoords);
      
      // Get all active routes
      const routes = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.ACTIVE_ROUTES,
        [Query.equal('isActive', true)]
      );

      console.log('📋 Total active routes found in AppWrite:', routes.documents.length);
      
      // Parse the routes from AppWrite format to our app format
      const parsedRoutes = routes.documents.map(doc => this.parseRouteDocument(doc));
      
      return parsedRoutes;
    } catch (error) {
      console.error('❌ Error fetching routes from AppWrite:', error);
      throw error;
    }
  },

  // Delete driver route
  async deleteRoute(driverId: string): Promise<void> {
    try {
      const routes = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.ACTIVE_ROUTES,
        [Query.equal('driverId', driverId)]
      );

      if (routes.documents.length > 0) {
        await databases.deleteDocument(
          DATABASE_ID,
          COLLECTIONS.ACTIVE_ROUTES,
          routes.documents[0].$id
        );
        console.log('🗑️ Route deleted from AppWrite');
      }
    } catch (error) {
      console.error('❌ Error deleting route from AppWrite:', error);
      throw error;
    }
  },

  // ✅ UPDATED: Helper function to parse AppWrite document to our app format
  parseRouteDocument(doc: any): ActiveRouteData {
    // Parse route array - convert string array back to coordinate objects
    let parsedRoute: Coordinate[] = [];
    if (Array.isArray(doc.route)) {
      parsedRoute = doc.route.map((routeStr: string) => {
        try {
          return JSON.parse(routeStr);
        } catch (e) {
          console.error('Error parsing route coordinate:', routeStr);
          return { latitude: 0, longitude: 0 };
        }
      });
    }

    return {
      driverId: doc.driverId,
      driverName: doc.driverName,
      vehicleType: doc.vehicleType,
      vehicleNumber: doc.vehicleNumber,
      capacity: doc.capacity,
      availableSeats: doc.availableSeats,
      route: parsedRoute,
      currentLocation: typeof doc.currentLocation === 'string' 
        ? JSON.parse(doc.currentLocation) 
        : (doc.currentLocation || { latitude: 0, longitude: 0 }),
      destination: typeof doc.destination === 'string' 
        ? JSON.parse(doc.destination) 
        : (doc.destination || { name: '', address: '', latitude: 0, longitude: 0 }),
      isActive: doc.isActive,
      estimatedArrival: doc.estimatedArrival,
    };
  }
};