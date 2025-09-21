import React from 'react'
import { StyleSheet, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import ThemedView from '@/components/ThemedView'
import { useUser } from '@/hooks/useUser'
import ThemedText from '@/components/ThemedText'
import ThemedButton from '@/components/ThemedButton'
import { Ionicons, MaterialIcons, FontAwesome, AntDesign } from '@expo/vector-icons';

const BookingPg = () => {
  const { logOut } = useUser();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await logOut();
      
      Alert.alert(
        "Logged Out",
        "You have been successfully logged out.",
        [{
          text: "OK",
          onPress: () => router.replace('/(auth)/login')
        }]
      );
    } catch (error: any) {
      Alert.alert(
        "Logout Failed",
        "There was an error logging out. Please try again.",
        [{ text: "OK" }]
      );
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedView style={styles.mapSection}>
        <ThemedButton onPress={handleLogout} style={styles.logoutBtn}>
        <ThemedText style={styles.logoutText}>Logout</ThemedText>
      </ThemedButton>
      </ThemedView>
      <ThemedView style={styles.destSection}>
        <ThemedView style={styles.rowOne}>
          <ThemedText style={[{fontSize: 26, marginTop: 3,}]}>Distance</ThemedText>
          <ThemedText style={[{fontSize: 17, marginTop: 11,}]}>2km</ThemedText>
        </ThemedView>
        <ThemedView style={styles.rowTwo}>
          <ThemedView style={styles.cicrle}></ThemedView>
          <ThemedView style={styles.destWords}>
            <ThemedText style={[{fontSize: 21, marginTop: 1,}]}>From</ThemedText>
            <ThemedText style={[{fontSize: 14, marginTop: 1,}]}>159 MarshalStreet, Pol</ThemedText>
          </ThemedView>
          <Ionicons name='pencil-sharp' size={34} color="#f3f1f1ff"/>
        </ThemedView>
        <ThemedView style={styles.rowThree}>
          <ThemedView style={styles.cicrle}></ThemedView>
          <ThemedView style={styles.destWords}>
            <ThemedText style={[{fontSize: 21, marginTop: 1,}]}>From</ThemedText>
            <ThemedText style={[{fontSize: 14, marginTop: 1,}]}>159 MarshalStreet, Pol</ThemedText>
          </ThemedView>
          <Ionicons name='pencil-sharp' size={34} color="#f3f1f1ff"/>
        </ThemedView>
      </ThemedView>
      
    </ThemedView>
  )
}

export default BookingPg

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: "#3045bdff",
    display: "flex",
    flexDirection: "column"
  },
   logoutBtn: {
    marginTop: 50,
    borderRadius: 8,
    width: "20%"
  },
  logoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  mapSection: {
    flex: 0.8,
    backgroundColor: "#8bb3e0ff"
  },
  destSection: {
    backgroundColor: "#347cdaff",
    display: "flex",
    flexDirection: "column",
  },
  rowOne:{
    display: "flex",
    flexDirection: 'row',
    flex: 0.1,
    justifyContent: "space-between",
    width: "94%",
    marginLeft: 9
  },
  rowTwo:{
    display: "flex",
    flexDirection: 'row',
    flex: 0.18,
  },
  rowThree:{
    display: "flex",
    flexDirection: 'row',
    flex: 0.18,
  },
  cicrle:{
  width: "1%",         
  height: "80%",          
  borderRadius: 25, 
  
  },
  destWords:{
    
  }
  
})