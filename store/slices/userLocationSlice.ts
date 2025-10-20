
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Location } from '@/types/ride';

interface UserLocationState {
  currentLocation: { latitude: number; longitude: number } | null;
  pinnedLocations: Location[];
  recentSearches: string[];
  locationPermission: boolean;
}

const initialState: UserLocationState = {
  currentLocation: null,
  pinnedLocations: [],
  recentSearches: [],
  locationPermission: false,
};

const userLocationSlice = createSlice({
  name: 'userLocation',
  initialState,
  reducers: {
    setCurrentLocation: (state, action: PayloadAction<{ latitude: number; longitude: number }>) => {
      state.currentLocation = action.payload;
    },
    addPinnedLocation: (state, action: PayloadAction<Location>) => {
      state.pinnedLocations.push(action.payload);
    },
    removePinnedLocation: (state, action: PayloadAction<string>) => {
      state.pinnedLocations = state.pinnedLocations.filter(loc => loc.id !== action.payload);
    },
    addRecentSearch: (state, action: PayloadAction<string>) => {
      state.recentSearches = state.recentSearches.filter(search => search !== action.payload);
      state.recentSearches.unshift(action.payload);
      state.recentSearches = state.recentSearches.slice(0, 10);
    },
    clearRecentSearches: (state) => {
      state.recentSearches = [];
    },
    setLocationPermission: (state, action: PayloadAction<boolean>) => {
      state.locationPermission = action.payload;
    },
  },
});

export const {
  setCurrentLocation,
  addPinnedLocation,
  removePinnedLocation,
  addRecentSearch,
  clearRecentSearches,
  setLocationPermission,
} = userLocationSlice.actions;
export default userLocationSlice.reducer;