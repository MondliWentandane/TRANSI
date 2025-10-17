// constants/Config.ts
export const CONFIG = {
  // Replace with your actual Google Maps API key
  GOOGLE_MAPS_API_KEY: 'AIzaSyDNitt_Uk06MyarxQdVN8f9qQb8hP8k7o4',
  
  // Default location (Polokwane coordinates as fallback)
  DEFAULT_LOCATION: {
    latitude: -23.9045,
    longitude: 29.4689,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  },
  
  // Map settings
  MAP_SETTINGS: {
    showsUserLocation: true,
    showsMyLocationButton: true,
    showsCompass: true,
    showsScale: true,
    zoomEnabled: true,
    scrollEnabled: true,
  }
};