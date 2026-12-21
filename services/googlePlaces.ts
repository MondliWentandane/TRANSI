// services/googlePlaces.ts
import { Location } from '@/types/ride';

const GOOGLE_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY!;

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

interface GooglePlaceResult {
  name: string;
  formatted_address: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  types?: string[];
}

interface GooglePlacesResponse {
  status: string;
  results: GooglePlaceResult[];
  predictions?: GooglePlacePrediction[];
  error_message?: string;
}

export class GooglePlacesService {
  // ✅ SEARCH ALL OF SOUTH AFRICA - For search input
  static async getPlacePredictions(query: string, location?: { latitude: number; longitude: number }): Promise<GooglePlacePrediction[]> {
    try {
      if (!GOOGLE_API_KEY) {
        console.warn('⚠️ Using fallback suggestions - API key not configured');
        return this.getFallbackSuggestions(query, location);
      }
      
      // ✅ SEARCH ENTIRE COUNTRY - No location restriction for search
      let url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(query)}&key=${GOOGLE_API_KEY}&components=country:za`;
      
      // Only use location for bias, not restriction
      if (location) {
        url += `&location=${location.latitude},${location.longitude}&radius=2000000`; // Large radius to bias but not restrict
      }
      
      console.log('🔍 Searching ALL SA for:', query);
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.status === 'OK') {
        console.log('✅ Found', data.predictions.length, 'suggestions across SA');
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

  // ✅ UPDATED: Get cities and popular places within the user's current province
  static async getProvinceDestinations(latitude: number, longitude: number): Promise<Location[]> {
    try {
      const province = this.getProvinceFromCoordinates({ latitude, longitude });
      console.log('📍 Getting cities/towns in province:', province);
      
      if (!GOOGLE_API_KEY) {
        console.warn('⚠️ Using fallback cities - API key not configured');
        return this.getFallbackProvinceCities(province);
      }

      let allDestinations: Location[] = [];
      
      // Try multiple approaches to get destinations in the province
      const approaches = [
        this.getCitiesByProvinceSearch(province, latitude, longitude),
        this.getCitiesByNearbySearch(latitude, longitude, province),
      ];
      
      for (const approach of approaches) {
        try {
          const destinations = await approach;
          if (destinations.length > 0) {
            allDestinations = [...allDestinations, ...destinations];
            // Remove duplicates based on name
            allDestinations = allDestinations.filter((dest, index, self) => 
              index === self.findIndex(d => d.name === dest.name)
            );
            
            if (allDestinations.length >= 6) break;
          }
        } catch (error) {
          console.warn('Approach failed:', error);
        }
      }
      
      // If we found destinations, return them
      if (allDestinations.length > 0) {
        console.log('✅ Found', allDestinations.length, 'destinations in', province);
        return allDestinations.slice(0, 6);
      }
      
      // Fallback to province-specific cities
      console.log('🔄 Using fallback cities for', province);
      return this.getFallbackProvinceCities(province);
      
    } catch (error) {
      console.error('❌ Error getting province destinations:', error);
      const province = this.getProvinceFromCoordinates({ latitude, longitude });
      return this.getFallbackProvinceCities(province);
    }
  }

  // ✅ NEW: Get cities by searching for province name
  private static async getCitiesByProvinceSearch(province: string, lat: number, lng: number): Promise<Location[]> {
    try {
      const provinceName = this.getProvinceFullName(province);
      const bounds = this.getProvinceBounds(province);
      
      let url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent('cities towns in ' + provinceName + ' South Africa')}&key=${GOOGLE_API_KEY}`;
      
      // Add location bias
      url += `&location=${lat},${lng}`;
      
      const response = await fetch(url);
      if (!response.ok) return [];
      
      const data: GooglePlacesResponse = await response.json();
      if (data.status === 'OK' && data.results.length > 0) {
        return data.results
          .filter((place: GooglePlaceResult) => 
            this.isCityOrTown(place.name) && 
            place.types?.includes('locality') &&
            this.isInProvince(place.geometry.location.lat, place.geometry.location.lng, province)
          )
          .slice(0, 4)
          .map((place: GooglePlaceResult) => ({
            name: place.name,
            address: place.formatted_address,
            latitude: place.geometry.location.lat,
            longitude: place.geometry.location.lng,
          }));
      }
    } catch (error) {
      console.warn('Province search failed:', error);
    }
    return [];
  }

  // ✅ UPDATED: Get nearby cities and popular places using nearby search
  private static async getCitiesByNearbySearch(lat: number, lng: number, province: string): Promise<Location[]> {
    try {
      // Search for both localities (cities/towns) and points of interest
      const radius = 100000; // 100km radius
      const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${radius}&type=locality|point_of_interest&key=${GOOGLE_API_KEY}`;
      
      const response = await fetch(url);
      if (!response.ok) return [];
      
      const data: GooglePlacesResponse = await response.json();
      if (data.status === 'OK' && data.results.length > 0) {
        return data.results
          .filter((place: GooglePlaceResult) => 
            (this.isCityOrTown(place.name) || this.isPopularPlace(place)) &&
            this.isInProvince(place.geometry.location.lat, place.geometry.location.lng, province)
          )
          .slice(0, 6)
          .map((place: GooglePlaceResult) => ({
            name: place.name,
            address: place.formatted_address,
            latitude: place.geometry.location.lat,
            longitude: place.geometry.location.lng,
          }));
      }
    } catch (error) {
      console.warn('Nearby search failed:', error);
    }
    return [];
  }

  // ✅ NEW: Check if place is a popular destination
  private static isPopularPlace(place: GooglePlaceResult): boolean {
    const popularTypes = [
      'shopping_mall', 'tourist_attraction', 'university', 
      'stadium', 'airport', 'park', 'museum'
    ];
    return place.types?.some(type => popularTypes.includes(type)) || false;
  }

  // ✅ NEW: Get full province name
  private static getProvinceFullName(province: string): string {
    const provinceNames: { [key: string]: string } = {
      limpopo: 'Limpopo',
      gauteng: 'Gauteng',
      kwazulu_natal: 'KwaZulu-Natal',
      western_cape: 'Western Cape',
      eastern_cape: 'Eastern Cape',
      mpumalanga: 'Mpumalanga',
      north_west: 'North West',
      free_state: 'Free State',
      northern_cape: 'Northern Cape',
      default: 'South Africa'
    };
    return provinceNames[province] || provinceNames.default;
  }

  // ✅ ADDED: Check if a place is a city or town (not a specific venue)
  private static isCityOrTown(name: string): boolean {
    const excludedTerms = [
      'mall', 'shopping', 'center', 'centre', 'airport', 'station', 
      'university', 'college', 'hospital', 'hotel', 'restaurant',
      'museum', 'park', 'stadium', 'beach', 'dam', 'reserve', 'building'
    ];
    
    return !excludedTerms.some(term => 
      name.toLowerCase().includes(term)
    );
  }

  // ✅ UPDATED: Comprehensive fallback province cities and popular places
  private static getFallbackProvinceCities(province: string): Location[] {
    const provinceCities: { [key: string]: Location[] } = {
      limpopo: [
        { name: 'Polokwane', address: 'Polokwane, Limpopo', latitude: -23.9045, longitude: 29.4689 },
        { name: 'Mokopane', address: 'Mokopane, Limpopo', latitude: -24.1944, longitude: 29.0097 },
        { name: 'Tzaneen', address: 'Tzaneen, Limpopo', latitude: -23.8333, longitude: 30.1667 },
        { name: 'Bela Bela', address: 'Bela Bela, Limpopo', latitude: -24.8833, longitude: 28.2833 },
        { name: 'Thohoyandou', address: 'Thohoyandou, Limpopo', latitude: -22.9500, longitude: 30.4833 },
        { name: 'Phalaborwa', address: 'Phalaborwa, Limpopo', latitude: -23.9429, longitude: 31.1410 }
      ],
      gauteng: [
        { name: 'Johannesburg', address: 'Johannesburg, Gauteng', latitude: -26.2041, longitude: 28.0473 },
        { name: 'Pretoria', address: 'Pretoria, Gauteng', latitude: -25.7479, longitude: 28.2293 },
        { name: 'Soweto', address: 'Soweto, Gauteng', latitude: -26.2485, longitude: 27.8540 },
        { name: 'Sandton', address: 'Sandton, Gauteng', latitude: -26.1076, longitude: 28.0567 },
        { name: 'Midrand', address: 'Midrand, Gauteng', latitude: -25.9892, longitude: 28.1281 },
        { name: 'Centurion', address: 'Centurion, Gauteng', latitude: -25.8747, longitude: 28.1747 }
      ],
      kwazulu_natal: [
        { name: 'Durban', address: 'Durban, KZN', latitude: -29.8587, longitude: 31.0218 },
        { name: 'Pietermaritzburg', address: 'Pietermaritzburg, KZN', latitude: -29.6006, longitude: 30.3794 },
        { name: 'Umhlanga', address: 'Umhlanga, KZN', latitude: -29.7181, longitude: 31.0852 },
        { name: 'Ballito', address: 'Ballito, KZN', latitude: -29.5333, longitude: 31.2167 },
        { name: 'Richards Bay', address: 'Richards Bay, KZN', latitude: -28.7806, longitude: 32.0383 },
        { name: 'Ladysmith', address: 'Ladysmith, KZN', latitude: -28.5596, longitude: 29.7807 }
      ],
      western_cape: [
        { name: 'Cape Town', address: 'Cape Town, Western Cape', latitude: -33.9249, longitude: 18.4241 },
        { name: 'Stellenbosch', address: 'Stellenbosch, Western Cape', latitude: -33.9348, longitude: 18.8668 },
        { name: 'Paarl', address: 'Paarl, Western Cape', latitude: -33.7345, longitude: 18.9574 },
        { name: 'Worcester', address: 'Worcester, Western Cape', latitude: -33.6464, longitude: 19.4489 },
        { name: 'George', address: 'George, Western Cape', latitude: -33.9881, longitude: 22.4536 },
        { name: 'Mossel Bay', address: 'Mossel Bay, Western Cape', latitude: -34.1833, longitude: 22.1333 }
      ],
      eastern_cape: [
        { name: 'Port Elizabeth', address: 'Port Elizabeth, Eastern Cape', latitude: -33.9608, longitude: 25.6022 },
        { name: 'East London', address: 'East London, Eastern Cape', latitude: -33.0153, longitude: 27.9116 },
        { name: 'Grahamstown', address: 'Grahamstown, Eastern Cape', latitude: -33.3106, longitude: 26.5256 },
        { name: 'Jeffreys Bay', address: 'Jeffreys Bay, Eastern Cape', latitude: -34.0500, longitude: 24.9167 },
        { name: 'Queenstown', address: 'Queenstown, Eastern Cape', latitude: -31.9000, longitude: 26.8833 },
        { name: 'Mthatha', address: 'Mthatha, Eastern Cape', latitude: -31.5889, longitude: 28.7842 }
      ],
      mpumalanga: [
        { name: 'Nelspruit', address: 'Nelspruit, Mpumalanga', latitude: -25.4753, longitude: 30.9694 },
        { name: 'Witbank', address: 'Witbank, Mpumalanga', latitude: -25.8733, longitude: 29.2320 },
        { name: 'Secunda', address: 'Secunda, Mpumalanga', latitude: -26.5500, longitude: 29.1833 },
        { name: 'Middelburg', address: 'Middelburg, Mpumalanga', latitude: -25.7756, longitude: 29.4649 },
        { name: 'Lydenburg', address: 'Lydenburg, Mpumalanga', latitude: -25.0950, longitude: 30.4534 },
        { name: 'Ermelo', address: 'Ermelo, Mpumalanga', latitude: -26.5319, longitude: 29.9797 }
      ],
      north_west: [
        { name: 'Rustenburg', address: 'Rustenburg, North West', latitude: -25.6672, longitude: 27.2424 },
        { name: 'Mahikeng', address: 'Mahikeng, North West', latitude: -25.8647, longitude: 25.6447 },
        { name: 'Potchefstroom', address: 'Potchefstroom, North West', latitude: -26.7167, longitude: 27.1000 },
        { name: 'Klerksdorp', address: 'Klerksdorp, North West', latitude: -26.8667, longitude: 26.6667 },
        { name: 'Brits', address: 'Brits, North West', latitude: -25.6333, longitude: 27.7833 },
        { name: 'Vryburg', address: 'Vryburg, North West', latitude: -26.9564, longitude: 24.7288 }
      ],
      free_state: [
        { name: 'Bloemfontein', address: 'Bloemfontein, Free State', latitude: -29.0852, longitude: 26.1596 },
        { name: 'Welkom', address: 'Welkom, Free State', latitude: -27.9772, longitude: 26.7336 },
        { name: 'Bethlehem', address: 'Bethlehem, Free State', latitude: -28.2308, longitude: 28.3061 },
        { name: 'Kroonstad', address: 'Kroonstad, Free State', latitude: -27.6508, longitude: 27.2342 },
        { name: 'Sasolburg', address: 'Sasolburg, Free State', latitude: -26.8167, longitude: 27.8333 },
        { name: 'Parys', address: 'Parys, Free State', latitude: -26.9033, longitude: 27.4564 }
      ],
      northern_cape: [
        { name: 'Kimberley', address: 'Kimberley, Northern Cape', latitude: -28.7282, longitude: 24.7499 },
        { name: 'Upington', address: 'Upington, Northern Cape', latitude: -28.4478, longitude: 21.2561 },
        { name: 'Springbok', address: 'Springbok, Northern Cape', latitude: -29.6639, longitude: 17.8858 },
        { name: 'Kuruman', address: 'Kuruman, Northern Cape', latitude: -27.4500, longitude: 23.4333 },
        { name: 'De Aar', address: 'De Aar, Northern Cape', latitude: -30.6497, longitude: 24.0122 },
        { name: 'Postmasburg', address: 'Postmasburg, Northern Cape', latitude: -28.3319, longitude: 23.0681 }
      ],
      default: [
        { name: 'Johannesburg', address: 'Johannesburg, Gauteng', latitude: -26.2041, longitude: 28.0473 },
        { name: 'Cape Town', address: 'Cape Town, Western Cape', latitude: -33.9249, longitude: 18.4241 },
        { name: 'Durban', address: 'Durban, KZN', latitude: -29.8587, longitude: 31.0218 },
        { name: 'Pretoria', address: 'Pretoria, Gauteng', latitude: -25.7479, longitude: 28.2293 },
        { name: 'Port Elizabeth', address: 'Port Elizabeth, Eastern Cape', latitude: -33.9608, longitude: 25.6022 },
        { name: 'Bloemfontein', address: 'Bloemfontein, Free State', latitude: -29.0852, longitude: 26.1596 }
      ]
    };

    return provinceCities[province] || provinceCities.default;
  }

  // ✅ UPDATED: More accurate province boundary coordinates
  private static getProvinceBounds(province: string): { northeast: { lat: number; lng: number }; southwest: { lat: number; lng: number } } | null {
    const bounds: { [key: string]: any } = {
      limpopo: {
        northeast: { lat: -22.0, lng: 31.5 },
        southwest: { lat: -25.5, lng: 27.0 }
      },
      gauteng: {
        northeast: { lat: -25.3, lng: 29.0 },
        southwest: { lat: -27.0, lng: 27.0 }
      },
      kwazulu_natal: {
        northeast: { lat: -26.0, lng: 33.0 },
        southwest: { lat: -31.0, lng: 28.5 }
      },
      western_cape: {
        northeast: { lat: -31.0, lng: 25.0 },
        southwest: { lat: -35.0, lng: 17.0 }
      },
      eastern_cape: {
        northeast: { lat: -30.0, lng: 30.0 },
        southwest: { lat: -34.5, lng: 23.0 }
      },
      mpumalanga: {
        northeast: { lat: -24.0, lng: 32.0 },
        southwest: { lat: -27.5, lng: 28.5 }
      },
      north_west: {
        northeast: { lat: -24.0, lng: 28.5 },
        southwest: { lat: -28.0, lng: 22.0 }
      },
      free_state: {
        northeast: { lat: -27.0, lng: 30.0 },
        southwest: { lat: -30.5, lng: 24.0 }
      },
      northern_cape: {
        northeast: { lat: -27.0, lng: 25.0 },
        southwest: { lat: -34.0, lng: 16.5 }
      }
    };
    
    return bounds[province] || null;
  }

  // ✅ UPDATED: More accurate province detection
  private static isInProvince(lat: number, lng: number, province: string): boolean {
    const bounds = this.getProvinceBounds(province);
    if (!bounds) return true;
    
    return lat <= bounds.northeast.lat && 
           lat >= bounds.southwest.lat && 
           lng <= bounds.northeast.lng && 
           lng >= bounds.southwest.lng;
  }

  // Keep existing methods for backward compatibility
  static async getPopularDestinations(latitude: number, longitude: number): Promise<Location[]> {
    return this.getProvinceDestinations(latitude, longitude);
  }

  private static getFallbackSuggestions(query: string, location?: { latitude?: number; longitude?: number }): GooglePlacePrediction[] {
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

  private static getProvinceFromCoordinates(location?: { latitude?: number; longitude?: number }): string {
    if (!location || !location.latitude || !location.longitude) return 'default';
    
    const { latitude, longitude } = location;
    
    // More accurate province boundaries for South Africa
    // Limpopo
    if (latitude >= -25.5 && latitude <= -22.0 && longitude >= 27.0 && longitude <= 31.5) return 'limpopo';
    
    // Gauteng
    if (latitude >= -27.0 && latitude <= -25.3 && longitude >= 27.0 && longitude <= 29.0) return 'gauteng';
    
    // KwaZulu-Natal
    if (latitude >= -31.0 && latitude <= -26.0 && longitude >= 28.5 && longitude <= 33.0) return 'kwazulu_natal';
    
    // Western Cape
    if (latitude >= -35.0 && latitude <= -31.0 && longitude >= 17.0 && longitude <= 25.0) return 'western_cape';
    
    // Eastern Cape
    if (latitude >= -34.5 && latitude <= -30.0 && longitude >= 23.0 && longitude <= 30.0) return 'eastern_cape';
    
    // Mpumalanga
    if (latitude >= -27.5 && latitude <= -24.0 && longitude >= 28.5 && longitude <= 32.0) return 'mpumalanga';
    
    // North West
    if (latitude >= -28.0 && latitude <= -24.0 && longitude >= 22.0 && longitude <= 28.5) return 'north_west';
    
    // Free State
    if (latitude >= -30.5 && latitude <= -27.0 && longitude >= 24.0 && longitude <= 30.0) return 'free_state';
    
    // Northern Cape
    if (latitude >= -34.0 && latitude <= -27.0 && longitude >= 16.5 && longitude <= 25.0) return 'northern_cape';
    
    return 'default';
  }
}