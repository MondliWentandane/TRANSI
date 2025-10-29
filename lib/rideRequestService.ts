import { ID, Databases, Query } from 'appwrite';
import { client, DATABASE_ID, COLLECTIONS } from './appwrite';
import { Location } from '@/types/ride';

const databases = new Databases(client);

export interface RideRequestData {
  passengerId: string;
  passengerName: string;
  driverId: string;
  pickupLocation: Location;
  destination: Location;
  fare: number;
}

export interface RideRequestDocument {
  $id: string;
  passengerId: string;
  passengerName: string;
  driverId: string;
  pickupLocation: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
  };
  destination: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
  };
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  fare: number;
  $createdAt: string;
  $updatedAt: string;
}

export const rideRequestService = {
  // Create a new ride request
  async createRideRequest(requestData: RideRequestData): Promise<RideRequestDocument> {
    try {
      console.log('📝 Creating ride request...', {
        passenger: requestData.passengerName,
        driver: requestData.driverId,
      });

      const dataForAppWrite = {
        passengerId: requestData.passengerId,
        passengerName: requestData.passengerName,
        driverId: requestData.driverId,
        pickupLocation: JSON.stringify({
          name: requestData.pickupLocation.name,
          address: requestData.pickupLocation.address,
          latitude: requestData.pickupLocation.latitude,
          longitude: requestData.pickupLocation.longitude,
        }),
        destination: JSON.stringify({
          name: requestData.destination.name,
          address: requestData.destination.address,
          latitude: requestData.destination.latitude,
          longitude: requestData.destination.longitude,
        }),
        status: 'pending',
        fare: requestData.fare,
      };

      const request = await databases.createDocument(
        DATABASE_ID,
        COLLECTIONS.RIDE_REQUESTS,
        ID.unique(),
        dataForAppWrite
      );

      console.log('✅ Ride request created successfully:', request.$id);
      return this.parseRequestDocument(request);
    } catch (error) {
      console.error('❌ Error creating ride request:', error);
      throw error;
    }
  },

  // Get ride requests for a specific driver
  async getDriverRideRequests(driverId: string): Promise<RideRequestDocument[]> {
    try {
      console.log('🔍 Fetching ride requests for driver:', driverId);

      const requests = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.RIDE_REQUESTS,
        [
          Query.equal('driverId', driverId),
          Query.orderDesc('$createdAt'),
          Query.limit(50),
        ]
      );

      console.log('📋 Found', requests.documents.length, 'ride requests');
      return requests.documents.map(doc => this.parseRequestDocument(doc));
    } catch (error) {
      console.error('❌ Error fetching ride requests:', error);
      throw error;
    }
  },

  // Get ride requests for a specific passenger
  async getPassengerRideRequests(passengerId: string): Promise<RideRequestDocument[]> {
    try {
      console.log('🔍 Fetching ride requests for passenger:', passengerId);

      const requests = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.RIDE_REQUESTS,
        [
          Query.equal('passengerId', passengerId),
          Query.orderDesc('$createdAt'),
          Query.limit(20),
        ]
      );

      console.log('📋 Found', requests.documents.length, 'ride requests');
      return requests.documents.map(doc => this.parseRequestDocument(doc));
    } catch (error) {
      console.error('❌ Error fetching passenger ride requests:', error);
      throw error;
    }
  },

  // Update ride request status
  async updateRequestStatus(
    requestId: string,
    status: 'pending' | 'accepted' | 'rejected' | 'cancelled'
  ): Promise<RideRequestDocument> {
    try {
      console.log('🔄 Updating request status:', requestId, '→', status);

      const updatedRequest = await databases.updateDocument(
        DATABASE_ID,
        COLLECTIONS.RIDE_REQUESTS,
        requestId,
        { status }
      );

      console.log('✅ Request status updated successfully');
      return this.parseRequestDocument(updatedRequest);
    } catch (error) {
      console.error('❌ Error updating request status:', error);
      throw error;
    }
  },

  // Delete a ride request
  async deleteRideRequest(requestId: string): Promise<void> {
    try {
      console.log('🗑️ Deleting ride request:', requestId);

      await databases.deleteDocument(
        DATABASE_ID,
        COLLECTIONS.RIDE_REQUESTS,
        requestId
      );

      console.log('✅ Ride request deleted successfully');
    } catch (error) {
      console.error('❌ Error deleting ride request:', error);
      throw error;
    }
  },

  // Parse AppWrite document to RideRequestDocument
  parseRequestDocument(doc: any): RideRequestDocument {
    return {
      $id: doc.$id,
      passengerId: doc.passengerId,
      passengerName: doc.passengerName,
      driverId: doc.driverId,
      pickupLocation:
        typeof doc.pickupLocation === 'string'
          ? JSON.parse(doc.pickupLocation)
          : doc.pickupLocation,
      destination:
        typeof doc.destination === 'string'
          ? JSON.parse(doc.destination)
          : doc.destination,
      status: doc.status,
      fare: doc.fare,
      $createdAt: doc.$createdAt,
      $updatedAt: doc.$updatedAt,
    };
  },
};