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
        return this.getFallbackSuggestions(query);
      }
      
      let url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(query)}&key=${GOOGLE_API_KEY}&components=country:za`;
      
      if (location) {
        url += `&location=${location.latitude},${location.longitude}&radius=50000`;
      }
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.status === 'OK') {
        return data.predictions.slice(0, 5);
      } else {
        console.warn('⚠️ Google Places API returned:', data.status, data.error_message);
        return this.getFallbackSuggestions(query);
      }
    } catch (error) {
      console.error('❌ Google Places Autocomplete error:', error);
      return this.getFallbackSuggestions(query);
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

  static async getNearbyCities(latitude: number, longitude: number): Promise<Location[]> {
    try {
      if (!GOOGLE_API_KEY) {
        console.warn('⚠️ Using fallback cities - API key not configured');
        return this.getFallbackCities();
      }
      
      const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${latitude},${longitude}&radius=100000&type=locality&key=${GOOGLE_API_KEY}`;
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.status === 'OK') {
        const cities = data.results.map((place: any) => ({
          name: place.name,
          address: place.vicinity || place.name,
          latitude: place.geometry.location.lat,
          longitude: place.geometry.location.lng,
        }));
        return cities.slice(0, 4);
      }
      
      console.warn('⚠️ Nearby cities API returned:', data.status);
      return this.getFallbackCities();
    } catch (error) {
      console.error('❌ Google Places Nearby Cities error:', error);
      return this.getFallbackCities();
    }
  }

  private static getFallbackSuggestions(query: string): GooglePlacePrediction[] {
    const fallbackLocations = [
      'Polokwane Central, Polokwane',
      'Seshego, Polokwane', 
      'Mankweng, Polokwane',
      'Pietersburg, Polokwane',
      'Mokopane, Limpopo'
    ];
    
    const filtered = fallbackLocations
      .filter(loc => loc.toLowerCase().includes(query.toLowerCase()))
      .slice(0, 5);
    
    return filtered.map((loc, index) => ({
      description: loc,
      place_id: `fallback_${index}`,
      structured_formatting: {
        main_text: loc.split(',')[0],
        secondary_text: loc.split(',')[1] || 'Polokwane'
      }
    }));
  }

  private static getFallbackCities(): Location[] {
    return [
      {
        name: 'Seshego',
        address: 'Seshego, Polokwane',
        latitude: -23.8765,
        longitude: 29.3876
      },
      {
        name: 'Mankweng',
        address: 'Mankweng, Polokwane', 
        latitude: -23.8856,
        longitude: 29.6987
      },
      {
        name: 'Pietersburg',
        address: 'Pietersburg, Polokwane',
        latitude: -23.8969, 
        longitude: 29.4486
      },
      {
        name: 'Mokopane',
        address: 'Mokopane, Limpopo',
        latitude: -24.1944,
        longitude: 29.0097
      }
    ];
  }
}