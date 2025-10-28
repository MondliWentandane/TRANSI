// app/(driver)/_layout.tsx - UPDATED
import { Stack } from 'expo-router';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useUser } from '@/hooks/useUser';
import { useEffect } from 'react';
import { useRouter } from 'expo-router';

export default function DriverLayout() {
  const { user } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (user && (user.role !== 'driver' || !user.isDriverApproved)) {
      router.replace('/(inside)/bookingPg');
    }
  }, [user]);

  return (
    <ProtectedRoute>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="dashboard" />
        <Stack.Screen name="driver-booking" />
        <Stack.Screen name="active-rides" />
        <Stack.Screen name="route-setup" />
      </Stack>
    </ProtectedRoute>
  );
}