// lib/appwrite.tsx
import 'react-native-url-polyfill/auto';
import { Client, Account, Avatars, Databases } from 'appwrite';

export const client = new Client()
  .setEndpoint(process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT!)
  .setProject(process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID!);

export const account = new Account(client);
export const avatars = new Avatars(client);
export const databases = new Databases(client);

// Database and Collection IDs
export const DATABASE_ID = '6901cc6e000811ca829e'; // transi_routes
export const COLLECTIONS = {
  ACTIVE_ROUTES: '6901cd00002b82eb7da4',
  RIDE_REQUESTS: '6901d17e00247f16efb4',
  ACTIVE_RIDES: '6901d207002e88b78187'
};