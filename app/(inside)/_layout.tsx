// app/(inside)/_layout.tsx
import { Stack } from 'expo-router';
import ProtectedRoute from '@/components/ProtectedRoute';

export default function InsideLayout() {
  return (
    <ProtectedRoute>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="bookingPg" />
        {/* Add other protected screens here */}
      </Stack>
    </ProtectedRoute>
  );
}