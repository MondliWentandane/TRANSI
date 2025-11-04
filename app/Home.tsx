import React, { useEffect } from 'react';
import { Text, StyleSheet, View, ImageBackground, ActivityIndicator } from 'react-native';
import Logo from '@/components/Logo';
import BGimg from '../assets/img/road.png';
import { Link, router } from 'expo-router';
import { useUser } from '@/hooks/useUser';
import ThemedButton from '@/components/ThemedButton';
import ThemedText from '@/components/ThemedText';

export default function Home() {
  const { user, loading } = useUser();

  // ✅ UPDATED: Auto-redirect logged-in users based on role
  useEffect(() => {
    if (user && !loading) {
      if (user.role === 'driver' && user.isDriverApproved) {
        router.replace('/(driver)/driver-booking');
      } else {
        router.replace('/(inside)/bookingPg');
      }
    }
  }, [user, loading]);

  const handleBookRide = () => {
    //=== If still loading, don't do anything
    if (loading) return;
    
    if (user) {
      //==== User is logged in - redirect based on role
      if (user.role === 'driver' && user.isDriverApproved) {
        router.push('/(driver)/driver-booking');
      } else {
        router.push('/(inside)/bookingPg');
      }
    } else {
      //===== User is not logged in - go to login
      router.push('/(auth)/login');
    }
  };

  const getButtonText = () => {
    if (!user) return 'Book Transi';
    if (user.role === 'driver' && user.isDriverApproved) return 'Go to Booking';
    return 'Book Ride';
  };

  const getWelcomeMessage = () => {
    if (!user) return 'Welcome to Transi App';
    if (user.role === 'driver' && user.isDriverApproved) return `Welcome back, ${user.name}!`;
    return `Welcome back, ${user.name}!`;
  };

  const getSubtitle = () => {
    if (!user) {
      return 'We\'re here to make your daily travel faster, safer, and more convenient — giving you back the time that matters.';
    }
    if (user.role === 'driver' && user.isDriverApproved) {
      return 'Ready to book your next ride? Find available drivers and get to your destination safely.';
    }
    return 'Ready to book your next ride? Find available drivers and get to your destination safely.';
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ImageBackground source={BGimg} style={styles.topSection}>
          <Logo style={styles.logoSt} />
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>Checking your account...</Text>
          </View>
        </ImageBackground>
        <View style={styles.bottomSection}>
          <ThemedButton style={styles.btnB} disabled>
            <ThemedText style={styles.btnText}>Loading...</ThemedText>
          </ThemedButton>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ImageBackground source={BGimg} style={styles.topSection}>
        <Logo style={styles.logoSt} />
        <View style={styles.welcomeContainer}>
          <Text style={styles.welcomeTitle}>
            {getWelcomeMessage()}
          </Text>
          <Text style={styles.welcomeSubtitle}>
            {getSubtitle()}
          </Text>
        </View>
      </ImageBackground>

      <View style={styles.bottomSection}>
        <ThemedButton onPress={handleBookRide} style={styles.btnB}>
          <ThemedText style={styles.btnText}>
            {getButtonText()}
          </ThemedText>
        </ThemedButton>
        
        {/* ✅ Show logout option for logged-in users */}
        {user && (
          <ThemedButton 
            onPress={() => router.push('/(auth)/login')} 
            style={styles.secondaryBtn}
          >
            <ThemedText style={styles.secondaryBtnText}>
              Switch Account
            </ThemedText>
          </ThemedButton>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
    container:{
        backgroundColor: "#d0e3f8ff",
        flex: 1
    }, 
    loadingContainer: {
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 20,
    },
    welcomeContainer: {
      paddingHorizontal: 20,
    },
    welcomeTitle: {
      fontSize: 30,
      color: "rgba(255, 255, 255, 1)", 
      textAlign: "center",
      marginBottom: 15,
      fontWeight: 'bold',
    },
    welcomeSubtitle: {
      fontSize: 18, 
      color: "#fffefeff", 
      textAlign: "center",
      lineHeight: 24,
    },
    btnText: {
        fontSize: 30,
        color: "#E3E3E3",
        fontWeight: "bold",
        textAlign: "center",
        lineHeight: 35,
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: "#e3e3e3",
        textAlign: 'center',
    },
    topSection: {
        flex: 2.5,  
        display: "flex",
        flexDirection: "column",
        gap: 150,
        alignContent:"center",
        textAlign: "center",
        justifyContent: 'center',
        filter: "brightness(80%)"
    },
    bottomSection: {
        flex: 1, 
        backgroundColor: "#58a6ffff",
        justifyContent: "center",
        alignItems: "center",
        gap: 15,
        filter: "brightness(80%)"
    },
    logoSt:{
        width: "100%",
        height: "13%",
        marginTop: 90
    },
    btnB:{
        padding: 10,
        backgroundColor: '#171168ff',
        borderRadius: 35,
        width: 250,
        height: 60,
        textAlign: "center",
        lineHeight: 35,
    },
    secondaryBtn: {
        padding: 10,
        backgroundColor: 'transparent',
        borderWidth: 2,
        borderColor: '#E3E3E3',
        borderRadius: 25,
        width: 200,
        height: 50,
    },
    secondaryBtnText: {
        fontSize: 18,
        color: "#E3E3E3",
        fontWeight: "bold",
        textAlign: "center",
    }
})