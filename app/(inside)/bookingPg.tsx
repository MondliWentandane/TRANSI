import React from 'react'
import { StyleSheet, Alert, Pressable } from 'react-native'
import { useRouter } from 'expo-router'
import ThemedView from '@/components/ThemedView'
import { useUser } from '@/hooks/useUser'
import ThemedText from '@/components/ThemedText'
import ThemedButton from '@/components/ThemedButton'
import { Ionicons, MaterialIcons, FontAwesome, AntDesign } from '@expo/vector-icons';

import GoogleMapComponent from '@/features/map/components/GoogleMapComponent';
import ThemedTextInput from '@/components/ThemedTextInput'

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

  
  const handleMapRegionChange = (region: any) => {
    console.log('Map region changed:', region);
  };

  return (
    <ThemedView style={styles.container}>
         <ThemedButton onPress={handleLogout} style={styles.logoutBtn}>
            <ThemedText style={styles.logoutText}>Logout</ThemedText>
         </ThemedButton>
         <GoogleMapComponent 
           style={styles.mapContainer}
           onRegionChange={handleMapRegionChange}
           showUserLocation={true}
           showsMyLocationButton={true}
         />
      
      
      <ThemedView style={styles.destSection}>
        <ThemedView style={styles.rowOne}>
          <ThemedText style={[{fontSize: 26, marginTop: 3,}]}>Distance</ThemedText>
          <ThemedText style={[{fontSize: 17, marginTop: 11,}]}>2km</ThemedText>
        </ThemedView>
        <ThemedView style={styles.rowTwo}>
          <ThemedView style={styles.SearchSect}>
            <Ionicons name='search' size={26} style={{alignSelf: "center", marginLeft: 7}}/>
            <ThemedTextInput style={{width: "95%",marginLeft: 3,fontSize:17,backgroundColor: "#fdfdfdff",}} placeholder='Where to?'/>
          </ThemedView>
        </ThemedView>
        <ThemedView style={styles.rowThree}>
          <ThemedView style={styles.cicrle}>
            <Ionicons name='location-sharp' size={31} color="#3045bdff"/>
          </ThemedView>
          <ThemedView style={styles.destWords}>
            <ThemedText style={[{fontSize: 20, marginTop: 1,}]}>Last Destination</ThemedText>
            <ThemedText style={[{fontSize: 14, marginTop: 1,}]}>109 Bicard Street, Pol</ThemedText>
          </ThemedView>
        </ThemedView>
        <ThemedView style={styles.rowFour}>
          <ThemedText style={[{fontSize: 22, marginTop: 3,}]}>Suggestion</ThemedText>
        </ThemedView>
        <ThemedView style={styles.horizontalLine} />
        <ThemedView style={styles.rowFive}>
          <Pressable style={styles.optionsBtns}>
            <Ionicons name='location' size={26} color={"#ebf3fcff"}/>
            <ThemedText style={{fontSize: 20,}}>Seshego</ThemedText>
          </Pressable>
          <Pressable style={[styles.optionsBtns,{marginLeft:10}]}>
            <Ionicons name='location' size={26} color={"#ebf3fcff"}/>
            <ThemedText style={{fontSize: 20,}}>Petermaridzburg</ThemedText>
          </Pressable>
          <Pressable style={styles.optionsBtns}>
            <Ionicons name='location' size={26} color={"#ebf3fcff"}/>
            <ThemedText style={{fontSize: 20,}}>Palabhorwa</ThemedText>
          </Pressable>
          <Pressable style={[styles.optionsBtns,{marginLeft:10}]}>
            <Ionicons name='location' size={26} color={"#ebf3fcff"}/>
            <ThemedText style={{fontSize: 20,}}>Mokopane</ThemedText>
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
  horizontalLine: {
    backgroundColor: '#E0E0E0', 
    width: '100%',
    textAlign: "left",
    flex: 0.01,
    paddingVertical: "-1%",
    marginBottom: "3%",
    marginLeft: 12
  },
   logoutBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 1000, 
    marginTop: 0, 
    borderRadius: 8,
    width: "20%",
    backgroundColor: '#ff4444',
  },
  logoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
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
    flex: 1.3
  },
  rowOne:{
    display: "flex",
    flexDirection: 'row',
    flex: -0.1,
    justifyContent: "space-between",
    width: "94%",
    marginLeft: 9
  },
  rowTwo:{
    display: "flex",
    flexDirection: 'row',
     gap: 9,
    flex: 0.2,
    alignItems: "center",
    paddingHorizontal: 5
  },
  rowThree:{
    display: "flex",
    flexDirection: 'row',
    gap: 9,
    flex: 0.1,
    alignItems: "center",
    paddingHorizontal: 5,
    marginTop: 4
  },
  rowFour:{
    display: "flex",
    flexDirection: "row",
    textAlign: "left",
    flex: 0.1,
    paddingHorizontal: 5,
    marginTop: 6,
    marginLeft: 10
  },
  rowFive:{
    display: "flex",
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
    flex: 0.19,
    alignItems: "center",
    paddingHorizontal: 5,
    marginLeft: 10

  },
  cicrle:{
    backgroundColor: "#e0eaffff",
    width: 30,         
    height: 50,          
    borderRadius: 20, 
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10
  },
  SearchSect:{
    backgroundColor: "#fdfdfdff",
    marginRight: 29,
    marginLeft: 10,
    borderRadius: 10,
    display: "flex",
    flexDirection: "row",
  },
  destWords:{
    flex: 5,
    justifyContent: "center",
    
  },
  Icons:{
    color: "#1a4eadff"
  },
  //==== Style for suggested locations sections ======
  optionsBtns:{
    display: 'flex',
    flexDirection: 'row',
    borderStyle: "solid",
    borderColor: "#fff8f8ff",
    borderWidth: 1,
    borderRadius: 20,
    padding: 5
  }
  
})