// app/_layout.tsx
import { Link, Stack } from 'expo-router';
import React from 'react';
import { StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import ThemedButton from '@/components/ThemedButton';
import ThemedText from '@/components/ThemedText';
import { UserProvider } from '@/contexts/UserContext';
import { store } from '@/store';
import { Provider } from 'react-redux';

const RootLayout = () => {
  return (
    <Provider store={store}>
      <UserProvider>
        <StatusBar style="auto" />
        <Stack screenOptions={{
          headerStyle: { backgroundColor: "#58a6ffff" },
          headerTintColor: "#58a6ffff", 
          title: ""
        }} initialRouteName='Home'>
          {/* Public routes - accessible without authentication */}
          <Stack.Screen name="Home" options={{ headerShown: false }} /> 
          <Stack.Screen name="(auth)/login" options={{
            headerRight: () => (
              <ThemedButton style={styles.btnSt}>
                <Link href="/(auth)/signUp" style={styles.btnText}>
                  <ThemedText style={styles.btnText}>Sign Up</ThemedText>
                </Link>
              </ThemedButton>
            ),
          }} />
          <Stack.Screen name="(auth)/signUp" options={{
            headerRight: () => (
              <ThemedButton style={styles.btnSt}>
                <Link href="/(auth)/login" style={styles.btnText}>
                  <ThemedText style={styles.btnText}>Login</ThemedText>
                </Link>
              </ThemedButton>
            ),
          }} />

          {/* Protected routes - require authentication */}
          <Stack.Screen 
            name="(inside)/bookingPg" 
            options={{ headerShown: false }}
          />
          
          {/* ✅ NEW: Driver routes */}
          <Stack.Screen 
            name="(driver)/dashboard" 
            options={{ headerShown: false }}
          />
        </Stack>
      </UserProvider> 
    </Provider>   
  );
};

export default RootLayout;

const styles = StyleSheet.create({
  btnSt: {
    color: '#fff',
    marginRight: 1, 
    marginTop: 25, 
    height: 30,
    width: 90,
  },
  btnText: {
    alignSelf: "center"
  }
});