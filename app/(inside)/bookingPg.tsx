import React from 'react'
import { StyleSheet, Alert, Pressable } from 'react-native'
import { useRouter } from 'expo-router'
import ThemedView from '@/components/ThemedView'
import { useUser } from '@/hooks/useUser'
import ThemedText from '@/components/ThemedText'
import ThemedButton from '@/components/ThemedButton'
import { Ionicons, MaterialIcons, FontAwesome, AntDesign } from '@expo/vector-icons';

// ✅ ADDED: Import Google Maps component
import GoogleMapComponent from '@/features/map/components/GoogleMapComponent';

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

  // ✅ ADDED: Handler for map region changes (optional - you can use this later for tracking user's map interactions)
  const handleMapRegionChange = (region: any) => {
    // You can handle map region changes here if needed for future features
    console.log('Map region changed:', region);
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedView style={styles.mapSection}>
         <ThemedButton onPress={handleLogout} style={styles.logoutBtn}>
            <ThemedText style={styles.logoutText}>Logout</ThemedText>
         </ThemedButton>
         
         {/* ✅ ADDED: Google Maps component - this replaces the empty map section */}
         <GoogleMapComponent 
           style={styles.mapContainer}
           onRegionChange={handleMapRegionChange}
           showUserLocation={true}
           showsMyLocationButton={true}
         />
      </ThemedView>
      
      <ThemedView style={styles.destSection}>
        <ThemedView style={styles.rowOne}>
          <ThemedText style={[{fontSize: 26, marginTop: 3,}]}>Distance</ThemedText>
          <ThemedText style={[{fontSize: 17, marginTop: 11,}]}>2km</ThemedText>
        </ThemedView>
        <ThemedView style={styles.rowTwo}>
          <ThemedView style={styles.cicrle}>
            <Ionicons name='location-sharp' size={33} color="#1b2bc2ff"/>
          </ThemedView>
          <ThemedView style={styles.destWords}>
            <ThemedText style={[{fontSize: 21, marginTop: 1,}]}>From</ThemedText>
            <ThemedText style={[{fontSize: 14, marginTop: 1,}]}>159 MarshalStreet, Pol</ThemedText>
          </ThemedView>
          <Ionicons style={{marginTop: 8}} name='pencil-sharp' size={34} color="#f3f1f1ff"/>
        </ThemedView>
        <ThemedView style={styles.rowThree}>
          <ThemedView style={styles.cicrle}>
            <Ionicons name='location-sharp' size={33}/>
          </ThemedView>
          <ThemedView style={styles.destWords}>
            <ThemedText style={[{fontSize: 21, marginTop: 1,}]}>Destination</ThemedText>
            <ThemedText style={[{fontSize: 14, marginTop: 1,}]}>109 Bicard Street, Pol</ThemedText>
          </ThemedView>
          <Ionicons style={{marginTop: 8}} name='pencil-sharp' size={34} color="#f3f1f1ff"/>
        </ThemedView>
        <ThemedView style={styles.rowFour}>
          <ThemedText style={[{fontSize: 22, marginTop: 3,}]}>Suggestion</ThemedText>
        </ThemedView>
        <ThemedView style={styles.rowFive}>
          <Pressable style={styles.optionsBtns}>
            <Ionicons name='location' size={26}/>
            <ThemedText style={{fontSize: 20,}}>Seshego</ThemedText>
          </Pressable>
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
    // ✅ ADDED: Position absolute to overlay on top of the map
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 1000, // ✅ ADDED: High z-index to ensure it appears above the map
    marginTop: 0, // ✅ CHANGED: Removed marginTop since we're using absolute positioning
    borderRadius: 8,
    width: "20%",
    backgroundColor: '#ff4444', // ✅ ADDED: Background color to make button visible on map
  },
  logoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  mapSection: {
    flex: 0.8,
    backgroundColor: "#8bb3e0ff", 
    position: 'relative',
  },
  mapContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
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
     gap: 9,
    flex: 0.18,
    alignItems: "center",
    paddingHorizontal: 5
  },
  rowThree:{
    display: "flex",
    flexDirection: 'row',
    gap: 9,
    flex: 0.18,
    alignItems: "center",
    paddingHorizontal: 5
  },
  rowFour:{
    backgroundColor: "#cc3636ff",
    textAlign: "left",
    flex: 0.1,
    alignItems: "center",
    paddingHorizontal: 5
  },
  rowFive:{
    backgroundColor: "#7fcc36ff",
    display: "flex",
    flexDirection: 'row',
    gap: 3,
    flexWrap: 'wrap',
    flex: 0.19,
    alignItems: "center",
    paddingHorizontal: 5,

  },
  cicrle:{
    backgroundColor: "#e0eaffff",
    width: 55,         
    height: 55,          
    borderRadius: 20, 
    flex: 1,
    justifyContent: "center",
    alignItems: "center"
  },
  destWords:{
    flex: 5,
    justifyContent: "center"
  },
  Icons:{
    color: "#1a4eadff"
  },
  //==== Style for suggested locations sections ======
  optionsBtns:{
    display: 'flex',
    flexDirection: 'row',
  }
  
})