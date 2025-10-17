
import { useUser } from '@/hooks/useUser';
import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import ThemedView from './ThemedView';
import ThemedText from './ThemedText';

interface ProtectedRouteProps{
  children: React.ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading } = useUser();

  //===== Show loading indicator while checking authentication
  if(loading){
    return (
      <ThemedView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#007AFF" />
        <ThemedText style={{ marginTop: 10 }}>Checking authentication...</ThemedText>
      </ThemedView>
    );
  }

  //===== Redirect to login if not authenticated
  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  //===== Render protected content if authenticated
  return <>{children}</>;
}