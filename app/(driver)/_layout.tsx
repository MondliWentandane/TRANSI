// app/(driver)/_layout.tsx - FIXED
import { Stack } from 'expo-router';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useUser } from '@/hooks/useUser';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';

export default function DriverLayout() {
  const { user, loading } = useUser();
  const router = useRouter();
  const [hasChecked, setHasChecked] = useState(false);

  useEffect(() => {
    // Only check once when user data is loaded
    if (!loading && user && !hasChecked) {
      console.log('🔍 DriverLayout check - User:', user.role, 'Approved:', user.isDriverApproved);
      
      if (user.role !== 'driver' || !user.isDriverApproved) {
        console.log('🚫 User not authorized for driver routes, redirecting to passenger booking');
        router.replace('/(inside)/bookingPg');
      }
      setHasChecked(true);
    }
  }, [user, loading, hasChecked]);

  // Don't render anything while checking
  if (loading || !hasChecked) {
    return null; // or a loading spinner
  }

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