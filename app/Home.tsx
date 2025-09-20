import React from 'react'
import { Text, StyleSheet, View, ImageBackground } from 'react-native'
import Logo from '@/components/Logo'
import BGimg from '../assets/img/road.png'
import { Link } from 'expo-router'

export default function Home() {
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
        <Link href="/login" style={styles.btnB}>Book Transi</Link>
      </View>
    </View>
    )
}

const styles = StyleSheet.create({
    container:{
        backgroundColor: "#d0e3f8ff",
        flex: 1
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
