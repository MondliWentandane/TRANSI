import { Link, Slot, Stack } from 'expo-router'
import React from 'react'
import { StyleSheet,} from 'react-native'
import { StatusBar } from 'expo-status-bar'
import ThemedButton from '@/components/ThemedButton'
import ThemedText from '@/components/ThemedText'
import { UserProvider } from '@/contexts/UserContext'
import { useUser } from '@/hooks/useUser'

const RootLayout = () => {


  return (
    <UserProvider>
      <StatusBar style = "auto" />
        <Stack screenOptions={{
            headerStyle: { backgroundColor: "#58a6ffff",},
            headerTintColor: "#58a6ffff", title: ""
        }} initialRouteName='Home'>
        <Stack.Screen name="(auth)/login" options={{headerRight: () => (
              <ThemedButton style={styles.btnSt} onPress={() => console.log('Home button pressed')}>
                <Link href="/signUp" style={styles.btnText}>
                   <ThemedText style={styles.btnText} >Sign Up</ThemedText>
                </Link>
              </ThemedButton>
            ),
          }}/>
        <Stack.Screen name="(auth)/signUp" options={{headerRight: () => (
              <ThemedButton style={styles.btnSt} onPress={() => console.log('Home button pressed')}>
                <Link href="/login" style={styles.btnText}>
                   <ThemedText style={styles.btnText} >Login</ThemedText>
                </Link>
              </ThemedButton>
            ),
          }}/>          

        </Stack>
    </UserProvider>    
  )
}

export default RootLayout

const styles = StyleSheet.create({
  btnSt:{
    color: '#fff',
    marginRight: 1, 
    marginTop: 25, 
    height: 30,
    width: 90,
    
  },
  btnText:{
    alignSelf: "center"
  }
})


