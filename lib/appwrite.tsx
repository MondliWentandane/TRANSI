//  lib/appwrite.tsx
import 'react-native-url-polyfill/auto';
import {Client, Account, Avatars} from 'appwrite';

export const client = new Client()
          .setEndpoint(process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT!)
          .setProject(process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID!)

export const account = new Account(client);
export const avaters = new Avatars(client);