// app/(inside)/_layout.tsx
import { Stack } from 'expo-router';
import ProtectedRoute from '@/components/ProtectedRoute';

export default function InsideLayout() {
  return (
    <ProtectedRoute>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="bookingPg" />
        <Stack.Screen name="available-rides" />
        <Stack.Screen name="ride-tracking" />
      </Stack>
    </ProtectedRoute>
  );
}