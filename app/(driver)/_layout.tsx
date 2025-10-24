// app/(driver)/_layout.tsx - UPDATE
import { Stack } from 'expo-router';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useUser } from '@/hooks/useUser';
import { useEffect } from 'react';
import { useRouter } from 'expo-router';

export default function DriverLayout() {
  const { user } = useUser();
  const router = useRouter();

  useEffect(() => {
    // Redirect if user is not a driver or not approved
    if (user && (user.role !== 'driver' || !user.isDriverApproved)) {
      router.replace('/(inside)/bookingPg');
    }
  }, [user]);

  return (
    <ProtectedRoute>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="dashboard" />
        <Stack.Screen name="active-rides" />
        <Stack.Screen name="route-setup" /> {/* ✅ ADD THIS */}
        <Stack.Screen name="earnings" />
        <Stack.Screen name="profile" />
      </Stack>
    </ProtectedRoute>
  );
}