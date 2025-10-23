// services/googlePlaces.ts
import { Location } from '@/types/ride';

const GOOGLE_API_KEY = "AIzaSyDNitt_Uk06MyarxQdVN8f9qQb8hP8k7o4";

export interface GooglePlacePrediction {
  description: string;
  place_id: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
}

export interface GooglePlaceDetail {
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  formatted_address: string;
  name: string;
}

export class GooglePlacesService {
  static async getPlacePredictions(query: string, location?: { latitude: number; longitude: number }): Promise<GooglePlacePrediction[]> {
    try {
      if (!GOOGLE_API_KEY) {
        console.warn('⚠️ Using fallback suggestions - API key not configured');
        return this.getFallbackSuggestions(query, location);
      }
      
      // ✅ IMPROVED: Dynamic search based on user's actual location
      let url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(query)}&key=${GOOGLE_API_KEY}&components=country:za&types=geocode`;
      
      // ✅ CRITICAL: Use user's actual location for relevant results
      if (location) {
        url += `&location=${location.latitude},${location.longitude}&radius=50000`;
      } else {
        // Fallback to South Africa center if no location
        url += '&location=-28.4793,24.6727&radius=2000000'; // Center of SA
      }
      
      console.log('🔍 Fetching places for query:', query, 'near location:', location);
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.status === 'OK') {
        console.log('✅ Found', data.predictions.length, 'relevant suggestions near user');
        return data.predictions.slice(0, 8);
      } else {
        console.warn('⚠️ Google Places API returned:', data.status, data.error_message);
        return this.getFallbackSuggestions(query, location);
      }
    } catch (error) {
      console.error('❌ Google Places Autocomplete error:', error);
      return this.getFallbackSuggestions(query, location);
    }
  }

  static async getPlaceDetails(placeId: string): Promise<Location | null> {
    try {
      if (!GOOGLE_API_KEY) {
        console.warn('⚠️ Cannot get place details - API key not configured');
        return null;
      }
      
      const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&key=${GOOGLE_API_KEY}&fields=name,formatted_address,geometry`;
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.status === 'OK' && data.result) {
        const place = data.result;
        return {
          name: place.name,
          address: place.formatted_address,
          latitude: place.geometry.location.lat,
          longitude: place.geometry.location.lng,
        };
      }
      
      console.warn('⚠️ Failed to get place details:', data.status);
      return null;
    } catch (error) {
      console.error('❌ Google Places Details error:', error);
      return null;
    }
  }

  static async getNearbyPlaces(latitude: number, longitude: number): Promise<Location[]> {
    try {
      if (!GOOGLE_API_KEY) {
        console.warn('⚠️ Using fallback places - API key not configured');
        return this.getFallbackPlaces(latitude, longitude);
      }
      
      // ✅ DYNAMIC: Search near user's actual coordinates
      const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${latitude},${longitude}&radius=50000&key=${GOOGLE_API_KEY}`;
      
      console.log('📍 Fetching nearby places for coordinates:', latitude, longitude);
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.status === 'OK') {
        const places = data.results.map((place: any) => ({
          name: place.name,
          address: place.vicinity || place.name,
          latitude: place.geometry.location.lat,
          longitude: place.geometry.location.lng,
        }));
        console.log('✅ Found', places.length, 'nearby places');
        return places.slice(0, 6);
      }
      
      console.warn('⚠️ Nearby places API returned:', data.status);
      return this.getFallbackPlaces(latitude, longitude);
    } catch (error) {
      console.error('❌ Google Places Nearby error:', error);
      return this.getFallbackPlaces(latitude, longitude);
    }
  }

  // ✅ FIXED: Handle undefined coordinates properly
  private static getFallbackSuggestions(query: string, location?: { latitude?: number; longitude?: number }): GooglePlacePrediction[] {
    
    // ✅ FIXED: Handle undefined coordinates
    const province = this.getProvinceFromCoordinates(location);
    
    const provinceLocations: { [key: string]: string[] } = {
      limpopo: [
        'Polokwane, Limpopo', 'Seshego, Polokwane', 'Mankweng, Polokwane',
        'Pietersburg, Polokwane', 'Mokopane, Limpopo', 'Tzaneen, Limpopo',
        'Marshal Street 157, Polokwane', 'Bicard Street 109, Polokwane',
        'Polokwane Mall, CBD', 'University of Limpopo, Mankweng'
      ],
      gauteng: [
        'Johannesburg, Gauteng', 'Pretoria, Gauteng', 'Soweto, Johannesburg',
        'Sandton, Johannesburg', 'Midrand, Gauteng', 'Centurion, Pretoria',
        'Rosebank, Johannesburg', 'Melville, Johannesburg', 'Hatfield, Pretoria'
      ],
      kwazulu_natal: [
        'Durban, KZN', 'Pietermaritzburg, KZN', 'Umhlanga, Durban',
        'Ballito, KZN', 'Richards Bay, KZN', 'Ladysmith, KZN',
        'Durban Beachfront', 'Victoria Street Market, Durban'
      ],
      western_cape: [
        'Cape Town, Western Cape', 'Stellenbosch, Western Cape',
        'Paarl, Western Cape', 'Worcester, Western Cape',
        'Table Mountain, Cape Town', 'V&A Waterfront, Cape Town'
      ],
      eastern_cape: [
        'Port Elizabeth, Eastern Cape', 'East London, Eastern Cape',
        'Grahamstown, Eastern Cape', 'Uitenhage, Eastern Cape'
      ],
      default: [
        'Johannesburg, Gauteng', 'Cape Town, Western Cape', 'Durban, KZN',
        'Pretoria, Gauteng', 'Port Elizabeth, Eastern Cape', 'Bloemfontein, Free State'
      ]
    };

    const locations = provinceLocations[province] || provinceLocations.default;
    
    const filtered = locations
      .filter(loc => loc.toLowerCase().includes(query.toLowerCase()))
      .slice(0, 8);
    
    return filtered.map((loc, index) => ({
      description: loc,
      place_id: `fallback_${province}_${index}`,
      structured_formatting: {
        main_text: loc.split(',')[0],
        secondary_text: loc.split(',')[1] || province.charAt(0).toUpperCase() + province.slice(1)
      }
    }));
  }

  // ✅ FIXED: Handle undefined coordinates in fallback places
  private static getFallbackPlaces(latitude?: number, longitude?: number): Location[] {
    const province = this.getProvinceFromCoordinates({ latitude, longitude });
    
    const provincePlaces: { [key: string]: Location[] } = {
      limpopo: [
        { name: 'Seshego', address: 'Seshego, Polokwane', latitude: -23.8765, longitude: 29.3876 },
        { name: 'Mankweng', address: 'Mankweng, Polokwane', latitude: -23.8856, longitude: 29.6987 },
        { name: 'Marshal Street', address: 'Marshal Street 157, Polokwane', latitude: -23.9012, longitude: 29.4512 },
        { name: 'Polokwane Mall', address: 'Polokwane Mall, CBD', latitude: -23.8967, longitude: 29.4484 }
      ],
      gauteng: [
        { name: 'Sandton City', address: 'Sandton, Johannesburg', latitude: -26.1076, longitude: 28.0567 },
        { name: 'Pretoria CBD', address: 'Church Street, Pretoria', latitude: -25.7479, longitude: 28.2293 },
        { name: 'Soweto', address: 'Soweto, Johannesburg', latitude: -26.2485, longitude: 27.8540 },
        { name: 'Midrand', address: 'Midrand, Gauteng', latitude: -25.9892, longitude: 28.1281 }
      ],
      kwazulu_natal: [
        { name: 'Durban Beach', address: 'Beachfront, Durban', latitude: -29.8587, longitude: 31.0218 },
        { name: 'Umhlanga', address: 'Umhlanga Rocks, Durban', latitude: -29.7181, longitude: 31.0852 },
        { name: 'Pietermaritzburg', address: 'Pietermaritzburg, KZN', latitude: -29.6006, longitude: 30.3794 }
      ],
      default: [
        { 
          name: 'City Center', 
          address: 'Main Street', 
          latitude: latitude || -28.4793, // ✅ FIXED: Handle undefined
          longitude: longitude || 24.6727  // ✅ FIXED: Handle undefined
        }
      ]
    };

    return provincePlaces[province] || provincePlaces.default;
  }

  // ✅ FIXED: Handle undefined coordinates properly
  private static getProvinceFromCoordinates(location?: { latitude?: number; longitude?: number }): string {
    if (!location || !location.latitude || !location.longitude) return 'default';
    
    const { latitude, longitude } = location;
    
    // Rough province boundaries in South Africa
    if (latitude > -25.0 && longitude > 27.0) return 'gauteng';
    if (latitude > -29.0 && longitude > 29.0) return 'kwazulu_natal'; 
    if (latitude > -32.0 && longitude > 18.0) return 'western_cape';
    if (latitude > -24.0 && longitude > 28.0) return 'limpopo';
    if (latitude > -32.0 && longitude > 25.0) return 'eastern_cape';
    
    return 'default';
  }

  // ✅ ADDED: Get nearby cities (for backward compatibility)
  static async getNearbyCities(latitude: number, longitude: number): Promise<Location[]> {
    return this.getNearbyPlaces(latitude, longitude);
  }
}