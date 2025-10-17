import React from 'react'
import { Text, StyleSheet, View, ImageBackground, ActivityIndicator } from 'react-native'
import Logo from '@/components/Logo'
import BGimg from '../assets/img/road.png'
import { Link, router } from 'expo-router'
import { useUser } from '@/hooks/useUser'
import ThemedButton from '@/components/ThemedButton'
import ThemedText from '@/components/ThemedText'

export default function Home() {
  const { user, loading } = useUser();

  const handleBookRide = () => {
    //=== If still loading, don't do anything
    if (loading) return;
    
    if (user) {
      //==== User is logged in - go directly to booking
      router.push('/(inside)/bookingPg');
    } else {
      //===== User is not logged in - go to login
      router.push('/(auth)/login');
    }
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
        <View style={{}}>
        <Text style={{fontSize:30, color:"rgba(190, 21, 190, 0.2)", textAlign: "center"}}>Welcome to Transi App</Text>
        <Text style={{fontSize:20, color:"#e3e3", textAlign: "center"}}>We’re here to make your daily travel faster, 
                safer, and more convenient — giving you 
                back the time that matters.</Text>
        </View>
      </ImageBackground>

      <View style={styles.bottomSection}>
        <ThemedButton onPress={handleBookRide} style={styles.btnB}>
          <ThemedText style={styles.btnText}>
            {user ? 'Book Ride' : 'Book Transi'}
          </ThemedText>
        </ThemedButton>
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
        alignContent:"center", textAlign: "center"
    },
    bottomSection: {
        flex: 1, 
        backgroundColor: "#58a6ffff",
        justifyContent: "center",
        alignItems: "center"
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
        fontSize: 30,
        color: "#E3E3E3",
        fontWeight: "bold",
    }
})
